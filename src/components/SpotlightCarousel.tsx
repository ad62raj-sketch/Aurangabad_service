import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { SpotlightItem } from '../types.ts';
import { ResilientImage } from './ResilientImage.tsx';

interface SpotlightCarouselProps {
  spotlights: SpotlightItem[];
  onSelectCategory: (category: string) => void;
}

export function SpotlightCarousel({ spotlights, onSelectCategory }: SpotlightCarouselProps) {
  const activeSpotlights = spotlights.filter((s) => s.active);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (activeSpotlights.length <= 1 || paused) return;
    const timer = window.setInterval(() => {
      const container = trackRef.current;
      if (!container) return;
      const maxScroll = container.scrollWidth - container.clientWidth;
      if (maxScroll <= 8) return;
      const step = Math.max(260, Math.round(container.clientWidth * 0.72));
      if (container.scrollLeft + step >= maxScroll - 8) {
        container.scrollTo({ left: 0, behavior: 'smooth' });
      } else {
        container.scrollBy({ left: step, behavior: 'smooth' });
      }
    }, 3500);
    return () => window.clearInterval(timer);
  }, [activeSpotlights.length, paused]);

  if (activeSpotlights.length === 0) return null;

  const slideBy = (direction: 'left' | 'right') => {
    const container = trackRef.current;
    if (!container) return;
    const step = Math.max(260, Math.round(container.clientWidth * 0.75));
    container.scrollBy({
      left: direction === 'right' ? step : -step,
      behavior: 'smooth',
    });
  };

  return (
    <section
      aria-label="In the spotlight"
      className="bg-white border-b border-zinc-200/80"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={() => setPaused(true)}
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-7 sm:py-9 space-y-4">
        <div className="flex items-center justify-between gap-4">
          <h2 className="font-display text-xl sm:text-2xl font-bold text-zinc-900 tracking-tight">
            In the spotlight
          </h2>

          {activeSpotlights.length > 1 && (
            <div className="hidden sm:flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => slideBy('left')}
                aria-label="Slide spotlight left"
                className="p-2 rounded-full bg-white border border-zinc-200 hover:border-zinc-400 text-zinc-700 transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => slideBy('right')}
                aria-label="Slide spotlight right"
                className="p-2 rounded-full bg-white border border-zinc-200 hover:border-zinc-400 text-zinc-700 transition-colors cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>

        {/* Horizontal Peeking Spotlight Slider */}
        <div
          ref={trackRef}
          className="-mx-4 px-4 sm:mx-0 sm:px-0 flex flex-nowrap gap-3.5 sm:gap-5 overflow-x-auto snap-x snap-mandatory scroll-smooth pt-3 pb-2"
        >
          {activeSpotlights.map((item) => {
            const targetCat = item.categoryFilter || 'All';
            return (
              <div
                key={item.id}
                className="relative w-[82%] min-w-[270px] sm:w-[47%] lg:w-[38%] shrink-0 snap-center sm:snap-start group"
              >
                {item.badgeText?.trim() && (
                  <div className="absolute -top-2.5 left-4 z-10 bg-[#1B7A4A] text-white text-[11px] font-bold px-2.5 py-0.5 rounded-md shadow-xs whitespace-nowrap">
                    {item.badgeText.trim()}
                  </div>
                )}

                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => onSelectCategory(targetCat)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onSelectCategory(targetCat);
                    }
                  }}
                  className="relative h-48 sm:h-56 rounded-2xl overflow-hidden bg-zinc-900 border border-zinc-200/90 shadow-xs transition-all duration-200 group-hover:shadow-md cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E]"
                >
                  <ResilientImage
                    src={item.image}
                    alt={item.title}
                    fallbackLabel={item.title}
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                  <div className="absolute inset-0 bg-gradient-to-r from-black/85 via-black/50 to-black/15" />

                  <div className="absolute inset-0 flex flex-col justify-between p-5 sm:p-6 text-white max-w-[78%]">
                    <div className="space-y-1.5 pt-1">
                      {item.subtitle && (
                        <p className="text-[11px] sm:text-xs font-medium text-zinc-200 line-clamp-2">
                          {item.subtitle}
                        </p>
                      )}
                      <h3 className="font-display text-lg sm:text-xl font-bold leading-snug tracking-tight [text-wrap:balance] line-clamp-2">
                        {item.title}
                      </h3>
                    </div>

                    <div>
                      <span className="inline-flex items-center justify-center px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-zinc-950/90 hover:bg-[#0F766E] border border-white/25 rounded-xl transition-colors whitespace-nowrap">
                        {item.ctaLabel || 'Book now'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
