import { useEffect, useState } from 'react';
import { Check, Copy, ExternalLink, Wrench, X } from 'lucide-react';
import type { CustomServiceBookingDetails, StoreSettings } from '../types.ts';
import { buildCustomServiceWhatsAppMessage, buildWhatsAppUrl } from '../utils/whatsapp.ts';

interface CustomServiceModalProps {
  open: boolean;
  initialServiceText?: string;
  settings: StoreSettings;
  categories: string[];
  onClose: () => void;
}

function getTodayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function CustomServiceModal({
  open,
  initialServiceText = '',
  settings,
  categories,
  onClose,
}: CustomServiceModalProps) {
  const todayDate = getTodayIsoDate();
  const [form, setForm] = useState<CustomServiceBookingDetails>({
    serviceNeeded: initialServiceText,
    category: 'Plumbing',
    name: '',
    phone: '',
    address: '',
    preferredDate: todayDate,
    preferredTime: '10:00',
    notes: '',
  });
  const [formError, setFormError] = useState('');
  const [submittedRequest, setSubmittedRequest] = useState<{
    message: string;
    whatsappUrl: string;
  } | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (open) {
      setFormError('');
      setSubmittedRequest(null);
      if (initialServiceText.trim()) {
        setForm((prev) => ({ ...prev, serviceNeeded: initialServiceText.trim() }));
      }
    }
  }, [open, initialServiceText]);

  if (!open) return null;

  const categoryOptions = Array.from(
    new Set([
      ...categories.filter((c) => c !== 'All'),
      'Appliance Repair',
      'Carpentry & Furniture',
      'AC / RO Service',
      'Painting / Other',
    ]),
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (form.serviceNeeded.trim().length < 3) {
      setFormError('Please describe the service you need.');
      return;
    }

    if (form.name.trim().length < 2) {
      setFormError('Please enter your full name.');
      return;
    }

    const phoneDigits = form.phone.replace(/\D/g, '');
    if (phoneDigits.length < 10) {
      setFormError('Please enter a valid 10-digit mobile number.');
      return;
    }

    if (form.address.trim().length < 6) {
      setFormError('Please enter your complete address in Aurangabad.');
      return;
    }

    if (!form.preferredDate) {
      setFormError('Please select a preferred visit date.');
      return;
    }

    if (!form.preferredTime) {
      setFormError('Please select a preferred visit time.');
      return;
    }

    const message = buildCustomServiceWhatsAppMessage(form);
    const whatsappUrl = buildWhatsAppUrl(settings.whatsappNumber, message);

    const anchor = document.createElement('a');
    anchor.href = whatsappUrl;
    anchor.target = '_blank';
    anchor.rel = 'noopener noreferrer';
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);

    setSubmittedRequest({ message, whatsappUrl });
  };

  const handleCopyMessage = async () => {
    if (!submittedRequest) return;
    try {
      await navigator.clipboard.writeText(submittedRequest.message);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="custom-service-modal-title"
    >
      <div
        className="bg-white border border-zinc-200 rounded-2xl max-w-lg w-full max-h-[92vh] flex flex-col overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-zinc-200 flex items-center justify-between gap-3 bg-zinc-50">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#0F766E] text-white flex items-center justify-center shrink-0">
              <Wrench className="w-4 h-4" />
            </div>
            <div>
              <h2
                id="custom-service-modal-title"
                className="font-display text-base font-bold text-zinc-900"
              >
                Book Your Own Service
              </h2>
              <p className="text-xs text-zinc-500">
                Couldn&apos;t find your service? Tell us what you need &amp; send on WhatsApp.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close custom service booking"
            className="p-2 text-zinc-500 hover:text-zinc-900 hover:bg-zinc-200/70 rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="overflow-y-auto p-6">
          {submittedRequest ? (
            <div className="space-y-5">
              <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4">
                <div className="flex items-start gap-3">
                  <Check className="w-5 h-5 text-[#0F766E] shrink-0 mt-0.5" />
                  <div>
                    <h3 className="font-display font-semibold text-zinc-900 text-base">
                      Custom Service Request Ready
                    </h3>
                    <p className="text-sm text-zinc-700 mt-1">
                      If WhatsApp did not open automatically, click below to send your request to{' '}
                      <span className="font-mono font-semibold">{settings.whatsappNumber}</span>.
                    </p>
                  </div>
                </div>
              </div>

              <a
                href={submittedRequest.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 text-sm font-semibold text-white bg-[#0F766E] hover:bg-[#0D5F58] rounded-xl transition-colors"
              >
                <span>Send Request on WhatsApp</span>
                <ExternalLink className="w-4 h-4" />
              </a>

              <div className="border border-zinc-200 rounded-xl bg-zinc-50 p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-zinc-600">Message Preview</span>
                  <button
                    type="button"
                    onClick={handleCopyMessage}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-700 hover:text-zinc-900 cursor-pointer"
                  >
                    {copied ? (
                      <Check className="w-3.5 h-3.5 text-[#0F766E]" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    <span>{copied ? 'Copied' : 'Copy text'}</span>
                  </button>
                </div>
                <pre className="text-xs text-zinc-700 whitespace-pre-wrap font-sans leading-relaxed">
                  {submittedRequest.message}
                </pre>
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setSubmittedRequest(null)}
                  className="flex-1 px-4 py-2.5 text-sm font-medium text-zinc-700 bg-zinc-100 hover:bg-zinc-200 rounded-lg transition-colors cursor-pointer"
                >
                  Edit Details
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="flex-1 px-4 py-2.5 text-sm font-semibold text-white bg-[#18181B] hover:bg-zinc-800 rounded-lg transition-colors cursor-pointer"
                >
                  Done
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {formError && (
                <div className="text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2.5">
                  {formError}
                </div>
              )}

              <div>
                <label
                  htmlFor="custom-svc-needed"
                  className="block text-xs font-medium text-zinc-700 mb-1"
                >
                  Which Service Do You Need? *
                </label>
                <textarea
                  id="custom-svc-needed"
                  rows={2}
                  required
                  value={form.serviceNeeded}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, serviceNeeded: e.target.value }))
                  }
                  placeholder="e.g. AC gas refilling, washing machine repair, geyser fitting, door lock change..."
                  className="w-full px-3.5 py-2.5 text-sm border border-zinc-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#0F766E] focus:border-transparent resize-none"
                />
              </div>

              <div>
                <label
                  htmlFor="custom-svc-cat"
                  className="block text-xs font-medium text-zinc-700 mb-1"
                >
                  Service Category
                </label>
                <select
                  id="custom-svc-cat"
                  value={form.category}
                  onChange={(e) => setForm((prev) => ({ ...prev, category: e.target.value }))}
                  className="w-full px-3.5 py-2.5 text-sm border border-zinc-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#0F766E] focus:border-transparent"
                >
                  {categoryOptions.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="custom-cust-name"
                    className="block text-xs font-medium text-zinc-700 mb-1"
                  >
                    Full Name *
                  </label>
                  <input
                    id="custom-cust-name"
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
                    placeholder="Your name"
                    className="w-full px-3.5 py-2.5 text-sm border border-zinc-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#0F766E] focus:border-transparent"
                  />
                </div>

                <div>
                  <label
                    htmlFor="custom-cust-phone"
                    className="block text-xs font-medium text-zinc-700 mb-1"
                  >
                    Mobile Number *
                  </label>
                  <input
                    id="custom-cust-phone"
                    type="tel"
                    required
                    value={form.phone}
                    onChange={(e) => setForm((prev) => ({ ...prev, phone: e.target.value }))}
                    placeholder="10-digit mobile number"
                    className="w-full px-3.5 py-2.5 text-sm font-mono border border-zinc-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#0F766E] focus:border-transparent"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="custom-cust-address"
                  className="block text-xs font-medium text-zinc-700 mb-1"
                >
                  Full Address in Aurangabad *
                </label>
                <textarea
                  id="custom-cust-address"
                  rows={2}
                  required
                  value={form.address}
                  onChange={(e) => setForm((prev) => ({ ...prev, address: e.target.value }))}
                  placeholder="House/Flat No., Street, Colony, Landmark"
                  className="w-full px-3.5 py-2.5 text-sm border border-zinc-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#0F766E] focus:border-transparent resize-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="custom-cust-date"
                    className="block text-xs font-medium text-zinc-700 mb-1"
                  >
                    Preferred Date *
                  </label>
                  <input
                    id="custom-cust-date"
                    type="date"
                    required
                    min={todayDate}
                    value={form.preferredDate}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, preferredDate: e.target.value }))
                    }
                    className="w-full px-3 py-2.5 text-sm font-mono border border-zinc-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#0F766E] focus:border-transparent"
                  />
                </div>

                <div>
                  <label
                    htmlFor="custom-cust-time"
                    className="block text-xs font-medium text-zinc-700 mb-1"
                  >
                    Preferred Time *
                  </label>
                  <input
                    id="custom-cust-time"
                    type="time"
                    required
                    value={form.preferredTime}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, preferredTime: e.target.value }))
                    }
                    className="w-full px-3 py-2.5 text-sm font-mono border border-zinc-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#0F766E] focus:border-transparent"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="custom-cust-notes"
                  className="block text-xs font-medium text-zinc-700 mb-1"
                >
                  Extra Problem Details (Optional)
                </label>
                <input
                  id="custom-cust-notes"
                  type="text"
                  value={form.notes}
                  onChange={(e) => setForm((prev) => ({ ...prev, notes: e.target.value }))}
                  placeholder="Any urgency, brand/model, or floor details"
                  className="w-full px-3.5 py-2.5 text-sm border border-zinc-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#0F766E] focus:border-transparent"
                />
              </div>

              <button
                type="submit"
                className="w-full py-3.5 px-5 text-sm font-semibold text-white bg-[#0F766E] hover:bg-[#0D5F58] rounded-xl transition-colors cursor-pointer flex items-center justify-center gap-2"
              >
                <span>Send Request to WhatsApp</span>
                <ExternalLink className="w-4 h-4" />
              </button>
              <p className="text-xs text-center text-zinc-500">
                Direct WhatsApp booking goes to {settings.whatsappNumber}.
              </p>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
