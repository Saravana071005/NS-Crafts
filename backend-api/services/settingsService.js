import StoreSettings from '../models/StoreSettings.js';

/**
 * Return merged store & payment settings (MongoDB StoreSettings + .env fallbacks).
 * Ensures UPI ID and QR code URL are never hardcoded in React components.
 */
export async function getEffectiveSettings() {
  const doc = await StoreSettings.findOne({ key: 'default' }).lean();

  const defaultDelivery = Number(process.env.DELIVERY_CHARGE ?? 60);
  const defaultThreshold = Number(process.env.FREE_DELIVERY_THRESHOLD ?? 999);

  return {
    payeeName: doc?.payeeName || process.env.PAYMENT_PAYEE_NAME || '',
    upiId: doc?.upiId || process.env.PAYMENT_UPI_ID || '',
    qrImageUrl: doc?.qrImageUrl || process.env.PAYMENT_QR_IMAGE_URL || '/api/payments/qr-image',
    deliveryCharge:
      typeof doc?.deliveryCharge === 'number' ? doc.deliveryCharge : defaultDelivery,
    freeDeliveryThreshold:
      typeof doc?.freeDeliveryThreshold === 'number'
        ? doc.freeDeliveryThreshold
        : defaultThreshold,
  };
}

export function calculateOrderTotals(subtotal, settings) {
  const cleanSubtotal = Math.max(0, Number(subtotal) || 0);
  const threshold = Number(settings.freeDeliveryThreshold ?? 999);
  const standardDelivery = Number(settings.deliveryCharge ?? 60);
  const deliveryCharges =
    cleanSubtotal === 0 || (threshold > 0 && cleanSubtotal >= threshold) ? 0 : standardDelivery;

  return {
    subtotal: cleanSubtotal,
    deliveryCharges,
    totalAmount: cleanSubtotal + deliveryCharges,
  };
}
