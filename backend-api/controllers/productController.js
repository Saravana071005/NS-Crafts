import mongoose from 'mongoose';
import Product from '../models/Product.js';
import Category from '../models/Category.js';
import Review from '../models/Review.js';
import { AppError } from '../middleware/errorHandler.js';
import {
  deleteCloudinaryImages,
  uploadBufferToCloudinary,
} from '../config/cloudinary.js';

function parseBoolean(val, fallback = false) {
  if (typeof val === 'boolean') return val;
  if (typeof val === 'string') {
    if (val.toLowerCase() === 'true') return true;
    if (val.toLowerCase() === 'false') return false;
  }
  return fallback;
}

async function resolveCategoryId(categoryInput) {
  if (!categoryInput) {
    throw new AppError('Product category is required.', 400);
  }
  if (mongoose.Types.ObjectId.isValid(categoryInput)) {
    const byId = await Category.findById(categoryInput);
    if (byId) return byId._id;
  }
  const bySlugOrName = await Category.findOne({
    $or: [
      { slug: String(categoryInput).toLowerCase().trim() },
      { name: new RegExp(`^${String(categoryInput).trim()}$`, 'i') },
    ],
  });
  if (!bySlugOrName) {
    throw new AppError('Selected category does not exist.', 400);
  }
  return bySlugOrName._id;
}

export async function listPublicProducts(req, res, next) {
  try {
    const { search, category, availability, sort, latest, featured, limit } = req.query;

    const filter = { isAvailable: true };

    if (search && String(search).trim()) {
      const regex = new RegExp(String(search).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ name: regex }, { description: regex }, { productId: regex }];
    }

    if (category && category !== 'all') {
      if (mongoose.Types.ObjectId.isValid(category)) {
        filter.category = category;
      } else {
        const catDoc = await Category.findOne({
          $or: [
            { slug: String(category).toLowerCase() },
            { name: new RegExp(`^${String(category)}$`, 'i') },
          ],
        });
        if (catDoc) {
          filter.category = catDoc._id;
        } else {
          return res.json({ products: [], total: 0 });
        }
      }
    }

    if (availability === 'in_stock') {
      filter.stock = { $gt: 0 };
    } else if (availability === 'out_of_stock') {
      filter.stock = 0;
    } else if (availability === 'new_arrivals') {
      filter.isNewArrival = true;
    }

    if (featured === 'true') {
      filter.isFeatured = true;
    }

    let sortObj = { createdAt: -1 };
    if (sort === 'price_asc') sortObj = { price: 1, createdAt: -1 };
    else if (sort === 'price_desc') sortObj = { price: -1, createdAt: -1 };
    else if (sort === 'latest' || latest === 'true') sortObj = { createdAt: -1 };

    let query = Product.find(filter).populate('category', 'name slug').sort(sortObj);

    const parsedLimit = Number(limit);
    if (parsedLimit > 0 && parsedLimit <= 50) {
      query = query.limit(parsedLimit);
    }

    const products = await query.lean();
    res.json({ products, total: products.length });
  } catch (error) {
    next(error);
  }
}

export async function getPublicProductDetails(req, res, next) {
  try {
    const { id } = req.params;
    const filter = mongoose.Types.ObjectId.isValid(id)
      ? { _id: id }
      : { productId: String(id).toUpperCase().trim() };

    const product = await Product.findOne(filter).populate('category', 'name slug').lean();
    if (!product || !product.isAvailable) {
      throw new AppError('Product not found.', 404);
    }

    const reviews = await Review.find({ product: product._id }).sort({ createdAt: -1 }).lean();
    res.json({ product, reviews });
  } catch (error) {
    next(error);
  }
}

export async function listPublicCategories(req, res, next) {
  try {
    const categories = await Category.find({ isActive: true }).sort({ name: 1 }).lean();
    res.json({ categories });
  } catch (error) {
    next(error);
  }
}

/* ==================== ADMIN PRODUCT MANAGEMENT ==================== */

export async function adminListProducts(req, res, next) {
  try {
    const { search, category, status } = req.query;
    const filter = {};

    if (search && String(search).trim()) {
      const regex = new RegExp(String(search).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ name: regex }, { productId: regex }, { description: regex }];
    }

    if (category && category !== 'all' && mongoose.Types.ObjectId.isValid(category)) {
      filter.category = category;
    }

    if (status === 'active') {
      filter.isAvailable = true;
      filter.stock = { $gt: 0 };
    } else if (status === 'out_of_stock') {
      filter.stock = 0;
    } else if (status === 'unavailable') {
      filter.isAvailable = false;
    }

    const products = await Product.find(filter)
      .populate('category', 'name slug')
      .sort({ createdAt: -1 })
      .lean();

    res.json({ products });
  } catch (error) {
    next(error);
  }
}

export async function adminGetProduct(req, res, next) {
  try {
    const product = await Product.findById(req.params.id).populate('category', 'name slug').lean();
    if (!product) {
      throw new AppError('Product not found.', 404);
    }
    res.json({ product });
  } catch (error) {
    next(error);
  }
}

export async function adminCreateProduct(req, res, next) {
  const uploadedPublicIds = [];
  try {
    const {
      productId,
      name,
      description,
      price,
      category,
      stock,
      isAvailable,
      isFeatured,
      isNewArrival,
      material,
      dimensions,
      careInstructions,
    } = req.body;

    if (!productId || !name || !description || price === undefined || stock === undefined) {
      throw new AppError(
        'Product ID, name, description, price, category, and stock are required.',
        400
      );
    }

    const parsedPrice = Number(price);
    const parsedStock = Math.floor(Number(stock));
    if (!Number.isFinite(parsedPrice) || parsedPrice < 0) {
      throw new AppError('Product price must be a valid non-negative number.', 400);
    }
    if (!Number.isFinite(parsedStock) || parsedStock < 0) {
      throw new AppError('Available stock must be a valid non-negative integer.', 400);
    }

    const normalizedProductId = String(productId).trim().toUpperCase();
    const existing = await Product.findOne({ productId: normalizedProductId });
    if (existing) {
      throw new AppError(`Product ID "${normalizedProductId}" already exists.`, 409);
    }

    const categoryId = await resolveCategoryId(category);

    const files = req.files || [];
    if (!files.length) {
      throw new AppError('Please upload at least one product image.', 400);
    }

    const uploader = req.app.locals.cloudinaryUploader || uploadBufferToCloudinary;
    const uploadResults = await Promise.all(
      files.map((file) => uploader(file.buffer, { originalname: file.originalname }))
    );

    const images = [];
    for (const result of uploadResults) {
      images.push(result.url);
      if (result.publicId) {
        uploadedPublicIds.push(result.publicId);
      }
    }

    const product = await Product.create({
      productId: normalizedProductId,
      name: String(name).trim(),
      description: String(description).trim(),
      price: Number(price),
      category: categoryId,
      stock: Math.max(0, Number(stock)),
      images,
      cloudinaryPublicIds: uploadedPublicIds,
      isAvailable: parseBoolean(isAvailable, true),
      isFeatured: parseBoolean(isFeatured, false),
      isNewArrival: parseBoolean(isNewArrival, true),
      ...(material ? { material: String(material).trim() } : {}),
      ...(dimensions ? { dimensions: String(dimensions).trim() } : {}),
      ...(careInstructions ? { careInstructions: String(careInstructions).trim() } : {}),
    });

    const populated = await Product.findById(product._id).populate('category', 'name slug').lean();
    res.status(201).json({
      message: 'Product created and uploaded to Cloudinary successfully.',
      product: populated,
    });
  } catch (error) {
    if (uploadedPublicIds.length > 0) {
      const destroyer = req.app.locals.cloudinaryDestroyer || deleteCloudinaryImages;
      await destroyer(uploadedPublicIds).catch(() => {});
    }
    next(error);
  }
}

export async function adminUpdateProduct(req, res, next) {
  const newlyUploadedPublicIds = [];
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      throw new AppError('Product not found.', 404);
    }

    const {
      productId,
      name,
      description,
      price,
      category,
      stock,
      isAvailable,
      isFeatured,
      isNewArrival,
      material,
      dimensions,
      careInstructions,
      retainedImages,
    } = req.body;

    if (productId && String(productId).trim().toUpperCase() !== product.productId) {
      const normalized = String(productId).trim().toUpperCase();
      const conflict = await Product.findOne({ productId: normalized, _id: { $ne: product._id } });
      if (conflict) {
        throw new AppError(`Product ID "${normalized}" is already in use.`, 409);
      }
      product.productId = normalized;
    }

    if (name !== undefined) product.name = String(name).trim();
    if (description !== undefined) product.description = String(description).trim();
    if (price !== undefined) product.price = Number(price);
    if (stock !== undefined) product.stock = Math.max(0, Number(stock));
    if (category !== undefined) product.category = await resolveCategoryId(category);
    if (isAvailable !== undefined) product.isAvailable = parseBoolean(isAvailable, product.isAvailable);
    if (isFeatured !== undefined) product.isFeatured = parseBoolean(isFeatured, product.isFeatured);
    if (isNewArrival !== undefined) product.isNewArrival = parseBoolean(isNewArrival, product.isNewArrival);
    if (material !== undefined) product.material = String(material).trim();
    if (dimensions !== undefined) product.dimensions = String(dimensions).trim();
    if (careInstructions !== undefined) product.careInstructions = String(careInstructions).trim();

    // Handle retained & newly uploaded images
    let keptUrls = product.images;
    let keptPublicIds = product.cloudinaryPublicIds;

    if (retainedImages !== undefined) {
      const parsedRetained =
        typeof retainedImages === 'string' ? JSON.parse(retainedImages) : retainedImages;
      if (Array.isArray(parsedRetained)) {
        const nextUrls = [];
        const nextIds = [];
        const removedIds = [];

        product.images.forEach((url, idx) => {
          const pubId = product.cloudinaryPublicIds[idx];
          if (parsedRetained.includes(url)) {
            nextUrls.push(url);
            if (pubId) nextIds.push(pubId);
          } else if (pubId) {
            removedIds.push(pubId);
          }
        });

        keptUrls = nextUrls;
        keptPublicIds = nextIds;

        if (removedIds.length > 0) {
          const destroyer = req.app.locals.cloudinaryDestroyer || deleteCloudinaryImages;
          await destroyer(removedIds).catch(() => {});
        }
      }
    }

    const files = req.files || [];
    if (files.length > 0) {
      const uploader = req.app.locals.cloudinaryUploader || uploadBufferToCloudinary;
      const uploadResults = await Promise.all(
        files.map((file) => uploader(file.buffer, { originalname: file.originalname }))
      );
      for (const result of uploadResults) {
        keptUrls.push(result.url);
        if (result.publicId) {
          keptPublicIds.push(result.publicId);
          newlyUploadedPublicIds.push(result.publicId);
        }
      }
    }

    if (keptUrls.length === 0) {
      throw new AppError('Product must retain or upload at least one image.', 400);
    }

    product.images = keptUrls;
    product.cloudinaryPublicIds = keptPublicIds;

    await product.save();
    const populated = await Product.findById(product._id).populate('category', 'name slug').lean();

    res.json({
      message: 'Product updated successfully.',
      product: populated,
    });
  } catch (error) {
    if (newlyUploadedPublicIds.length > 0) {
      const destroyer = req.app.locals.cloudinaryDestroyer || deleteCloudinaryImages;
      await destroyer(newlyUploadedPublicIds).catch(() => {});
    }
    next(error);
  }
}

export async function adminDeleteProduct(req, res, next) {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      throw new AppError('Product not found.', 404);
    }

    const publicIds = [...(product.cloudinaryPublicIds || [])];
    await Product.deleteOne({ _id: product._id });

    if (publicIds.length > 0) {
      const destroyer = req.app.locals.cloudinaryDestroyer || deleteCloudinaryImages;
      await destroyer(publicIds).catch(() => {});
    }

    res.json({ message: 'Product and its Cloudinary images deleted successfully.' });
  } catch (error) {
    next(error);
  }
}
