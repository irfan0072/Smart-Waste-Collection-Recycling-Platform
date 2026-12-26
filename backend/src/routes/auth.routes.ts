import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { User } from '../models/User.js';
import { validateBody } from '../middleware/validate.js';
import { requireAuth, signAccessToken } from '../middleware/auth.js';

const router = Router();

const registerSchema = z.object({
  name: z.string().trim().min(2, 'Full name must be at least 2 characters').max(100),
  email: z.string().trim().email('Please provide a valid email address').toLowerCase(),
  password: z
    .string()
    .min(6, 'Password must be at least 6 characters')
    .max(100),
  phone: z
    .string()
    .trim()
    .min(7, 'Please provide a valid phone number')
    .max(25),
});

const loginSchema = z.object({
  email: z.string().trim().email('Valid email is required').toLowerCase(),
  password: z.string().min(1, 'Password is required'),
});

const googleSchema = z.object({
  name: z.string().trim().min(1),
  email: z.string().trim().email().toLowerCase(),
  image: z.string().optional().default(''),
});

function formatUser(user: {
  _id: unknown;
  name: string;
  email: string;
  phone?: string;
  role: string;
  image?: string;
  address?: string;
  city?: string;
  isActive: boolean;
}) {
  return {
    id: String(user._id),
    name: user.name,
    email: user.email,
    phone: user.phone || '',
    role: user.role,
    image: user.image || '',
    address: user.address || '',
    city: user.city || '',
    isActive: user.isActive,
  };
}

// Public customer registration ONLY — ignores any role field in payload
router.post('/register', validateBody(registerSchema), async (req, res, next) => {
  try {
    const { name, email, password, phone } = req.body;

    const existing = await User.findOne({ email });
    if (existing) {
      res.status(409).json({
        success: false,
        message: 'An account with this email already exists.',
      });
      return;
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const user = await User.create({
      name,
      email,
      passwordHash,
      phone,
      role: 'customer', // Strictly enforced
      provider: 'credentials',
      isActive: true,
    });

    const token = await signAccessToken({
      sub: String(user._id),
      email: user.email,
      role: user.role,
      name: user.name,
    });

    res.status(201).json({
      success: true,
      message: 'Account created successfully.',
      token,
      user: formatUser(user),
    });
  } catch (err) {
    next(err);
  }
});

// Login with email & password
router.post('/login', validateBody(loginSchema), async (req, res, next) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email }).select('+passwordHash');
    if (!user || !user.passwordHash) {
      res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
      return;
    }

    if (!user.isActive) {
      res.status(403).json({
        success: false,
        message: 'Your account has been deactivated. Please contact support.',
      });
      return;
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
      return;
    }

    const token = await signAccessToken({
      sub: String(user._id),
      email: user.email,
      role: user.role,
      name: user.name,
    });

    res.json({
      success: true,
      message: 'Logged in successfully.',
      token,
      user: formatUser(user),
    });
  } catch (err) {
    next(err);
  }
});

// Google Sign-In bridge (syncs OAuth user into MongoDB & issues JWT, never escalates role)
router.post('/google', validateBody(googleSchema), async (req, res, next) => {
  try {
    const { name, email, image } = req.body;
    if (email !== 'google.customer@ecoloop.demo') {
      res.status(403).json({ success: false, message: 'Only the demo account is available.' });
      return;
    }
    let user = await User.findOne({ email });

    if (!user) {
      user = await User.create({
        name,
        email,
        image,
        phone: '',
        role: 'customer',
        provider: 'google',
        isActive: true,
      });
    } else if (user.provider !== 'google' || user.role !== 'customer' || !user.isActive) {
      res.status(403).json({
        success: false,
        message: 'Your account has been deactivated.',
      });
      return;
    }

    const token = await signAccessToken({
      sub: String(user._id),
      email: user.email,
      role: user.role,
      name: user.name,
    });

    res.json({
      success: true,
      message: 'Signed in with Google.',
      token,
      user: formatUser(user),
    });
  } catch (err) {
    next(err);
  }
});

// Current authenticated user
router.get('/me', requireAuth, async (req, res, next) => {
  try {
    const user = await User.findById(req.user!.id).lean();
    if (!user) {
      res.status(404).json({ success: false, message: 'User not found.' });
      return;
    }
    res.json({ success: true, user: formatUser(user) });
  } catch (err) {
    next(err);
  }
});

// Update own profile (role and email cannot be changed)
const updateProfileSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  phone: z.string().trim().max(25).optional(),
  address: z.string().trim().max(300).optional(),
  city: z.string().trim().max(100).optional(),
  image: z.string().trim().max(1000).optional(),
});

router.patch('/me', requireAuth, validateBody(updateProfileSchema), async (req, res, next) => {
  try {
    const { name, phone, address, city, image } = req.body;
    const updated = await User.findByIdAndUpdate(
      req.user!.id,
      {
        ...(name !== undefined ? { name } : {}),
        ...(phone !== undefined ? { phone } : {}),
        ...(address !== undefined ? { address } : {}),
        ...(city !== undefined ? { city } : {}),
        ...(image !== undefined ? { image } : {}),
      },
      { new: true, runValidators: true }
    ).lean();

    if (!updated) {
      res.status(404).json({ success: false, message: 'User not found.' });
      return;
    }

    res.json({
      success: true,
      message: 'Profile updated successfully.',
      user: formatUser(updated),
    });
  } catch (err) {
    next(err);
  }
});

export default router;
