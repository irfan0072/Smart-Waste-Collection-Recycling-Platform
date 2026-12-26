import { Router } from 'express';
import { z } from 'zod';
import mongoose from 'mongoose';
import { CollectionRequest } from '../models/Request.js';
import { RecyclingCenter } from '../models/RecyclingCenter.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { calculateFinalFee } from '../utils/pricing.js';
import { createNotification, notifyAdmins } from '../utils/notifications.js';

const router = Router();

router.use(requireAuth, requireRole('operator'));

// Operator overview stats & charts
router.get('/overview', async (req, res, next) => {
  try {
    const operatorId = new mongoose.Types.ObjectId(req.user!.id);

    const [statsAgg, categoryAgg, monthlyAgg] = await Promise.all([
      CollectionRequest.aggregate([
        { $match: { assignedOperatorId: operatorId } },
        {
          $group: {
            _id: null,
            totalAssigned: { $sum: 1 },
            newAssigned: {
              $sum: { $cond: [{ $eq: ['$status', 'APPROVED'] }, 1, 0] },
            },
            scheduledPickups: {
              $sum: { $cond: [{ $eq: ['$status', 'SCHEDULED'] }, 1, 0] },
            },
            collectedRequests: {
              $sum: {
                $cond: [
                  { $in: ['$status', ['COLLECTED', 'AWAITING_PAYMENT', 'PAID']] },
                  1,
                  0,
                ],
              },
            },
            completedRequests: {
              $sum: { $cond: [{ $eq: ['$status', 'COMPLETED'] }, 1, 0] },
            },
            totalCollectedKg: { $sum: '$totalActualWeightKg' },
            totalRecycledKg: { $sum: '$totalRecyclableWeightKg' },
          },
        },
      ]),
      CollectionRequest.aggregate([
        { $match: { assignedOperatorId: operatorId } },
        { $unwind: '$items' },
        {
          $group: {
            _id: '$items.categoryName',
            weightKg: { $sum: { $ifNull: ['$items.actualWeightKg', '$items.estimatedWeightKg'] } },
          },
        },
        { $sort: { weightKg: -1 } },
      ]),
      CollectionRequest.aggregate([
        { $match: { assignedOperatorId: operatorId } },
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
    ]);

    const summary = statsAgg[0] || {
      totalAssigned: 0,
      newAssigned: 0,
      scheduledPickups: 0,
      collectedRequests: 0,
      completedRequests: 0,
      totalCollectedKg: 0,
      totalRecycledKg: 0,
    };

    res.json({
      success: true,
      data: {
        summary: {
          ...summary,
          totalCollectedKg: Math.round(summary.totalCollectedKg * 100) / 100,
          totalRecycledKg: Math.round(summary.totalRecycledKg * 100) / 100,
        },
        categoryDistribution: categoryAgg.map((c) => ({
          name: c._id,
          value: Math.round(c.weightKg * 10) / 10,
        })),
        monthlyActivity: monthlyAgg.map((m) => ({
          period: `${m._id.year}-${String(m._id.month).padStart(2, '0')}`,
          collectedKg: Math.round(m.collectedKg * 10) / 10,
          recycledKg: Math.round(m.recycledKg * 10) / 10,
          requests: m.requests,
        })),
      },
    });
  } catch (err) {
    next(err);
  }
});

// List assigned requests (search, filter, sort, pagination)
router.get('/requests', async (req, res, next) => {
  try {
    const page = Math.max(Number(req.query.page) || 1, 1);
    const limit = Math.min(Math.max(Number(req.query.limit) || 10, 1), 50);
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    const status = typeof req.query.status === 'string' ? req.query.status.trim() : '';

    const filter: Record<string, unknown> = { assignedOperatorId: req.user!.id };
    if (status && status !== 'ALL') {
      filter.status = status;
    }
    if (search) {
      filter.$or = [
        { requestNumber: { $regex: search, $options: 'i' } },
        { customerName: { $regex: search, $options: 'i' } },
        { areaName: { $regex: search, $options: 'i' } },
      ];
    }

    const [items, total] = await Promise.all([
      CollectionRequest.find(filter)
        .sort({ createdAt: -1 })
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

// Get single assigned request (strict ownership check)
router.get('/requests/:id', async (req, res, next) => {
  try {
    const request = await CollectionRequest.findOne({
      _id: req.params.id,
      assignedOperatorId: req.user!.id,
    }).lean();

    if (!request) {
      res.status(404).json({
        success: false,
        message: 'Assigned collection request not found.',
      });
      return;
    }

    res.json({ success: true, data: request });
  } catch (err) {
    next(err);
  }
});

// Confirm pickup schedule → status SCHEDULED
const scheduleSchema = z.object({
  confirmedPickupDate: z.string().min(1, 'Confirmed pickup date is required'),
  confirmedTimeSlot: z.string().trim().min(1, 'Pickup time slot is required'),
});

router.patch('/requests/:id/schedule', validateBody(scheduleSchema), async (req, res, next) => {
  try {
    const request = await CollectionRequest.findOne({
      _id: req.params.id,
      assignedOperatorId: req.user!.id,
    });

    if (!request) {
      res.status(404).json({ success: false, message: 'Assigned request not found.' });
      return;
    }

    if (!['APPROVED', 'SCHEDULED'].includes(request.status)) {
      res.status(400).json({
        success: false,
        message: `Cannot schedule pickup when status is ${request.status}.`,
      });
      return;
    }

    request.confirmedPickupDate = new Date(req.body.confirmedPickupDate);
    request.confirmedTimeSlot = req.body.confirmedTimeSlot;
    request.status = 'SCHEDULED';
    request.statusHistory.push({
      status: 'SCHEDULED',
      note: `Pickup confirmed for ${request.confirmedPickupDate.toDateString()} (${request.confirmedTimeSlot}).`,
      updatedBy: new mongoose.Types.ObjectId(req.user!.id),
      timestamp: new Date(),
    });
    await request.save();

    await createNotification({
      userId: request.customerId,
      title: 'Pickup Scheduled',
      message: `Your pickup ${request.requestNumber} is scheduled for ${request.confirmedPickupDate.toDateString()} (${request.confirmedTimeSlot}).`,
      type: 'PICKUP_SCHEDULED',
      link: `/dashboard/requests/${request._id}`,
    });

    res.json({
      success: true,
      message: 'Pickup schedule confirmed.',
      data: request,
    });
  } catch (err) {
    next(err);
  }
});

// Record actual collected weight → computes final fee on backend → AWAITING_PAYMENT
const collectSchema = z.object({
  items: z
    .array(
      z.object({
        itemId: z.string().min(1),
        actualWeightKg: z.coerce.number().min(0, 'Actual weight cannot be negative').max(10000),
      })
    )
    .min(1),
  collectionProofImage: z.string().max(2000).optional().default(''),
  collectionNotes: z.string().max(500).optional().default(''),
});

router.patch('/requests/:id/collect', validateBody(collectSchema), async (req, res, next) => {
  try {
    const request = await CollectionRequest.findOne({
      _id: req.params.id,
      assignedOperatorId: req.user!.id,
    });

    if (!request) {
      res.status(404).json({ success: false, message: 'Assigned request not found.' });
      return;
    }

    if (!['SCHEDULED', 'COLLECTED', 'AWAITING_PAYMENT'].includes(request.status)) {
      res.status(400).json({
        success: false,
        message: `Cannot record collection when status is ${request.status}. Schedule pickup first.`,
      });
      return;
    }

    const weightMap = new Map<string, number>(
      req.body.items.map((x: { itemId: string; actualWeightKg: number }) => [
        x.itemId,
        Number(x.actualWeightKg),
      ])
    );

    let hasAnyPositive = false;
    for (const item of request.items) {
      const id = String((item as unknown as { _id: mongoose.Types.ObjectId })._id);
      if (weightMap.has(id)) {
        const w = weightMap.get(id)!;
        item.actualWeightKg = w;
        if (w > 0) hasAnyPositive = true;
      }
    }

    if (!hasAnyPositive) {
      res.status(400).json({
        success: false,
        message: 'At least one waste category must have an actual weight greater than 0 kg.',
      });
      return;
    }

    // Backend-authoritative final fee calculation using saved unit prices
    const { finalFee, totalActualWeightKg } = calculateFinalFee(request.items);
    request.finalFee = finalFee;
    request.totalActualWeightKg = totalActualWeightKg;
    if (req.body.collectionProofImage) {
      request.collectionProofImage = req.body.collectionProofImage;
    }
    if (req.body.collectionNotes !== undefined) {
      request.collectionNotes = req.body.collectionNotes;
    }
    request.collectedAt = new Date();
    request.status = 'AWAITING_PAYMENT';
    request.statusHistory.push(
      {
        status: 'COLLECTED',
        note: `Collected ${totalActualWeightKg} kg actual waste.`,
        updatedBy: new mongoose.Types.ObjectId(req.user!.id),
        timestamp: new Date(),
      },
      {
        status: 'AWAITING_PAYMENT',
        note: `Final collection fee calculated: $${finalFee.toFixed(2)}.`,
        updatedBy: new mongoose.Types.ObjectId(req.user!.id),
        timestamp: new Date(),
      }
    );
    await request.save();

    await createNotification({
      userId: request.customerId,
      title: 'Waste Collected — Payment Ready',
      message: `Your request ${request.requestNumber} was collected (${totalActualWeightKg} kg). Final fee: $${finalFee.toFixed(2)}. Please complete payment.`,
      type: 'AWAITING_PAYMENT',
      link: `/dashboard/requests/${request._id}`,
    });

    res.json({
      success: true,
      message: 'Collection recorded and final fee calculated.',
      data: request,
    });
  } catch (err) {
    next(err);
  }
});

// List paid & completed requests ready for recycling processing
router.get('/recycling', async (req, res, next) => {
  try {
    const requests = await CollectionRequest.find({
      assignedOperatorId: req.user!.id,
      status: { $in: ['PAID', 'COMPLETED'] },
    })
      .sort({ updatedAt: -1 })
      .lean();

    res.json({ success: true, data: requests });
  } catch (err) {
    next(err);
  }
});

// Record waste sorting & recycling per item (validates recyclable + nonRecyclable === actual)
const recycleSchema = z.object({
  items: z
    .array(
      z.object({
        itemId: z.string().min(1),
        recyclableWeightKg: z.coerce.number().min(0),
        nonRecyclableWeightKg: z.coerce.number().min(0),
        recyclingCenterId: z.string().optional().default(''),
        processingNotes: z.string().max(500).optional().default(''),
      })
    )
    .min(1),
});

router.patch('/requests/:id/recycle', validateBody(recycleSchema), async (req, res, next) => {
  try {
    const request = await CollectionRequest.findOne({
      _id: req.params.id,
      assignedOperatorId: req.user!.id,
    });

    if (!request) {
      res.status(404).json({ success: false, message: 'Assigned request not found.' });
      return;
    }

    if (request.paymentStatus !== 'PAID') {
      res.status(400).json({
        success: false,
        message: 'Recycling records can only be updated after payment is verified.',
      });
      return;
    }

    const centers = await RecyclingCenter.find({ isActive: true }).lean();
    const centerMap = new Map(centers.map((c) => [String(c._id), c]));

    for (const payload of req.body.items as Array<{
      itemId: string;
      recyclableWeightKg: number;
      nonRecyclableWeightKg: number;
      recyclingCenterId?: string;
      processingNotes?: string;
    }>) {
      const target = request.items.find(
        (item) => String((item as unknown as { _id: mongoose.Types.ObjectId })._id) === payload.itemId
      );
      if (!target) continue;

      const actual = Number(target.actualWeightKg || 0);
      const sum = Number(payload.recyclableWeightKg) + Number(payload.nonRecyclableWeightKg);
      if (Math.abs(sum - actual) > 0.01) {
        res.status(400).json({
          success: false,
          message: `For ${target.categoryName}, Recyclable (${payload.recyclableWeightKg} kg) + Non-recyclable (${payload.nonRecyclableWeightKg} kg) must equal Actual collected weight (${actual} kg).`,
        });
        return;
      }

      target.recyclableWeightKg = payload.recyclableWeightKg;
      target.nonRecyclableWeightKg = payload.nonRecyclableWeightKg;
      target.processingNotes = payload.processingNotes || '';
      if (payload.recyclingCenterId && centerMap.has(payload.recyclingCenterId)) {
        const center = centerMap.get(payload.recyclingCenterId)!;
        target.recyclingCenterId = center._id as mongoose.Types.ObjectId;
        target.recyclingCenterName = center.name;
      }
      target.processingStatus = 'PROCESSED';
      target.processedAt = new Date();
    }

    request.totalRecyclableWeightKg =
      Math.round(
        request.items.reduce((acc, i) => acc + Number(i.recyclableWeightKg || 0), 0) * 100
      ) / 100;
    request.totalNonRecyclableWeightKg =
      Math.round(
        request.items.reduce((acc, i) => acc + Number(i.nonRecyclableWeightKg || 0), 0) * 100
      ) / 100;

    await request.save();

    res.json({
      success: true,
      message: 'Recycling records saved successfully.',
      data: request,
    });
  } catch (err) {
    next(err);
  }
});

// Mark request COMPLETED (only when all items are PROCESSED)
router.patch('/requests/:id/complete', async (req, res, next) => {
  try {
    const request = await CollectionRequest.findOne({
      _id: req.params.id,
      assignedOperatorId: req.user!.id,
    });

    if (!request) {
      res.status(404).json({ success: false, message: 'Assigned request not found.' });
      return;
    }

    if (request.paymentStatus !== 'PAID') {
      res.status(400).json({
        success: false,
        message: 'Cannot complete a request before payment is verified.',
      });
      return;
    }

    const allProcessed = request.items.every((item) => item.processingStatus === 'PROCESSED');
    if (!allProcessed) {
      res.status(400).json({
        success: false,
        message: 'All waste categories must be processed before marking the request completed.',
      });
      return;
    }

    request.status = 'COMPLETED';
    request.completedAt = new Date();
    request.statusHistory.push({
      status: 'COMPLETED',
      note: `Recycling completed: ${request.totalRecyclableWeightKg} kg recycled, ${request.totalNonRecyclableWeightKg} kg non-recyclable.`,
      updatedBy: new mongoose.Types.ObjectId(req.user!.id),
      timestamp: new Date(),
    });
    await request.save();

    await Promise.all([
      createNotification({
        userId: request.customerId,
        title: 'Collection & Recycling Completed',
        message: `Your request ${request.requestNumber} is complete! ${request.totalRecyclableWeightKg} kg was recycled.`,
        type: 'RECYCLING_COMPLETED',
        link: `/dashboard/requests/${request._id}`,
      }),
      notifyAdmins(
        'Collection Completed',
        `Operator ${req.user!.name} completed recycling for ${request.requestNumber}.`,
        'RECYCLING_COMPLETED',
        '/admin/requests'
      ),
    ]);

    res.json({
      success: true,
      message: 'Request marked as COMPLETED.',
      data: request,
    });
  } catch (err) {
    next(err);
  }
});

export default router;
