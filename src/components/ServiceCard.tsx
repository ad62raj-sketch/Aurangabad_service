import { FileText, Minus, Plus, ShoppingBag } from 'lucide-react';
import type { ServiceItem } from '../types.ts';
import { ResilientImage } from './ResilientImage.tsx';

interface ServiceCardProps {
  service: ServiceItem;
  quantity: number;
  onAdd: (serviceId: string) => void;
  onUpdateQty: (serviceId: string, delta: number) => void;
  onViewDetails: (service: ServiceItem) => void;
}

export function ServiceCard({
  service,
  quantity,
  onAdd,
  onUpdateQty,
  onViewDetails,
}: ServiceCardProps) {
  const hasDiscount = service.originalPrice > service.discountPrice;
  const discountPercent = hasDiscount
    ? Math.round(((service.originalPrice - service.discountPrice) / service.originalPrice) * 100)
    : 0;
  const savings = Math.max(0, service.originalPrice - service.discountPrice);

  return (
    <article className="group h-full bg-white border border-zinc-200 rounded-xl overflow-hidden flex flex-col transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
      <button
        type="button"
        onClick={() => onViewDetails(service)}
        className="relative aspect-[4/3] bg-zinc-100 overflow-hidden w-full text-left cursor-pointer block"
      >
        <ResilientImage
          src={service.image}
          alt={service.name}
          fallbackLabel={service.name}
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
        {discountPercent > 0 && (
          <div className="absolute top-2 left-2 sm:top-3 sm:left-3 bg-[#18181B]/90 text-white text-[10px] sm:text-xs font-semibold px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-md tabular-nums">
            {discountPercent}% OFF
          </div>
        )}
      </button>

      <div className="p-3 sm:p-5 flex-1 flex flex-col">
        <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] sm:text-xs text-zinc-500 font-medium mb-1">
          <span>{service.category}</span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">
            {service.visitingCharge > 0 ? `Visit ₹${service.visitingCharge}` : 'Free Visit'}
          </span>
          {service.duration && (
            <>
              <span aria-hidden="true">·</span>
              <span>{service.duration}</span>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => onViewDetails(service)}
          className="text-left cursor-pointer"
        >
          <h3 className="font-display text-sm sm:text-base font-semibold text-zinc-900 leading-snug mb-1 line-clamp-2 group-hover:text-[#0F766E] transition-colors">
            {service.name}
          </h3>
        </button>

        <p className="text-xs sm:text-sm text-zinc-600 line-clamp-2 leading-relaxed mb-3 sm:mb-4">
          {service.description}
        </p>

        <div className="mt-auto pt-2.5 sm:pt-3 border-t border-zinc-100">
          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 mb-2.5 sm:mb-3.5 tabular-nums">
            <span className="text-base sm:text-xl font-bold text-zinc-900 font-mono">
              ₹{service.discountPrice}
            </span>
            {hasDiscount && (
              <span className="text-xs sm:text-sm text-zinc-400 line-through font-mono">
                ₹{service.originalPrice}
              </span>
            )}
            {savings > 0 && (
              <span className="text-[11px] sm:text-xs font-semibold text-[#0F766E] sm:ml-auto">
                Save ₹{savings}
              </span>
            )}
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-1.5 sm:gap-2.5">
            <button
              type="button"
              onClick={() => onViewDetails(service)}
              className="inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-3 py-2 sm:py-2.5 text-xs font-semibold text-zinc-700 bg-zinc-100 hover:bg-zinc-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Rate Card</span>
            </button>

            {quantity === 0 ? (
              <button
                type="button"
                onClick={() => onAdd(service.id)}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 sm:px-4 py-2 sm:py-2.5 text-xs font-semibold text-white bg-[#0F766E] hover:bg-[#0D5F58] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
              >
                <ShoppingBag className="w-3.5 h-3.5" />
                <span>Add to Cart</span>
              </button>
            ) : (
              <div className="flex-1 inline-flex items-center justify-between bg-[#18181B] text-white rounded-lg px-2 py-1.5">
                <button
                  type="button"
                  onClick={() => onUpdateQty(service.id, -1)}
                  aria-label={`Decrease quantity for ${service.name}`}
                  className="p-1 hover:bg-white/15 rounded transition-colors cursor-pointer"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="text-sm font-semibold font-mono tabular-nums px-2">
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={() => onUpdateQty(service.id, 1)}
                  aria-label={`Increase quantity for ${service.name}`}
                  className="p-1 hover:bg-white/15 rounded transition-colors cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
