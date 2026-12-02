import Cart from '../models/Cart.js';
import Product from '../models/Product.js';
import { AppError } from '../middleware/errorHandler.js';
import { calculateOrderTotals, getEffectiveSettings } from '../services/settingsService.js';

async function formatCartResponse(userId) {
  const cart = await Cart.findOne({ user: userId }).populate({
    path: 'items.product',
    select: 'productId name price images stock isAvailable category',
    populate: { path: 'category', select: 'name slug' },
  });

  const validItems = [];
  let changed = false;

  if (cart) {
    for (const item of cart.items) {
      if (!item.product || !item.product.isAvailable || item.product.stock <= 0) {
        changed = true;
        continue;
      }
      const clampedQty = Math.min(item.quantity, item.product.stock);
      if (clampedQty !== item.quantity) {
        changed = true;
      }
      validItems.push({
        product: item.product,
        quantity: clampedQty,
        lineTotal: item.product.price * clampedQty,
      });
    }

    if (changed) {
      cart.items = validItems.map((i) => ({ product: i.product._id, quantity: i.quantity }));
      await cart.save();
    }
  }

  const subtotal = validItems.reduce((sum, item) => sum + item.lineTotal, 0);
  const settings = await getEffectiveSettings();
  const totals = calculateOrderTotals(subtotal, settings);
  const itemCount = validItems.reduce((sum, item) => sum + item.quantity, 0);

  return {
    items: validItems,
    itemCount,
    ...totals,
    freeDeliveryThreshold: settings.freeDeliveryThreshold,
  };
}

export async function getCart(req, res, next) {
  try {
    const cartData = await formatCartResponse(req.user._id);
    res.json(cartData);
  } catch (error) {
    next(error);
  }
}

export async function addToCart(req, res, next) {
  try {
    const { productId, quantity = 1 } = req.body;
    const qty = Math.floor(Number(quantity));

    if (!productId || !Number.isFinite(qty) || qty < 1) {
      throw new AppError('Valid product and quantity (>= 1) are required.', 400);
    }

    const product = await Product.findById(productId);
    if (!product || !product.isAvailable) {
      throw new AppError('This product is currently unavailable.', 404);
    }
    if (product.stock < 1) {
      throw new AppError('This product is currently out of stock.', 409);
    }

    let cart = await Cart.findOne({ user: req.user._id });
    if (!cart) {
      cart = new Cart({ user: req.user._id, items: [] });
    }

    const existing = cart.items.find((item) => item.product.equals(product._id));
    const desiredQty = (existing ? existing.quantity : 0) + qty;

    if (desiredQty > product.stock) {
      throw new AppError(
        `Only ${product.stock} unit(s) of "${product.name}" available in stock.`,
        409
      );
    }

    if (existing) {
      existing.quantity = desiredQty;
    } else {
      cart.items.push({ product: product._id, quantity: desiredQty });
    }

    await cart.save();
    const cartData = await formatCartResponse(req.user._id);
    res.json({ message: 'Added to cart.', ...cartData });
  } catch (error) {
    next(error);
  }
}

export async function updateCartItem(req, res, next) {
  try {
    const { productId } = req.params;
    const qty = Math.floor(Number(req.body.quantity));

    if (!Number.isFinite(qty)) {
      throw new AppError('Valid quantity is required.', 400);
    }

    let cart = await Cart.findOne({ user: req.user._id });
    if (!cart) {
      cart = new Cart({ user: req.user._id, items: [] });
    }

    if (qty <= 0) {
      cart.items = cart.items.filter((item) => !item.product.equals(productId));
      await cart.save();
      const cartData = await formatCartResponse(req.user._id);
      return res.json({ message: 'Item removed from cart.', ...cartData });
    }

    const product = await Product.findById(productId);
    if (!product || !product.isAvailable) {
      throw new AppError('Product unavailable.', 404);
    }
    if (qty > product.stock) {
      throw new AppError(
        `Requested quantity exceeds available stock (${product.stock} left).`,
        409
      );
    }

    const existing = cart.items.find((item) => item.product.equals(product._id));
    if (existing) {
      existing.quantity = qty;
    } else {
      cart.items.push({ product: product._id, quantity: qty });
    }

    await cart.save();
    const cartData = await formatCartResponse(req.user._id);
    res.json({ message: 'Cart updated.', ...cartData });
  } catch (error) {
    next(error);
  }
}

export async function removeCartItem(req, res, next) {
  try {
    const { productId } = req.params;
    const cart = await Cart.findOne({ user: req.user._id });
    if (cart) {
      cart.items = cart.items.filter((item) => !item.product.equals(productId));
      await cart.save();
    }
    const cartData = await formatCartResponse(req.user._id);
    res.json({ message: 'Item removed.', ...cartData });
  } catch (error) {
    next(error);
  }
}

export async function mergeGuestCart(req, res, next) {
  try {
    const guestItems = Array.isArray(req.body.items) ? req.body.items : [];
    let cart = await Cart.findOne({ user: req.user._id });
    if (!cart) {
      cart = new Cart({ user: req.user._id, items: [] });
    }

    for (const guestItem of guestItems) {
      if (!guestItem?.productId) continue;
      const product = await Product.findById(guestItem.productId);
      if (!product || !product.isAvailable || product.stock < 1) continue;

      const qty = Math.max(1, Math.floor(Number(guestItem.quantity) || 1));
      const existing = cart.items.find((i) => i.product.equals(product._id));
      const mergedQty = Math.min((existing ? existing.quantity : 0) + qty, product.stock);

      if (existing) {
        existing.quantity = mergedQty;
      } else {
        cart.items.push({ product: product._id, quantity: mergedQty });
      }
    }

    await cart.save();
    const cartData = await formatCartResponse(req.user._id);
    res.json(cartData);
  } catch (error) {
    next(error);
  }
}

export async function clearCart(req, res, next) {
  try {
    await Cart.findOneAndUpdate({ user: req.user._id }, { $set: { items: [] } });
    const cartData = await formatCartResponse(req.user._id);
    res.json(cartData);
  } catch (error) {
    next(error);
  }
}
