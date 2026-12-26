import { Router } from 'express';
import multer from 'multer';
import { v2 as cloudinary } from 'cloudinary';
import { env } from '../config/env.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const MAX_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_SIZE_BYTES },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_TYPES.includes(file.mimetype)) {
      cb(new Error('Only JPG, PNG, WebP, and GIF images are allowed.'));
      return;
    }
    cb(null, true);
  },
});

if (env.cloudinaryCloudName && env.cloudinaryApiKey && env.cloudinaryApiSecret) {
  cloudinary.config({
    cloud_name: env.cloudinaryCloudName,
    api_key: env.cloudinaryApiKey,
    api_secret: env.cloudinaryApiSecret,
  });
}

router.post('/', requireAuth, upload.single('image'), async (req, res, next) => {
  try {
    if (!req.file) {
      res.status(400).json({ success: false, message: 'No image file provided.' });
      return;
    }

    const folder = typeof req.body.folder === 'string' ? req.body.folder : 'ecoloop';

    if (env.cloudinaryCloudName && env.cloudinaryApiKey && env.cloudinaryApiSecret) {
      const result = await new Promise<{ secure_url: string; public_id: string }>(
        (resolve, reject) => {
          const stream = cloudinary.uploader.upload_stream(
            { folder, resource_type: 'image' },
            (error, uploadResult) => {
              if (error || !uploadResult) {
                reject(error || new Error('Cloudinary upload failed'));
                return;
              }
              resolve({
                secure_url: uploadResult.secure_url,
                public_id: uploadResult.public_id,
              });
            }
          );
          stream.end(req.file!.buffer);
        }
      );

      res.json({
        success: true,
        url: result.secure_url,
        publicId: result.public_id,
      });
      return;
    }

    // Safe local dev fallback when Cloudinary keys aren't configured yet
    const base64 = req.file.buffer.toString('base64');
    const dataUrl = `data:${req.file.mimetype};base64,${base64}`;
    res.json({
      success: true,
      url: dataUrl,
      provider: 'inline-dev-fallback',
    });
  } catch (err) {
    next(err);
  }
});

export default router;
