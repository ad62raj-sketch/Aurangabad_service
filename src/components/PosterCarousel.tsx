import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { PosterItem } from '../types.ts';
import { ResilientImage } from './ResilientImage.tsx';

interface PosterCarouselProps {
  posters: PosterItem[];
  onSelectCategory: (category: string) => void;
}

export function PosterCarousel({ posters, onSelectCategory }: PosterCarouselProps) {
  const activePosters = posters.filter((p) => p.active);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  const safeIndex = activePosters.length > 0 ? currentIndex % activePosters.length : 0;

  useEffect(() => {
    if (activePosters.length <= 1 || paused) return;
    const timer = window.setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % activePosters.length);
    }, 4500);
    return () => window.clearInterval(timer);
  }, [activePosters.length, paused]);

  if (activePosters.length === 0) return null;

  const current = activePosters[safeIndex];
  const targetCat = current.categoryFilter || 'All';

  const handlePrev = (e: React.MouseEvent) => {
    e.stopPropagation();
    setCurrentIndex((prev) => (prev - 1 + activePosters.length) % activePosters.length);
  };

  const handleNext = (e: React.MouseEvent) => {
    e.stopPropagation();
    setCurrentIndex((prev) => (prev + 1) % activePosters.length);
  };

  return (
    <section
      aria-label="Special Offer Posters"
      className="bg-[#FAFAFA] border-b border-zinc-200/80"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={() => setPaused(true)}
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-3.5">
        <div className="flex items-center justify-between gap-4">
          <h2 className="font-display text-lg sm:text-xl font-bold text-zinc-900 tracking-tight">
            Special Offers
          </h2>
          {activePosters.length > 1 && (
            <div className="flex items-center gap-1.5">
              {activePosters.map((poster, idx) => (
                <button
                  key={poster.id}
                  type="button"
                  onClick={() => setCurrentIndex(idx)}
                  aria-label={`View offer poster ${idx + 1}`}
                  className={`h-2 rounded-full transition-all cursor-pointer ${
                    idx === safeIndex ? 'w-6 bg-[#0F766E]' : 'w-2 bg-zinc-300 hover:bg-zinc-400'
                  }`}
                />
              ))}
            </div>
          )}
        </div>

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
          className="relative h-44 sm:h-56 md:h-64 rounded-2xl overflow-hidden bg-zinc-900 border border-zinc-200 shadow-xs hover:shadow-md transition-all cursor-pointer group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E]"
        >
          <ResilientImage
            src={current.image}
            alt={current.title}
            fallbackLabel={current.title}
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.02]"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-black/85 via-black/50 to-black/15" />

          <div className="absolute inset-0 flex flex-col justify-between p-5 sm:p-7 text-white max-w-xl">
            <div className="space-y-1.5">
              {current.badgeText?.trim() && (
                <span className="inline-block px-2.5 py-0.5 text-[11px] font-bold bg-[#0F766E] text-white rounded-md">
                  {current.badgeText.trim()}
                </span>
              )}
              <h3 className="font-display text-lg sm:text-2xl font-bold leading-snug tracking-tight [text-wrap:balance] line-clamp-2">
                {current.title}
              </h3>
              {current.subtitle && (
                <p className="text-xs sm:text-sm text-zinc-200 line-clamp-2">
                  {current.subtitle}
                </p>
              )}
            </div>

            <div>
              <span className="inline-flex items-center justify-center px-4 py-2 text-xs sm:text-sm font-semibold text-zinc-900 bg-white hover:bg-zinc-100 rounded-xl transition-colors whitespace-nowrap shadow-xs">
                {current.ctaLabel || 'Book now'}
              </span>
            </div>
          </div>

          {activePosters.length > 1 && (
            <>
              <button
                type="button"
                onClick={handlePrev}
                aria-label="Previous offer poster"
                className="hidden sm:flex absolute right-14 bottom-4 w-9 h-9 items-center justify-center rounded-full bg-black/55 hover:bg-black/80 text-white border border-white/20 transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={handleNext}
                aria-label="Next offer poster"
                className="hidden sm:flex absolute right-4 bottom-4 w-9 h-9 items-center justify-center rounded-full bg-black/55 hover:bg-black/80 text-white border border-white/20 transition-colors cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
