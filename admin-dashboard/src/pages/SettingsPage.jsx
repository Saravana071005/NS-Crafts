import React, { useEffect, useState } from 'react';
import { QrCode, Save, UploadCloud } from 'lucide-react';
import toast from 'react-hot-toast';
import adminApi, { extractErrorMessage, resolveAssetUrl } from '../services/adminApi';

export default function SettingsPage() {
  const [payeeName, setPayeeName] = useState('');
  const [upiId, setUpiId] = useState('');
  const [deliveryCharge, setDeliveryCharge] = useState('60');
  const [freeDeliveryThreshold, setFreeDeliveryThreshold] = useState('999');
  const [qrImageUrl, setQrImageUrl] = useState('');
  const [qrFile, setQrFile] = useState(null);
  const [qrPreview, setQrPreview] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    adminApi
      .get('/admin/settings')
      .then(({ data }) => {
        const s = data.settings;
        setPayeeName(s.payeeName || '');
        setUpiId(s.upiId || '');
        setDeliveryCharge(String(s.deliveryCharge ?? 60));
        setFreeDeliveryThreshold(String(s.freeDeliveryThreshold ?? 999));
        setQrImageUrl(s.qrImageUrl || '');
      })
      .catch(() => {});
  }, []);

  const handleQrFileSelect = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setQrFile(file);
    setQrPreview(URL.createObjectURL(file));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const formData = new FormData();
      formData.append('payeeName', payeeName.trim());
      formData.append('upiId', upiId.trim());
      formData.append('deliveryCharge', deliveryCharge);
      formData.append('freeDeliveryThreshold', freeDeliveryThreshold);
      if (qrFile) {
        formData.append('qrImage', qrFile);
      }

      const { data } = await adminApi.put('/admin/settings', formData);
      setQrImageUrl(data.settings.qrImageUrl);
      setQrFile(null);
      setQrPreview('');
      toast.success('Store & UPI payment settings updated!');
    } catch (error) {
      toast.error(extractErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  const displayQr = qrPreview || resolveAssetUrl(qrImageUrl);

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="font-serif text-4xl font-bold text-cocoa">UPI & Store Settings</h1>
        <p className="text-sm text-cocoa/70">
          Configure the manual UPI QR code, UPI ID, payee name, and delivery fee shown on the customer Payment screen.
        </p>
      </div>

      <form
        onSubmit={handleSave}
        className="rounded-3xl bg-white border border-beige p-6 sm:p-8 shadow-soft space-y-6"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div>
            <label className="block text-xs font-semibold text-cocoa mb-1">UPI Payee Name</label>
            <input
              type="text"
              value={payeeName}
              onChange={(e) => setPayeeName(e.target.value)}
              placeholder="e.g., Saravana Kumar"
              className="w-full px-4 py-2.5 rounded-xl bg-cream/60 border border-beige text-sm focus:outline-none focus:border-rose"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-cocoa mb-1">UPI ID</label>
            <input
              type="text"
              value={upiId}
              onChange={(e) => setUpiId(e.target.value)}
              placeholder="e.g., name@okbank"
              className="w-full px-4 py-2.5 rounded-xl bg-cream/60 border border-beige text-sm font-mono focus:outline-none focus:border-rose"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div>
            <label className="block text-xs font-semibold text-cocoa mb-1">
              Standard Delivery Charge (₹)
            </label>
            <input
              type="number"
              min="0"
              value={deliveryCharge}
              onChange={(e) => setDeliveryCharge(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl bg-cream/60 border border-beige text-sm focus:outline-none focus:border-rose"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-cocoa mb-1">
              Free Delivery Threshold (₹)
            </label>
            <input
              type="number"
              min="0"
              value={freeDeliveryThreshold}
              onChange={(e) => setFreeDeliveryThreshold(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl bg-cream/60 border border-beige text-sm focus:outline-none focus:border-rose"
            />
          </div>
        </div>

        <div className="space-y-3 pt-2 border-t border-beige/60">
          <label className="block text-xs font-semibold text-cocoa flex items-center gap-1.5">
            <QrCode className="w-4 h-4 text-rose" />
            <span>Active Payment QR Code (Displayed Only on Customer Payment Page)</span>
          </label>

          <div className="flex flex-col sm:flex-row items-center gap-5">
            {displayQr && (
              <img
                src={displayQr}
                alt="Configured UPI QR"
                className="w-36 h-36 rounded-2xl object-contain border border-beige bg-cream p-2"
              />
            )}
            <label className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-cream border border-beige text-xs font-semibold cursor-pointer hover:border-rose">
              <UploadCloud className="w-4 h-4 text-rose" />
              <span>Upload New QR Image (Optional — via Cloudinary)</span>
              <input
                type="file"
                accept="image/*"
                onChange={handleQrFileSelect}
                className="hidden"
              />
            </label>
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 px-7 py-3 rounded-full bg-rose text-white text-sm font-semibold shadow-rose hover:bg-[#dc6c87] disabled:opacity-50"
        >
          <Save className="w-4 h-4" />
          <span>{saving ? 'Saving Settings...' : 'Save Settings'}</span>
        </button>
      </form>
    </div>
  );
}
