import { connectDB } from '../dist/config/db.js';

let app;
let pending;

async function initialize() {
  await connectDB();
  const { createApp } = await import('../dist/app.js');
  return createApp();
}

export default async function handler(req, res) {
  if (req.url === '/') req.url = '/health';
  if (!process.env.MONGODB_URI || !process.env.JWT_SECRET || !process.env.BETTER_AUTH_SECRET) {
    return res.status(503).json({ success: false, message: 'Service configuration pending' });
  }
  try {
    app ??= await (pending ??= initialize().finally(() => { pending = undefined; }));
  } catch (error) {
    console.error('API initialization failed', error.name, error.code);
    return res.status(503).json({ success: false, message: 'Database unavailable' });
  }
  return app(req, res);
}
