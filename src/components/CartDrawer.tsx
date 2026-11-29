import { useState } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  Minus,
  Plus,
  ShoppingBag,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import type {
  CartEntry,
  CouponItem,
  CustomerBookingDetails,
  ServiceItem,
  StoreSettings,
} from '../types.ts';
import { buildWhatsAppMessage, buildWhatsAppUrl, calculateBillSummary } from '../utils/whatsapp.ts';
import { ResilientImage } from './ResilientImage.tsx';

interface CartDrawerProps {
  open: boolean;
  cart: CartEntry[];
  services: ServiceItem[];
  coupons: CouponItem[];
  settings: StoreSettings;
  onClose: () => void;
  onUpdateQty: (cartKey: string, delta: number) => void;
  onRemove: (cartKey: string) => void;
  onClearCart: () => void;
  onCouponApplied: (code: string, discountAmount: number) => void;
}

function getTodayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function CartDrawer({
  open,
  cart,
  services,
  coupons,
  settings,
  onClose,
  onUpdateQty,
  onRemove,
  onClearCart,
  onCouponApplied,
}: CartDrawerProps) {
  const todayDate = getTodayIsoDate();
  const [customer, setCustomer] = useState<CustomerBookingDetails>({
    name: '',
    phone: '',
    address: '',
    preferredDate: todayDate,
    preferredTime: '10:00',
    notes: '',
  });
  const [selectedCouponId, setSelectedCouponId] = useState<string | null>(null);
  const [couponCodeInput, setCouponCodeInput] = useState('');
  const [couponError, setCouponError] = useState('');
  const [formError, setFormError] = useState('');
  const [submittedBooking, setSubmittedBooking] = useState<{
    message: string;
    whatsappUrl: string;
  } | null>(null);
  const [copied, setCopied] = useState(false);

  if (!open) return null;

  const detailedItems = cart
    .map((entry) => {
      const service = services.find((s) => s.id === entry.serviceId);
      if (!service) return null;
      if (entry.priceListItemId) {
        const subItem = service.priceList.find((p) => p.id === entry.priceListItemId);
        if (!subItem) return null;
        return {
          cartKey: entry.cartKey,
          quantity: entry.quantity,
          service,
          title: subItem.name,
          subtitle: `${service.name} (${service.category}) · Rate Card`,
          unitPrice: subItem.price,
          unitOriginalPrice: subItem.price,
        };
      }
      return {
        cartKey: entry.cartKey,
        quantity: entry.quantity,
        service,
        title: service.name,
        subtitle: `${service.category} · ${
          service.visitingCharge > 0 ? `Visit ₹${service.visitingCharge}` : 'Free Visit'
        }`,
        unitPrice: service.discountPrice,
        unitOriginalPrice: service.originalPrice,
      };
    })
    .filter((item): item is NonNullable<typeof item> => item !== null);

  const activeCoupons = coupons.filter((c) => c.active && c.discountAmount > 0);
  const appliedCoupon =
    selectedCouponId !== null
      ? activeCoupons.find((c) => c.id === selectedCouponId) ?? null
      : null;

  const bill = calculateBillSummary(cart, services, settings, appliedCoupon);

  const applyCouponRecord = (coupon: CouponItem) => {
    setCouponError('');
    setSelectedCouponId(coupon.id);
    setCouponCodeInput(coupon.code);
    const updatedBill = calculateBillSummary(cart, services, settings, coupon);
    if (updatedBill.couponDiscount > 0) {
      onCouponApplied(coupon.code, updatedBill.couponDiscount);
    }
  };

  const handleManualCouponApply = () => {
    const query = couponCodeInput.trim().toUpperCase();
    if (!query) {
      setCouponError('Please enter or select a coupon code.');
      return;
    }
    const match = activeCoupons.find((c) => c.code.trim().toUpperCase() === query);
    if (!match) {
      setCouponError('Coupon code is invalid or currently inactive.');
      return;
    }
    applyCouponRecord(match);
  };

  const handleRemoveCoupon = () => {
    setSelectedCouponId(null);
    setCouponCodeInput('');
    setCouponError('');
  };

  const handleBookNow = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (detailedItems.length === 0) {
      setFormError('Please add at least one service to your cart before booking.');
      return;
    }

    if (customer.name.trim().length < 2) {
      setFormError('Please enter your full name.');
      return;
    }

    const phoneDigits = customer.phone.replace(/\D/g, '');
    if (phoneDigits.length < 10) {
      setFormError('Please enter a valid 10-digit mobile number.');
      return;
    }

    if (customer.address.trim().length < 6) {
      setFormError('Please enter your complete address in Aurangabad.');
      return;
    }

    if (!customer.preferredDate) {
      setFormError('Please select a preferred visit date.');
      return;
    }

    if (!customer.preferredTime) {
      setFormError('Please select a preferred visit time.');
      return;
    }

    const message = buildWhatsAppMessage(cart, services, customer, bill);
    const whatsappUrl = buildWhatsAppUrl(settings.whatsappNumber, message);

    // Trigger anchor click cleanly without calling window.open
    const anchor = document.createElement('a');
    anchor.href = whatsappUrl;
    anchor.target = '_blank';
    anchor.rel = 'noopener noreferrer';
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);

    setSubmittedBooking({ message, whatsappUrl });
  };

  const handleCopyMessage = async () => {
    if (!submittedBooking) return;
    try {
      await navigator.clipboard.writeText(submittedBooking.message);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const handleResetAfterBooking = () => {
    setSubmittedBooking(null);
    setSelectedCouponId(null);
    setCouponCodeInput('');
    setCouponError('');
    onClearCart();
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Service cart and booking checkout"
    >
      <div
        className="bg-white w-full max-w-lg h-full flex flex-col shadow-2xl border-l border-zinc-200"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-zinc-200 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-zinc-900" />
            <h2 className="font-display text-lg font-bold text-zinc-900">
              {submittedBooking ? 'WhatsApp Booking Ready' : 'Your Service Cart'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close cart"
            className="p-2 text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100 rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {submittedBooking ? (
            <div className="space-y-5">
              <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4">
                <div className="flex items-start gap-3">
                  <Check className="w-5 h-5 text-[#0F766E] shrink-0 mt-0.5" />
                  <div>
                    <h3 className="font-display font-semibold text-zinc-900 text-base">
                      Booking Summary Prepared
                    </h3>
                    <p className="text-sm text-zinc-700 mt-1">
                      If WhatsApp did not open automatically, click the button below to send your complete booking details to{' '}
                      <span className="font-mono font-semibold">{settings.whatsappNumber}</span>.
                    </p>
                  </div>
                </div>
              </div>

              <a
                href={submittedBooking.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 text-sm font-semibold text-white bg-[#0F766E] hover:bg-[#0D5F58] rounded-xl transition-colors"
              >
                <span>Send Booking on WhatsApp</span>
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
                    {copied ? <Check className="w-3.5 h-3.5 text-[#0F766E]" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copied ? 'Copied' : 'Copy text'}</span>
                  </button>
                </div>
                <pre className="text-xs text-zinc-700 whitespace-pre-wrap font-sans leading-relaxed">
                  {submittedBooking.message}
                </pre>
              </div>

              <div className="flex items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setSubmittedBooking(null)}
                  className="flex-1 px-4 py-2.5 text-sm font-medium text-zinc-700 bg-zinc-100 hover:bg-zinc-200 rounded-lg transition-colors cursor-pointer"
                >
                  Edit Details
                </button>
                <button
                  type="button"
                  onClick={handleResetAfterBooking}
                  className="flex-1 px-4 py-2.5 text-sm font-semibold text-white bg-[#18181B] hover:bg-zinc-800 rounded-lg transition-colors cursor-pointer"
                >
                  Done &amp; Clear Cart
                </button>
              </div>
            </div>
          ) : detailedItems.length === 0 ? (
            <div className="py-16 text-center space-y-3">
              <div className="w-12 h-12 rounded-full bg-zinc-100 text-zinc-400 flex items-center justify-center mx-auto">
                <ShoppingBag className="w-6 h-6" />
              </div>
              <h3 className="font-display font-semibold text-zinc-900">Your cart is empty</h3>
              <p className="text-sm text-zinc-500 max-w-xs mx-auto">
                Select any plumbing, electrical, or home cleaning service to add it to your booking.
              </p>
              <button
                type="button"
                onClick={onClose}
                className="inline-flex items-center px-4 py-2 text-sm font-semibold text-white bg-[#18181B] rounded-lg hover:bg-[#0F766E] transition-colors cursor-pointer mt-2"
              >
                Browse Services
              </button>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="space-y-3">
                {detailedItems.map(
                  ({ cartKey, service, quantity, title, subtitle, unitPrice, unitOriginalPrice }) => (
                    <div
                      key={cartKey}
                      className="flex gap-3.5 p-3 border border-zinc-200 rounded-xl bg-white"
                    >
                      <div className="w-20 h-16 rounded-lg overflow-hidden bg-zinc-100 shrink-0">
                        <ResilientImage
                          src={service.image}
                          alt={title}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="text-sm font-semibold text-zinc-900 truncate">{title}</h3>
                          <button
                            type="button"
                            onClick={() => onRemove(cartKey)}
                            aria-label={`Remove ${title}`}
                            className="text-zinc-400 hover:text-red-600 p-0.5 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                        <p className="text-xs text-zinc-500 mt-0.5 truncate">{subtitle}</p>
                        <div className="flex items-center justify-between mt-2.5">
                          <div className="flex items-baseline gap-2 tabular-nums">
                            <span className="text-sm font-bold font-mono text-zinc-900">
                              ₹{unitPrice * quantity}
                            </span>
                            {unitOriginalPrice > unitPrice && (
                              <span className="text-xs font-mono text-zinc-400 line-through">
                                ₹{unitOriginalPrice * quantity}
                              </span>
                            )}
                          </div>

                          <div className="inline-flex items-center border border-zinc-200 rounded-lg bg-zinc-50">
                            <button
                              type="button"
                              onClick={() => onUpdateQty(cartKey, -1)}
                              aria-label={`Decrease quantity for ${title}`}
                              className="p-1.5 text-zinc-700 hover:bg-zinc-200 rounded-l-lg cursor-pointer"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span className="px-2.5 text-xs font-mono font-semibold tabular-nums">
                              {quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => onUpdateQty(cartKey, 1)}
                              aria-label={`Increase quantity for ${title}`}
                              className="p-1.5 text-zinc-700 hover:bg-zinc-200 rounded-r-lg cursor-pointer"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  ),
                )}
              </div>

              {/* Apply Coupon Section */}
              <div className="border border-emerald-200 rounded-xl p-4 bg-emerald-50/50 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Tag className="w-4 h-4 text-[#0F766E]" />
                    <h3 className="font-display text-sm font-bold text-zinc-900">
                      Apply Coupon
                    </h3>
                  </div>
                  {appliedCoupon && (
                    <button
                      type="button"
                      onClick={handleRemoveCoupon}
                      className="text-xs font-semibold text-red-600 hover:text-red-700 cursor-pointer"
                    >
                      Remove
                    </button>
                  )}
                </div>

                {activeCoupons.length > 0 && (
                  <div className="space-y-1.5">
                    <p className="text-[11px] font-medium text-zinc-600">
                      Select an offer coupon:
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {activeCoupons.map((coupon) => {
                        const isSelected = appliedCoupon?.id === coupon.id;
                        return (
                          <button
                            key={coupon.id}
                            type="button"
                            onClick={() =>
                              isSelected ? handleRemoveCoupon() : applyCouponRecord(coupon)
                            }
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all cursor-pointer tabular-nums ${
                              isSelected
                                ? 'bg-[#0F766E] text-white border-[#0F766E] shadow-xs'
                                : 'bg-white text-zinc-800 border-emerald-300 hover:border-[#0F766E]'
                            }`}
                          >
                            <span className="font-mono font-bold">{coupon.code}</span>
                            <span className={isSelected ? 'text-emerald-100' : 'text-[#0F766E]'}>
                              (-₹{coupon.discountAmount})
                            </span>
                            {isSelected && <Check className="w-3.5 h-3.5" />}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={couponCodeInput}
                    onChange={(e) => {
                      setCouponCodeInput(e.target.value.toUpperCase());
                      if (couponError) setCouponError('');
                    }}
                    placeholder="Or enter coupon code"
                    aria-label="Enter coupon code"
                    className="flex-1 min-w-0 px-3 py-2 text-xs font-mono uppercase bg-white border border-zinc-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
                  />
                  <button
                    type="button"
                    onClick={handleManualCouponApply}
                    className="px-3.5 py-2 text-xs font-semibold text-white bg-[#18181B] hover:bg-[#0F766E] rounded-lg transition-colors shrink-0 cursor-pointer"
                  >
                    Apply
                  </button>
                </div>

                {couponError && (
                  <p className="text-xs font-medium text-red-600">{couponError}</p>
                )}

                {appliedCoupon && bill.couponDiscount > 0 && (
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#0F766E] bg-white border border-emerald-200 rounded-lg px-3 py-2 tabular-nums">
                    <Check className="w-4 h-4 shrink-0" />
                    <span>
                      Coupon <strong>{appliedCoupon.code}</strong> applied — ₹{bill.couponDiscount} minus!
                    </span>
                  </div>
                )}
              </div>

              {/* Bill Summary */}
              <div className="border border-zinc-200 rounded-xl p-4 bg-zinc-50 space-y-2 text-sm">
                <div className="flex justify-between text-zinc-600">
                  <span>Services Total</span>
                  <span className="font-mono tabular-nums text-zinc-900">₹{bill.itemsSubtotal}</span>
                </div>
                <div className="flex justify-between text-zinc-600">
                  <span>Visiting Charge</span>
                  <span className="font-mono tabular-nums text-zinc-900">
                    {bill.visitingCharge > 0 ? `₹${bill.visitingCharge}` : 'Free'}
                  </span>
                </div>
                {bill.couponDiscount > 0 && bill.couponCode && (
                  <div className="flex justify-between text-[#0F766E] font-semibold">
                    <span>Coupon ({bill.couponCode})</span>
                    <span className="font-mono tabular-nums">-₹{bill.couponDiscount}</span>
                  </div>
                )}
                {bill.totalSavings > 0 && (
                  <div className="flex justify-between text-emerald-700 text-xs font-medium">
                    <span>Total Savings</span>
                    <span className="font-mono tabular-nums">₹{bill.totalSavings}</span>
                  </div>
                )}
                <div className="pt-2 border-t border-zinc-200 flex justify-between font-bold text-zinc-900 text-base">
                  <span>Total Payable</span>
                  <span className="font-mono tabular-nums">₹{bill.grandTotal}</span>
                </div>
              </div>

              <form onSubmit={handleBookNow} className="space-y-4">
                <h3 className="font-display text-sm font-bold text-zinc-900">
                  Your Details for Technician Visit
                </h3>

                {formError && (
                  <div className="text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2.5">
                    {formError}
                  </div>
                )}

                <div>
                  <label htmlFor="cust-name" className="block text-xs font-medium text-zinc-700 mb-1">
                    Full Name *
                  </label>
                  <input
                    id="cust-name"
                    type="text"
                    required
                    value={customer.name}
                    onChange={(e) => setCustomer((prev) => ({ ...prev, name: e.target.value }))}
                    placeholder="e.g. Rahul Sharma"
                    className="w-full px-3.5 py-2.5 text-sm border border-zinc-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#0F766E] focus:border-transparent"
                  />
                </div>

                <div>
                  <label htmlFor="cust-phone" className="block text-xs font-medium text-zinc-700 mb-1">
                    Mobile Number *
                  </label>
                  <input
                    id="cust-phone"
                    type="tel"
                    required
                    value={customer.phone}
                    onChange={(e) => setCustomer((prev) => ({ ...prev, phone: e.target.value }))}
                    placeholder="10-digit mobile number"
                    className="w-full px-3.5 py-2.5 text-sm font-mono border border-zinc-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#0F766E] focus:border-transparent"
                  />
                </div>

                <div>
                  <label htmlFor="cust-address" className="block text-xs font-medium text-zinc-700 mb-1">
                    Full Address in Aurangabad *
                  </label>
                  <textarea
                    id="cust-address"
                    rows={3}
                    required
                    value={customer.address}
                    onChange={(e) => setCustomer((prev) => ({ ...prev, address: e.target.value }))}
                    placeholder="House/Flat No., Street, Colony, Landmark"
                    className="w-full px-3.5 py-2.5 text-sm border border-zinc-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#0F766E] focus:border-transparent resize-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="cust-date" className="block text-xs font-medium text-zinc-700 mb-1">
                      Preferred Date *
                    </label>
                    <input
                      id="cust-date"
                      type="date"
                      required
                      min={todayDate}
                      value={customer.preferredDate}
                      onChange={(e) =>
                        setCustomer((prev) => ({ ...prev, preferredDate: e.target.value }))
                      }
                      className="w-full px-3 py-2.5 text-sm font-mono border border-zinc-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#0F766E] focus:border-transparent"
                    />
                  </div>

                  <div>
                    <label htmlFor="cust-time" className="block text-xs font-medium text-zinc-700 mb-1">
                      Preferred Time *
                    </label>
                    <input
                      id="cust-time"
                      type="time"
                      required
                      value={customer.preferredTime}
                      onChange={(e) =>
                        setCustomer((prev) => ({ ...prev, preferredTime: e.target.value }))
                      }
                      className="w-full px-3 py-2.5 text-sm font-mono border border-zinc-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#0F766E] focus:border-transparent"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="cust-notes" className="block text-xs font-medium text-zinc-700 mb-1">
                    Problem Details (Optional)
                  </label>
                  <input
                    id="cust-notes"
                    type="text"
                    value={customer.notes}
                    onChange={(e) => setCustomer((prev) => ({ ...prev, notes: e.target.value }))}
                    placeholder="e.g. Bathroom tap leaking, 2nd floor"
                    className="w-full px-3.5 py-2.5 text-sm border border-zinc-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#0F766E] focus:border-transparent"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-3.5 px-5 text-sm font-semibold text-white bg-[#0F766E] hover:bg-[#0D5F58] rounded-xl transition-colors cursor-pointer flex items-center justify-center gap-2"
                >
                  <span>Book Now via WhatsApp</span>
                  <ExternalLink className="w-4 h-4" />
                </button>
                <p className="text-xs text-center text-zinc-500">
                  Pay via Cash or UPI after work completion. Booking goes directly to {settings.whatsappNumber}.
                </p>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
