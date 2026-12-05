import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';

import defaultApp, { createApp } from '../app.js';
import Admin from '../models/Admin.js';
import Category from '../models/Category.js';
import { ensureInitialAdminExists } from '../services/adminBootstrapService.js';

let mongoServer;
let app;
let adminToken;
let customerToken;
let categoryId;
let createdProductMongoId;
let createdOrderId;
const issuedOtps = new Map();
const deletedCloudinaryIds = [];

before(async () => {
  process.env.NODE_ENV = 'test';
  delete process.env.ADMIN_EMAIL;
  delete process.env.ADMIN_PASSWORD;
  delete process.env.ADMIN_SEED_EMAIL;
  delete process.env.ADMIN_SEED_PASSWORD;
  process.env.CUSTOMER_JWT_SECRET = 'test_customer_jwt_secret_value';
  process.env.ADMIN_JWT_SECRET = 'test_admin_jwt_secret_value';
  process.env.PAYMENT_PAYEE_NAME = 'Saravana Kumar';
  process.env.PAYMENT_UPI_ID = 'saravanakumar0701h-3@okhdfcbank';
  process.env.PAYMENT_QR_IMAGE_URL = '/api/payments/qr-image';
  process.env.DELIVERY_CHARGE = '60';
  process.env.FREE_DELIVERY_THRESHOLD = '999';

  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());

  app = createApp();

  // Inject deterministic test doubles for external HTTP providers (Cloudinary, SMS, Google)
  app.locals.otpDispatcher = async (mobile, code) => {
    issuedOtps.set(mobile, code);
  };
  app.locals.googleTokenVerifier = async (idToken) => {
    if (idToken !== 'valid-google-token') {
      throw new Error('Invalid token');
    }
    return {
      googleId: 'google-sub-12345',
      email: 'bloomlover@example.com',
      fullName: 'Ananya Bloom',
      profileImage: 'https://example.com/avatar.jpg',
    };
  };
  let uploadSeq = 0;
  app.locals.cloudinaryUploader = async () => {
    uploadSeq += 1;
    return {
      url: `https://res.cloudinary.com/demo/image/upload/v1/ns-craft-blooms/test-${uploadSeq}.jpg`,
      publicId: `ns-craft-blooms/test-${uploadSeq}`,
    };
  };
  app.locals.cloudinaryDestroyer = async (publicIds) => {
    deletedCloudinaryIds.push(...publicIds);
    return [];
  };

  const passwordHash = await bcrypt.hash('StrongAdminPass123!', 10);
  await Admin.create({
    name: 'Test Admin',
    email: 'admin@nscraftblooms.com',
    passwordHash,
    role: 'super_admin',
  });

  const cat = await Category.create({
    name: 'Crochet Keychains',
    slug: 'crochet-keychains',
    description: 'Handmade crochet keychains',
  });
  categoryId = cat._id.toString();
});

after(async () => {
  await mongoose.disconnect();
  if (mongoServer) {
    await mongoServer.stop();
  }
});

describe('NS Craft Blooms E-Commerce Backend End-to-End Flow', () => {
  it('1. Admin logs in and customers cannot access admin routes', async () => {
    const res = await request(app).post('/api/admin/auth/login').send({
      email: 'admin@nscraftblooms.com',
      password: 'StrongAdminPass123!',
    });

    assert.equal(res.status, 200);
    assert.ok(res.body.token);
    assert.equal(res.body.admin.role, 'super_admin');
    adminToken = res.body.token;
  });

  it('2. Admin creates a product with Cloudinary upload & verifies unique productId', async () => {
    const res = await request(app)
      .post('/api/admin/products')
      .set('Authorization', `Bearer ${adminToken}`)
      .field('productId', 'NSCB-JELLY-01')
      .field('name', 'Bloom Jellyfish Keychain')
      .field('description', 'Handmade pastel crochet jellyfish keychain with flower crown.')
      .field('price', '349')
      .field('category', categoryId)
      .field('stock', '5')
      .field('isAvailable', 'true')
      .field('isFeatured', 'true')
      .field('isNewArrival', 'true')
      .attach('images', Buffer.from('fake-jpeg-bytes'), {
        filename: 'jellyfish.jpg',
        contentType: 'image/jpeg',
      });

    assert.equal(res.status, 201);
    assert.equal(res.body.product.productId, 'NSCB-JELLY-01');
    assert.equal(res.body.product.images.length, 1);
    assert.match(res.body.product.images[0], /res\.cloudinary\.com/);
    createdProductMongoId = res.body.product._id;

    // Duplicate productId returns 409
    const dupRes = await request(app)
      .post('/api/admin/products')
      .set('Authorization', `Bearer ${adminToken}`)
      .field('productId', 'NSCB-JELLY-01')
      .field('name', 'Duplicate')
      .field('description', 'Duplicate')
      .field('price', '100')
      .field('category', categoryId)
      .field('stock', '1')
      .attach('images', Buffer.from('fake-jpeg-bytes'), {
        filename: 'dup.jpg',
        contentType: 'image/jpeg',
      });
    assert.equal(dupRes.status, 409);
  });

  it('3. Product appears dynamically in public Customer API with search/filter', async () => {
    const listRes = await request(app).get('/api/products?search=Jellyfish&sort=latest');
    assert.equal(listRes.status, 200);
    assert.equal(listRes.body.products.length, 1);
    assert.equal(listRes.body.products[0].name, 'Bloom Jellyfish Keychain');
  });

  it('4. Customer authenticates via mobile OTP and Google linking, and is blocked from admin routes', async () => {
    const sendRes = await request(app).post('/api/auth/otp/send').send({
      mobile: '9876543210',
      fullName: 'Priya Crafts',
    });
    assert.equal(sendRes.status, 200);
    const code = issuedOtps.get('+919876543210');
    assert.ok(code);

    // Wrong OTP fails
    const badVerify = await request(app).post('/api/auth/otp/verify').send({
      mobile: '9876543210',
      otp: '000000',
    });
    assert.equal(badVerify.status, 401);

    // Correct OTP logs in
    const verifyRes = await request(app).post('/api/auth/otp/verify').send({
      mobile: '9876543210',
      otp: code,
    });
    assert.equal(verifyRes.status, 200);
    assert.ok(verifyRes.body.token);
    assert.equal(verifyRes.body.user.mobile, '+919876543210');
    customerToken = verifyRes.body.token;

    // Customer token rejected on admin API (different signing secret & role)
    const forbiddenRes = await request(app)
      .get('/api/admin/dashboard')
      .set('Authorization', `Bearer ${customerToken}`);
    assert.ok([401, 403].includes(forbiddenRes.status));

    // Link Google account safely
    const linkRes = await request(app)
      .post('/api/auth/link-google')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ idToken: 'valid-google-token' });
    assert.equal(linkRes.status, 200);
    assert.deepEqual(linkRes.body.user.authMethods.sort(), ['google', 'otp']);
  });

  it('5. Customer adds to cart respecting stock limits, checks out, and sees Pending Payment', async () => {
    // Attempting to add more than stock (stock=5) fails
    const overStockRes = await request(app)
      .post('/api/cart/items')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ productId: createdProductMongoId, quantity: 6 });
    assert.equal(overStockRes.status, 409);

    // Add 2 units
    const cartRes = await request(app)
      .post('/api/cart/items')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ productId: createdProductMongoId, quantity: 2 });
    assert.equal(cartRes.status, 200);
    assert.equal(cartRes.body.subtotal, 698);
    assert.equal(cartRes.body.deliveryCharges, 60);
    assert.equal(cartRes.body.totalAmount, 758);

    // Checkout order
    const orderRes = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        mode: 'cart',
        saveAddressToProfile: true,
        shippingAddress: {
          fullName: 'Priya Crafts',
          phone: '9876543210',
          addressLine1: '12 Blossom Lane',
          city: 'Chennai',
          state: 'Tamil Nadu',
          pincode: '600001',
        },
      });

    assert.equal(orderRes.status, 201);
    assert.equal(orderRes.body.order.totalAmount, 758);
    assert.equal(orderRes.body.order.orderStatus, 'Pending');
    assert.equal(orderRes.body.order.paymentStatus, 'Pending Payment');
    createdOrderId = orderRes.body.order._id;

    // Product stock atomically decremented from 5 to 3
    const prodAfter = await request(app).get(`/api/products/${createdProductMongoId}`);
    assert.equal(prodAfter.body.product.stock, 3);
  });

  it('6. Customer submits manual UPI payment (stays Payment Submitted, never Paid), Admin verifies & updates order', async () => {
    const configRes = await request(app).get('/api/payments/config');
    assert.equal(configRes.status, 200);
    assert.equal(configRes.body.upiId, 'saravanakumar0701h-3@okhdfcbank');

    const qrRes = await request(app).get('/api/payments/qr-image');
    assert.equal(qrRes.status, 200);

    const submitRes = await request(app)
      .post(`/api/payments/${createdOrderId}/submit`)
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ utrNumber: '432198765432', payerNote: 'Paid via GPay' });

    assert.equal(submitRes.status, 200);
    assert.equal(submitRes.body.order.paymentStatus, 'Payment Submitted');
    assert.equal(submitRes.body.order.orderStatus, 'Pending');

    // Admin verifies payment
    const verifyRes = await request(app)
      .put(`/api/admin/payments/${createdOrderId}/verify`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'Payment Verified', verificationNote: 'Confirmed in bank statement' });
    assert.equal(verifyRes.status, 200);
    assert.equal(verifyRes.body.order.paymentStatus, 'Payment Verified');

    // Admin updates order status independently
    const shipRes = await request(app)
      .put(`/api/admin/orders/${createdOrderId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ orderStatus: 'Confirmed' });
    assert.equal(shipRes.status, 200);
    assert.equal(shipRes.body.order.orderStatus, 'Confirmed');

    // Dashboard metrics match
    const dashRes = await request(app)
      .get('/api/admin/dashboard')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(dashRes.status, 200);
    assert.equal(dashRes.body.stats.totalProducts, 1);
    assert.equal(dashRes.body.stats.totalOrders, 1);
    assert.equal(dashRes.body.stats.totalCustomers, 1);
  });

  it('7. Customer reviews product, updates profile, uses Buy Now, and cancellation restores stock', async () => {
    const profileRes = await request(app)
      .put('/api/auth/me')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ fullName: 'Priya Crochet Lover' });
    assert.equal(profileRes.status, 200);
    assert.equal(profileRes.body.user.fullName, 'Priya Crochet Lover');

    const reviewRes = await request(app)
      .post('/api/reviews')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ productId: createdProductMongoId, rating: 5, comment: 'So soft and cute!' });
    assert.equal(reviewRes.status, 201);
    assert.equal(reviewRes.body.review.isVerifiedPurchase, true);

    const buyNowRes = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        mode: 'buy_now',
        items: [{ productId: createdProductMongoId, quantity: 3 }],
        shippingAddress: {
          fullName: 'Priya Crochet Lover',
          phone: '9876543210',
          addressLine1: '12 Blossom Lane',
          city: 'Chennai',
          state: 'Tamil Nadu',
          pincode: '600001',
        },
      });
    assert.equal(buyNowRes.status, 201);
    assert.equal(buyNowRes.body.order.deliveryCharges, 0); // 3 * 349 = 1047 >= 999 free threshold

    // Stock should now be 0
    const zeroStock = await request(app).get(`/api/products/${createdProductMongoId}`);
    assert.equal(zeroStock.body.product.stock, 0);

    // Admin cancels Buy Now order -> stock restores back to 3
    const cancelRes = await request(app)
      .put(`/api/admin/orders/${buyNowRes.body.order._id}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ orderStatus: 'Cancelled', note: 'Customer requested cancel' });
    assert.equal(cancelRes.status, 200);

    const restoredStock = await request(app).get(`/api/products/${createdProductMongoId}`);
    assert.equal(restoredStock.body.product.stock, 3);
  });

  it('8. Admin deletes product and triggers Cloudinary cleanup', async () => {
    const delRes = await request(app)
      .delete(`/api/admin/products/${createdProductMongoId}`)
      .set('Authorization', `Bearer ${adminToken}`);

    assert.equal(delRes.status, 200);
    assert.ok(deletedCloudinaryIds.includes('ns-craft-blooms/test-1'));
  });

  it('9. Default export app, database health check, and production CORS normalization work cleanly', async () => {
    assert.equal(typeof defaultApp, 'function');

    const healthRes = await request(defaultApp).get('/api/health');
    assert.equal(healthRes.status, 200);
    assert.equal(healthRes.body.status, 'ok');
    assert.equal(healthRes.body.database.connected, true);

    process.env.CUSTOMER_FRONTEND_URL = 'https://ns-craft-store.vercel.app/';
    const corsApp = createApp();

    const allowedRes = await request(corsApp)
      .get('/api/products')
      .set('Origin', 'https://ns-craft-store.vercel.app');
    assert.equal(allowedRes.status, 200);
    assert.equal(
      allowedRes.headers['access-control-allow-origin'],
      'https://ns-craft-store.vercel.app'
    );

    const preflightRes = await request(corsApp)
      .options('/api/products')
      .set('Origin', 'https://ns-craft-store.vercel.app')
      .set('Access-Control-Request-Method', 'POST');
    assert.ok([200, 204].includes(preflightRes.status));

    const blockedRes = await request(corsApp)
      .get('/api/products')
      .set('Origin', 'https://unauthorized.example.com');
    assert.equal(blockedRes.status, 403);

    // Scoped Vercel team/branch aliases for configured project are allowed; other owners stay blocked
    process.env.ADMIN_DASHBOARD_URL = 'https://ns-crafts-admin-dashboard.vercel.app';
    process.env.VERCEL_GIT_REPO_OWNER = 'Saravana071005';
    const aliasCorsApp = createApp();

    const teamAliasRes = await request(aliasCorsApp)
      .options('/api/admin/auth/login')
      .set('Origin', 'https://ns-crafts-admin-dashboard-saravana071005.vercel.app')
      .set('Access-Control-Request-Method', 'POST');
    assert.ok([200, 204].includes(teamAliasRes.status));
    assert.equal(
      teamAliasRes.headers['access-control-allow-origin'],
      'https://ns-crafts-admin-dashboard-saravana071005.vercel.app'
    );

    const gitAliasRes = await request(aliasCorsApp)
      .options('/api/admin/auth/login')
      .set('Origin', 'https://ns-crafts-admin-dashboard-git-main-saravana071005.vercel.app')
      .set('Access-Control-Request-Method', 'POST');
    assert.ok([200, 204].includes(gitAliasRes.status));

    const otherOwnerRes = await request(aliasCorsApp)
      .get('/api/products')
      .set('Origin', 'https://ns-crafts-admin-dashboard-attacker.vercel.app');
    assert.equal(otherOwnerRes.status, 403);
  });

  it('10. Secure ADMIN_EMAIL / ADMIN_PASSWORD bootstrap hashes password, prevents duplicates, and handles invalid/inactive cases', async () => {
    await Admin.deleteMany({});

    try {
      process.env.ADMIN_EMAIL = 'owner@nscraftblooms.com';
      process.env.ADMIN_PASSWORD = 'OwnerSuperSecretPassword123!';

      // Unknown email triggers bootstrap first, then rejects unknown email cleanly
      const unknownRes = await request(app).post('/api/admin/auth/login').send({
        email: 'stranger@nscraftblooms.com',
        password: 'OwnerSuperSecretPassword123!',
      });
      assert.equal(unknownRes.status, 401);
      assert.equal(unknownRes.body.message, 'Invalid administrator credentials.');

      // Verify password stored in MongoDB is bcrypt-hashed (never plaintext) and only 1 admin exists
      const seededAdmin = await Admin.findOne({ email: 'owner@nscraftblooms.com' }).select('+passwordHash');
      assert.ok(seededAdmin);
      assert.notEqual(seededAdmin.passwordHash, 'OwnerSuperSecretPassword123!');
      assert.ok(seededAdmin.passwordHash.startsWith('$2'));
      assert.equal(seededAdmin.isActive, true);
      assert.equal(seededAdmin.role, 'super_admin');

      // Concurrent calls do not create duplicate admin accounts
      await Promise.all([ensureInitialAdminExists(), ensureInitialAdminExists()]);
      assert.equal(await Admin.countDocuments(), 1);

      // Incorrect password fails cleanly
      const badPassRes = await request(app).post('/api/admin/auth/login').send({
        email: 'owner@nscraftblooms.com',
        password: 'WrongPassword!',
      });
      assert.equal(badPassRes.status, 401);
      assert.equal(badPassRes.body.message, 'Invalid administrator credentials.');

      // Correct credentials authenticate, issue JWT + cookie, and unlock Admin Dashboard
      const loginRes = await request(app).post('/api/admin/auth/login').send({
        email: 'OWNER@nscraftblooms.com',
        password: 'OwnerSuperSecretPassword123!',
      });
      assert.equal(loginRes.status, 200);
      assert.ok(loginRes.body.token);
      assert.equal(loginRes.body.admin.email, 'owner@nscraftblooms.com');
      assert.equal(loginRes.body.admin.role, 'super_admin');

      const dashRes = await request(app)
        .get('/api/admin/dashboard')
        .set('Authorization', `Bearer ${loginRes.body.token}`);
      assert.equal(dashRes.status, 200);
      assert.ok(dashRes.body.stats);

      // Updating ADMIN_EMAIL / ADMIN_PASSWORD syncs the single admin without creating duplicates
      process.env.ADMIN_EMAIL = ' "updated-owner@nscraftblooms.com" ';
      process.env.ADMIN_PASSWORD = 'NewRotatedPassword456!';

      const oldPassAfterChangeRes = await request(app).post('/api/admin/auth/login').send({
        email: 'owner@nscraftblooms.com',
        password: 'OwnerSuperSecretPassword123!',
      });
      assert.equal(oldPassAfterChangeRes.status, 401);
      assert.equal(await Admin.countDocuments(), 1);

      const rotatedLoginRes = await request(app).post('/api/admin/auth/login').send({
        email: 'updated-owner@nscraftblooms.com',
        password: 'NewRotatedPassword456!',
      });
      assert.equal(rotatedLoginRes.status, 200);
      assert.equal(rotatedLoginRes.body.admin.email, 'updated-owner@nscraftblooms.com');
      assert.equal(await Admin.countDocuments(), 1);

      // Inactive admin is still rejected even when env credentials match
      await Admin.updateOne({ _id: seededAdmin._id }, { $set: { isActive: false } });
      const inactiveRes = await request(app).post('/api/admin/auth/login').send({
        email: 'updated-owner@nscraftblooms.com',
        password: 'NewRotatedPassword456!',
      });
      assert.equal(inactiveRes.status, 401);
    } finally {
      delete process.env.ADMIN_EMAIL;
      delete process.env.ADMIN_PASSWORD;
    }
  });
});
