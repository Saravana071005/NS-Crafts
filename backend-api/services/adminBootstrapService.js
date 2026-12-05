import bcrypt from 'bcryptjs';
import Admin from '../models/Admin.js';

let inFlightBootstrap = null;

function normalizeEnvEmail(raw = '') {
  const trimmed = String(raw).trim();
  const unwrapped =
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
      ? trimmed.slice(1, -1).trim()
      : trimmed;
  return unwrapped.toLowerCase();
}

function getEnvAdminCredentials() {
  const rawEmail = process.env.ADMIN_EMAIL || process.env.ADMIN_SEED_EMAIL || '';
  const rawPassword = process.env.ADMIN_PASSWORD || process.env.ADMIN_SEED_PASSWORD || '';
  const rawName = process.env.ADMIN_NAME || process.env.ADMIN_SEED_NAME || 'NS Craft Admin';

  return {
    email: normalizeEnvEmail(rawEmail),
    password: String(rawPassword).replace(/[\r\n]+$/g, ''),
    name: String(rawName).trim() || 'NS Craft Admin',
  };
}

/**
 * Safely initialize or synchronize the administrator account from environment
 * variables (`ADMIN_EMAIL` / `ADMIN_PASSWORD`, with `ADMIN_SEED_*` fallback).
 *
 * - Never stores plaintext passwords (hashes with bcryptjs, cost 12).
 * - Never creates duplicate administrator accounts.
 * - Never modifies existing customer, product, category, or order documents.
 * - If 0 admins exist, inserts the initial super_admin.
 * - If 1 admin exists, keeps its email, password hash, and active status
 *   synchronized with the configured environment credentials.
 */
export async function ensureInitialAdminExists() {
  if (inFlightBootstrap) {
    return inFlightBootstrap;
  }

  inFlightBootstrap = (async () => {
    const { email, password, name } = getEnvAdminCredentials();

    if (!email || !password) {
      console.warn('[AdminBootstrap] Skipping sync: ADMIN_EMAIL or ADMIN_PASSWORD is missing.');
      return { initialized: false, synced: false, reason: 'missing_env' };
    }

    const adminCount = await Admin.countDocuments();

    if (adminCount === 0) {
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
        console.info('[AdminBootstrap] Created initial super_admin account (count=1, active=true).');
        return { initialized: true, synced: false, adminId: result._id, email: result.email };
      } catch (error) {
        if (error?.code === 11000) {
          return { initialized: false, synced: false, reason: 'already_exists' };
        }
        throw error;
      }
    }

    if (adminCount === 1) {
      const existingAdmin = await Admin.findOne({}).select('+passwordHash');
      if (!existingAdmin) {
        return { initialized: false, synced: false, reason: 'already_exists' };
      }

      const emailChanged = existingAdmin.email !== email;
      const passwordMatches = existingAdmin.passwordHash
        ? await bcrypt.compare(password, existingAdmin.passwordHash)
        : false;
      const missingActiveFlag = existingAdmin.isActive === undefined || existingAdmin.isActive === null;

      if (!emailChanged && passwordMatches && !missingActiveFlag) {
        return {
          initialized: false,
          synced: false,
          reason: 'already_in_sync',
          adminId: existingAdmin._id,
          email: existingAdmin.email,
        };
      }

      existingAdmin.email = email;
      if (!passwordMatches) {
        existingAdmin.passwordHash = await bcrypt.hash(password, 12);
      }
      if (missingActiveFlag) {
        existingAdmin.isActive = true;
      }
      if (!existingAdmin.role) {
        existingAdmin.role = 'super_admin';
      }
      if (!existingAdmin.name) {
        existingAdmin.name = name;
      }
      await existingAdmin.save();

      console.info(
        `[AdminBootstrap] Synchronized single admin record (emailUpdated=${emailChanged}, passwordUpdated=${!passwordMatches}, missingActiveDefaulted=${missingActiveFlag}).`
      );
      return {
        initialized: false,
        synced: true,
        reason: 'synced_with_env',
        adminId: existingAdmin._id,
        email: existingAdmin.email,
      };
    }

    const matchingAdmin = await Admin.findOne({ email }).select('+passwordHash');
    if (!matchingAdmin) {
      console.warn(
        `[AdminBootstrap] Found ${adminCount} admin accounts and none match ADMIN_EMAIL; skipping to avoid duplicates.`
      );
      return { initialized: false, synced: false, reason: 'multiple_admins_no_match' };
    }

    const passwordMatches = matchingAdmin.passwordHash
      ? await bcrypt.compare(password, matchingAdmin.passwordHash)
      : false;
    const missingActiveFlag = matchingAdmin.isActive === undefined || matchingAdmin.isActive === null;

    if (passwordMatches && !missingActiveFlag) {
      return {
        initialized: false,
        synced: false,
        reason: 'already_in_sync',
        adminId: matchingAdmin._id,
        email: matchingAdmin.email,
      };
    }

    if (!passwordMatches) {
      matchingAdmin.passwordHash = await bcrypt.hash(password, 12);
    }
    if (missingActiveFlag) {
      matchingAdmin.isActive = true;
    }
    await matchingAdmin.save();

    console.info(
      `[AdminBootstrap] Synchronized matching admin record (adminCount=${adminCount}, passwordUpdated=${!passwordMatches}, missingActiveDefaulted=${missingActiveFlag}).`
    );
    return {
      initialized: false,
      synced: true,
      reason: 'synced_with_env',
      adminId: matchingAdmin._id,
      email: matchingAdmin.email,
    };
  })().finally(() => {
    inFlightBootstrap = null;
  });

  return inFlightBootstrap;
}
