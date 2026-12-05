import bcrypt from 'bcryptjs';
import Admin from '../models/Admin.js';

let inFlightBootstrap = null;

/**
 * Safely initialize the first administrator account from environment variables
 * (`ADMIN_EMAIL` / `ADMIN_PASSWORD`, with `ADMIN_SEED_*` fallback) ONLY if no
 * administrator exists yet in MongoDB.
 *
 * - Never stores plaintext passwords (hashes with bcryptjs, cost 12).
 * - Never creates duplicate administrator accounts.
 * - Never modifies existing admin, customer, or product documents.
 */
export async function ensureInitialAdminExists() {
  if (inFlightBootstrap) {
    return inFlightBootstrap;
  }

  inFlightBootstrap = (async () => {
    const email = (process.env.ADMIN_EMAIL || process.env.ADMIN_SEED_EMAIL || '')
      .toLowerCase()
      .trim();
    const password = process.env.ADMIN_PASSWORD || process.env.ADMIN_SEED_PASSWORD || '';
    const name = (process.env.ADMIN_NAME || process.env.ADMIN_SEED_NAME || 'NS Craft Admin').trim();

    if (!email || !password) {
      return { initialized: false, reason: 'missing_env' };
    }

    const existingAdmin = await Admin.exists({});
    if (existingAdmin) {
      return { initialized: false, reason: 'already_exists' };
    }

    const passwordHash = await bcrypt.hash(password, 12);

    try {
      const result = await Admin.findOneAndUpdate(
        { email },
        {
          $setOnInsert: {
            name,
            email,
            passwordHash,
            role: 'super_admin',
            isActive: true,
          },
        },
        { upsert: true, new: true }
      );
      return { initialized: true, adminId: result._id, email: result.email };
    } catch (error) {
      if (error?.code === 11000) {
        return { initialized: false, reason: 'already_exists' };
      }
      throw error;
    }
  })().finally(() => {
    inFlightBootstrap = null;
  });

  return inFlightBootstrap;
}
