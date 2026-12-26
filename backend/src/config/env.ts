import dotenv from 'dotenv';

dotenv.config();

export const env = {
  port: Number(process.env.PORT || 5000),
  nodeEnv: process.env.NODE_ENV || 'development',
  isProd: process.env.NODE_ENV === 'production',
  mongodbUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/ecoloop',
  betterAuthSecret:
    process.env.BETTER_AUTH_SECRET || 'ecoloop-dev-better-auth-secret-change-in-production-32bytes',
  betterAuthUrl: process.env.BETTER_AUTH_URL || 'http://localhost:5000',
  jwtSecret:
    process.env.JWT_SECRET || 'ecoloop-dev-jwt-secret-change-in-production-32bytes',
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:3000',
  googleClientId: process.env.GOOGLE_CLIENT_ID || '',
  googleClientSecret: process.env.GOOGLE_CLIENT_SECRET || '',
  stripeSecretKey: process.env.STRIPE_SECRET_KEY || '',
  stripeWebhookSecret: process.env.STRIPE_WEBHOOK_SECRET || '',
  geminiApiKey: process.env.GEMINI_API_KEY || '',
  geminiModel: process.env.GEMINI_MODEL || 'gemini-2.0-flash',
  cloudinaryCloudName: process.env.CLOUDINARY_CLOUD_NAME || '',
  cloudinaryApiKey: process.env.CLOUDINARY_API_KEY || '',
  cloudinaryApiSecret: process.env.CLOUDINARY_API_SECRET || '',
  adminEmail: process.env.ADMIN_EMAIL || 'admin@ecoloop.demo',
  adminPassword: process.env.ADMIN_PASSWORD || 'Admin@12345',
};
