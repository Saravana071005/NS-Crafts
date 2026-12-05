import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import mongoose from 'mongoose';

import authRoutes from './routes/authRoutes.js';
import productRoutes from './routes/productRoutes.js';
import cartRoutes from './routes/cartRoutes.js';
import orderRoutes from './routes/orderRoutes.js';
import paymentRoutes from './routes/paymentRoutes.js';
import reviewRoutes from './routes/reviewRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { connectDatabase, getDatabaseStatus } from './config/db.js';
import { isCloudinaryConfigured } from './config/cloudinary.js';

function normalizeOrigin(origin) {
  return String(origin || '')
    .trim()
    .replace(/\/+$/, '');
}

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function resolveVercelOwnerSlug() {
  const explicitOwner = (
    process.env.ALLOWED_VERCEL_OWNER ||
    process.env.VERCEL_GIT_REPO_OWNER ||
    ''
  )
    .trim()
    .toLowerCase();
  if (explicitOwner) return explicitOwner;

  // Vercel sets VERCEL_URL like "<project>-<hash>-<teamSlug>.vercel.app"
  const vercelUrl = (process.env.VERCEL_URL || '').trim().toLowerCase();
  const match = vercelUrl.match(/^[a-z0-9-]+-[a-z0-9]+-([a-z0-9-]+)\.vercel\.app$/);
  return match ? match[1] : '';
}

function getAllowedOriginMatchers() {
  const configured = [
    process.env.CUSTOMER_FRONTEND_URL,
    process.env.FRONTEND_URL,
    process.env.ADMIN_DASHBOARD_URL,
    process.env.ADMIN_URL,
    ...(process.env.ALLOWED_ORIGINS ? process.env.ALLOWED_ORIGINS.split(',') : []),
  ]
    .map(normalizeOrigin)
    .filter(Boolean);

  if (process.env.NODE_ENV !== 'production') {
    configured.push('http://localhost:5173', 'http://localhost:5174');
  }

  const exact = new Set(configured);
  const patterns = [];
  const ownerSlug = resolveVercelOwnerSlug();

  if (ownerSlug) {
    const escapedOwner = escapeRegex(ownerSlug);
    for (const url of exact) {
      const m = url.match(/^https:\/\/([a-z0-9-]+)\.vercel\.app$/i);
      if (m) {
        const escapedProject = escapeRegex(m[1].toLowerCase());
        patterns.push(
          new RegExp(`^https://${escapedProject}-${escapedOwner}\\.vercel\\.app$`, 'i'),
          new RegExp(`^https://${escapedProject}-[a-z0-9-]+-${escapedOwner}\\.vercel\\.app$`, 'i')
        );
      }
    }
  }

  return { exact, patterns };
}

function isOriginAllowed(origin) {
  const normalizedIncoming = normalizeOrigin(origin);
  const { exact, patterns } = getAllowedOriginMatchers();
  if (exact.has(normalizedIncoming)) return true;
  return patterns.some((rx) => rx.test(normalizedIncoming));
}

export function createApp() {
  const app = express();

  // Required behind Vercel / reverse proxies so express-rate-limit reads client IP safely
  app.set('trust proxy', 1);

  const corsOptions = {
    origin: (origin, callback) => {
      if (!origin) {
        return callback(null, true);
      }
      if (isOriginAllowed(origin)) {
        return callback(null, true);
      }
      const err = new Error(`Origin ${origin} is not permitted by CORS`);
      err.statusCode = 403;
      return callback(err);
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  };

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    })
  );

  app.use(cors(corsOptions));
  app.options('*', cors(corsOptions));

  app.use(express.json({ limit: '2mb' }));
  app.use(express.urlencoded({ extended: true }));
  app.use(cookieParser());

  if (process.env.NODE_ENV !== 'test') {
    app.use(morgan('dev'));
  }

  const authRateLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: process.env.NODE_ENV === 'test' ? 1000 : 60,
    standardHeaders: true,
    legacyHeaders: false,
    message: { message: 'Too many authentication attempts. Please try again shortly.' },
  });

  app.get('/', (req, res) => {
    res.json({
      status: 'ok',
      service: 'NS Craft Blooms Backend API',
      healthEndpoint: '/api/health',
      timestamp: new Date().toISOString(),
    });
  });

  app.get('/api/health', async (req, res) => {
    let dbError = null;
    try {
      if (mongoose.connection.readyState !== 1) {
        await connectDatabase();
      }
      await mongoose.connection.db.admin().ping();
    } catch (error) {
      dbError = error.message;
    }

    const dbStatus = getDatabaseStatus();
    const healthy = dbStatus.connected && !dbError;

    res.status(healthy ? 200 : 503).json({
      status: healthy ? 'ok' : 'degraded',
      service: 'NS Craft Blooms API',
      database: {
        connected: dbStatus.connected,
        status: dbStatus.status,
        ...(dbError ? { error: dbError } : {}),
      },
      integrations: {
        cloudinaryConfigured: isCloudinaryConfigured(),
        googleOAuthConfigured: Boolean(
          process.env.GOOGLE_CLIENT_ID && !process.env.GOOGLE_CLIENT_ID.startsWith('your_')
        ),
      },
      timestamp: new Date().toISOString(),
    });
  });

  // Ensure MongoDB connection is established on serverless cold starts before DB routes
  app.use('/api', async (req, res, next) => {
    if (req.path === '/health' || req.path === '/payments/qr-image') {
      return next();
    }
    try {
      await connectDatabase();
      return next();
    } catch (error) {
      error.statusCode = 503;
      return next(error);
    }
  });

  app.use('/api/auth', authRateLimiter, authRoutes);
  app.use('/api/products', productRoutes);
  app.use('/api/cart', cartRoutes);
  app.use('/api/orders', orderRoutes);
  app.use('/api/payments', paymentRoutes);
  app.use('/api/reviews', reviewRoutes);
  app.use('/api/admin', adminRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

const app = createApp();
export default app;
