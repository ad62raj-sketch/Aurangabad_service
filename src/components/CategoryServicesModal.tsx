import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BadgePercent,
  ChevronDown,
  ChevronUp,
  Minus,
  Plus,
  ShoppingBag,
  Wrench,
  X,
} from 'lucide-react';
import type { CategoryTileItem, CouponItem, ServiceItem } from '../types.ts';
import { ResilientImage } from './ResilientImage.tsx';

interface CategoryServicesModalProps {
  category: string | null;
  categories: string[];
  categoryTiles: CategoryTileItem[];
  services: ServiceItem[];
  coupons: CouponItem[];
  defaultVisitingCharge: number;
  totalCartItems: number;
  grandTotal: number;
  getCartQty: (serviceId: string) => number;
  onSelectCategory: (category: string) => void;
  onAdd: (serviceId: string) => void;
  onUpdateQty: (serviceId: string, delta: number) => void;
  onViewDetails: (service: ServiceItem) => void;
  onOpenCustomRequest: (category: string) => void;
  onOpenCart: () => void;
  onClose: () => void;
}

export function CategoryServicesModal({
  category,
  categories,
  categoryTiles,
  services,
  coupons,
  defaultVisitingCharge,
  totalCartItems,
  grandTotal,
  getCartQty,
  onSelectCategory,
  onAdd,
  onUpdateQty,
  onViewDetails,
  onOpenCustomRequest,
  onOpenCart,
  onClose,
}: CategoryServicesModalProps) {
  const [bottomOfferExpanded, setBottomOfferExpanded] = useState(false);

  const activeServiceCoupons = useMemo(
    () =>
      coupons.filter(
        (c) => c.active && (c.appliesTo ?? 'service') === 'service',
      ),
    [coupons],
  );

  if (!category) return null;

  const isAll = category === 'All';
  const activeTile = !isAll
    ? categoryTiles.find(
        (t) => t.name.trim().toLowerCase() === category.trim().toLowerCase(),
      )
    : undefined;

  const matchingServices = isAll
    ? services
    : services.filter(
        (svc) => svc.category.trim().toLowerCase() === category.trim().toLowerCase(),
      );

  const primaryCoupon = activeServiceCoupons[0];
  const offerHeadline = primaryCoupon
    ? `Get ₹${primaryCoupon.discountAmount} off · Code ${primaryCoupon.code}`
    : defaultVisitingCharge > 0
      ? `Visiting fee ₹${defaultVisitingCharge} · Pay cash after work`
      : 'Free technician visit across Aurangabad';

  return (
    <div
      className="fixed inset-0 z-50 bg-white flex flex-col w-full h-full overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-label={`${isAll ? 'All' : category} services`}
    >
      {/* Full-Screen Top Header */}
      <div className="border-b border-zinc-200 bg-white shrink-0">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-3.5 sm:py-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onClose}
              aria-label="Back to categories"
              className="p-2 -ml-1 text-zinc-700 hover:text-zinc-900 hover:bg-zinc-100 rounded-xl transition-colors shrink-0 cursor-pointer"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            {activeTile?.image && (
              <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-[#F4F5F7] border border-zinc-200 p-1 shrink-0 overflow-hidden">
                <ResilientImage
                  src={activeTile.image}
                  alt={activeTile.name}
                  className="w-full h-full object-contain rounded-lg"
                />
              </div>
            )}
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="font-display text-base sm:text-xl font-bold text-zinc-900 truncate">
                  {isAll ? 'All Home Services' : `${category} Services`}
                </h2>
                <span className="px-2 py-0.5 text-xs font-mono font-semibold bg-zinc-100 text-zinc-700 rounded-md shrink-0 tabular-nums">
                  {matchingServices.length}
                </span>
              </div>
              {activeTile?.subtitle && (
                <p className="text-xs text-zinc-500 truncate mt-0.5">
                  {activeTile.subtitle}
                </p>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close category services"
            className="p-2 text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100 rounded-xl transition-colors shrink-0 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Category Switcher Tabs */}
      <div className="bg-zinc-50 border-b border-zinc-200 shrink-0">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-2.5 flex items-center gap-1.5 overflow-x-auto">
          {categories.map((cat) => {
            const active = cat.toLowerCase() === category.toLowerCase();
            return (
              <button
                key={cat}
                type="button"
                onClick={() => onSelectCategory(cat)}
                className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[#18181B] text-white shadow-xs'
                    : 'bg-white text-zinc-700 border border-zinc-200 hover:border-zinc-400'
                }`}
              >
                {cat === 'All' ? 'All Services' : cat}
              </button>
            );
          })}
        </div>
      </div>

      {/* Vertical Long Split-Row Services List */}
      <div className="flex-1 overflow-y-auto bg-white">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-2 sm:py-4">
          {matchingServices.length === 0 ? (
            <div className="my-4 bg-[#FAFAFA] border border-zinc-200 rounded-2xl p-8 sm:p-12 text-center space-y-4">
              <p className="font-display text-base font-bold text-zinc-900">
                Custom booking available for {category}
              </p>
              <p className="text-sm text-zinc-600 max-w-md mx-auto">
                Tell us what work you need in {category} and our Aurangabad technician desk will quote &amp; confirm directly on WhatsApp.
              </p>
              <button
                type="button"
                onClick={() => onOpenCustomRequest(isAll ? 'Other' : category)}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-white bg-[#0F766E] hover:bg-[#0D5F58] rounded-xl transition-colors cursor-pointer"
              >
                <Wrench className="w-4 h-4" />
                <span>Book Your Own {isAll ? 'Service' : category}</span>
              </button>
            </div>
          ) : (
            <div className="divide-y divide-zinc-200/80">
              {matchingServices.map((service) => {
                const qty = getCartQty(service.id);
                const hasDiscount = service.originalPrice > service.discountPrice;
                const discountPercent = hasDiscount
                  ? Math.round(
                      ((service.originalPrice - service.discountPrice) /
                        service.originalPrice) *
                        100,
                    )
                  : 0;

                return (
                  <article
                    key={service.id}
                    className="flex items-start justify-between gap-4 py-5"
                  >
                    {/* Left Details Column */}
                    <div className="flex-1 min-w-0 space-y-1.5">
                      <button
                        type="button"
                        onClick={() => onViewDetails(service)}
                        className="text-left cursor-pointer group"
                      >
                        <h3 className="font-display text-[15px] sm:text-base font-bold text-zinc-900 leading-snug group-hover:text-[#0F766E] transition-colors">
                          {service.name}
                        </h3>
                      </button>

                      <p className="text-xs text-zinc-500 tabular-nums">
                        {service.category}
                        {' · '}
                        {service.visitingCharge > 0
                          ? `Visit ₹${service.visitingCharge}`
                          : 'Free Visit'}
                        {service.duration ? ` · ${service.duration}` : ''}
                      </p>

                      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 tabular-nums">
                        <span className="text-sm sm:text-base font-bold text-zinc-900 font-mono">
                          Starts at ₹{service.discountPrice}
                        </span>
                        {hasDiscount && (
                          <span className="text-xs text-zinc-400 line-through font-mono">
                            ₹{service.originalPrice}
                          </span>
                        )}
                        {discountPercent > 0 && (
                          <span className="text-xs font-semibold text-[#1B7A4A]">
                            · {discountPercent}% OFF
                          </span>
                        )}
                      </div>

                      <p className="text-xs sm:text-sm text-zinc-600 leading-relaxed line-clamp-2">
                        {service.description}
                      </p>

                      <button
                        type="button"
                        onClick={() => onViewDetails(service)}
                        className="inline-block pt-0.5 text-xs sm:text-sm font-semibold text-[#0F766E] hover:underline cursor-pointer"
                      >
                        View details
                      </button>
                    </div>

                    {/* Right Thumbnail + Overlapping Add Button */}
                    <div className="shrink-0 flex flex-col items-center w-24 sm:w-28">
                      <button
                        type="button"
                        onClick={() => onViewDetails(service)}
                        className="relative w-24 h-24 sm:w-28 sm:h-28 rounded-xl bg-[#F4F5F7] border border-zinc-200/70 overflow-hidden block cursor-pointer"
                      >
                        <ResilientImage
                          src={service.image}
                          alt={service.name}
                          fallbackLabel={service.name}
                          className="w-full h-full object-cover"
                        />
                      </button>

                      {qty === 0 ? (
                        <button
                          type="button"
                          onClick={() => onAdd(service.id)}
                          className="-mt-3.5 relative z-10 min-w-[76px] px-4 py-1.5 bg-white text-[#0F766E] hover:bg-emerald-50 border border-zinc-200 shadow-sm rounded-lg text-xs font-bold transition-colors cursor-pointer"
                        >
                          Add
                        </button>
                      ) : (
                        <div className="-mt-3.5 relative z-10 inline-flex items-center bg-[#18181B] text-white border border-zinc-800 shadow-sm rounded-lg px-1.5 py-1">
                          <button
                            type="button"
                            onClick={() => onUpdateQty(service.id, -1)}
                            aria-label={`Decrease quantity for ${service.name}`}
                            className="p-0.5 hover:bg-white/15 rounded cursor-pointer"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="font-mono tabular-nums text-xs font-bold px-2">
                            {qty}
                          </span>
                          <button
                            type="button"
                            onClick={() => onUpdateQty(service.id, 1)}
                            aria-label={`Increase quantity for ${service.name}`}
                            className="p-0.5 hover:bg-white/15 rounded cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}

                      {service.priceList.length > 0 && (
                        <button
                          type="button"
                          onClick={() => onViewDetails(service)}
                          className="mt-1 text-[11px] font-medium text-zinc-500 hover:text-[#0F766E] cursor-pointer"
                        >
                          {service.priceList.length} options
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Bottom Sticky Mint-Green Offer Strip + Sticky Cart Bar */}
      <div className="shrink-0">
        <div className="bg-[#ECFDF5] border-t border-emerald-200/80 text-[#065F46]">
          <button
            type="button"
            onClick={() => setBottomOfferExpanded((prev) => !prev)}
            className="w-full max-w-5xl mx-auto px-4 sm:px-6 py-2.5 flex items-center justify-between gap-2 text-left cursor-pointer"
          >
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-5 h-5 rounded-full bg-[#1B7A4A] text-white flex items-center justify-center shrink-0">
                <BadgePercent className="w-3 h-3" />
              </div>
              <span className="text-xs font-semibold truncate">{offerHeadline}</span>
            </div>
            {bottomOfferExpanded ? (
              <ChevronDown className="w-4 h-4 shrink-0" />
            ) : (
              <ChevronUp className="w-4 h-4 shrink-0" />
            )}
          </button>

          {bottomOfferExpanded && (
            <div className="max-w-5xl mx-auto px-4 sm:px-6 pb-2.5 text-[11px] text-emerald-800 border-t border-emerald-200/60 pt-2 space-y-1">
              {activeServiceCoupons.length > 0 ? (
                <p>
                  Available service codes:{' '}
                  <strong className="font-mono">
                    {activeServiceCoupons
                      .map((c) => `${c.code} (₹${c.discountAmount} off)`)
                      .join(' · ')}
                  </strong>
                </p>
              ) : null}
              <p>
                Apply coupon inside Cart at checkout · Standard visit fee ₹
                {defaultVisitingCharge} (single visit fee per order).
              </p>
            </div>
          )}
        </div>

        {totalCartItems > 0 && (
          <div className="bg-[#18181B] text-white border-t border-zinc-800">
            <div className="max-w-5xl mx-auto px-4 sm:px-6 py-3.5 flex items-center justify-between gap-4">
              <div className="tabular-nums">
                <p className="text-xs text-zinc-300">
                  {totalCartItems} {totalCartItems === 1 ? 'Service' : 'Services'} selected
                </p>
                <p className="font-mono text-base font-bold">₹{grandTotal}</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenCart();
                }}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-semibold text-white bg-[#0F766E] hover:bg-[#0D5F58] rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <ShoppingBag className="w-4 h-4" />
                <span>View Cart</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
