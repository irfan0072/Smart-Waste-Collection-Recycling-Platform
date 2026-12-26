import { connectDB } from './config/db.js';
import { env } from './config/env.js';
import { createApp } from './app.js';

async function bootstrap() {
  try {
    await connectDB();
    const app = createApp();
    app.listen(env.port, () => {
      console.log(`🌱 EcoLoop Backend running at http://localhost:${env.port}`);
    });
  } catch (err) {
    console.error('Failed to start EcoLoop backend:', err);
    process.exit(1);
  }
}

bootstrap();
