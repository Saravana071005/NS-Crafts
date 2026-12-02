import { v2 as cloudinary } from 'cloudinary';

export function isCloudinaryConfigured() {
  return Boolean(
    process.env.CLOUDINARY_CLOUD_NAME &&
      process.env.CLOUDINARY_API_KEY &&
      process.env.CLOUDINARY_API_SECRET &&
      !process.env.CLOUDINARY_CLOUD_NAME.startsWith('your_')
  );
}

export function configureCloudinary() {
  if (!isCloudinaryConfigured()) {
    return false;
  }

  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
    secure: true,
  });
  return true;
}

/**
 * Upload an in-memory image buffer directly to Cloudinary via stream.
 * Never persists raw images inside MongoDB.
 */
export function uploadBufferToCloudinary(fileBuffer, options = {}) {
  if (!configureCloudinary()) {
    const err = new Error(
      'Cloudinary credentials are missing. Configure CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET in backend-api/.env.'
    );
    err.statusCode = 503;
    throw err;
  }

  const folder = options.folder || process.env.CLOUDINARY_FOLDER || 'ns-craft-blooms/products';

  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: 'image',
        transformation: [{ quality: 'auto', fetch_format: 'auto' }],
      },
      (error, result) => {
        if (error) return reject(error);
        return resolve({
          url: result.secure_url,
          publicId: result.public_id,
        });
      }
    );

    stream.end(fileBuffer);
  });
}

/**
 * Delete multiple Cloudinary images by their public IDs.
 */
export async function deleteCloudinaryImages(publicIds = []) {
  const validIds = publicIds.filter(Boolean);
  if (!validIds.length) return [];
  if (!configureCloudinary()) return [];

  return Promise.allSettled(
    validIds.map((publicId) => cloudinary.uploader.destroy(publicId, { invalidate: true }))
  );
}

export default cloudinary;
