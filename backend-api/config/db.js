import mongoose from 'mongoose';

/**
 * Connect to MongoDB Atlas (or configured MongoDB URI).
 * Validates that MONGODB_URI is configured and not left as an unedited placeholder.
 */
export async function connectDatabase(uriOverride) {
  const mongoUri = uriOverride || process.env.MONGODB_URI;

  if (!mongoUri || mongoUri.includes('<username>') || mongoUri.includes('<cluster-url>')) {
    throw new Error(
      'MONGODB_URI is not configured. Please set a valid MongoDB Atlas connection string in backend-api/.env.'
    );
  }

  mongoose.set('strictQuery', true);
  await mongoose.connect(mongoUri, {
    serverSelectionTimeoutMS: 10000,
  });

  console.log(`MongoDB connected: ${mongoose.connection.host}`);
  return mongoose.connection;
}
