import 'dotenv/config';
import { createApp } from './app.js';
import { connectDatabase } from './config/db.js';
import { configureCloudinary } from './config/cloudinary.js';

const PORT = process.env.PORT || 5000;

async function startServer() {
  try {
    await connectDatabase();
    const cloudinaryReady = configureCloudinary();
    if (!cloudinaryReady) {
      console.warn(
        'Cloudinary credentials not configured yet. Product image uploads will require CLOUDINARY_* in backend-api/.env.'
      );
    }

    const app = createApp();
    app.listen(PORT, () => {
      console.log(`NS Craft Blooms Backend API running on http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error('Failed to start server:', error.message);
    process.exit(1);
  }
}

startServer();
