import { Router } from 'express';
import { Category } from '../models/Category.js';
import { Area } from '../models/Area.js';
import { RecyclingCenter } from '../models/RecyclingCenter.js';
import { CollectionRequest } from '../models/Request.js';
import { User } from '../models/User.js';

const router = Router();

router.get('/categories', async (_req, res, next) => {
  try {
    const categories = await Category.find({ isActive: true }).sort({ name: 1 }).lean();
    res.json({ success: true, data: categories });
  } catch (err) {
    next(err);
  }
});

router.get('/categories/:id', async (req, res, next) => {
  try {
    const category = await Category.findOne({ _id: req.params.id, isActive: true }).lean();
    if (!category) {
      res.status(404).json({ success: false, message: 'Category not found.' });
      return;
    }
    res.json({ success: true, data: category });
  } catch (err) {
    next(err);
  }
});

router.get('/areas', async (_req, res, next) => {
  try {
    const areas = await Area.find({ isActive: true }).sort({ city: 1, name: 1 }).lean();
    res.json({ success: true, data: areas });
  } catch (err) {
    next(err);
  }
});

router.get('/recycling-centers', async (_req, res, next) => {
  try {
    const centers = await RecyclingCenter.find({ isActive: true }).sort({ name: 1 }).lean();
    res.json({ success: true, data: centers });
  } catch (err) {
    next(err);
  }
});

router.get('/stats', async (_req, res, next) => {
  try {
    const [customers, operators, activeCategories, activeAreas, requestAgg] = await Promise.all([
      User.countDocuments({ role: 'customer', isActive: true }),
      User.countDocuments({ role: 'operator', isActive: true }),
      Category.countDocuments({ isActive: true }),
      Area.countDocuments({ isActive: true }),
      CollectionRequest.aggregate([
        {
          $group: {
            _id: null,
            totalRequests: { $sum: 1 },
            completedRequests: {
              $sum: { $cond: [{ $eq: ['$status', 'COMPLETED'] }, 1, 0] },
            },
            totalCollectedKg: { $sum: '$totalActualWeightKg' },
            totalRecycledKg: { $sum: '$totalRecyclableWeightKg' },
          },
        },
      ]),
    ]);

    const agg = requestAgg[0] || {
      totalRequests: 0,
      completedRequests: 0,
      totalCollectedKg: 0,
      totalRecycledKg: 0,
    };

    res.json({
      success: true,
      data: {
        customers,
        operators,
        activeCategories,
        activeAreas,
        totalRequests: agg.totalRequests,
        completedRequests: agg.completedRequests,
        totalCollectedKg: Math.round(agg.totalCollectedKg * 10) / 10,
        totalRecycledKg: Math.round(agg.totalRecycledKg * 10) / 10,
      },
    });
  } catch (err) {
    next(err);
  }
});

export default router;
