import { ArrowRight, Check, Minus, Plus, ShoppingBag, X } from 'lucide-react';
import type { ServiceItem } from '../types.ts';
import { getCartKey } from '../utils/whatsapp.ts';

interface RateCardAddonsModalProps {
  service: ServiceItem | null;
  mainQty: number;
  getSubItemQty: (serviceId: string, priceListItemId: string) => number;
  totalCartItems: number;
  grandTotal: number;
  onClose: () => void;
  onAddMain: (serviceId: string) => void;
  onAddSubItem: (serviceId: string, priceListItemId: string) => void;
  onUpdateQty: (cartKey: string, delta: number) => void;
  onOpenCart: () => void;
}

export function RateCardAddonsModal({
  service,
  mainQty,
  getSubItemQty,
  totalCartItems,
  grandTotal,
  onClose,
  onAddMain,
  onAddSubItem,
  onUpdateQty,
  onOpenCart,
}: RateCardAddonsModalProps) {
  if (!service) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-black/50 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="rate-card-addons-title"
    >
      <div
        className="bg-white border border-zinc-200 rounded-t-2xl sm:rounded-2xl max-w-lg w-full max-h-[88vh] flex flex-col overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-zinc-200 flex items-start justify-between gap-3 bg-emerald-50/70">
          <div className="flex items-start gap-2.5 min-w-0">
            <div className="w-7 h-7 rounded-full bg-[#0F766E] text-white flex items-center justify-center shrink-0 mt-0.5">
              <Check className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#0F766E]">Added to Cart</p>
              <h2
                id="rate-card-addons-title"
                className="font-display text-base font-bold text-zinc-900 truncate"
              >
                {service.name}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close rate card options"
            className="p-1.5 text-zinc-500 hover:text-zinc-900 hover:bg-zinc-200/70 rounded-lg transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="overflow-y-auto p-5 space-y-4">
          {/* Main service quantity row */}
          <div className="flex items-center justify-between gap-3 p-3.5 rounded-xl border border-zinc-200 bg-zinc-50">
            <div className="min-w-0">
              <p className="text-sm font-semibold text-zinc-900 truncate">
                {service.name} (Main Package)
              </p>
              <p className="text-xs font-mono font-bold text-zinc-700 mt-0.5 tabular-nums">
                ₹{service.discountPrice}
              </p>
            </div>

            {mainQty === 0 ? (
              <button
                type="button"
                onClick={() => onAddMain(service.id)}
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-white bg-[#0F766E] hover:bg-[#0D5F58] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add</span>
              </button>
            ) : (
              <div className="inline-flex items-center bg-[#18181B] text-white rounded-lg px-1.5 py-1 shrink-0">
                <button
                  type="button"
                  onClick={() => onUpdateQty(getCartKey(service.id), -1)}
                  aria-label={`Decrease quantity for ${service.name}`}
                  className="p-1 hover:bg-white/15 rounded transition-colors cursor-pointer"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="font-mono tabular-nums text-xs font-semibold px-2.5">
                  {mainQty}
                </span>
                <button
                  type="button"
                  onClick={() => onUpdateQty(getCartKey(service.id), 1)}
                  aria-label={`Increase quantity for ${service.name}`}
                  className="p-1 hover:bg-white/15 rounded transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>

          {/* Sub-services from Rate Card */}
          <div>
            <p className="font-display text-sm font-bold text-zinc-900">
              More Services in Rate Card
            </p>
            <p className="text-xs text-zinc-500 mt-0.5">
              Need extra tasks from this rate card? Add them directly with + / - below.
            </p>

            <div className="mt-3 divide-y divide-zinc-200 border border-zinc-200 rounded-xl overflow-hidden bg-white">
              {service.priceList.map((item) => {
                const qty = getSubItemQty(service.id, item.id);
                const subKey = getCartKey(service.id, item.id);
                return (
                  <div
                    key={item.id}
                    className="px-4 py-3 flex items-center justify-between gap-3 hover:bg-zinc-50/80"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-zinc-900 leading-snug">{item.name}</p>
                      <p className="text-xs font-mono font-bold text-zinc-700 mt-0.5 tabular-nums">
                        ₹{item.price}
                      </p>
                    </div>

                    {qty === 0 ? (
                      <button
                        type="button"
                        onClick={() => onAddSubItem(service.id, item.id)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-white bg-[#0F766E] hover:bg-[#0D5F58] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add</span>
                      </button>
                    ) : (
                      <div className="inline-flex items-center bg-[#18181B] text-white rounded-lg px-1.5 py-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => onUpdateQty(subKey, -1)}
                          aria-label={`Decrease quantity for ${item.name}`}
                          className="p-1 hover:bg-white/15 rounded transition-colors cursor-pointer"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="font-mono tabular-nums text-xs font-semibold px-2.5">
                          {qty}
                        </span>
                        <button
                          type="button"
                          onClick={() => onUpdateQty(subKey, 1)}
                          aria-label={`Increase quantity for ${item.name}`}
                          className="p-1 hover:bg-white/15 rounded transition-colors cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div className="px-5 py-4 border-t border-zinc-200 bg-zinc-50 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 text-xs sm:text-sm font-semibold text-zinc-700 bg-white border border-zinc-300 hover:bg-zinc-100 rounded-xl transition-colors cursor-pointer"
          >
            Keep Browsing
          </button>

          {totalCartItems > 0 && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenCart();
              }}
              className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-semibold text-white bg-[#0F766E] hover:bg-[#0D5F58] rounded-xl transition-colors cursor-pointer shadow-sm tabular-nums"
            >
              <ShoppingBag className="w-4 h-4" />
              <span>
                Go to Cart ({totalCartItems}) · ₹{grandTotal}
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
