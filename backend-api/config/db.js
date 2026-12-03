import mongoose from 'mongoose';

const globalCache = globalThis.__nscbMongooseCache || {
  conn: null,
  promise: null,
};
globalThis.__nscbMongooseCache = globalCache;

/**
 * Connect to MongoDB Atlas using a serverless-safe cached connection promise.
 * Never logs credentials.
 */
export async function connectDatabase(uriOverride) {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  const mongoUri = uriOverride || process.env.MONGODB_URI;

  if (!mongoUri || mongoUri.includes('<username>') || mongoUri.includes('<cluster-url>')) {
    throw new Error(
      'MONGODB_URI is not configured. Please set a valid MongoDB Atlas connection string in environment variables.'
    );
  }

  if (globalCache.conn && mongoose.connection.readyState === 1) {
    return globalCache.conn;
  }

  if (!globalCache.promise) {
    mongoose.set('strictQuery', true);
    globalCache.promise = mongoose
      .connect(mongoUri, {
        serverSelectionTimeoutMS: 10000,
        maxPoolSize: 10,
      })
      .then((mongooseInstance) => mongooseInstance.connection)
      .catch((err) => {
        globalCache.promise = null;
        throw err;
      });
  }

  globalCache.conn = await globalCache.promise;
  return globalCache.conn;
}

export function getDatabaseStatus() {
  const states = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting',
  };
  const readyState = mongoose.connection.readyState;
  return {
    connected: readyState === 1,
    readyState,
    status: states[readyState] || 'unknown',
  };
}
