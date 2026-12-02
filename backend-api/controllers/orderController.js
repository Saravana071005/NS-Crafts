import Order from '../models/Order.js';
import Payment from '../models/Payment.js';
import Cart from '../models/Cart.js';
import Product from '../models/Product.js';
import User from '../models/User.js';
import { AppError } from '../middleware/errorHandler.js';
import { calculateOrderTotals, getEffectiveSettings } from '../services/settingsService.js';

function validateShippingAddress(addr) {
  if (!addr || typeof addr !== 'object') {
    throw new AppError('Shipping address is required.', 400);
  }
  const required = ['fullName', 'phone', 'addressLine1', 'city', 'state', 'pincode'];
  for (const field of required) {
    if (!addr[field] || !String(addr[field]).trim()) {
      throw new AppError(`Shipping address field "${field}" is required.`, 400);
    }
  }
  return {
    fullName: String(addr.fullName).trim(),
    phone: String(addr.phone).trim(),
    addressLine1: String(addr.addressLine1).trim(),
    addressLine2: String(addr.addressLine2 || '').trim(),
    city: String(addr.city).trim(),
    state: String(addr.state).trim(),
    pincode: String(addr.pincode).trim(),
    landmark: String(addr.landmark || '').trim(),
  };
}

export async function createOrder(req, res, next) {
  const decrementedItems = [];
  try {
    const { mode = 'cart', items: requestedItems, shippingAddress, saveAddressToProfile } = req.body;
    const cleanAddress = validateShippingAddress(shippingAddress);

    let lineSpecs = [];
    if (mode === 'buy_now') {
      if (!Array.isArray(requestedItems) || requestedItems.length === 0) {
        throw new AppError('Buy Now requires at least one product.', 400);
      }
      lineSpecs = requestedItems.map((i) => ({
        productId: i.productId,
        quantity: Math.floor(Number(i.quantity) || 0),
      }));
    } else {
      const cart = await Cart.findOne({ user: req.user._id });
      if (!cart || cart.items.length === 0) {
        throw new AppError('Your shopping cart is empty.', 400);
      }
      lineSpecs = cart.items.map((i) => ({
        productId: i.product.toString(),
        quantity: i.quantity,
      }));
    }

    const orderItems = [];
    for (const spec of lineSpecs) {
      if (!spec.productId || spec.quantity < 1) {
        throw new AppError('Invalid item quantity in order.', 400);
      }

      // Atomic stock decrement with availability check
      const updatedProduct = await Product.findOneAndUpdate(
        {
          _id: spec.productId,
          isAvailable: true,
          stock: { $gte: spec.quantity },
        },
        { $inc: { stock: -spec.quantity } },
        { new: true }
      );

      if (!updatedProduct) {
        const existingProduct = await Product.findById(spec.productId).lean();
        if (!existingProduct || !existingProduct.isAvailable) {
          throw new AppError('One of the selected products is no longer available.', 409);
        }
        throw new AppError(
          `Insufficient stock for "${existingProduct.name}". Available: ${existingProduct.stock}.`,
          409
        );
      }

      decrementedItems.push({ productId: updatedProduct._id, quantity: spec.quantity });
      orderItems.push({
        product: updatedProduct._id,
        productId: updatedProduct.productId,
        name: updatedProduct.name,
        image: updatedProduct.images[0] || '',
        price: updatedProduct.price,
        quantity: spec.quantity,
        lineTotal: updatedProduct.price * spec.quantity,
      });
    }

    const subtotal = orderItems.reduce((sum, item) => sum + item.lineTotal, 0);
    const settings = await getEffectiveSettings();
    const totals = calculateOrderTotals(subtotal, settings);

    const order = await Order.create({
      user: req.user._id,
      customerSnapshot: {
        customerId: req.user.customerId,
        fullName: req.user.fullName,
        email: req.user.email || '',
        mobile: req.user.mobile || '',
      },
      shippingAddress: cleanAddress,
      items: orderItems,
      subtotal: totals.subtotal,
      deliveryCharges: totals.deliveryCharges,
      totalAmount: totals.totalAmount,
      orderStatus: 'Pending',
      paymentStatus: 'Pending Payment',
      statusHistory: [
        {
          status: 'Pending',
          note: 'Order created. Awaiting manual UPI payment.',
          updatedBy: req.user.customerId,
        },
      ],
    });

    const payment = await Payment.create({
      order: order._id,
      user: req.user._id,
      amount: totals.totalAmount,
      method: 'MANUAL_UPI',
      upiIdUsed: settings.upiId,
      payeeNameUsed: settings.payeeName,
      status: 'Pending Payment',
    });

    order.payment = payment._id;
    await order.save();

    if (mode !== 'buy_now') {
      await Cart.findOneAndUpdate({ user: req.user._id }, { $set: { items: [] } });
    }

    if (saveAddressToProfile) {
      await User.findByIdAndUpdate(req.user._id, { $set: { shippingAddress: cleanAddress } });
    }

    const populated = await Order.findById(order._id).populate('payment').lean();
    res.status(201).json({
      message: 'Order placed! Complete your manual UPI payment to continue.',
      order: populated,
    });
  } catch (error) {
    // Rollback any decremented inventory if an error occurred mid-checkout
    if (decrementedItems.length > 0) {
      await Promise.all(
        decrementedItems.map((d) =>
          Product.findByIdAndUpdate(d.productId, { $inc: { stock: d.quantity } })
        )
      ).catch(() => {});
    }
    next(error);
  }
}

export async function getMyOrders(req, res, next) {
  try {
    const orders = await Order.find({ user: req.user._id })
      .populate('payment')
      .sort({ createdAt: -1 })
      .lean();
    res.json({ orders });
  } catch (error) {
    next(error);
  }
}

export async function getMyOrderById(req, res, next) {
  try {
    const order = await Order.findOne({ _id: req.params.id, user: req.user._id })
      .populate('payment')
      .lean();
    if (!order) {
      throw new AppError('Order not found.', 404);
    }
    res.json({ order });
  } catch (error) {
    next(error);
  }
}

/* ==================== ADMIN ORDER MANAGEMENT ==================== */

export async function adminListOrders(req, res, next) {
  try {
    const { orderStatus, paymentStatus, search } = req.query;
    const filter = {};

    if (orderStatus && orderStatus !== 'all') {
      filter.orderStatus = orderStatus;
    }
    if (paymentStatus && paymentStatus !== 'all') {
      filter.paymentStatus = paymentStatus;
    }
    if (search && String(search).trim()) {
      const regex = new RegExp(String(search).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [
        { orderNumber: regex },
        { 'customerSnapshot.fullName': regex },
        { 'customerSnapshot.email': regex },
        { 'customerSnapshot.mobile': regex },
        { 'shippingAddress.phone': regex },
      ];
    }

    const orders = await Order.find(filter)
      .populate('payment')
      .populate('user', 'customerId fullName email mobile')
      .sort({ createdAt: -1 })
      .lean();

    res.json({ orders });
  } catch (error) {
    next(error);
  }
}

export async function adminGetOrderById(req, res, next) {
  try {
    const order = await Order.findById(req.params.id)
      .populate('payment')
      .populate('user', 'customerId fullName email mobile')
      .lean();
    if (!order) {
      throw new AppError('Order not found.', 404);
    }
    res.json({ order });
  } catch (error) {
    next(error);
  }
}

export async function adminUpdateOrderStatus(req, res, next) {
  try {
    const { orderStatus, note } = req.body;
    const allowed = ['Pending', 'Confirmed', 'Processing', 'Shipped', 'Delivered', 'Cancelled'];
    if (!allowed.includes(orderStatus)) {
      throw new AppError('Invalid order status value.', 400);
    }

    const order = await Order.findById(req.params.id);
    if (!order) {
      throw new AppError('Order not found.', 404);
    }

    const previousStatus = order.orderStatus;

    // Restore stock when transitioning into Cancelled from a non-cancelled status
    if (orderStatus === 'Cancelled' && previousStatus !== 'Cancelled') {
      await Promise.all(
        order.items.map((item) =>
          Product.findByIdAndUpdate(item.product, { $inc: { stock: item.quantity } })
        )
      );
    }

    order.orderStatus = orderStatus;
    order.statusHistory.push({
      status: orderStatus,
      note: note ? String(note).trim() : `Order status updated to ${orderStatus}.`,
      updatedBy: req.admin.email,
    });

    await order.save();
    const updated = await Order.findById(order._id)
      .populate('payment')
      .populate('user', 'customerId fullName email mobile')
      .lean();

    res.json({
      message: `Order status updated to ${orderStatus}.`,
      order: updated,
    });
  } catch (error) {
    next(error);
  }
}
