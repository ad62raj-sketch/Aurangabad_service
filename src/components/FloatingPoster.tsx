import { useState } from 'react';
import { ChevronLeft, ChevronRight, Megaphone, X } from 'lucide-react';
import type { PosterItem } from '../types.ts';
import { ResilientImage } from './ResilientImage.tsx';

interface FloatingPosterProps {
  posters: PosterItem[];
  onSelectCategory: (category: string) => void;
}

export function FloatingPoster({ posters, onSelectCategory }: FloatingPosterProps) {
  const activePosters = posters.filter((p) => p.active);
  const [minimized, setMinimized] = useState(false);
  const [mobileExpanded, setMobileExpanded] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);

  if (activePosters.length === 0) return null;

  const safeIndex = activeIndex % activePosters.length;
  const poster = activePosters[safeIndex];

  const handleAction = () => {
    if (poster.categoryFilter && poster.categoryFilter !== 'All') {
      onSelectCategory(poster.categoryFilter);
    } else {
      onSelectCategory('All');
    }
    const el = document.getElementById('services');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
    setMobileExpanded(false);
  };

  if (minimized) {
    return (
      <button
        type="button"
        onClick={() => setMinimized(false)}
        className="fixed bottom-4 right-4 z-30 inline-flex items-center gap-2 px-3.5 py-2.5 text-xs font-semibold text-white bg-[#0F766E] hover:bg-[#0D5F58] rounded-lg shadow-lg transition-colors cursor-pointer"
      >
        <Megaphone className="w-3.5 h-3.5" />
        <span>Offers</span>
      </button>
    );
  }

  return (
    <>
      {/* Desktop Floating Poster Card */}
      <aside
        aria-label="Promotional poster"
        className="hidden sm:block fixed bottom-4 right-4 z-30 w-80 bg-white border border-zinc-200 rounded-xl shadow-xl overflow-hidden"
      >
        <div className="relative aspect-[16/9] bg-zinc-100">
          <ResilientImage
            src={poster.image}
            alt={poster.title}
            fallbackLabel={poster.title}
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-transparent" />

          <button
            type="button"
            onClick={() => setMinimized(true)}
            aria-label="Minimize poster banner"
            className="absolute top-2.5 right-2.5 p-1.5 bg-black/55 hover:bg-black/75 text-white rounded-md transition-colors cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>

          {activePosters.length > 1 && (
            <div className="absolute top-2.5 left-2.5 flex items-center gap-1">
              <button
                type="button"
                onClick={() =>
                  setActiveIndex((prev) => (prev - 1 + activePosters.length) % activePosters.length)
                }
                aria-label="Previous poster"
                className="p-1 bg-black/55 hover:bg-black/75 text-white rounded-md cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setActiveIndex((prev) => (prev + 1) % activePosters.length)}
                aria-label="Next poster"
                className="p-1 bg-black/55 hover:bg-black/75 text-white rounded-md cursor-pointer"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          <div className="absolute bottom-2.5 left-3 right-3 text-white">
            <h3 className="font-display text-sm font-bold leading-snug line-clamp-1">
              {poster.title}
            </h3>
          </div>
        </div>

        <div className="p-3.5 space-y-2.5">
          <p className="text-xs text-zinc-600 leading-relaxed line-clamp-2">
            {poster.subtitle}
          </p>
          <button
            type="button"
            onClick={handleAction}
            className="w-full py-2 px-3 text-xs font-semibold text-white bg-[#18181B] hover:bg-[#0F766E] rounded-lg transition-colors cursor-pointer"
          >
            {poster.ctaLabel || 'Book Offer'}
          </button>
        </div>
      </aside>

      {/* Mobile Compact Floating Banner (respects <=15% viewport height cap) */}
      <div className="sm:hidden fixed bottom-4 right-4 z-30">
        {!mobileExpanded ? (
          <div className="flex items-center gap-2 bg-white border border-zinc-200 rounded-xl shadow-lg p-1.5 pl-2.5 max-w-[230px]">
            <button
              type="button"
              onClick={() => setMobileExpanded(true)}
              className="flex items-center gap-2 text-left min-w-0 cursor-pointer"
            >
              <div className="w-8 h-8 rounded-md overflow-hidden bg-zinc-100 shrink-0">
                <ResilientImage src={poster.image} alt={poster.title} className="w-full h-full object-cover" />
              </div>
              <span className="text-xs font-semibold text-zinc-900 truncate">
                {poster.title}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setMinimized(true)}
              aria-label="Close offer banner"
              className="p-1.5 text-zinc-400 hover:text-zinc-800 shrink-0 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        ) : (
          <div className="w-72 bg-white border border-zinc-200 rounded-xl shadow-2xl overflow-hidden">
            <div className="relative aspect-[16/9] bg-zinc-100">
              <ResilientImage src={poster.image} alt={poster.title} className="w-full h-full object-cover" />
              <button
                type="button"
                onClick={() => setMobileExpanded(false)}
                aria-label="Collapse poster"
                className="absolute top-2 right-2 p-1.5 bg-black/60 text-white rounded-md cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="p-3 space-y-2">
              <h3 className="font-display text-sm font-bold text-zinc-900">{poster.title}</h3>
              <p className="text-xs text-zinc-600 line-clamp-2">{poster.subtitle}</p>
              <button
                type="button"
                onClick={handleAction}
                className="w-full py-2 text-xs font-semibold text-white bg-[#0F766E] rounded-lg cursor-pointer"
              >
                {poster.ctaLabel || 'Book Offer'}
              </button>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
