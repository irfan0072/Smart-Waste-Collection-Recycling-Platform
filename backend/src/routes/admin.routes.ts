import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import mongoose from 'mongoose';
import { User } from '../models/User.js';
import { Category } from '../models/Category.js';
import { Area } from '../models/Area.js';
import { RecyclingCenter } from '../models/RecyclingCenter.js';
import { CollectionRequest } from '../models/Request.js';
import { Payment } from '../models/Payment.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { createNotification } from '../utils/notifications.js';

const router = Router();

router.use(requireAuth, requireRole('admin'));

function toSlug(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

// ---------- A. Dashboard Overview & Challenge 3 Aggregations ----------
router.get('/overview', async (_req, res, next) => {
  try {
    const [
      totalCustomers,
      totalOperators,
      requestSummaryAgg,
      monthlyRequestsAgg,
      monthlyRevenueAgg,
      wasteByCategoryAgg,
      statusDistributionAgg,
      areaWiseAgg,
      centerPerformanceAgg,
      revenueTotalAgg,
      recentRequests,
    ] = await Promise.all([
      User.countDocuments({ role: 'customer' }),
      User.countDocuments({ role: 'operator' }),
      CollectionRequest.aggregate([
        {
          $group: {
            _id: null,
            totalRequests: { $sum: 1 },
            pendingRequests: { $sum: { $cond: [{ $eq: ['$status', 'REQUESTED'] }, 1, 0] } },
            scheduledPickups: {
              $sum: { $cond: [{ $in: ['$status', ['APPROVED', 'SCHEDULED']] }, 1, 0] },
            },
            completedRequests: { $sum: { $cond: [{ $eq: ['$status', 'COMPLETED'] }, 1, 0] } },
            totalWasteCollectedKg: { $sum: '$totalActualWeightKg' },
            totalRecycledKg: { $sum: '$totalRecyclableWeightKg' },
            totalNonRecycledKg: { $sum: '$totalNonRecyclableWeightKg' },
          },
        },
      ]),
      CollectionRequest.aggregate([
        {
          $group: {
            _id: {
              year: { $year: '$createdAt' },
              month: { $month: '$createdAt' },
            },
            requests: { $sum: 1 },
            collectedKg: { $sum: '$totalActualWeightKg' },
            recycledKg: { $sum: '$totalRecyclableWeightKg' },
          },
        },
        { $sort: { '_id.year': 1, '_id.month': 1 } },
        { $limit: 12 },
      ]),
      Payment.aggregate([
        { $match: { status: 'PAID' } },
        {
          $group: {
            _id: {
              year: { $year: '$createdAt' },
              month: { $month: '$createdAt' },
            },
            revenue: { $sum: '$amount' },
            count: { $sum: 1 },
          },
        },
        { $sort: { '_id.year': 1, '_id.month': 1 } },
        { $limit: 12 },
      ]),
      CollectionRequest.aggregate([
        { $unwind: '$items' },
        {
          $group: {
            _id: '$items.categoryName',
            collectedKg: { $sum: { $ifNull: ['$items.actualWeightKg', 0] } },
            estimatedKg: { $sum: '$items.estimatedWeightKg' },
            recycledKg: { $sum: { $ifNull: ['$items.recyclableWeightKg', 0] } },
            nonRecycledKg: { $sum: { $ifNull: ['$items.nonRecyclableWeightKg', 0] } },
          },
        },
        { $sort: { collectedKg: -1, estimatedKg: -1 } },
      ]),
      CollectionRequest.aggregate([
        { $group: { _id: '$status', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]),
      CollectionRequest.aggregate([
        {
          $group: {
            _id: '$areaName',
            requests: { $sum: 1 },
            collectedKg: { $sum: '$totalActualWeightKg' },
            recycledKg: { $sum: '$totalRecyclableWeightKg' },
          },
        },
        { $sort: { collectedKg: -1, requests: -1 } },
        { $limit: 10 },
      ]),
      CollectionRequest.aggregate([
        { $unwind: '$items' },
        { $match: { 'items.recyclingCenterName': { $nin: ['', null] } } },
        {
          $group: {
            _id: '$items.recyclingCenterName',
            recycledKg: { $sum: { $ifNull: ['$items.recyclableWeightKg', 0] } },
            nonRecycledKg: { $sum: { $ifNull: ['$items.nonRecyclableWeightKg', 0] } },
            itemsProcessed: { $sum: 1 },
          },
        },
        { $sort: { recycledKg: -1 } },
      ]),
      Payment.aggregate([
        { $match: { status: 'PAID' } },
        { $group: { _id: null, totalRevenue: { $sum: '$amount' } } },
      ]),
      CollectionRequest.find().sort({ createdAt: -1 }).limit(6).lean(),
    ]);

    const rs = requestSummaryAgg[0] || {
      totalRequests: 0,
      pendingRequests: 0,
      scheduledPickups: 0,
      completedRequests: 0,
      totalWasteCollectedKg: 0,
      totalRecycledKg: 0,
      totalNonRecycledKg: 0,
    };

    const totalRevenue = revenueTotalAgg[0]?.totalRevenue || 0;

    res.json({
      success: true,
      data: {
        summary: {
          totalCustomers,
          totalOperators,
          totalRequests: rs.totalRequests,
          pendingRequests: rs.pendingRequests,
          scheduledPickups: rs.scheduledPickups,
          completedRequests: rs.completedRequests,
          totalWasteCollectedKg: Math.round(rs.totalWasteCollectedKg * 100) / 100,
          totalRecycledKg: Math.round(rs.totalRecycledKg * 100) / 100,
          totalNonRecycledKg: Math.round(rs.totalNonRecycledKg * 100) / 100,
          totalRevenue: Math.round(totalRevenue * 100) / 100,
        },
        monthlyRequests: monthlyRequestsAgg.map((m) => ({
          period: `${m._id.year}-${String(m._id.month).padStart(2, '0')}`,
          requests: m.requests,
          collectedKg: Math.round(m.collectedKg * 10) / 10,
          recycledKg: Math.round(m.recycledKg * 10) / 10,
        })),
        monthlyRevenue: monthlyRevenueAgg.map((m) => ({
          period: `${m._id.year}-${String(m._id.month).padStart(2, '0')}`,
          revenue: Math.round(m.revenue * 100) / 100,
          count: m.count,
        })),
        wasteByCategory: wasteByCategoryAgg.map((c) => ({
          name: c._id,
          collectedKg: Math.round(c.collectedKg * 10) / 10,
          estimatedKg: Math.round(c.estimatedKg * 10) / 10,
          recycledKg: Math.round(c.recycledKg * 10) / 10,
          nonRecycledKg: Math.round(c.nonRecycledKg * 10) / 10,
        })),
        recycledVsNonRecycled: [
          { name: 'Recycled', value: Math.round(rs.totalRecycledKg * 10) / 10 },
          { name: 'Non-Recycled', value: Math.round(rs.totalNonRecycledKg * 10) / 10 },
        ],
        statusDistribution: statusDistributionAgg.map((s) => ({
          status: s._id,
          count: s.count,
        })),
        areaWiseStats: areaWiseAgg.map((a) => ({
          area: a._id,
          requests: a.requests,
          collectedKg: Math.round(a.collectedKg * 10) / 10,
          recycledKg: Math.round(a.recycledKg * 10) / 10,
        })),
        centerPerformance: centerPerformanceAgg.map((c) => ({
          center: c._id,
          recycledKg: Math.round(c.recycledKg * 10) / 10,
          nonRecycledKg: Math.round(c.nonRecycledKg * 10) / 10,
          itemsProcessed: c.itemsProcessed,
        })),
        recentRequests,
      },
    });
  } catch (err) {
    next(err);
  }
});

// ---------- B. Waste Categories CRUD ----------
const categorySchema = z.object({
  name: z.string().trim().min(2).max(80),
  description: z.string().trim().min(5).max(600),
  image: z.string().trim().min(1, 'Category image is required'),
  examples: z.array(z.string().trim()).optional().default([]),
  pricePerKg: z.coerce.number().min(0, 'Price must be 0 or greater'),
  isActive: z.boolean().optional().default(true),
});

router.get('/categories', async (_req, res, next) => {
  try {
    const categories = await Category.find().sort({ createdAt: -1 }).lean();
    res.json({ success: true, data: categories });
  } catch (err) {
    next(err);
  }
});

router.post('/categories', validateBody(categorySchema), async (req, res, next) => {
  try {
    const slug = toSlug(req.body.name);
    const created = await Category.create({ ...req.body, slug });
    res.status(201).json({ success: true, message: 'Category created.', data: created });
  } catch (err) {
    next(err);
  }
});

router.patch('/categories/:id', validateBody(categorySchema.partial()), async (req, res, next) => {
  try {
    const payload = { ...req.body } as Record<string, unknown>;
    if (req.body.name) payload.slug = toSlug(req.body.name);
    const updated = await Category.findByIdAndUpdate(req.params.id, payload, {
      new: true,
      runValidators: true,
    }).lean();
    if (!updated) {
      res.status(404).json({ success: false, message: 'Category not found.' });
      return;
    }
    res.json({ success: true, message: 'Category updated.', data: updated });
  } catch (err) {
    next(err);
  }
});

router.delete('/categories/:id', async (req, res, next) => {
  try {
    const inUse = await CollectionRequest.exists({ 'items.categoryId': req.params.id });
    if (inUse) {
      const deactivated = await Category.findByIdAndUpdate(
        req.params.id,
        { isActive: false },
        { new: true }
      ).lean();
      res.json({
        success: true,
        deactivated: true,
        message: 'Category is used in existing requests and has been deactivated instead of deleted.',
        data: deactivated,
      });
      return;
    }
    const deleted = await Category.findByIdAndDelete(req.params.id);
    if (!deleted) {
      res.status(404).json({ success: false, message: 'Category not found.' });
      return;
    }
    res.json({ success: true, message: 'Category deleted.' });
  } catch (err) {
    next(err);
  }
});

// ---------- C. Manage Operators CRUD ----------
const createOperatorSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().toLowerCase(),
  phone: z.string().trim().min(6).max(25),
  password: z.string().min(6, 'Temporary password must be at least 6 characters'),
  city: z.string().trim().optional().default(''),
});

router.get('/operators', async (_req, res, next) => {
  try {
    const operators = await User.find({ role: 'operator' }).sort({ createdAt: -1 }).lean();
    const counts = await CollectionRequest.aggregate([
      { $match: { assignedOperatorId: { $ne: null } } },
      {
        $group: {
          _id: '$assignedOperatorId',
          assignedCount: { $sum: 1 },
          completedCount: { $sum: { $cond: [{ $eq: ['$status', 'COMPLETED'] }, 1, 0] } },
          totalCollectedKg: { $sum: '$totalActualWeightKg' },
        },
      },
    ]);
    const statsMap = new Map(counts.map((c) => [String(c._id), c]));

    const enriched = operators.map((op) => {
      const s = statsMap.get(String(op._id));
      return {
        ...op,
        id: String(op._id),
        stats: {
          assignedCount: s?.assignedCount || 0,
          completedCount: s?.completedCount || 0,
          totalCollectedKg: Math.round((s?.totalCollectedKg || 0) * 10) / 10,
        },
      };
    });

    res.json({ success: true, data: enriched });
  } catch (err) {
    next(err);
  }
});

router.post('/operators', validateBody(createOperatorSchema), async (req, res, next) => {
  try {
    const { name, email, phone, password, city } = req.body;
    const exists = await User.findOne({ email });
    if (exists) {
      res.status(409).json({ success: false, message: 'Email is already registered.' });
      return;
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const created = await User.create({
      name,
      email,
      phone,
      city,
      passwordHash,
      role: 'operator',
      provider: 'credentials',
      isActive: true,
    });

    res.status(201).json({
      success: true,
      message: 'Operator account created.',
      data: {
        id: String(created._id),
        name: created.name,
        email: created.email,
        phone: created.phone,
        city: created.city,
        role: created.role,
        isActive: created.isActive,
      },
    });
  } catch (err) {
    next(err);
  }
});

const updateOperatorSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  phone: z.string().trim().max(25).optional(),
  city: z.string().trim().max(100).optional(),
  isActive: z.boolean().optional(),
});

router.patch('/operators/:id', validateBody(updateOperatorSchema), async (req, res, next) => {
  try {
    const updated = await User.findOneAndUpdate(
      { _id: req.params.id, role: 'operator' },
      req.body,
      { new: true, runValidators: true }
    ).lean();
    if (!updated) {
      res.status(404).json({ success: false, message: 'Operator not found.' });
      return;
    }
    res.json({ success: true, message: 'Operator updated.', data: updated });
  } catch (err) {
    next(err);
  }
});

router.delete('/operators/:id', async (req, res, next) => {
  try {
    const hasRecords = await CollectionRequest.exists({ assignedOperatorId: req.params.id });
    if (hasRecords) {
      const deactivated = await User.findOneAndUpdate(
        { _id: req.params.id, role: 'operator' },
        { isActive: false },
        { new: true }
      ).lean();
      res.json({
        success: true,
        deactivated: true,
        message: 'Operator has assigned collection records and was deactivated instead of deleted.',
        data: deactivated,
      });
      return;
    }
    const deleted = await User.findOneAndDelete({ _id: req.params.id, role: 'operator' });
    if (!deleted) {
      res.status(404).json({ success: false, message: 'Operator not found.' });
      return;
    }
    res.json({ success: true, message: 'Operator account deleted.' });
  } catch (err) {
    next(err);
  }
});

// ---------- D. Manage Service Areas CRUD ----------
const areaSchema = z.object({
  name: z.string().trim().min(2).max(100),
  city: z.string().trim().min(2).max(100),
  description: z.string().trim().max(400).optional().default(''),
  isActive: z.boolean().optional().default(true),
});

router.get('/areas', async (_req, res, next) => {
  try {
    const areas = await Area.find().sort({ city: 1, name: 1 }).lean();
    res.json({ success: true, data: areas });
  } catch (err) {
    next(err);
  }
});

router.post('/areas', validateBody(areaSchema), async (req, res, next) => {
  try {
    const created = await Area.create(req.body);
    res.status(201).json({ success: true, message: 'Service area created.', data: created });
  } catch (err) {
    next(err);
  }
});

router.patch('/areas/:id', validateBody(areaSchema.partial()), async (req, res, next) => {
  try {
    const updated = await Area.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    }).lean();
    if (!updated) {
      res.status(404).json({ success: false, message: 'Service area not found.' });
      return;
    }
    res.json({ success: true, message: 'Service area updated.', data: updated });
  } catch (err) {
    next(err);
  }
});

router.delete('/areas/:id', async (req, res, next) => {
  try {
    const inUse = await CollectionRequest.exists({ areaId: req.params.id });
    if (inUse) {
      const deactivated = await Area.findByIdAndUpdate(
        req.params.id,
        { isActive: false },
        { new: true }
      ).lean();
      res.json({
        success: true,
        deactivated: true,
        message: 'Area has existing requests and has been deactivated instead of deleted.',
        data: deactivated,
      });
      return;
    }
    const deleted = await Area.findByIdAndDelete(req.params.id);
    if (!deleted) {
      res.status(404).json({ success: false, message: 'Service area not found.' });
      return;
    }
    res.json({ success: true, message: 'Service area deleted.' });
  } catch (err) {
    next(err);
  }
});

// ---------- E. Manage Recycling Centers CRUD ----------
const centerSchema = z.object({
  name: z.string().trim().min(2).max(120),
  city: z.string().trim().min(2).max(100),
  address: z.string().trim().min(4).max(240),
  contactPhone: z.string().trim().max(30).optional().default(''),
  acceptedCategories: z.array(z.string()).optional().default([]),
  capacityKgPerDay: z.coerce.number().min(0).optional().default(1000),
  isActive: z.boolean().optional().default(true),
});

router.get('/recycling-centers', async (_req, res, next) => {
  try {
    const centers = await RecyclingCenter.find().sort({ createdAt: -1 }).lean();
    res.json({ success: true, data: centers });
  } catch (err) {
    next(err);
  }
});

router.post('/recycling-centers', validateBody(centerSchema), async (req, res, next) => {
  try {
    const created = await RecyclingCenter.create(req.body);
    res.status(201).json({ success: true, message: 'Recycling center added.', data: created });
  } catch (err) {
    next(err);
  }
});

router.patch('/recycling-centers/:id', validateBody(centerSchema.partial()), async (req, res, next) => {
  try {
    const updated = await RecyclingCenter.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    }).lean();
    if (!updated) {
      res.status(404).json({ success: false, message: 'Recycling center not found.' });
      return;
    }
    res.json({ success: true, message: 'Recycling center updated.', data: updated });
  } catch (err) {
    next(err);
  }
});

router.delete('/recycling-centers/:id', async (req, res, next) => {
  try {
    const deleted = await RecyclingCenter.findByIdAndDelete(req.params.id);
    if (!deleted) {
      res.status(404).json({ success: false, message: 'Recycling center not found.' });
      return;
    }
    res.json({ success: true, message: 'Recycling center deleted.' });
  } catch (err) {
    next(err);
  }
});

// ---------- F. Manage Collection Requests (search, filter, sort, pagination) ----------
router.get('/requests', async (req, res, next) => {
  try {
    const page = Math.max(Number(req.query.page) || 1, 1);
    const limit = Math.min(Math.max(Number(req.query.limit) || 10, 1), 50);
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    const status = typeof req.query.status === 'string' ? req.query.status.trim() : '';
    const paymentStatus =
      typeof req.query.paymentStatus === 'string' ? req.query.paymentStatus.trim() : '';
    const sortBy: Record<string, 1 | -1> =
      req.query.sort === 'oldest'
        ? { createdAt: 1 }
        : req.query.sort === 'fee_desc'
          ? { estimatedFee: -1 }
          : { createdAt: -1 };

    const filter: Record<string, unknown> = {};
    if (status && status !== 'ALL') filter.status = status;
    if (paymentStatus && paymentStatus !== 'ALL') filter.paymentStatus = paymentStatus;
    if (search) {
      filter.$or = [
        { requestNumber: { $regex: search, $options: 'i' } },
        { customerName: { $regex: search, $options: 'i' } },
        { customerEmail: { $regex: search, $options: 'i' } },
        { areaName: { $regex: search, $options: 'i' } },
      ];
    }

    const [items, total] = await Promise.all([
      CollectionRequest.find(filter)
        .sort(sortBy)
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      CollectionRequest.countDocuments(filter),
    ]);

    res.json({
      success: true,
      data: items,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit) || 1,
      },
    });
  } catch (err) {
    next(err);
  }
});

const approveSchema = z.object({
  operatorId: z.string().min(1, 'Please select an operator'),
});

router.patch('/requests/:id/approve', validateBody(approveSchema), async (req, res, next) => {
  try {
    const [request, operator] = await Promise.all([
      CollectionRequest.findById(req.params.id),
      User.findOne({ _id: req.body.operatorId, role: 'operator', isActive: true }).lean(),
    ]);

    if (!request) {
      res.status(404).json({ success: false, message: 'Collection request not found.' });
      return;
    }
    if (!operator) {
      res.status(400).json({ success: false, message: 'Selected operator is invalid or inactive.' });
      return;
    }
    if (!['REQUESTED', 'APPROVED', 'SCHEDULED'].includes(request.status)) {
      res.status(400).json({
        success: false,
        message: `Cannot assign or reassign operator when status is ${request.status}.`,
      });
      return;
    }

    const wasReassignment = Boolean(request.assignedOperatorId);
    request.assignedOperatorId = operator._id as mongoose.Types.ObjectId;
    request.assignedOperatorName = operator.name;
    request.assignedOperatorEmail = operator.email;
    if (request.status === 'REQUESTED') {
      request.status = 'APPROVED';
    }
    request.statusHistory.push({
      status: request.status,
      note: wasReassignment
        ? `Reassigned to operator ${operator.name}.`
        : `Approved and assigned to operator ${operator.name}.`,
      updatedBy: new mongoose.Types.ObjectId(req.user!.id),
      timestamp: new Date(),
    });
    await request.save();

    await Promise.all([
      createNotification({
        userId: request.customerId,
        title: wasReassignment ? 'Operator Updated' : 'Request Approved',
        message: `Your request ${request.requestNumber} is ${wasReassignment ? 'reassigned to' : 'approved and assigned to'} ${operator.name}.`,
        type: 'REQUEST_APPROVED',
        link: `/dashboard/requests/${request._id}`,
      }),
      createNotification({
        userId: operator._id as mongoose.Types.ObjectId,
        title: 'New Assigned Collection',
        message: `Request ${request.requestNumber} (${request.areaName}) has been assigned to you.`,
        type: 'REQUEST_ASSIGNED',
        link: `/operator/requests/${request._id}`,
      }),
    ]);

    res.json({
      success: true,
      message: wasReassignment ? 'Operator reassigned successfully.' : 'Request approved and operator assigned.',
      data: request,
    });
  } catch (err) {
    next(err);
  }
});

const rejectSchema = z.object({
  reason: z.string().trim().min(3, 'Rejection reason is required').max(400),
});

router.patch('/requests/:id/reject', validateBody(rejectSchema), async (req, res, next) => {
  try {
    const request = await CollectionRequest.findById(req.params.id);
    if (!request) {
      res.status(404).json({ success: false, message: 'Collection request not found.' });
      return;
    }

    if (!['REQUESTED', 'APPROVED', 'SCHEDULED'].includes(request.status)) {
      res.status(400).json({
        success: false,
        message: `Cannot reject a request after collection has started (${request.status}).`,
      });
      return;
    }

    request.status = 'REJECTED';
    request.rejectionReason = req.body.reason;
    request.statusHistory.push({
      status: 'REJECTED',
      note: req.body.reason,
      updatedBy: new mongoose.Types.ObjectId(req.user!.id),
      timestamp: new Date(),
    });
    await request.save();

    await createNotification({
      userId: request.customerId,
      title: 'Request Rejected',
      message: `Your request ${request.requestNumber} was rejected: ${req.body.reason}`,
      type: 'REQUEST_REJECTED',
      link: `/dashboard/requests/${request._id}`,
    });

    res.json({
      success: true,
      message: 'Request rejected.',
      data: request,
    });
  } catch (err) {
    next(err);
  }
});

export default router;
