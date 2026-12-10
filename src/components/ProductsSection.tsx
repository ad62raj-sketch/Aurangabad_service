import { useMemo, useState } from 'react';
import { Minus, Package, Plus, Search, ShoppingBag, X } from 'lucide-react';
import type { ProductItem } from '../types.ts';
import { getProductCartKey } from '../utils/whatsapp.ts';
import { ResilientImage } from './ResilientImage.tsx';

export const CORE_PRODUCT_CATEGORIES = [
  'Plumber Products',
  'Electrician Items',
  'Beautician Products',
] as const;

interface ProductsSectionProps {
  products: ProductItem[];
  customCategories?: string[];
  getProductQty: (productId: string, variantId?: string) => number;
  onAddProduct: (productId: string, variantId?: string) => void;
  onUpdateQty: (cartKey: string, delta: number) => void;
  onViewProduct: (product: ProductItem, variantId?: string) => void;
}

export function ProductsSection({
  products,
  customCategories = [],
  getProductQty,
  onAddProduct,
  onUpdateQty,
  onViewProduct,
}: ProductsSectionProps) {
  const [searchInput, setSearchInput] = useState('');
  const [submittedQuery, setSubmittedQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [selectedVariantByProduct, setSelectedVariantByProduct] = useState<Record<string, string>>({});

  const activeProducts = useMemo(
    () => products.filter((p) => p.active),
    [products],
  );

  const productCategories = useMemo(() => {
    const ordered: string[] = [];
    const seen = new Set<string>();

    const preferredOrder = [...CORE_PRODUCT_CATEGORIES, ...customCategories];
    preferredOrder.forEach((rawCat) => {
      const cat = rawCat.trim();
      if (!cat || seen.has(cat.toLowerCase())) return;
      const hasItems = activeProducts.some(
        (p) => p.category.trim().toLowerCase() === cat.toLowerCase(),
      );
      if (hasItems) {
        ordered.push(cat);
        seen.add(cat.toLowerCase());
      }
    });

    activeProducts.forEach((p) => {
      const cat = p.category.trim();
      if (cat && !seen.has(cat.toLowerCase())) {
        seen.add(cat.toLowerCase());
        ordered.push(cat);
      }
    });

    return ordered;
  }, [activeProducts, customCategories]);

  const effectiveCategory =
    selectedCategory === 'All' || productCategories.includes(selectedCategory)
      ? selectedCategory
      : 'All';

  const activeSearch = (searchInput || submittedQuery).trim().toLowerCase();

  const matchingProducts = useMemo(() => {
    return activeProducts.filter((prod) => {
      const catMatch =
        effectiveCategory === 'All' ||
        prod.category.trim().toLowerCase() === effectiveCategory.toLowerCase();
      if (!catMatch) return false;
      if (!activeSearch) return true;
      return (
        prod.name.toLowerCase().includes(activeSearch) ||
        prod.category.toLowerCase().includes(activeSearch) ||
        prod.description.toLowerCase().includes(activeSearch) ||
        prod.unit.toLowerCase().includes(activeSearch)
      );
    });
  }, [activeProducts, effectiveCategory, activeSearch]);

  const groupedByCategory = useMemo(() => {
    const groups: { category: string; items: ProductItem[] }[] = [];
    const categoriesToRender =
      effectiveCategory === 'All' ? productCategories : [effectiveCategory];

    for (const cat of categoriesToRender) {
      const items = matchingProducts.filter(
        (p) => p.category.trim().toLowerCase() === cat.toLowerCase(),
      );
      if (items.length > 0) {
        groups.push({ category: cat, items });
      }
    }
    return groups;
  }, [effectiveCategory, productCategories, matchingProducts]);

  if (activeProducts.length === 0) {
    return null;
  }

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittedQuery(searchInput);
  };

  const handleClearSearch = () => {
    setSearchInput('');
    setSubmittedQuery('');
  };

  const renderProductCard = (product: ProductItem) => {
    const variants = product.variants && product.variants.length > 0 ? product.variants : [];
    const chosenVariantId = selectedVariantByProduct[product.id];
    const activeVariant =
      variants.length > 0
        ? variants.find((v) => v.id === chosenVariantId) ?? variants[0]
        : undefined;

    const sellingPrice = activeVariant ? activeVariant.discountPrice : product.discountPrice;
    const mrpPrice = activeVariant ? activeVariant.originalPrice : product.originalPrice;
    const displayUnit = activeVariant ? activeVariant.label : product.unit;
    const activeVariantId = activeVariant?.id;

    const qty = getProductQty(product.id, activeVariantId);
    const hasDiscount = mrpPrice > sellingPrice;
    const discountPercent = hasDiscount
      ? Math.round(((mrpPrice - sellingPrice) / mrpPrice) * 100)
      : 0;
    const savings = Math.max(0, mrpPrice - sellingPrice);

    return (
      <article
        key={product.id}
        className="group h-full bg-white border border-zinc-200 rounded-xl overflow-hidden flex flex-col transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
      >
        <button
          type="button"
          onClick={() => onViewProduct(product, activeVariantId)}
          className="relative aspect-[4/3] bg-[#F4F5F7] overflow-hidden w-full text-left cursor-pointer block"
        >
          <ResilientImage
            src={product.image}
            alt={product.name}
            fallbackLabel={product.name}
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
          {!product.inStock ? (
            <div className="absolute top-2 left-2 sm:top-3 sm:left-3 bg-zinc-900/90 text-white text-[10px] sm:text-xs font-semibold px-2 py-0.5 sm:py-1 rounded-md">
              Out of Stock
            </div>
          ) : (
            discountPercent > 0 && (
              <div className="absolute top-2 left-2 sm:top-3 sm:left-3 bg-[#18181B]/90 text-white text-[10px] sm:text-xs font-semibold px-2 py-0.5 sm:py-1 rounded-md tabular-nums">
                {discountPercent}% OFF
              </div>
            )
          )}
        </button>

        <div className="p-3 sm:p-4 flex-1 flex flex-col">
          <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] sm:text-xs text-zinc-500 font-medium mb-1">
            <span>{product.category}</span>
            {displayUnit && (
              <>
                <span aria-hidden="true">·</span>
                <span>{displayUnit}</span>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => onViewProduct(product, activeVariantId)}
            className="text-left cursor-pointer"
          >
            <h3 className="font-display text-sm sm:text-base font-semibold text-zinc-900 leading-snug mb-1 line-clamp-2 group-hover:text-[#0F766E] transition-colors">
              {product.name}
            </h3>
          </button>

          {product.description && (
            <p className="text-xs text-zinc-600 line-clamp-2 leading-relaxed mb-2.5">
              {product.description}
            </p>
          )}

          {variants.length > 0 && (
            <div className="flex flex-wrap gap-1.5 mb-3" role="group" aria-label={`Pack options for ${product.name}`}>
              {variants.map((variant) => {
                const isSelected = activeVariant?.id === variant.id;
                return (
                  <button
                    key={variant.id}
                    type="button"
                    onClick={() =>
                      setSelectedVariantByProduct((prev) => ({
                        ...prev,
                        [product.id]: variant.id,
                      }))
                    }
                    className={`px-2 py-1 text-[11px] font-semibold rounded-md border transition-colors whitespace-nowrap cursor-pointer ${
                      isSelected
                        ? 'bg-[#0F766E] text-white border-[#0F766E]'
                        : 'bg-zinc-50 text-zinc-700 border-zinc-200 hover:border-zinc-400'
                    }`}
                  >
                    {variant.label}
                  </button>
                );
              })}
            </div>
          )}

          <div className="mt-auto pt-2.5 border-t border-zinc-100 space-y-2.5">
            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 tabular-nums">
              <span className="text-base sm:text-lg font-bold text-zinc-900 font-mono">
                ₹{sellingPrice}
              </span>
              {hasDiscount && (
                <span className="text-xs text-zinc-400 line-through font-mono">
                  ₹{mrpPrice}
                </span>
              )}
              {savings > 0 && (
                <span className="text-[11px] font-semibold text-[#0F766E] sm:ml-auto">
                  Save ₹{savings}
                </span>
              )}
            </div>

            <p className="text-[11px] font-medium text-amber-800 leading-snug">
              Delivery Charge:{' '}
              {(product.deliveryCharge ?? 0) > 0
                ? `₹${product.deliveryCharge} + According to distance · Contact the Owner`
                : 'According to distance · Contact the Owner'}
            </p>

            {!product.inStock ? (
              <button
                type="button"
                disabled
                className="w-full py-2 px-3 text-xs font-semibold text-zinc-500 bg-zinc-100 rounded-lg cursor-not-allowed"
              >
                Currently Unavailable
              </button>
            ) : qty === 0 ? (
              <button
                type="button"
                onClick={() => onAddProduct(product.id, activeVariantId)}
                className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 sm:py-2.5 text-xs font-semibold text-white bg-[#0F766E] hover:bg-[#0D5F58] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
              >
                <ShoppingBag className="w-3.5 h-3.5" />
                <span>Add to Cart</span>
              </button>
            ) : (
              <div className="w-full inline-flex items-center justify-between bg-[#18181B] text-white rounded-lg px-2 py-1.5">
                <button
                  type="button"
                  onClick={() => onUpdateQty(getProductCartKey(product.id, activeVariantId), -1)}
                  aria-label={`Decrease quantity for ${product.name}`}
                  className="p-1 hover:bg-white/15 rounded transition-colors cursor-pointer"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="text-sm font-semibold font-mono tabular-nums px-2">
                  {qty}
                </span>
                <button
                  type="button"
                  onClick={() => onUpdateQty(getProductCartKey(product.id, activeVariantId), 1)}
                  aria-label={`Increase quantity for ${product.name}`}
                  className="p-1 hover:bg-white/15 rounded transition-colors cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        </div>
      </article>
    );
  };

  return (
    <section
      id="products"
      aria-label="Shop Products"
      className="bg-[#FAFAFA] border-b border-zinc-200/80"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-11 space-y-6">
        {/* Top Row: Title + Dedicated Product Search Bar with Search Button */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-zinc-900 tracking-tight [text-wrap:balance]">
              Shop Products &amp; Essentials
            </h2>
            <p className="text-xs sm:text-sm text-zinc-500 mt-1">
              Plumber products, electrician items &amp; beautician essentials · Delivery charge according to distance (Contact Owner)
            </p>
          </div>

          <form
            onSubmit={handleSearchSubmit}
            className="flex items-center gap-2 w-full md:w-[420px]"
          >
            <div className="flex-1 flex items-center bg-white border border-zinc-300 rounded-xl shadow-2xs focus-within:ring-2 focus-within:ring-[#0F766E] focus-within:border-transparent px-3">
              <Search className="w-4 h-4 text-zinc-400 shrink-0" />
              <input
                type="search"
                value={searchInput}
                onChange={(e) => {
                  setSearchInput(e.target.value);
                  setSubmittedQuery(e.target.value);
                }}
                placeholder="Search products (tap, MCB, serum...)"
                aria-label="Search products"
                className="flex-1 min-w-0 px-2.5 py-2.5 text-sm bg-transparent focus:outline-none"
              />
              {searchInput && (
                <button
                  type="button"
                  onClick={handleClearSearch}
                  aria-label="Clear product search"
                  className="p-1 text-zinc-400 hover:text-zinc-700 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs sm:text-sm font-semibold text-white bg-[#18181B] hover:bg-[#0F766E] rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Search className="w-4 h-4" />
              <span>Search</span>
            </button>
          </form>
        </div>

        {/* Category Filter Tabs */}
        <div
          className="flex items-center gap-2 overflow-x-auto pb-1"
          role="tablist"
          aria-label="Product categories"
        >
          <button
            type="button"
            role="tab"
            aria-selected={effectiveCategory === 'All'}
            onClick={() => setSelectedCategory('All')}
            className={`px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-xl border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              effectiveCategory === 'All'
                ? 'bg-[#18181B] text-white border-[#18181B]'
                : 'bg-white text-zinc-700 border-zinc-200 hover:border-zinc-400'
            }`}
          >
            All ({activeProducts.length})
          </button>

          {productCategories.map((cat) => {
            const count = activeProducts.filter(
              (p) => p.category.trim().toLowerCase() === cat.toLowerCase(),
            ).length;
            const isSelected = effectiveCategory.toLowerCase() === cat.toLowerCase();
            return (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => setSelectedCategory(cat)}
                className={`px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-xl border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isSelected
                    ? 'bg-[#0F766E] text-white border-[#0F766E]'
                    : 'bg-white text-zinc-700 border-zinc-200 hover:border-zinc-400'
                }`}
              >
                {cat} ({count})
              </button>
            );
          })}
        </div>

        {/* Category-Separated Product Grids */}
        {groupedByCategory.length === 0 ? (
          <div className="bg-white border border-zinc-200 rounded-2xl p-10 text-center space-y-3">
            <div className="w-11 h-11 rounded-full bg-zinc-100 text-zinc-400 flex items-center justify-center mx-auto">
              <Package className="w-5 h-5" />
            </div>
            <p className="font-display text-base font-semibold text-zinc-900">
              No products found matching your search
            </p>
            <p className="text-xs text-zinc-500">
              Try another keyword or clear your search filter to see all products.
            </p>
            <button
              type="button"
              onClick={() => {
                handleClearSearch();
                setSelectedCategory('All');
              }}
              className="px-4 py-2 text-xs font-semibold text-white bg-[#18181B] hover:bg-[#0F766E] rounded-lg transition-colors cursor-pointer"
            >
              Show All Products
            </button>
          </div>
        ) : (
          <div className="space-y-8">
            {groupedByCategory.map((group) => (
              <div key={group.category} className="space-y-3.5">
                <div className="flex items-center justify-between gap-3 border-b border-zinc-200/80 pb-2">
                  <div className="flex items-baseline gap-2.5">
                    <h3 className="font-display text-base sm:text-lg font-bold text-zinc-900 tracking-tight">
                      {group.category}
                    </h3>
                    <span className="text-xs text-zinc-500 font-medium tabular-nums">
                      {group.items.length} {group.items.length === 1 ? 'item' : 'items'}
                    </span>
                  </div>

                  {effectiveCategory === 'All' && productCategories.length > 1 && (
                    <button
                      type="button"
                      onClick={() => setSelectedCategory(group.category)}
                      className="text-xs font-semibold text-[#0F766E] hover:underline whitespace-nowrap cursor-pointer"
                    >
                      View all
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5">
                  {group.items.map(renderProductCard)}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
