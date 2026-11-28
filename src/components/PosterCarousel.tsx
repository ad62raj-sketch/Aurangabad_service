import { useEffect, useState } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import type { PosterItem } from '../types.ts';
import { ResilientImage } from './ResilientImage.tsx';

interface PosterCarouselProps {
  posters: PosterItem[];
  onSelectCategory: (category: string) => void;
}

export function PosterCarousel({ posters, onSelectCategory }: PosterCarouselProps) {
  const activePosters = posters.filter((p) => p.active);
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    if (activePosters.length <= 1) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % activePosters.length);
    }, 2000);
    return () => window.clearInterval(timer);
  }, [activePosters.length]);

  if (activePosters.length === 0) return null;

  const safeIndex = activeIndex % activePosters.length;

  const handleAction = (poster: PosterItem) => {
    if (poster.categoryFilter && poster.categoryFilter !== 'All') {
      onSelectCategory(poster.categoryFilter);
    } else {
      onSelectCategory('All');
    }
    const el = document.getElementById('services');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <section aria-label="Promotional poster banners" className="bg-white border-b border-zinc-200">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
        <div className="relative rounded-2xl overflow-hidden border border-zinc-200 bg-zinc-900 shadow-sm">
          {/* Sliding track */}
          <div
            className="flex transition-transform duration-500 ease-out"
            style={{ transform: `translateX(-${safeIndex * 100}%)` }}
          >
            {activePosters.map((poster) => (
              <div
                key={poster.id}
                className="w-full shrink-0 relative h-52 sm:h-64 md:h-72 overflow-hidden"
              >
                <ResilientImage
                  src={poster.image}
                  alt={poster.title}
                  fallbackLabel={poster.title}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/45 to-black/15" />

                <div className="absolute inset-0 flex flex-col justify-center px-6 sm:px-10 md:px-14 max-w-2xl text-white">
                  <h2 className="font-display text-xl sm:text-2xl md:text-3xl font-bold tracking-tight leading-snug [text-wrap:balance]">
                    {poster.title}
                  </h2>
                  {poster.subtitle && (
                    <p className="text-xs sm:text-sm text-zinc-200 mt-2 line-clamp-2 leading-relaxed">
                      {poster.subtitle}
                    </p>
                  )}
                  <div className="mt-4">
                    <button
                      type="button"
                      onClick={() => handleAction(poster)}
                      className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold text-zinc-900 bg-white hover:bg-zinc-100 rounded-lg transition-colors cursor-pointer"
                    >
                      <span>{poster.ctaLabel || 'Book Offer'}</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Controls when multiple posters exist */}
          {activePosters.length > 1 && (
            <>
              <button
                type="button"
                onClick={() =>
                  setActiveIndex((prev) => (prev - 1 + activePosters.length) % activePosters.length)
                }
                aria-label="Previous poster"
                className="absolute left-3 top-1/2 -translate-y-1/2 p-2 rounded-full bg-black/50 hover:bg-black/75 text-white transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setActiveIndex((prev) => (prev + 1) % activePosters.length)}
                aria-label="Next poster"
                className="absolute right-3 top-1/2 -translate-y-1/2 p-2 rounded-full bg-black/50 hover:bg-black/75 text-white transition-colors cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>

              <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-2">
                {activePosters.map((poster, idx) => (
                  <button
                    key={poster.id}
                    type="button"
                    onClick={() => setActiveIndex(idx)}
                    aria-label={`Show poster ${idx + 1}: ${poster.title}`}
                    className={`h-2 rounded-full transition-all cursor-pointer ${
                      idx === safeIndex ? 'w-6 bg-white' : 'w-2 bg-white/50 hover:bg-white/80'
                    }`}
                  />
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
