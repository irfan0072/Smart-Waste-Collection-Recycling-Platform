import { Router } from 'express';
import { z } from 'zod';
import mongoose from 'mongoose';
import { CollectionRequest } from '../models/Request.js';
import { Category } from '../models/Category.js';
import { Area } from '../models/Area.js';
import { Payment } from '../models/Payment.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { generateRequestNumber } from '../utils/requestNumber.js';
import { calculateEstimatedFee } from '../utils/pricing.js';
import { notifyAdmins } from '../utils/notifications.js';

const router = Router();

router.use(requireAuth, requireRole('customer'));

// Overview stats & recent requests (strictly own records)
router.get('/overview', async (req, res, next) => {
  try {
    const customerId = new mongoose.Types.ObjectId(req.user!.id);

    const [statsAgg, monthlyAgg, categoryAgg, recentRequests] = await Promise.all([
      CollectionRequest.aggregate([
        { $match: { customerId } },
        {
          $group: {
            _id: null,
            totalRequests: { $sum: 1 },
            pendingRequests: {
              $sum: { $cond: [{ $eq: ['$status', 'REQUESTED'] }, 1, 0] },
            },
            scheduledPickups: {
              $sum: {
                $cond: [{ $in: ['$status', ['APPROVED', 'SCHEDULED']] }, 1, 0],
              },
            },
            completedCollections: {
              $sum: { $cond: [{ $eq: ['$status', 'COMPLETED'] }, 1, 0] },
            },
            totalWasteCollectedKg: { $sum: '$totalActualWeightKg' },
            totalRecycledKg: { $sum: '$totalRecyclableWeightKg' },
            totalAmountPaid: {
              $sum: {
                $cond: [{ $eq: ['$paymentStatus', 'PAID'] }, { $ifNull: ['$finalFee', 0] }, 0],
              },
            },
          },
        },
      ]),
      CollectionRequest.aggregate([
        { $match: { customerId } },
        {
          $group: {
            _id: {
              year: { $year: '$createdAt' },
              month: { $month: '$createdAt' },
            },
            collectedKg: { $sum: '$totalActualWeightKg' },
            recycledKg: { $sum: '$totalRecyclableWeightKg' },
            requests: { $sum: 1 },
          },
        },
        { $sort: { '_id.year': 1, '_id.month': 1 } },
        { $limit: 12 },
      ]),
      CollectionRequest.aggregate([
        { $match: { customerId } },
        { $unwind: '$items' },
        {
          $group: {
            _id: '$items.categoryName',
            estimatedKg: { $sum: '$items.estimatedWeightKg' },
            actualKg: { $sum: { $ifNull: ['$items.actualWeightKg', 0] } },
          },
        },
        { $sort: { actualKg: -1, estimatedKg: -1 } },
      ]),
      CollectionRequest.find({ customerId })
        .sort({ createdAt: -1 })
        .limit(5)
        .lean(),
    ]);

    const stats = statsAgg[0] || {
      totalRequests: 0,
      pendingRequests: 0,
      scheduledPickups: 0,
      completedCollections: 0,
      totalWasteCollectedKg: 0,
      totalRecycledKg: 0,
      totalAmountPaid: 0,
    };

    const statusCounts = await CollectionRequest.aggregate([
      { $match: { customerId } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]);

    res.json({
      success: true,
      data: {
        summary: {
          ...stats,
          totalWasteCollectedKg: Math.round(stats.totalWasteCollectedKg * 100) / 100,
          totalRecycledKg: Math.round(stats.totalRecycledKg * 100) / 100,
          totalAmountPaid: Math.round(stats.totalAmountPaid * 100) / 100,
        },
        monthlyActivity: monthlyAgg.map((m) => ({
          period: `${m._id.year}-${String(m._id.month).padStart(2, '0')}`,
          collectedKg: Math.round(m.collectedKg * 10) / 10,
          recycledKg: Math.round(m.recycledKg * 10) / 10,
          requests: m.requests,
        })),
        categoryDistribution: categoryAgg.map((c) => ({
          name: c._id,
          value: Math.round((c.actualKg || c.estimatedKg) * 10) / 10,
        })),
        statusBreakdown: statusCounts.map((s) => ({ status: s._id, count: s.count })),
        recentRequests,
      },
    });
  } catch (err) {
    next(err);
  }
});

// Create waste collection request
const createRequestSchema = z.object({
  items: z
    .array(
      z.object({
        categoryId: z.string().min(1),
        estimatedWeightKg: z.coerce.number().positive('Weight must be greater than 0').max(10000),
        itemDescription: z.string().max(400).optional().default(''),
        wasteImage: z.string().max(2000).optional().default(''),
      })
    )
    .min(1, 'Select at least one waste category'),
  areaId: z.string().min(1, 'Service area is required'),
  pickupAddress: z.string().trim().min(5, 'Pickup address is required').max(300),
  preferredPickupDate: z.string().min(1, 'Preferred pickup date is required'),
  preferredTimeSlot: z.string().trim().min(1, 'Preferred time slot is required'),
  instructions: z.string().max(500).optional().default(''),
});

router.post('/requests', validateBody(createRequestSchema), async (req, res, next) => {
  try {
    const {
      items,
      areaId,
      pickupAddress,
      preferredPickupDate,
      preferredTimeSlot,
      instructions,
    } = req.body;

    // Validate active area
    const area = await Area.findOne({ _id: areaId, isActive: true }).lean();
    if (!area) {
      res.status(400).json({
        success: false,
        message: 'Selected service area is invalid or inactive.',
      });
      return;
    }

    // Validate active categories and snapshot current unit prices
    const categoryIds = items.map((i: { categoryId: string }) => i.categoryId);
    const uniqueIds = [...new Set(categoryIds)];
    const categories = await Category.find({
      _id: { $in: uniqueIds },
      isActive: true,
    }).lean();

    if (categories.length !== uniqueIds.length) {
      res.status(400).json({
        success: false,
        message: 'One or more selected categories are invalid or inactive.',
      });
      return;
    }

    const categoryMap = new Map(categories.map((c) => [String(c._id), c]));
    const requestItems = items.map(
      (i: {
        categoryId: string;
        estimatedWeightKg: number;
        itemDescription?: string;
        wasteImage?: string;
      }) => {
        const cat = categoryMap.get(i.categoryId)!;
        return {
          categoryId: cat._id,
          categoryName: cat.name,
          categoryImage: cat.image,
          unitPricePerKg: cat.pricePerKg, // Server-authoritative snapshot
          estimatedWeightKg: i.estimatedWeightKg,
          itemDescription: i.itemDescription || '',
          wasteImage: i.wasteImage || '',
          processingStatus: 'PENDING' as const,
        };
      }
    );

    const { estimatedFee, totalEstimatedWeightKg } = calculateEstimatedFee(requestItems);
    const requestNumber = generateRequestNumber();

    const created = await CollectionRequest.create({
      requestNumber,
      customerId: req.user!.id,
      customerName: req.user!.name,
      customerEmail: req.user!.email,
      customerPhone: req.user!.phone || '',
      items: requestItems,
      areaId: area._id,
      areaName: area.name,
      city: area.city,
      pickupAddress,
      preferredPickupDate: new Date(preferredPickupDate),
      preferredTimeSlot,
      instructions,
      estimatedFee,
      totalEstimatedWeightKg,
      status: 'REQUESTED',
      paymentStatus: 'UNPAID',
      statusHistory: [
        {
          status: 'REQUESTED',
          note: 'Pickup request submitted by customer.',
          updatedBy: new mongoose.Types.ObjectId(req.user!.id),
          timestamp: new Date(),
        },
      ],
    });

    await notifyAdmins(
      'New Collection Request',
      `${req.user!.name} submitted request ${requestNumber} (${totalEstimatedWeightKg} kg est.).`,
      'NEW_REQUEST',
      '/admin/requests'
    );

    res.status(201).json({
      success: true,
      message: `Pickup request ${requestNumber} submitted successfully.`,
      data: created,
    });
  } catch (err) {
    next(err);
  }
});

// List customer's requests with search, filter, sort, pagination
router.get('/requests', async (req, res, next) => {
  try {
    const page = Math.max(Number(req.query.page) || 1, 1);
    const limit = Math.min(Math.max(Number(req.query.limit) || 10, 1), 50);
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    const status = typeof req.query.status === 'string' ? req.query.status.trim() : '';
    const sortBy = req.query.sort === 'oldest' ? { createdAt: 1 as const } : { createdAt: -1 as const };

    const filter: Record<string, unknown> = { customerId: req.user!.id };
    if (status && status !== 'ALL') {
      filter.status = status;
    }
    if (search) {
      filter.requestNumber = { $regex: search, $options: 'i' };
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

// Get single request (ownership enforced)
router.get('/requests/:id', async (req, res, next) => {
  try {
    const request = await CollectionRequest.findOne({
      _id: req.params.id,
      customerId: req.user!.id,
    }).lean();

    if (!request) {
      res.status(404).json({ success: false, message: 'Collection request not found.' });
      return;
    }

    const payment = await Payment.findOne({ requestId: request._id })
      .sort({ createdAt: -1 })
      .lean();

    res.json({ success: true, data: request, payment });
  } catch (err) {
    next(err);
  }
});

// Cancel request (only when REQUESTED, APPROVED, or SCHEDULED)
router.patch('/requests/:id/cancel', async (req, res, next) => {
  try {
    const request = await CollectionRequest.findOne({
      _id: req.params.id,
      customerId: req.user!.id,
    });

    if (!request) {
      res.status(404).json({ success: false, message: 'Collection request not found.' });
      return;
    }

    const cancellable = ['REQUESTED', 'APPROVED', 'SCHEDULED'];
    if (!cancellable.includes(request.status)) {
      res.status(400).json({
        success: false,
        message: `Cannot cancel a request with status ${request.status}.`,
      });
      return;
    }

    request.status = 'CANCELLED';
    request.cancellationReason =
      typeof req.body?.reason === 'string' && req.body.reason.trim()
        ? req.body.reason.trim()
        : 'Cancelled by customer.';
    request.statusHistory.push({
      status: 'CANCELLED',
      note: request.cancellationReason,
      updatedBy: new mongoose.Types.ObjectId(req.user!.id),
      timestamp: new Date(),
    });
    await request.save();

    await notifyAdmins(
      'Request Cancelled',
      `Customer ${req.user!.name} cancelled request ${request.requestNumber}.`,
      'REQUEST_CANCELLED',
      '/admin/requests'
    );

    res.json({
      success: true,
      message: 'Collection request cancelled.',
      data: request,
    });
  } catch (err) {
    next(err);
  }
});

// Customer payment history
router.get('/payments', async (req, res, next) => {
  try {
    const payments = await Payment.find({ customerId: req.user!.id })
      .sort({ createdAt: -1 })
      .lean();
    res.json({ success: true, data: payments });
  } catch (err) {
    next(err);
  }
});

export default router;
