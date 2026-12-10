import { useRef } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight, Minus, Plus } from 'lucide-react';
import type { ServiceItem } from '../types.ts';
import { ResilientImage } from './ResilientImage.tsx';

interface MixServicesCarouselProps {
  services: ServiceItem[];
  getCartQty: (serviceId: string) => number;
  onAdd: (serviceId: string) => void;
  onUpdateQty: (serviceId: string, delta: number) => void;
  onViewDetails: (service: ServiceItem) => void;
  onViewAll: () => void;
}

export function MixServicesCarousel({
  services,
  getCartQty,
  onAdd,
  onUpdateQty,
  onViewDetails,
  onViewAll,
}: MixServicesCarouselProps) {
  const trackRef = useRef<HTMLDivElement | null>(null);

  if (services.length === 0) return null;

  const slideBy = (direction: 'left' | 'right') => {
    const container = trackRef.current;
    if (!container) return;
    const step = Math.max(220, Math.round(container.clientWidth * 0.92));
    container.scrollBy({
      left: direction === 'right' ? step : -step,
      behavior: 'smooth',
    });
  };

  return (
    <section
      aria-label="Popular Mix Services"
      className="bg-[#FAFAFA] border-b border-zinc-200/80"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h2 className="font-display text-lg sm:text-xl font-bold text-zinc-900 tracking-tight [text-wrap:balance]">
              Popular Mix Services
            </h2>
            <p className="text-xs sm:text-sm text-zinc-500 mt-0.5 truncate">
              Mixed services from every category · Slide to see more
            </p>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {services.length > 3 && (
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => slideBy('left')}
                  aria-label="Slide services left"
                  className="p-1.5 sm:p-2 rounded-full bg-white border border-zinc-200 hover:border-zinc-400 text-zinc-700 transition-colors cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => slideBy('right')}
                  aria-label="Slide services right"
                  className="p-1.5 sm:p-2 rounded-full bg-white border border-zinc-200 hover:border-zinc-400 text-zinc-700 transition-colors cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={onViewAll}
              className="inline-flex items-center gap-1 px-2.5 sm:px-3.5 py-1.5 sm:py-2 text-xs font-semibold text-[#0F766E] bg-white border border-emerald-200 hover:bg-emerald-50 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>View All</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Single Horizontal Row: 3 Services Visible at Once on Screen with Left/Right Slide */}
        <div
          ref={trackRef}
          className="flex flex-nowrap gap-2 sm:gap-5 overflow-x-auto snap-x snap-mandatory scroll-smooth pb-1"
        >
          {services.map((service) => {
            const qty = getCartQty(service.id);
            const hasDiscount = service.originalPrice > service.discountPrice;
            const discountPercent = hasDiscount
              ? Math.round(
                  ((service.originalPrice - service.discountPrice) / service.originalPrice) * 100,
                )
              : 0;

            return (
              <article
                key={service.id}
                className="group w-[calc((100%-16px)/3)] sm:w-[calc((100%-40px)/3)] shrink-0 snap-start bg-white border border-zinc-200 rounded-xl overflow-hidden flex flex-col transition-all duration-200 hover:shadow-md"
              >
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
                    <div className="absolute top-1.5 left-1.5 sm:top-2.5 sm:left-2.5 bg-[#18181B]/90 text-white text-[9px] sm:text-xs font-semibold px-1.5 sm:px-2 py-0.5 rounded tabular-nums">
                      {discountPercent}% OFF
                    </div>
                  )}
                </button>

                <div className="p-2 sm:p-4 flex-1 flex flex-col">
                  <p className="text-[10px] sm:text-xs text-zinc-500 font-medium truncate mb-0.5">
                    {service.category}
                  </p>

                  <button
                    type="button"
                    onClick={() => onViewDetails(service)}
                    className="text-left cursor-pointer"
                  >
                    <h3 className="font-display text-xs sm:text-base font-semibold text-zinc-900 leading-snug line-clamp-2 mb-1.5 group-hover:text-[#0F766E] transition-colors">
                      {service.name}
                    </h3>
                  </button>

                  <div className="mt-auto pt-1.5 sm:pt-2.5 border-t border-zinc-100 space-y-1.5 sm:space-y-2.5">
                    <div className="flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5 tabular-nums">
                      <span className="text-xs sm:text-lg font-bold text-zinc-900 font-mono">
                        ₹{service.discountPrice}
                      </span>
                      {hasDiscount && (
                        <span className="text-[10px] sm:text-xs text-zinc-400 line-through font-mono">
                          ₹{service.originalPrice}
                        </span>
                      )}
                    </div>

                    {qty === 0 ? (
                      <button
                        type="button"
                        onClick={() => onAdd(service.id)}
                        className="w-full inline-flex items-center justify-center gap-1 px-2 sm:px-3 py-1.5 sm:py-2 text-[11px] sm:text-xs font-semibold text-white bg-[#0F766E] hover:bg-[#0D5F58] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                      >
                        <Plus className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                        <span>Add</span>
                      </button>
                    ) : (
                      <div className="w-full inline-flex items-center justify-between bg-[#18181B] text-white rounded-lg px-1 sm:px-2 py-1 sm:py-1.5">
                        <button
                          type="button"
                          onClick={() => onUpdateQty(service.id, -1)}
                          aria-label={`Decrease quantity for ${service.name}`}
                          className="p-0.5 sm:p-1 hover:bg-white/15 rounded cursor-pointer"
                        >
                          <Minus className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                        </button>
                        <span className="text-[11px] sm:text-xs font-semibold font-mono tabular-nums px-1">
                          {qty}
                        </span>
                        <button
                          type="button"
                          onClick={() => onUpdateQty(service.id, 1)}
                          aria-label={`Increase quantity for ${service.name}`}
                          className="p-0.5 sm:p-1 hover:bg-white/15 rounded cursor-pointer"
                        >
                          <Plus className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
