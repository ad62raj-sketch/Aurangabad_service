import { Minus, Plus, ShoppingBag, X } from 'lucide-react';
import type { ServiceItem } from '../types.ts';
import { ResilientImage } from './ResilientImage.tsx';

interface ServiceDetailModalProps {
  service: ServiceItem | null;
  quantity: number;
  onClose: () => void;
  onAdd: (serviceId: string) => void;
  onUpdateQty: (serviceId: string, delta: number) => void;
  onOpenCart: () => void;
}

export function ServiceDetailModal({
  service,
  quantity,
  onClose,
  onAdd,
  onUpdateQty,
  onOpenCart,
}: ServiceDetailModalProps) {
  if (!service) return null;

  const hasDiscount = service.originalPrice > service.discountPrice;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="service-detail-title"
    >
      <div
        className="bg-white border border-zinc-200 rounded-2xl max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-200">
          <div className="flex items-center gap-2 text-xs font-medium text-zinc-500">
            <span>{service.category}</span>
            <span aria-hidden="true">·</span>
            <span>{service.duration || 'Standard Visit'}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close rate card"
            className="p-2 text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100 rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="overflow-y-auto p-6 space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-5 gap-5 items-start">
            <div className="sm:col-span-2 aspect-[4/3] rounded-xl overflow-hidden bg-zinc-100">
              <ResilientImage
                src={service.image}
                alt={service.name}
                fallbackLabel={service.name}
                className="w-full h-full object-cover"
              />
            </div>

            <div className="sm:col-span-3 space-y-3">
              <h2 id="service-detail-title" className="font-display text-xl font-bold text-zinc-900">
                {service.name}
              </h2>
              <p className="text-sm text-zinc-600 leading-relaxed">{service.description}</p>

              <div className="flex items-baseline gap-3 pt-1 tabular-nums">
                <span className="text-2xl font-bold text-zinc-900 font-mono">
                  ₹{service.discountPrice}
                </span>
                {hasDiscount && (
                  <span className="text-sm text-zinc-400 line-through font-mono">
                    ₹{service.originalPrice}
                  </span>
                )}
              </div>

              <p className="text-xs text-zinc-600 bg-zinc-50 border border-zinc-200 rounded-lg px-3 py-2">
                Visiting &amp; inspection charge:{' '}
                <strong className="font-mono text-zinc-900">
                  {service.visitingCharge > 0 ? `₹${service.visitingCharge}` : 'Free (₹0)'}
                </strong>
              </p>
            </div>
          </div>

          <div>
            <h3 className="font-display text-sm font-semibold text-zinc-900 mb-3">
              Standard Price List / Rate Card
            </h3>

            {service.priceList.length === 0 ? (
              <p className="text-sm text-zinc-500 border border-zinc-200 rounded-lg p-4">
                Standard package pricing applies. Extra parts (if needed) are billed at actuals after inspection.
              </p>
            ) : (
              <div className="border border-zinc-200 rounded-xl overflow-hidden">
                <table className="w-full text-sm text-left">
                  <thead className="bg-zinc-50 border-b border-zinc-200 text-xs font-semibold text-zinc-600">
                    <tr>
                      <th className="px-4 py-2.5">Work / Task Item</th>
                      <th className="px-4 py-2.5 text-right">Rate</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100">
                    {service.priceList.map((row) => (
                      <tr key={row.id} className="hover:bg-zinc-50/70">
                        <td className="px-4 py-2.5 text-zinc-800">{row.name}</td>
                        <td className="px-4 py-2.5 text-right font-mono font-semibold text-zinc-900 tabular-nums">
                          ₹{row.price}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        <div className="px-6 py-4 border-t border-zinc-200 bg-zinc-50 flex items-center justify-between gap-4">
          {quantity === 0 ? (
            <button
              type="button"
              onClick={() => onAdd(service.id)}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#0F766E] hover:bg-[#0D5F58] rounded-lg transition-colors cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4" />
              <span>Add to Cart — ₹{service.discountPrice}</span>
            </button>
          ) : (
            <div className="flex items-center gap-3 w-full sm:w-auto">
              <div className="inline-flex items-center bg-[#18181B] text-white rounded-lg px-2 py-1.5">
                <button
                  type="button"
                  onClick={() => onUpdateQty(service.id, -1)}
                  className="p-1.5 hover:bg-white/15 rounded transition-colors cursor-pointer"
                  aria-label="Decrease quantity"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="font-mono tabular-nums text-sm font-semibold px-3">{quantity}</span>
                <button
                  type="button"
                  onClick={() => onUpdateQty(service.id, 1)}
                  className="p-1.5 hover:bg-white/15 rounded transition-colors cursor-pointer"
                  aria-label="Increase quantity"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenCart();
                }}
                className="flex-1 sm:flex-initial px-5 py-2.5 text-sm font-semibold text-white bg-[#0F766E] hover:bg-[#0D5F58] rounded-lg transition-colors cursor-pointer"
              >
                Go to Cart
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
