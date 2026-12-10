import { useEffect, useState } from 'react';
import { Minus, Plus, ShoppingBag, Truck, X } from 'lucide-react';
import type { ProductItem } from '../types.ts';
import { getProductCartKey } from '../utils/whatsapp.ts';
import { ResilientImage } from './ResilientImage.tsx';

interface ProductDetailModalProps {
  product: ProductItem | null;
  initialVariantId?: string;
  getProductQty: (productId: string, variantId?: string) => number;
  onClose: () => void;
  onAdd: (productId: string, variantId?: string) => void;
  onUpdateQty: (cartKey: string, delta: number) => void;
  onOpenCart: () => void;
}

export function ProductDetailModal({
  product,
  initialVariantId,
  getProductQty,
  onClose,
  onAdd,
  onUpdateQty,
  onOpenCart,
}: ProductDetailModalProps) {
  const [selectedVariantId, setSelectedVariantId] = useState<string | undefined>(initialVariantId);

  useEffect(() => {
    if (!product) {
      setSelectedVariantId(undefined);
      return;
    }
    const variants = product.variants && product.variants.length > 0 ? product.variants : [];
    if (variants.length > 0) {
      const matched = initialVariantId ? variants.find((v) => v.id === initialVariantId) : undefined;
      setSelectedVariantId(matched ? matched.id : variants[0].id);
    } else {
      setSelectedVariantId(undefined);
    }
  }, [product, initialVariantId]);

  if (!product) return null;

  const variants = product.variants && product.variants.length > 0 ? product.variants : [];
  const activeVariant =
    variants.length > 0
      ? variants.find((v) => v.id === selectedVariantId) ?? variants[0]
      : undefined;

  const sellingPrice = activeVariant ? activeVariant.discountPrice : product.discountPrice;
  const mrpPrice = activeVariant ? activeVariant.originalPrice : product.originalPrice;
  const displayUnit = activeVariant ? activeVariant.label : product.unit;
  const activeVariantId = activeVariant?.id;

  const quantity = getProductQty(product.id, activeVariantId);
  const hasDiscount = mrpPrice > sellingPrice;
  const savings = Math.max(0, mrpPrice - sellingPrice);
  const cartKey = getProductCartKey(product.id, activeVariantId);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-black/55 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={product.name}
    >
      <div
        className="bg-white w-full sm:max-w-xl rounded-t-2xl sm:rounded-2xl border border-zinc-200 shadow-2xl overflow-hidden max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative aspect-[16/10] bg-[#F4F5F7] shrink-0">
          <ResilientImage
            src={product.image}
            alt={product.name}
            fallbackLabel={product.name}
            className="w-full h-full object-cover"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close product details"
            className="absolute top-3 right-3 w-9 h-9 rounded-full bg-white/95 hover:bg-white text-zinc-900 shadow flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 sm:p-6 overflow-y-auto space-y-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500 font-medium">
              <span>{product.category}</span>
              {displayUnit && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{displayUnit}</span>
                </>
              )}
              <span aria-hidden="true">·</span>
              <span className={product.inStock ? 'text-[#0F766E] font-semibold' : 'text-red-600 font-semibold'}>
                {product.inStock ? 'In Stock' : 'Out of Stock'}
              </span>
            </div>

            <h2 className="font-display text-lg sm:text-xl font-bold text-zinc-900 leading-snug">
              {product.name}
            </h2>
          </div>

          <div className="flex flex-wrap items-baseline gap-3 tabular-nums">
            <span className="font-mono text-2xl font-bold text-zinc-900">
              ₹{sellingPrice}
            </span>
            {hasDiscount && (
              <span className="font-mono text-sm text-zinc-400 line-through">
                ₹{mrpPrice}
              </span>
            )}
            {savings > 0 && (
              <span className="text-xs font-semibold text-[#0F766E]">
                You save ₹{savings}
              </span>
            )}
          </div>

          {variants.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-semibold text-zinc-700">Select Size / Weight:</p>
              <div className="flex flex-wrap gap-2">
                {variants.map((variant) => {
                  const isSelected = activeVariant?.id === variant.id;
                  return (
                    <button
                      key={variant.id}
                      type="button"
                      onClick={() => setSelectedVariantId(variant.id)}
                      className={`px-3 py-2 text-xs font-semibold rounded-xl border transition-all cursor-pointer flex items-center gap-2 tabular-nums ${
                        isSelected
                          ? 'bg-[#0F766E] text-white border-[#0F766E] shadow-xs'
                          : 'bg-zinc-50 text-zinc-800 border-zinc-200 hover:border-zinc-400'
                      }`}
                    >
                      <span>{variant.label}</span>
                      <span className={`font-mono ${isSelected ? 'text-emerald-100' : 'text-zinc-600'}`}>
                        ₹{variant.discountPrice}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {product.description && (
            <p className="text-sm text-zinc-600 leading-relaxed">{product.description}</p>
          )}

          <div className="flex items-start gap-2.5 text-xs text-amber-900 bg-amber-50/70 border border-amber-200 rounded-xl p-3">
            <Truck className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">
                Delivery Charge:{' '}
                {(product.deliveryCharge ?? 0) > 0
                  ? `₹${product.deliveryCharge} + According to distance — Contact the Owner`
                  : 'According to distance — Contact the Owner'}
              </p>
              <p className="text-[11px] text-zinc-600 mt-0.5">
                Cash on Delivery across Aurangabad · Order directly on WhatsApp
              </p>
            </div>
          </div>
        </div>

        <div className="px-5 py-4 border-t border-zinc-200 bg-zinc-50 flex items-center gap-3 shrink-0">
          {!product.inStock ? (
            <button
              type="button"
              disabled
              className="flex-1 py-3 px-4 text-sm font-semibold text-zinc-500 bg-zinc-200 rounded-xl cursor-not-allowed"
            >
              Out of Stock
            </button>
          ) : quantity === 0 ? (
            <button
              type="button"
              onClick={() => onAdd(product.id, activeVariantId)}
              className="flex-1 inline-flex items-center justify-center gap-2 py-3 px-5 text-sm font-semibold text-white bg-[#0F766E] hover:bg-[#0D5F58] rounded-xl transition-colors cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4" />
              <span>
                Add {displayUnit ? `(${displayUnit}) ` : ''}to Cart · ₹{sellingPrice}
              </span>
            </button>
          ) : (
            <>
              <div className="inline-flex items-center bg-[#18181B] text-white rounded-xl px-2 py-1.5">
                <button
                  type="button"
                  onClick={() => onUpdateQty(cartKey, -1)}
                  aria-label="Decrease quantity"
                  className="p-1.5 hover:bg-white/15 rounded cursor-pointer"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="font-mono tabular-nums text-sm font-bold px-3">
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={() => onUpdateQty(cartKey, 1)}
                  aria-label="Increase quantity"
                  className="p-1.5 hover:bg-white/15 rounded cursor-pointer"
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
                className="flex-1 py-3 px-4 text-sm font-semibold text-white bg-[#0F766E] hover:bg-[#0D5F58] rounded-xl transition-colors cursor-pointer"
              >
                Go to Cart
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
