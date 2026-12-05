import { ArrowLeft, ArrowRight, ShoppingBag, Wrench, X } from 'lucide-react';
import type { CategoryTileItem, ServiceItem } from '../types.ts';
import { ResilientImage } from './ResilientImage.tsx';
import { ServiceCard } from './ServiceCard.tsx';

interface CategoryServicesModalProps {
  category: string | null;
  categories: string[];
  categoryTiles: CategoryTileItem[];
  services: ServiceItem[];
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
  if (!category) return null;

  const isAll = category === 'All';
  const activeTile = !isAll
    ? categoryTiles.find((t) => t.name.trim().toLowerCase() === category.trim().toLowerCase())
    : undefined;

  const matchingServices = isAll
    ? services
    : services.filter(
        (svc) => svc.category.trim().toLowerCase() === category.trim().toLowerCase(),
      );

  return (
    <div
      className="fixed inset-0 z-50 bg-white flex flex-col w-full h-full overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-label={`${isAll ? 'All' : category} services`}
    >
      {/* Full-Screen Top Header */}
      <div className="border-b border-zinc-200 bg-white shrink-0">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3.5 sm:py-4 flex items-center justify-between gap-3">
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
                <p className="text-xs text-zinc-500 truncate mt-0.5">{activeTile.subtitle}</p>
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
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-2.5 flex items-center gap-1.5 overflow-x-auto">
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

      {/* Full-Screen Double (2-Column) Services Grid */}
      <div className="flex-1 overflow-y-auto bg-[#FAFAFA]">
        <div className="max-w-6xl mx-auto px-3 sm:px-6 py-4 sm:py-6">
          {matchingServices.length === 0 ? (
            <div className="bg-white border border-zinc-200 rounded-2xl p-8 sm:p-12 text-center space-y-4">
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
            <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-5">
              {matchingServices.map((service) => (
                <div
                  key={service.id}
                  onClick={() => onViewDetails(service)}
                  className="cursor-pointer h-full"
                >
                  <div
                    onClick={(e) => {
                      const target = e.target as HTMLElement;
                      if (target.closest('button')) {
                        e.stopPropagation();
                      }
                    }}
                    className="h-full"
                  >
                    <ServiceCard
                      service={service}
                      quantity={getCartQty(service.id)}
                      onAdd={onAdd}
                      onUpdateQty={onUpdateQty}
                      onViewDetails={onViewDetails}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Bottom Sticky Cart Bar */}
      {totalCartItems > 0 && (
        <div className="bg-[#18181B] text-white shrink-0 border-t border-zinc-800">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3.5 flex items-center justify-between gap-4">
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
  );
}
