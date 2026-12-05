import 'dotenv/config';
import app from './app.js';
import { connectDatabase } from './config/db.js';
import { configureCloudinary } from './config/cloudinary.js';
import { ensureInitialAdminExists } from './services/adminBootstrapService.js';

const PORT = process.env.PORT || 5000;

async function startLocalServer() {
  try {
    await connectDatabase();
    await ensureInitialAdminExists();
    const cloudinaryReady = configureCloudinary();
    if (!cloudinaryReady) {
      console.warn(
        'Cloudinary credentials not configured yet. Product image uploads will require CLOUDINARY_* in backend-api/.env.'
      );
    }

    app.listen(PORT, () => {
      console.log(`NS Craft Blooms Backend API running on http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error('Failed to start server:', error.message);
    process.exit(1);
  }
}

// Vercel invokes the default-exported Express app directly as a serverless handler
if (process.env.VERCEL !== '1') {
  startLocalServer();
}

export default app;
