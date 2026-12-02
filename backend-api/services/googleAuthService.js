import { OAuth2Client } from 'google-auth-library';
import { AppError } from '../middleware/errorHandler.js';

let cachedClient = null;
let cachedClientId = null;

function getGoogleClient() {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  if (!clientId || clientId.startsWith('your_')) {
    throw new AppError(
      'Google OAuth is not configured on the server. Set GOOGLE_CLIENT_ID in backend-api/.env.',
      503
    );
  }

  if (!cachedClient || cachedClientId !== clientId) {
    cachedClient = new OAuth2Client(clientId);
    cachedClientId = clientId;
  }
  return { client: cachedClient, clientId };
}

/**
 * Cryptographically verify a Google ID token issued to the frontend GIS client.
 */
export async function verifyGoogleIdToken(idToken) {
  if (!idToken || typeof idToken !== 'string') {
    throw new AppError('Google ID token is required.', 400);
  }

  const { client, clientId } = getGoogleClient();
  const ticket = await client.verifyIdToken({
    idToken,
    audience: clientId,
  });

  const payload = ticket.getPayload();
  if (!payload || !payload.sub || !payload.email) {
    throw new AppError('Invalid Google account payload.', 401);
  }

  if (!payload.email_verified) {
    throw new AppError('Please verify your Google email address before signing in.', 401);
  }

  return {
    googleId: payload.sub,
    email: payload.email.toLowerCase(),
    fullName: payload.name || payload.email.split('@')[0],
    profileImage: payload.picture || '',
  };
}
