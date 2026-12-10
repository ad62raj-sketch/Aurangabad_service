import { useEffect, useState } from 'react';
import {
  Check,
  Database,
  Edit3,
  Eye,
  EyeOff,
  ImagePlus,
  Lock,
  Plus,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import {
  deleteCategoryTileInDb,
  deleteCouponInDb,
  deletePosterInDb,
  deleteProductInDb,
  deleteServiceInDb,
  deleteSpotlightInDb,
  saveProductCategoriesInDb,
  saveSettingsInDb,
  seedInitialStoreToDb,
  seedStarterProductsOnceInDb,
  upsertCategoryTileInDb,
  upsertCouponInDb,
  upsertPosterInDb,
  upsertProductInDb,
  upsertServiceInDb,
  upsertSpotlightInDb,
} from '../services/firestoreStore.ts';
import type {
  BookingOrderRecord,
  CategoryTileItem,
  CouponAppliesTo,
  CouponItem,
  PosterItem,
  PriceListItem,
  ProductItem,
  ProductVariant,
  ServiceItem,
  SpotlightItem,
  StoreData,
} from '../types.ts';
import { resizeImageFileToDataUrl } from '../utils/imageUpload.ts';
import { CORE_PRODUCT_CATEGORIES } from './ProductsSection.tsx';
import { ResilientImage } from './ResilientImage.tsx';

interface AdminPanelProps {
  open: boolean;
  storeData: StoreData;
  dbInitialized: boolean;
  onClose: () => void;
  onLock: () => void;
}

type AdminTab =
  | 'services'
  | 'products'
  | 'categories'
  | 'posters'
  | 'spotlights'
  | 'coupons'
  | 'orders'
  | 'settings';

const DEFAULT_CATEGORIES = ['Plumbing', 'Electric', 'Cleaning', 'AC & Appliance'];

function createEmptyProduct(): ProductItem {
  return {
    id: `prod-${Date.now()}`,
    name: '',
    category: 'Plumber Products',
    description: '',
    unit: '1 Pc',
    image: '/src/assets/images/product_plumbing_faucet_1796912012439.jpg',
    originalPrice: 499,
    discountPrice: 349,
    deliveryCharge: 0,
    inStock: true,
    active: true,
    variants: [],
  };
}

function createEmptyService(defaultVisitCharge: number): ServiceItem {
  return {
    id: `svc-${Date.now()}`,
    name: '',
    category: 'Plumbing',
    description: '',
    image: '/src/assets/images/service_plumbing_1795698575213.jpg',
    originalPrice: 599,
    discountPrice: 399,
    visitingCharge: defaultVisitCharge,
    duration: '',
    priceList: [{ id: `pl-${Date.now()}`, name: '', price: 199 }],
  };
}

function createEmptyPoster(): PosterItem {
  return {
    id: `poster-${Date.now()}`,
    title: '',
    subtitle: '',
    ctaLabel: 'Explore Offers',
    badgeText: 'Limited Offer',
    categoryFilter: 'All',
    image: '/src/assets/images/poster_home_offer_1795698576892.jpg',
    active: true,
  };
}

function createEmptySpotlight(): SpotlightItem {
  return {
    id: `spotlight-${Date.now()}`,
    title: '',
    subtitle: '',
    ctaLabel: 'Book now',
    badgeText: 'Up to ₹200 off',
    categoryFilter: 'All',
    image: '/src/assets/images/spotlight_technician_offer_1796437792801.jpg',
    active: true,
  };
}

function createEmptyCategoryTile(nextOrder: number): CategoryTileItem {
  return {
    id: `cat-${Date.now()}`,
    name: '',
    subtitle: '',
    badge: '45 mins',
    image: '/src/assets/images/cat_plumbing_tools_1796437789340.jpg',
    sortOrder: nextOrder,
    active: true,
  };
}

function createEmptyCoupon(appliesTo: CouponAppliesTo = 'service'): CouponItem {
  return {
    id: `coupon-${Date.now()}`,
    code: '',
    discountAmount: 50,
    appliesTo,
    active: true,
  };
}

export function AdminPanel({
  open,
  storeData,
  dbInitialized,
  onClose,
  onLock,
}: AdminPanelProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>('services');
  const [editingService, setEditingService] = useState<ServiceItem | null>(null);
  const [isNewService, setIsNewService] = useState(false);

  const [editingProduct, setEditingProduct] = useState<ProductItem | null>(null);
  const [isNewProduct, setIsNewProduct] = useState(false);
  const [productCategoryFilter, setProductCategoryFilter] = useState<string>('All');
  const [newCategoryName, setNewCategoryName] = useState('');
  const [addingCategoryOpen, setAddingCategoryOpen] = useState(false);

  const [editingCategory, setEditingCategory] = useState<CategoryTileItem | null>(null);
  const [isNewCategory, setIsNewCategory] = useState(false);

  const [editingPoster, setEditingPoster] = useState<PosterItem | null>(null);
  const [isNewPoster, setIsNewPoster] = useState(false);

  const [editingSpotlight, setEditingSpotlight] = useState<SpotlightItem | null>(null);
  const [isNewSpotlight, setIsNewSpotlight] = useState(false);

  const [editingCoupon, setEditingCoupon] = useState<CouponItem | null>(null);
  const [isNewCoupon, setIsNewCoupon] = useState(false);
  const [couponScopeFilter, setCouponScopeFilter] = useState<'All' | CouponAppliesTo>('All');

  const [settingsDraft, setSettingsDraft] = useState(storeData.settings);
  const [bookings, setBookings] = useState<BookingOrderRecord[]>([]);
  const [loadingBookings, setLoadingBookings] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setSettingsDraft(storeData.settings);
  }, [storeData.settings]);

  useEffect(() => {
    if (!open || activeTab !== 'orders') return;
    let cancelled = false;
    setLoadingBookings(true);
    fetch('/api/admin/bookings', {
      headers: { 'x-admin-pin': '2009' },
    })
      .then((res) => (res.ok ? res.json() : { bookings: [] }))
      .then((data: { bookings?: BookingOrderRecord[] }) => {
        if (!cancelled && Array.isArray(data.bookings)) {
          setBookings(data.bookings);
        }
      })
      .catch(() => {
        if (!cancelled) setBookings([]);
      })
      .finally(() => {
        if (!cancelled) setLoadingBookings(false);
      });
    return () => {
      cancelled = true;
    };
  }, [open, activeTab]);

  if (!open) return null;

  const notify = (type: 'success' | 'error', text: string) => {
    setStatusMessage({ type, text });
    setTimeout(() => setStatusMessage(null), 4000);
  };

  const ensureInitializedThenRun = async (
    action: () => Promise<void>,
    successText: string,
    skipIdOnFirstSeed?: string,
  ): Promise<boolean> => {
    setSaving(true);
    try {
      if (!dbInitialized) {
        await seedInitialStoreToDb(storeData, { skipId: skipIdOnFirstSeed });
      } else if (storeData.settings.seededProducts !== true) {
        await seedStarterProductsOnceInDb(storeData.products, { skipId: skipIdOnFirstSeed });
      }
      await action();
      notify('success', successText);
      return true;
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Database save failed.';
      console.error('AdminPanel write error:', msg);
      notify(
        'error',
        msg.includes('Missing or insufficient permissions') || msg.includes('PERMISSION_DENIED')
          ? 'Firestore rules blocked this write.'
          : 'Could not save to Firestore database. Please try again.',
      );
      return false;
    } finally {
      setSaving(false);
    }
  };

  // --- Service Form Handlers ---
  const handleServiceImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !editingService) return;
    try {
      const dataUrl = await resizeImageFileToDataUrl(file);
      setEditingService({ ...editingService, image: dataUrl });
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Image upload failed.');
    }
  };

  const handleAddPriceListRow = () => {
    if (!editingService) return;
    const nextRow: PriceListItem = { id: `pl-${Date.now()}-${Math.floor(Math.random() * 1000)}`, name: '', price: 0 };
    setEditingService({
      ...editingService,
      priceList: [...editingService.priceList, nextRow],
    });
  };

  const handleUpdatePriceListRow = (rowId: string, field: 'name' | 'price', value: string) => {
    if (!editingService) return;
    setEditingService({
      ...editingService,
      priceList: editingService.priceList.map((row) =>
        row.id === rowId
          ? { ...row, [field]: field === 'price' ? Math.max(0, Number(value) || 0) : value }
          : row,
      ),
    });
  };

  const handleRemovePriceListRow = (rowId: string) => {
    if (!editingService) return;
    setEditingService({
      ...editingService,
      priceList: editingService.priceList.filter((r) => r.id !== rowId),
    });
  };

  const handleSaveServiceForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingService) return;
    if (!editingService.name.trim()) {
      notify('error', 'Service name is required.');
      return;
    }

    const cleanedPriceList = editingService.priceList.filter((row) => row.name.trim().length > 0);
    const cleanedService: ServiceItem = {
      ...editingService,
      name: editingService.name.trim(),
      category: editingService.category.trim() || 'General',
      description: editingService.description.trim(),
      originalPrice: Math.max(0, Number(editingService.originalPrice) || 0),
      discountPrice: Math.max(0, Number(editingService.discountPrice) || 0),
      visitingCharge: Math.max(0, Number(editingService.visitingCharge) || 0),
      priceList: cleanedPriceList,
    };

    const ok = await ensureInitializedThenRun(
      () => upsertServiceInDb(cleanedService, isNewService),
      isNewService ? 'Service added to Firestore.' : 'Service updated in Firestore.',
    );

    if (ok) {
      setEditingService(null);
      setIsNewService(false);
    }
  };

  const handleDeleteService = async (serviceId: string) => {
    await ensureInitializedThenRun(
      () => deleteServiceInDb(serviceId),
      'Service deleted from Firestore.',
      serviceId,
    );
  };

  // --- Product Form Handlers (/products) ---
  const allProductCategories = Array.from(
    new Set([
      ...CORE_PRODUCT_CATEGORIES,
      ...(storeData.settings.productCategories ?? []),
      ...storeData.products.map((p) => p.category.trim()).filter(Boolean),
    ]),
  );

  const handleAddNewProductCategory = async (applyToEditingProduct = false) => {
    const trimmed = newCategoryName.trim().slice(0, 60);
    if (!trimmed) {
      notify('error', 'Please enter a category name.');
      return;
    }

    const exists = allProductCategories.some(
      (c) => c.toLowerCase() === trimmed.toLowerCase(),
    );
    const updatedList = exists ? allProductCategories : [...allProductCategories, trimmed];

    const ok = await ensureInitializedThenRun(
      () => saveProductCategoriesInDb(updatedList, storeData.settings),
      `Category "${trimmed}" added to Firestore.`,
    );

    if (ok) {
      if (applyToEditingProduct && editingProduct) {
        setEditingProduct({ ...editingProduct, category: trimmed });
      } else {
        setProductCategoryFilter(trimmed);
      }
      setNewCategoryName('');
      setAddingCategoryOpen(false);
    }
  };

  const handleProductImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !editingProduct) return;
    try {
      const dataUrl = await resizeImageFileToDataUrl(file);
      setEditingProduct({ ...editingProduct, image: dataUrl });
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Product image upload failed.');
    }
  };

  const handleAddProductVariant = () => {
    if (!editingProduct) return;
    const current = editingProduct.variants ? [...editingProduct.variants] : [];
    if (current.length >= 20) return;

    if (current.length === 0) {
      // Seed first row with current single-pack price + second empty weight/size option
      current.push({
        id: `var-${Date.now()}-1`,
        label: editingProduct.unit.trim() || '50g',
        originalPrice: Math.max(0, Number(editingProduct.originalPrice) || 0),
        discountPrice: Math.max(0, Number(editingProduct.discountPrice) || 0),
      });
      current.push({
        id: `var-${Date.now()}-2`,
        label: '100g',
        originalPrice: Math.max(0, (Number(editingProduct.originalPrice) || 0) * 2),
        discountPrice: Math.max(0, (Number(editingProduct.discountPrice) || 0) * 2),
      });
    } else {
      current.push({
        id: `var-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        label: '',
        originalPrice: Math.max(0, Number(editingProduct.originalPrice) || 0),
        discountPrice: Math.max(0, Number(editingProduct.discountPrice) || 0),
      });
    }

    setEditingProduct({
      ...editingProduct,
      variants: current,
    });
  };

  const handleUpdateProductVariant = (
    variantId: string,
    field: keyof Omit<ProductVariant, 'id'>,
    value: string,
  ) => {
    if (!editingProduct) return;
    const updated = (editingProduct.variants ?? []).map((v) =>
      v.id === variantId
        ? {
            ...v,
            [field]: field === 'label' ? value : Math.max(0, Number(value) || 0),
          }
        : v,
    );
    setEditingProduct({ ...editingProduct, variants: updated });
  };

  const handleRemoveProductVariant = (variantId: string) => {
    if (!editingProduct) return;
    setEditingProduct({
      ...editingProduct,
      variants: (editingProduct.variants ?? []).filter((v) => v.id !== variantId),
    });
  };

  const handleSaveProductForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProduct) return;
    if (!editingProduct.name.trim()) {
      notify('error', 'Product name is required.');
      return;
    }

    const cleanedCategory = editingProduct.category.trim() || 'Plumber Products';
    const cleanedVariants = (editingProduct.variants ?? [])
      .filter((v) => v.label.trim().length > 0)
      .slice(0, 20)
      .map((v, idx) => ({
        id: v.id || `var-${Date.now()}-${idx}`,
        label: v.label.trim(),
        originalPrice: Math.max(0, Number(v.originalPrice) || 0),
        discountPrice: Math.max(0, Number(v.discountPrice) || 0),
      }));

    const firstVariant = cleanedVariants[0];
    const cleanedProduct: ProductItem = {
      ...editingProduct,
      name: editingProduct.name.trim(),
      category: cleanedCategory,
      description: editingProduct.description.trim(),
      unit: firstVariant ? firstVariant.label : editingProduct.unit.trim() || '1 Pc',
      originalPrice: firstVariant
        ? firstVariant.originalPrice
        : Math.max(0, Number(editingProduct.originalPrice) || 0),
      discountPrice: firstVariant
        ? firstVariant.discountPrice
        : Math.max(0, Number(editingProduct.discountPrice) || 0),
      deliveryCharge: Math.max(0, Number(editingProduct.deliveryCharge) || 0),
      inStock: Boolean(editingProduct.inStock),
      active: Boolean(editingProduct.active),
      variants: cleanedVariants,
    };

    const categoryAlreadySaved = allProductCategories.some(
      (c) => c.toLowerCase() === cleanedCategory.toLowerCase(),
    );

    const ok = await ensureInitializedThenRun(
      async () => {
        if (!categoryAlreadySaved) {
          await saveProductCategoriesInDb(
            [...allProductCategories, cleanedCategory],
            storeData.settings,
          );
        }
        await upsertProductInDb(cleanedProduct, isNewProduct);
      },
      isNewProduct ? 'Product added to Firestore.' : 'Product updated in Firestore.',
    );

    if (ok) {
      setEditingProduct(null);
      setIsNewProduct(false);
    }
  };

  const handleToggleProductActive = async (product: ProductItem) => {
    await ensureInitializedThenRun(
      () => upsertProductInDb({ ...product, active: !product.active }, false),
      'Product visibility updated live.',
    );
  };

  const handleToggleProductInStock = async (product: ProductItem) => {
    await ensureInitializedThenRun(
      () => upsertProductInDb({ ...product, inStock: !product.inStock }, false),
      product.inStock ? 'Marked Out of Stock.' : 'Marked In Stock.',
    );
  };

  const handleDeleteProduct = async (productId: string) => {
    await ensureInitializedThenRun(
      () => deleteProductInDb(productId),
      'Product deleted from Firestore.',
      productId,
    );
  };

  // --- Category Tile Form Handlers ---
  const handleCategoryImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !editingCategory) return;
    try {
      const dataUrl = await resizeImageFileToDataUrl(file);
      setEditingCategory({ ...editingCategory, image: dataUrl });
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Category image upload failed.');
    }
  };

  const handleSaveCategoryForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCategory) return;
    if (!editingCategory.name.trim()) {
      notify('error', 'Category name is required.');
      return;
    }

    const cleanedCategory: CategoryTileItem = {
      ...editingCategory,
      name: editingCategory.name.trim(),
      subtitle: editingCategory.subtitle.trim(),
      badge: editingCategory.badge.trim(),
      sortOrder: Math.max(0, Number(editingCategory.sortOrder) || 0),
    };

    const ok = await ensureInitializedThenRun(
      () => upsertCategoryTileInDb(cleanedCategory, isNewCategory),
      isNewCategory ? 'Category tile added to Firestore.' : 'Category tile updated in Firestore.',
    );

    if (ok) {
      setEditingCategory(null);
      setIsNewCategory(false);
    }
  };

  const handleToggleCategoryActive = async (category: CategoryTileItem) => {
    await ensureInitializedThenRun(
      () => upsertCategoryTileInDb({ ...category, active: !category.active }, false),
      'Category visibility updated live.',
    );
  };

  const handleDeleteCategory = async (categoryId: string) => {
    await ensureInitializedThenRun(
      () => deleteCategoryTileInDb(categoryId),
      'Category tile deleted from Firestore.',
      categoryId,
    );
  };

  // --- Offer Poster Handlers (/posters) ---
  const handlePosterImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !editingPoster) return;
    try {
      const dataUrl = await resizeImageFileToDataUrl(file);
      setEditingPoster({ ...editingPoster, image: dataUrl });
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Offer poster image upload failed.');
    }
  };

  const handleSavePosterForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPoster) return;
    if (!editingPoster.title.trim()) {
      notify('error', 'Offer poster title is required.');
      return;
    }

    const cleanedPoster: PosterItem = {
      ...editingPoster,
      title: editingPoster.title.trim(),
      subtitle: editingPoster.subtitle.trim(),
      ctaLabel: editingPoster.ctaLabel.trim() || 'Book now',
      badgeText: (editingPoster.badgeText || '').trim(),
    };

    const ok = await ensureInitializedThenRun(
      () => upsertPosterInDb(cleanedPoster, isNewPoster),
      isNewPoster ? 'Offer poster added to Firestore.' : 'Offer poster updated in Firestore.',
    );

    if (ok) {
      setEditingPoster(null);
      setIsNewPoster(false);
    }
  };

  const handleTogglePosterActive = async (poster: PosterItem) => {
    await ensureInitializedThenRun(
      () => upsertPosterInDb({ ...poster, active: !poster.active }, false),
      'Offer poster visibility updated live.',
    );
  };

  const handleDeletePoster = async (posterId: string) => {
    await ensureInitializedThenRun(
      () => deletePosterInDb(posterId),
      'Offer poster deleted from Firestore.',
      posterId,
    );
  };

  // --- In the Spotlight Slide Handlers (/spotlights) ---
  const handleSpotlightImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !editingSpotlight) return;
    try {
      const dataUrl = await resizeImageFileToDataUrl(file);
      setEditingSpotlight({ ...editingSpotlight, image: dataUrl });
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Spotlight image upload failed.');
    }
  };

  const handleSaveSpotlightForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSpotlight) return;
    if (!editingSpotlight.title.trim()) {
      notify('error', 'Spotlight title is required.');
      return;
    }

    const cleanedSpotlight: SpotlightItem = {
      ...editingSpotlight,
      title: editingSpotlight.title.trim(),
      subtitle: editingSpotlight.subtitle.trim(),
      ctaLabel: editingSpotlight.ctaLabel.trim() || 'Book now',
      badgeText: (editingSpotlight.badgeText || '').trim(),
    };

    const ok = await ensureInitializedThenRun(
      () => upsertSpotlightInDb(cleanedSpotlight, isNewSpotlight),
      isNewSpotlight ? 'Spotlight card added to Firestore.' : 'Spotlight card updated in Firestore.',
    );

    if (ok) {
      setEditingSpotlight(null);
      setIsNewSpotlight(false);
    }
  };

  const handleToggleSpotlightActive = async (item: SpotlightItem) => {
    await ensureInitializedThenRun(
      () => upsertSpotlightInDb({ ...item, active: !item.active }, false),
      'Spotlight visibility updated live.',
    );
  };

  const handleDeleteSpotlight = async (spotlightId: string) => {
    await ensureInitializedThenRun(
      () => deleteSpotlightInDb(spotlightId),
      'Spotlight card deleted from Firestore.',
      spotlightId,
    );
  };

  // --- Coupon Form Handlers ---
  const handleSaveCouponForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCoupon) return;
    const cleanCode = editingCoupon.code.trim().toUpperCase();
    if (!cleanCode) {
      notify('error', 'Coupon name / code is required.');
      return;
    }

    const cleanedCoupon: CouponItem = {
      ...editingCoupon,
      code: cleanCode,
      discountAmount: Math.max(1, Number(editingCoupon.discountAmount) || 0),
      appliesTo: editingCoupon.appliesTo === 'product' ? 'product' : 'service',
    };

    const ok = await ensureInitializedThenRun(
      () => upsertCouponInDb(cleanedCoupon, isNewCoupon),
      isNewCoupon ? 'Coupon saved to Firestore.' : 'Coupon updated in Firestore.',
    );

    if (ok) {
      setEditingCoupon(null);
      setIsNewCoupon(false);
    }
  };

  const handleToggleCouponActive = async (coupon: CouponItem) => {
    await ensureInitializedThenRun(
      () => upsertCouponInDb({ ...coupon, active: !coupon.active }, false),
      'Coupon status updated live.',
    );
  };

  const handleDeleteCoupon = async (couponId: string) => {
    await ensureInitializedThenRun(
      () => deleteCouponInDb(couponId),
      'Coupon deleted from Firestore.',
      couponId,
    );
  };

  // --- Settings Save ---
  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    await ensureInitializedThenRun(
      () => saveSettingsInDb(settingsDraft),
      'Store settings saved to Firestore.',
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/55 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Admin control panel"
    >
      <div className="bg-white border border-zinc-200 rounded-2xl w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="px-6 py-4 border-b border-zinc-200 flex items-center justify-between gap-4 bg-zinc-50 shrink-0">
          <div className="flex items-center gap-3">
            <img
              src="/assets/aistudio/Screenshot_2026_0927_113853_f7dc6904.png"
              alt="Aurangabad Service Logo"
              className="h-9 w-auto rounded border border-zinc-200 object-contain bg-white"
            />
            <div>
              <h2 className="font-display text-base font-bold text-zinc-900">
                Admin Control Panel
              </h2>
              <p className="text-xs text-zinc-500 flex items-center gap-1.5">
                <Database className="w-3.5 h-3.5 text-[#0F766E]" />
                <span>Connected to Firestore · All edits sync live across devices</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onLock}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-zinc-700 bg-white border border-zinc-200 hover:bg-zinc-100 rounded-lg cursor-pointer"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>Lock</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close admin panel"
              className="p-2 text-zinc-500 hover:text-zinc-900 hover:bg-zinc-200 rounded-lg cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="px-6 pt-3 border-b border-zinc-200 flex items-center justify-between gap-4 bg-white shrink-0 overflow-x-auto">
          <div className="flex items-center gap-1">
            {(
              [
                { id: 'services', label: `Services (${storeData.services.length})` },
                { id: 'products', label: `Products (${storeData.products.length})` },
                { id: 'categories', label: `Category Tiles (${storeData.categories.length})` },
                { id: 'posters', label: `Offer Posters (${storeData.posters.length})` },
                { id: 'spotlights', label: `In the Spotlight (${storeData.spotlights.length})` },
                { id: 'coupons', label: `Coupons (${storeData.coupons.length})` },
                { id: 'orders', label: 'Orders & Bookings' },
                { id: 'settings', label: 'Store Settings' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setActiveTab(tab.id);
                  setEditingService(null);
                  setEditingProduct(null);
                  setEditingCategory(null);
                  setEditingPoster(null);
                  setEditingSpotlight(null);
                  setEditingCoupon(null);
                }}
                className={`px-4 py-2.5 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
                  activeTab === tab.id
                    ? 'border-[#0F766E] text-[#0F766E]'
                    : 'border-transparent text-zinc-500 hover:text-zinc-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {statusMessage && (
            <div
              className={`text-xs font-medium px-3 py-1 rounded-md mb-2 ${
                statusMessage.type === 'success'
                  ? 'bg-emerald-50 text-[#0F766E]'
                  : 'bg-red-50 text-red-700'
              }`}
            >
              {statusMessage.text}
            </div>
          )}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6">
          {/* SERVICES TAB */}
          {activeTab === 'services' && !editingService && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-sm font-bold text-zinc-900">
                  All Services &amp; Rate Cards
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    setIsNewService(true);
                    setEditingService(createEmptyService(storeData.settings.defaultVisitingCharge));
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#0F766E] hover:bg-[#0D5F58] rounded-lg cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add New Service</span>
                </button>
              </div>

              <div className="divide-y divide-zinc-200 border border-zinc-200 rounded-xl overflow-hidden">
                {storeData.services.map((svc) => (
                  <div
                    key={svc.id}
                    className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white hover:bg-zinc-50/70"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div className="w-16 h-12 rounded-lg overflow-hidden bg-zinc-100 shrink-0">
                        <ResilientImage src={svc.image} alt={svc.name} className="w-full h-full object-cover" />
                      </div>
                      <div className="min-w-0">
                        <h4 className="text-sm font-semibold text-zinc-900 truncate">{svc.name}</h4>
                        <p className="text-xs text-zinc-500 mt-0.5 tabular-nums">
                          {svc.category} · Discount ₹{svc.discountPrice}{' '}
                          <span className="line-through text-zinc-400">₹{svc.originalPrice}</span> · Visit{' '}
                          {svc.visitingCharge > 0 ? `₹${svc.visitingCharge}` : 'Free'} · {svc.priceList.length} rate items
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setIsNewService(false);
                          setEditingService(JSON.parse(JSON.stringify(svc)) as ServiceItem);
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-zinc-700 bg-zinc-100 hover:bg-zinc-200 rounded-lg cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => handleDeleteService(svc.id)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-red-700 bg-red-50 hover:bg-red-100 rounded-lg cursor-pointer disabled:opacity-60"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Delete</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ADD / EDIT SERVICE FORM */}
          {activeTab === 'services' && editingService && (
            <form onSubmit={handleSaveServiceForm} className="space-y-6">
              <div className="flex items-center justify-between pb-3 border-b border-zinc-200">
                <h3 className="font-display text-base font-bold text-zinc-900">
                  {isNewService ? 'Add New Service' : `Edit: ${editingService.name}`}
                </h3>
                <button
                  type="button"
                  onClick={() => setEditingService(null)}
                  className="text-xs font-medium text-zinc-600 hover:text-zinc-900 cursor-pointer"
                >
                  Back to list
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {/* Photo Upload */}
                <div className="space-y-3">
                  <label className="block text-xs font-semibold text-zinc-700">Service Photo</label>
                  <div className="aspect-[4/3] rounded-xl overflow-hidden bg-zinc-100 border border-zinc-200">
                    <ResilientImage
                      src={editingService.image}
                      alt={editingService.name || 'Service preview'}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <label className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold text-zinc-800 bg-zinc-100 hover:bg-zinc-200 rounded-lg cursor-pointer transition-colors">
                    <ImagePlus className="w-4 h-4" />
                    <span>Upload Photo from Device</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleServiceImageUpload}
                      className="hidden"
                    />
                  </label>
                </div>

                {/* Core Fields */}
                <div className="md:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-zinc-700 mb-1">Service Name *</label>
                    <input
                      type="text"
                      required
                      maxLength={140}
                      value={editingService.name}
                      onChange={(e) => setEditingService({ ...editingService, name: e.target.value })}
                      placeholder="e.g. Tap & Pipe Leakage Repair"
                      className="w-full px-3.5 py-2 text-sm border border-zinc-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-zinc-700 mb-1">Category *</label>
                    <input
                      type="text"
                      maxLength={60}
                      list="service-categories-list"
                      value={editingService.category}
                      onChange={(e) => setEditingService({ ...editingService, category: e.target.value })}
                      placeholder="Plumbing / Electric / Cleaning"
                      className="w-full px-3.5 py-2 text-sm border border-zinc-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
                    />
                    <datalist id="service-categories-list">
                      {DEFAULT_CATEGORIES.map((cat) => (
                        <option key={cat} value={cat} />
                      ))}
                    </datalist>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-zinc-700 mb-1">
                      Visiting Charge (₹, 0 for Free)
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={100000}
                      value={editingService.visitingCharge}
                      onChange={(e) =>
                        setEditingService({ ...editingService, visitingCharge: Number(e.target.value) })
                      }
                      className="w-full px-3.5 py-2 text-sm font-mono border border-zinc-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-zinc-700 mb-1">
                      Original Price (Cut Price ₹) *
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={1000000}
                      required
                      value={editingService.originalPrice}
                      onChange={(e) =>
                        setEditingService({ ...editingService, originalPrice: Number(e.target.value) })
                      }
                      className="w-full px-3.5 py-2 text-sm font-mono border border-zinc-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-zinc-700 mb-1">
                      Discount Price (Selling ₹) *
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={1000000}
                      required
                      value={editingService.discountPrice}
                      onChange={(e) =>
                        setEditingService({ ...editingService, discountPrice: Number(e.target.value) })
                      }
                      className="w-full px-3.5 py-2 text-sm font-mono border border-zinc-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <p className="text-xs text-zinc-600 tabular-nums">
                      Price Preview:{' '}
                      <strong className="font-mono text-zinc-900">₹{editingService.discountPrice}</strong>{' '}
                      {editingService.originalPrice > editingService.discountPrice && (
                        <span className="line-through text-zinc-400 font-mono">
                          ₹{editingService.originalPrice}
                        </span>
                      )}
                    </p>
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-zinc-700 mb-1">Description</label>
                    <textarea
                      rows={2}
                      maxLength={600}
                      value={editingService.description}
                      onChange={(e) => setEditingService({ ...editingService, description: e.target.value })}
                      placeholder="Short summary of what is included in this service..."
                      className="w-full px-3.5 py-2 text-sm border border-zinc-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
                    />
                  </div>
                </div>
              </div>

              {/* Price List / Rate Card Editor */}
              <div className="border-t border-zinc-200 pt-5 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="font-display text-sm font-bold text-zinc-900">
                      Price List / Rate Card Items
                    </h4>
                    <p className="text-xs text-zinc-500">
                      Itemized sub-task rates shown when customers click Rate Card
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleAddPriceListRow}
                    disabled={editingService.priceList.length >= 30}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-zinc-800 bg-zinc-100 hover:bg-zinc-200 rounded-lg cursor-pointer disabled:opacity-50"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Row</span>
                  </button>
                </div>

                <div className="space-y-2">
                  {editingService.priceList.map((row) => (
                    <div key={row.id} className="flex items-center gap-2.5">
                      <input
                        type="text"
                        maxLength={160}
                        value={row.name}
                        onChange={(e) => handleUpdatePriceListRow(row.id, 'name', e.target.value)}
                        placeholder="Task / Item name (e.g. Tap Replacement)"
                        className="flex-1 px-3 py-2 text-sm border border-zinc-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
                      />
                      <div className="relative w-32">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-zinc-500">₹</span>
                        <input
                          type="number"
                          min={0}
                          max={1000000}
                          value={row.price}
                          onChange={(e) => handleUpdatePriceListRow(row.id, 'price', e.target.value)}
                          className="w-full pl-7 pr-3 py-2 text-sm font-mono border border-zinc-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemovePriceListRow(row.id)}
                        aria-label="Remove price row"
                        className="p-2 text-zinc-400 hover:text-red-600 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-zinc-200">
                <button
                  type="button"
                  onClick={() => setEditingService(null)}
                  className="px-4 py-2 text-sm font-medium text-zinc-700 bg-zinc-100 hover:bg-zinc-200 rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 px-5 py-2 text-sm font-semibold text-white bg-[#0F766E] hover:bg-[#0D5F58] rounded-lg cursor-pointer disabled:opacity-60"
                >
                  <Check className="w-4 h-4" />
                  <span>{saving ? 'Saving...' : 'Save Service'}</span>
                </button>
              </div>
            </form>
          )}

          {/* PRODUCTS LIST TAB (/products) */}
          {activeTab === 'products' && !editingProduct && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="font-display text-sm font-bold text-zinc-900">
                    Shop Products &amp; Categories
                  </h3>
                  <p className="text-xs text-zinc-500">
                    Add products with multiple pack/weight options (50g, 100g, 250g) or create new product categories
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('coupons');
                      setCouponScopeFilter('product');
                      setIsNewCoupon(true);
                      setEditingCoupon(createEmptyCoupon('product'));
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#0F766E] bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 rounded-lg cursor-pointer"
                  >
                    <Tag className="w-3.5 h-3.5" />
                    <span>+ Product Coupon</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setAddingCategoryOpen((prev) => !prev)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-zinc-800 bg-zinc-100 hover:bg-zinc-200 rounded-lg cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add New Category</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsNewProduct(true);
                      setEditingProduct({
                        ...createEmptyProduct(),
                        category:
                          productCategoryFilter !== 'All'
                            ? productCategoryFilter
                            : 'Plumber Products',
                      });
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#0F766E] hover:bg-[#0D5F58] rounded-lg cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Add New Product</span>
                  </button>
                </div>
              </div>

              {/* Inline New Category Creator */}
              {addingCategoryOpen && (
                <div className="bg-zinc-50 border border-zinc-200 rounded-xl p-3.5 flex flex-col sm:flex-row sm:items-center gap-2.5">
                  <input
                    type="text"
                    maxLength={60}
                    value={newCategoryName}
                    onChange={(e) => setNewCategoryName(e.target.value)}
                    placeholder="Enter new product category name (e.g. Hardware Items, Cleaning Liquids)"
                    className="flex-1 px-3.5 py-2 text-sm bg-white border border-zinc-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
                  />
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => handleAddNewProductCategory(false)}
                      className="px-4 py-2 text-xs font-semibold text-white bg-[#0F766E] hover:bg-[#0D5F58] rounded-lg cursor-pointer disabled:opacity-60"
                    >
                      Save Category
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setAddingCategoryOpen(false);
                        setNewCategoryName('');
                      }}
                      className="px-3 py-2 text-xs font-medium text-zinc-600 hover:text-zinc-900 cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}

              {/* Category Filter Chips */}
              <div className="flex flex-wrap items-center gap-2">
                {['All', ...allProductCategories].map((cat) => {
                  const count =
                    cat === 'All'
                      ? storeData.products.length
                      : storeData.products.filter(
                          (p) => p.category.trim().toLowerCase() === cat.toLowerCase(),
                        ).length;
                  const active = productCategoryFilter.toLowerCase() === cat.toLowerCase();
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setProductCategoryFilter(cat)}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#18181B] text-white border-[#18181B]'
                          : 'bg-zinc-50 text-zinc-700 border-zinc-200 hover:border-zinc-400'
                      }`}
                    >
                      {cat} ({count})
                    </button>
                  );
                })}
              </div>

              {(() => {
                const visibleList = storeData.products.filter(
                  (p) =>
                    productCategoryFilter === 'All' ||
                    p.category.trim().toLowerCase() === productCategoryFilter.toLowerCase(),
                );
                if (visibleList.length === 0) {
                  return (
                    <div className="border border-zinc-200 rounded-xl p-8 text-center text-sm text-zinc-500">
                      No products in this category yet. Click Add New Product to create one.
                    </div>
                  );
                }
                return (
                  <div className="divide-y divide-zinc-200 border border-zinc-200 rounded-xl overflow-hidden">
                    {visibleList.map((prod) => (
                      <div
                        key={prod.id}
                        className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white hover:bg-zinc-50/70"
                      >
                        <div className="flex items-center gap-3.5 min-w-0">
                          <div className="w-16 h-12 rounded-lg overflow-hidden bg-zinc-100 shrink-0">
                            <ResilientImage
                              src={prod.image}
                              alt={prod.name}
                              className="w-full h-full object-cover"
                            />
                          </div>
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <h4 className="text-sm font-semibold text-zinc-900 truncate">
                                {prod.name}
                              </h4>
                              <span className="px-2 py-0.5 text-[10px] font-bold rounded bg-zinc-100 text-zinc-700">
                                {prod.category}
                              </span>
                              {!prod.inStock && (
                                <span className="px-2 py-0.5 text-[10px] font-bold rounded bg-red-50 text-red-700">
                                  Out of Stock
                                </span>
                              )}
                            </div>
                            {prod.variants && prod.variants.length > 0 ? (
                              <p className="text-xs text-zinc-600 mt-0.5 tabular-nums truncate">
                                {prod.variants.map((v) => `${v.label}: ₹${v.discountPrice}`).join(' · ')}
                              </p>
                            ) : (
                              <p className="text-xs text-zinc-500 mt-0.5 tabular-nums">
                                {prod.unit || '1 Pc'} · Price ₹{prod.discountPrice}{' '}
                                {prod.originalPrice > prod.discountPrice && (
                                  <span className="line-through text-zinc-400">
                                    ₹{prod.originalPrice}
                                  </span>
                                )}
                              </p>
                            )}
                            <p className="text-[11px] text-amber-800 font-medium mt-0.5">
                              Delivery:{' '}
                              {(prod.deliveryCharge ?? 0) > 0
                                ? `₹${prod.deliveryCharge} + According to distance (Contact Owner)`
                                : 'According to distance — Contact the Owner'}
                            </p>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          <button
                            type="button"
                            disabled={saving}
                            onClick={() => handleToggleProductInStock(prod)}
                            className={`px-2.5 py-1.5 text-xs font-semibold rounded-lg cursor-pointer ${
                              prod.inStock
                                ? 'bg-emerald-50 text-[#0F766E]'
                                : 'bg-amber-50 text-amber-800'
                            }`}
                          >
                            {prod.inStock ? 'In Stock' : 'Out of Stock'}
                          </button>
                          <button
                            type="button"
                            disabled={saving}
                            onClick={() => handleToggleProductActive(prod)}
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg cursor-pointer ${
                              prod.active
                                ? 'bg-emerald-50 text-[#0F766E]'
                                : 'bg-zinc-100 text-zinc-600'
                            }`}
                          >
                            {prod.active ? (
                              <Eye className="w-3.5 h-3.5" />
                            ) : (
                              <EyeOff className="w-3.5 h-3.5" />
                            )}
                            <span>{prod.active ? 'Visible' : 'Hidden'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setIsNewProduct(false);
                              setEditingProduct({
                                ...prod,
                                variants: prod.variants ? [...prod.variants] : [],
                              });
                            }}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-zinc-700 bg-zinc-100 hover:bg-zinc-200 rounded-lg cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            disabled={saving}
                            onClick={() => handleDeleteProduct(prod.id)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-red-700 bg-red-50 hover:bg-red-100 rounded-lg cursor-pointer disabled:opacity-60"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Delete</span>
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                );
              })()}
            </div>
          )}

          {/* ADD / EDIT PRODUCT FORM */}
          {activeTab === 'products' && editingProduct && (
            <form onSubmit={handleSaveProductForm} className="space-y-6">
              <div className="flex items-center justify-between pb-3 border-b border-zinc-200">
                <h3 className="font-display text-base font-bold text-zinc-900">
                  {isNewProduct ? 'Add New Product' : `Edit Product: ${editingProduct.name}`}
                </h3>
                <button
                  type="button"
                  onClick={() => setEditingProduct(null)}
                  className="text-xs font-medium text-zinc-600 hover:text-zinc-900 cursor-pointer"
                >
                  Back to list
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="space-y-3">
                  <label className="block text-xs font-semibold text-zinc-700">Product Photo</label>
                  <div className="aspect-[4/3] rounded-xl overflow-hidden bg-zinc-100 border border-zinc-200">
                    <ResilientImage
                      src={editingProduct.image}
                      alt={editingProduct.name || 'Product preview'}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <label className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold text-zinc-800 bg-zinc-100 hover:bg-zinc-200 rounded-lg cursor-pointer transition-colors">
                    <ImagePlus className="w-4 h-4" />
                    <span>Upload Photo from Device</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleProductImageUpload}
                      className="hidden"
                    />
                  </label>
                </div>

                <div className="md:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-zinc-700 mb-1">
                      Product Name *
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={140}
                      value={editingProduct.name}
                      onChange={(e) =>
                        setEditingProduct({ ...editingProduct, name: e.target.value })
                      }
                      placeholder="e.g. Facial Scrub Cream / Waterproof Sealant"
                      className="w-full px-3.5 py-2 text-sm border border-zinc-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
                    />
                  </div>

                  <div className="sm:col-span-2 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <label className="block text-xs font-medium text-zinc-700">
                        Product Category *
                      </label>
                      <button
                        type="button"
                        onClick={() => setAddingCategoryOpen((prev) => !prev)}
                        className="text-xs font-semibold text-[#0F766E] hover:underline cursor-pointer"
                      >
                        + Create New Category
                      </button>
                    </div>

                    {addingCategoryOpen && (
                      <div className="flex items-center gap-2 bg-zinc-50 border border-zinc-200 rounded-lg p-2.5">
                        <input
                          type="text"
                          maxLength={60}
                          value={newCategoryName}
                          onChange={(e) => setNewCategoryName(e.target.value)}
                          placeholder="New category name..."
                          className="flex-1 px-3 py-1.5 text-sm bg-white border border-zinc-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
                        />
                        <button
                          type="button"
                          disabled={saving}
                          onClick={() => handleAddNewProductCategory(true)}
                          className="px-3 py-1.5 text-xs font-semibold text-white bg-[#0F766E] hover:bg-[#0D5F58] rounded-lg cursor-pointer disabled:opacity-60"
                        >
                          Add &amp; Select
                        </button>
                      </div>
                    )}

                    <div className="flex flex-wrap gap-1.5">
                      {allProductCategories.map((cat) => (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => setEditingProduct({ ...editingProduct, category: cat })}
                          className={`px-2.5 py-1 text-xs font-semibold rounded-md border transition-colors cursor-pointer ${
                            editingProduct.category.trim().toLowerCase() === cat.toLowerCase()
                              ? 'bg-[#0F766E] text-white border-[#0F766E]'
                              : 'bg-zinc-50 text-zinc-700 border-zinc-200 hover:border-zinc-400'
                          }`}
                        >
                          {cat}
                        </button>
                      ))}
                    </div>
                    <input
                      type="text"
                      required
                      maxLength={60}
                      list="product-categories-list"
                      value={editingProduct.category}
                      onChange={(e) =>
                        setEditingProduct({ ...editingProduct, category: e.target.value })
                      }
                      placeholder="Select above or type a new category name"
                      className="w-full px-3.5 py-2 text-sm border border-zinc-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
                    />
                    <datalist id="product-categories-list">
                      {allProductCategories.map((cat) => (
                        <option key={cat} value={cat} />
                      ))}
                    </datalist>
                  </div>

                  {(!editingProduct.variants || editingProduct.variants.length === 0) && (
                    <>
                      <div>
                        <label className="block text-xs font-medium text-zinc-700 mb-1">
                          Unit / Pack Size
                        </label>
                        <input
                          type="text"
                          maxLength={40}
                          value={editingProduct.unit}
                          onChange={(e) =>
                            setEditingProduct({ ...editingProduct, unit: e.target.value })
                          }
                          placeholder="e.g. 50g, 100g, 1 Pc"
                          className="w-full px-3.5 py-2 text-sm border border-zinc-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-zinc-700 mb-1">
                          Original Price (MRP ₹) *
                        </label>
                        <input
                          type="number"
                          min={0}
                          max={1000000}
                          required
                          value={editingProduct.originalPrice}
                          onChange={(e) =>
                            setEditingProduct({
                              ...editingProduct,
                              originalPrice: Number(e.target.value),
                            })
                          }
                          className="w-full px-3.5 py-2 text-sm font-mono border border-zinc-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-zinc-700 mb-1">
                          Selling Price (₹) *
                        </label>
                        <input
                          type="number"
                          min={0}
                          max={1000000}
                          required
                          value={editingProduct.discountPrice}
                          onChange={(e) =>
                            setEditingProduct({
                              ...editingProduct,
                              discountPrice: Number(e.target.value),
                            })
                          }
                          className="w-full px-3.5 py-2 text-sm font-mono border border-zinc-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
                        />
                      </div>

                      <div className="flex items-end pb-2">
                        <p className="text-xs text-zinc-600 tabular-nums">
                          Price Preview:{' '}
                          <strong className="font-mono text-zinc-900">
                            ₹{editingProduct.discountPrice}
                          </strong>{' '}
                          {editingProduct.originalPrice > editingProduct.discountPrice && (
                            <span className="line-through text-zinc-400 font-mono">
                              ₹{editingProduct.originalPrice}
                            </span>
                          )}
                        </p>
                      </div>
                    </>
                  )}

                  {/* Multi-Weight / Pack Variants Section */}
                  <div className="sm:col-span-2 border border-zinc-200 rounded-xl p-4 bg-zinc-50/70 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h4 className="font-display text-xs sm:text-sm font-bold text-zinc-900">
                          Multiple Weight / Pack Options (e.g. 50g, 100g, 250g)
                        </h4>
                        <p className="text-[11px] text-zinc-500">
                          Add multiple weights or pack sizes with separate prices inside this single product
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={handleAddProductVariant}
                        disabled={(editingProduct.variants?.length ?? 0) >= 20}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#18181B] hover:bg-[#0F766E] rounded-lg cursor-pointer disabled:opacity-50"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>
                          {editingProduct.variants && editingProduct.variants.length > 0
                            ? 'Add More Weight / Size'
                            : 'Add Multiple Weights / Sizes'}
                        </span>
                      </button>
                    </div>

                    {editingProduct.variants && editingProduct.variants.length > 0 && (
                      <div className="space-y-2.5">
                        {editingProduct.variants.map((variant, idx) => (
                          <div
                            key={variant.id}
                            className="grid grid-cols-12 gap-2 items-center bg-white border border-zinc-200 rounded-lg p-2.5"
                          >
                            <div className="col-span-5 sm:col-span-4">
                              <label className="block text-[10px] font-medium text-zinc-500 mb-0.5">
                                Pack / Weight #{idx + 1} *
                              </label>
                              <input
                                type="text"
                                required
                                maxLength={60}
                                value={variant.label}
                                onChange={(e) =>
                                  handleUpdateProductVariant(variant.id, 'label', e.target.value)
                                }
                                placeholder="50g / 100g / 1 Pc"
                                className="w-full px-2.5 py-1.5 text-xs sm:text-sm border border-zinc-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
                              />
                            </div>
                            <div className="col-span-3 sm:col-span-3">
                              <label className="block text-[10px] font-medium text-zinc-500 mb-0.5">
                                MRP (₹)
                              </label>
                              <input
                                type="number"
                                min={0}
                                max={1000000}
                                required
                                value={variant.originalPrice}
                                onChange={(e) =>
                                  handleUpdateProductVariant(
                                    variant.id,
                                    'originalPrice',
                                    e.target.value,
                                  )
                                }
                                className="w-full px-2.5 py-1.5 text-xs sm:text-sm font-mono border border-zinc-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
                              />
                            </div>
                            <div className="col-span-3 sm:col-span-4">
                              <label className="block text-[10px] font-medium text-zinc-500 mb-0.5">
                                Selling (₹) *
                              </label>
                              <input
                                type="number"
                                min={0}
                                max={1000000}
                                required
                                value={variant.discountPrice}
                                onChange={(e) =>
                                  handleUpdateProductVariant(
                                    variant.id,
                                    'discountPrice',
                                    e.target.value,
                                  )
                                }
                                className="w-full px-2.5 py-1.5 text-xs sm:text-sm font-mono border border-zinc-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
                              />
                            </div>
                            <div className="col-span-1 flex justify-end pt-4">
                              <button
                                type="button"
                                onClick={() => handleRemoveProductVariant(variant.id)}
                                aria-label="Remove weight option"
                                className="p-1.5 text-zinc-400 hover:text-red-600 cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="sm:col-span-2 border border-amber-200 bg-amber-50/60 rounded-xl p-4 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h4 className="font-display text-xs sm:text-sm font-bold text-zinc-900">
                          Delivery Charge Option
                        </h4>
                        <p className="text-[11px] text-amber-900 font-medium">
                          Always shows on storefront &amp; cart: &ldquo;According to distance — Contact the Owner&rdquo;
                        </p>
                      </div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
                      <div>
                        <label className="block text-[11px] font-medium text-zinc-700 mb-1">
                          Optional Starting Delivery Charge (₹, 0 = distance only)
                        </label>
                        <input
                          type="number"
                          min={0}
                          max={100000}
                          value={editingProduct.deliveryCharge ?? 0}
                          onChange={(e) =>
                            setEditingProduct({
                              ...editingProduct,
                              deliveryCharge: Math.max(0, Number(e.target.value) || 0),
                            })
                          }
                          className="w-full px-3.5 py-2 text-sm font-mono bg-white border border-zinc-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
                        />
                      </div>
                      <p className="text-xs text-zinc-600 pt-1 sm:pt-4">
                        Storefront Preview:{' '}
                        <strong className="text-amber-900">
                          {(editingProduct.deliveryCharge ?? 0) > 0
                            ? `₹${editingProduct.deliveryCharge} + According to distance — Contact the Owner`
                            : 'According to distance — Contact the Owner'}
                        </strong>
                      </p>
                    </div>
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-zinc-700 mb-1">
                      Description
                    </label>
                    <textarea
                      rows={2}
                      maxLength={600}
                      value={editingProduct.description}
                      onChange={(e) =>
                        setEditingProduct({ ...editingProduct, description: e.target.value })
                      }
                      placeholder="Product features, quality & usage details..."
                      className="w-full px-3.5 py-2 text-sm border border-zinc-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
                    />
                  </div>

                  <div className="sm:col-span-2 flex flex-wrap gap-6 pt-1">
                    <label className="flex items-center gap-2 text-sm text-zinc-800 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={editingProduct.inStock}
                        onChange={(e) =>
                          setEditingProduct({ ...editingProduct, inStock: e.target.checked })
                        }
                        className="w-4 h-4 accent-[#0F766E] rounded"
                      />
                      <span>In Stock (Available for order)</span>
                    </label>
                    <label className="flex items-center gap-2 text-sm text-zinc-800 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={editingProduct.active}
                        onChange={(e) =>
                          setEditingProduct({ ...editingProduct, active: e.target.checked })
                        }
                        className="w-4 h-4 accent-[#0F766E] rounded"
                      />
                      <span>Visible on Website</span>
                    </label>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-zinc-200">
                <button
                  type="button"
                  onClick={() => setEditingProduct(null)}
                  className="px-4 py-2 text-sm font-medium text-zinc-700 bg-zinc-100 hover:bg-zinc-200 rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 px-5 py-2 text-sm font-semibold text-white bg-[#0F766E] hover:bg-[#0D5F58] rounded-lg cursor-pointer disabled:opacity-60"
                >
                  <Check className="w-4 h-4" />
                  <span>{saving ? 'Saving...' : 'Save Product'}</span>
                </button>
              </div>
            </form>
          )}

          {/* CATEGORY TILES TAB */}
          {activeTab === 'categories' && !editingCategory && (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <h3 className="font-display text-sm font-bold text-zinc-900">
                    Home Category Tiles &amp; Images
                  </h3>
                  <p className="text-xs text-zinc-500">
                    Upload tile icons/photos and badges shown in the storefront category grid
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setIsNewCategory(true);
                    setEditingCategory(createEmptyCategoryTile(storeData.categories.length + 1));
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#0F766E] hover:bg-[#0D5F58] rounded-lg cursor-pointer shrink-0"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Category Tile</span>
                </button>
              </div>

              {storeData.categories.length === 0 ? (
                <div className="border border-zinc-200 rounded-xl p-8 text-center text-sm text-zinc-500">
                  No category tiles configured yet. Click Add Category Tile to create one.
                </div>
              ) : (
                <div className="divide-y divide-zinc-200 border border-zinc-200 rounded-xl overflow-hidden">
                  {storeData.categories.map((cat) => (
                    <div
                      key={cat.id}
                      className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white"
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <div className="w-16 h-12 rounded-lg overflow-hidden bg-[#F4F5F7] border border-zinc-200 p-1 shrink-0">
                          <ResilientImage
                            src={cat.image}
                            alt={cat.name}
                            className="w-full h-full object-contain rounded"
                          />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <h4 className="text-sm font-semibold text-zinc-900 truncate">
                              {cat.name}
                            </h4>
                            {cat.badge && (
                              <span className="px-2 py-0.5 text-[10px] font-bold rounded bg-emerald-50 text-[#0F766E] border border-emerald-200">
                                {cat.badge}
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-zinc-500 truncate mt-0.5">
                            Order #{cat.sortOrder} · {cat.subtitle || 'Opens services in this category'}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          disabled={saving}
                          onClick={() => handleToggleCategoryActive(cat)}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg cursor-pointer ${
                            cat.active
                              ? 'bg-emerald-50 text-[#0F766E]'
                              : 'bg-zinc-100 text-zinc-600'
                          }`}
                        >
                          {cat.active ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                          <span>{cat.active ? 'Visible' : 'Hidden'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setIsNewCategory(false);
                            setEditingCategory({ ...cat });
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-zinc-700 bg-zinc-100 hover:bg-zinc-200 rounded-lg cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          disabled={saving}
                          onClick={() => handleDeleteCategory(cat.id)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-red-700 bg-red-50 hover:bg-red-100 rounded-lg cursor-pointer disabled:opacity-60"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Delete</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ADD / EDIT CATEGORY TILE FORM */}
          {activeTab === 'categories' && editingCategory && (
            <form onSubmit={handleSaveCategoryForm} className="space-y-6">
              <div className="flex items-center justify-between pb-3 border-b border-zinc-200">
                <h3 className="font-display text-base font-bold text-zinc-900">
                  {isNewCategory ? 'Add Category Tile' : `Edit Category: ${editingCategory.name}`}
                </h3>
                <button
                  type="button"
                  onClick={() => setEditingCategory(null)}
                  className="text-xs font-medium text-zinc-600 hover:text-zinc-900 cursor-pointer"
                >
                  Back to list
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-3">
                  <label className="block text-xs font-semibold text-zinc-700">
                    Category Tile Image / Icon
                  </label>
                  <div className="aspect-[4/3] max-w-xs rounded-2xl overflow-hidden bg-[#F4F5F7] border border-zinc-200 p-4 flex items-center justify-center">
                    <ResilientImage
                      src={editingCategory.image}
                      alt={editingCategory.name || 'Category preview'}
                      className="w-full h-full object-contain rounded-xl"
                    />
                  </div>
                  <label className="w-full max-w-xs inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold text-zinc-800 bg-zinc-100 hover:bg-zinc-200 rounded-lg cursor-pointer">
                    <ImagePlus className="w-4 h-4" />
                    <span>Upload Tile Image from Device</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleCategoryImageUpload}
                      className="hidden"
                    />
                  </label>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-medium text-zinc-700 mb-1">
                      Category Name * (must match Service category, e.g. Plumbing)
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={60}
                      list="service-categories-list"
                      value={editingCategory.name}
                      onChange={(e) =>
                        setEditingCategory({ ...editingCategory, name: e.target.value })
                      }
                      placeholder="e.g. Plumbing, Electric, Cleaning, AC & Appliance"
                      className="w-full px-3.5 py-2 text-sm border border-zinc-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-zinc-700 mb-1">
                      Short Subtitle (shown when customer opens this category)
                    </label>
                    <input
                      type="text"
                      maxLength={120}
                      value={editingCategory.subtitle}
                      onChange={(e) =>
                        setEditingCategory({ ...editingCategory, subtitle: e.target.value })
                      }
                      placeholder="e.g. Taps, pipes, tanks & leak repairs"
                      className="w-full px-3.5 py-2 text-sm border border-zinc-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-zinc-700 mb-1">
                        Tile Tag Badge (Optional)
                      </label>
                      <input
                        type="text"
                        maxLength={30}
                        value={editingCategory.badge}
                        onChange={(e) =>
                          setEditingCategory({ ...editingCategory, badge: e.target.value })
                        }
                        placeholder="e.g. 45 mins or New"
                        className="w-full px-3.5 py-2 text-sm border border-zinc-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-zinc-700 mb-1">
                        Display Order
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={1000}
                        value={editingCategory.sortOrder}
                        onChange={(e) =>
                          setEditingCategory({
                            ...editingCategory,
                            sortOrder: Math.max(0, Number(e.target.value) || 0),
                          })
                        }
                        className="w-full px-3.5 py-2 text-sm font-mono border border-zinc-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
                      />
                    </div>
                  </div>

                  <label className="flex items-center gap-2.5 text-sm text-zinc-800 cursor-pointer pt-1">
                    <input
                      type="checkbox"
                      checked={editingCategory.active}
                      onChange={(e) =>
                        setEditingCategory({ ...editingCategory, active: e.target.checked })
                      }
                      className="w-4 h-4 accent-[#0F766E] rounded"
                    />
                    <span>Show this category tile on homepage</span>
                  </label>
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-zinc-200">
                <button
                  type="button"
                  onClick={() => setEditingCategory(null)}
                  className="px-4 py-2 text-sm font-medium text-zinc-700 bg-zinc-100 hover:bg-zinc-200 rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 px-5 py-2 text-sm font-semibold text-white bg-[#0F766E] hover:bg-[#0D5F58] rounded-lg cursor-pointer disabled:opacity-60"
                >
                  <Check className="w-4 h-4" />
                  <span>{saving ? 'Saving...' : 'Save Category Tile'}</span>
                </button>
              </div>
            </form>
          )}

          {/* OFFER POSTERS TAB (/posters) */}
          {activeTab === 'posters' && !editingPoster && (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <h3 className="font-display text-sm font-bold text-zinc-900">
                    Offer Posters Carousel
                  </h3>
                  <p className="text-xs text-zinc-500">
                    Upload wide promotional offer banners shown separately under &ldquo;Special Offers&rdquo;
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setIsNewPoster(true);
                    setEditingPoster(createEmptyPoster());
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#0F766E] hover:bg-[#0D5F58] rounded-lg cursor-pointer shrink-0"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Offer Poster</span>
                </button>
              </div>

              {storeData.posters.length === 0 ? (
                <div className="border border-zinc-200 rounded-xl p-8 text-center text-sm text-zinc-500">
                  No offer posters created yet. Click Add Offer Poster to launch one.
                </div>
              ) : (
                <div className="divide-y divide-zinc-200 border border-zinc-200 rounded-xl overflow-hidden">
                  {storeData.posters.map((poster) => (
                    <div
                      key={poster.id}
                      className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white"
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <div className="w-20 h-12 rounded-lg overflow-hidden bg-zinc-100 shrink-0">
                          <ResilientImage src={poster.image} alt={poster.title} className="w-full h-full object-cover" />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <h4 className="text-sm font-semibold text-zinc-900 truncate">{poster.title}</h4>
                            {poster.badgeText && (
                              <span className="px-2 py-0.5 text-[10px] font-bold rounded bg-[#0F766E] text-white shrink-0">
                                {poster.badgeText}
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-zinc-500 truncate mt-0.5">{poster.subtitle}</p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          disabled={saving}
                          onClick={() => handleTogglePosterActive(poster)}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg cursor-pointer ${
                            poster.active
                              ? 'bg-emerald-50 text-[#0F766E]'
                              : 'bg-zinc-100 text-zinc-600'
                          }`}
                        >
                          {poster.active ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                          <span>{poster.active ? 'Visible' : 'Hidden'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setIsNewPoster(false);
                            setEditingPoster({ ...poster });
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-zinc-700 bg-zinc-100 hover:bg-zinc-200 rounded-lg cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          disabled={saving}
                          onClick={() => handleDeletePoster(poster.id)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-red-700 bg-red-50 hover:bg-red-100 rounded-lg cursor-pointer disabled:opacity-60"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Delete</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ADD / EDIT OFFER POSTER FORM */}
          {activeTab === 'posters' && editingPoster && (
            <form onSubmit={handleSavePosterForm} className="space-y-6">
              <div className="flex items-center justify-between pb-3 border-b border-zinc-200">
                <h3 className="font-display text-base font-bold text-zinc-900">
                  {isNewPoster ? 'Add Offer Poster' : `Edit Offer Poster: ${editingPoster.title}`}
                </h3>
                <button
                  type="button"
                  onClick={() => setEditingPoster(null)}
                  className="text-xs font-medium text-zinc-600 hover:text-zinc-900 cursor-pointer"
                >
                  Back to list
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-3">
                  <label className="block text-xs font-semibold text-zinc-700">Offer Poster Banner Image</label>
                  <div className="aspect-[16/9] rounded-xl overflow-hidden bg-zinc-100 border border-zinc-200">
                    <ResilientImage
                      src={editingPoster.image}
                      alt={editingPoster.title || 'Offer poster preview'}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <label className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold text-zinc-800 bg-zinc-100 hover:bg-zinc-200 rounded-lg cursor-pointer">
                    <ImagePlus className="w-4 h-4" />
                    <span>Upload Poster Image from Device</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handlePosterImageUpload}
                      className="hidden"
                    />
                  </label>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-medium text-zinc-700 mb-1">
                      Offer Tag (Optional, e.g. Limited Offer)
                    </label>
                    <input
                      type="text"
                      maxLength={40}
                      value={editingPoster.badgeText || ''}
                      onChange={(e) =>
                        setEditingPoster({ ...editingPoster, badgeText: e.target.value })
                      }
                      placeholder="e.g. Limited Offer or 35% Off"
                      className="w-full px-3.5 py-2 text-sm border border-zinc-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-zinc-700 mb-1">Poster Headline *</label>
                    <input
                      type="text"
                      required
                      maxLength={120}
                      value={editingPoster.title}
                      onChange={(e) => setEditingPoster({ ...editingPoster, title: e.target.value })}
                      placeholder="e.g. Monsoon Home Care Mega Offer"
                      className="w-full px-3.5 py-2 text-sm border border-zinc-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-zinc-700 mb-1">Poster Subtitle</label>
                    <textarea
                      rows={2}
                      maxLength={300}
                      value={editingPoster.subtitle}
                      onChange={(e) => setEditingPoster({ ...editingPoster, subtitle: e.target.value })}
                      placeholder="e.g. Book verified technicians across Aurangabad with zero hassle."
                      className="w-full px-3.5 py-2 text-sm border border-zinc-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-zinc-700 mb-1">Button Label</label>
                      <input
                        type="text"
                        maxLength={60}
                        value={editingPoster.ctaLabel}
                        onChange={(e) => setEditingPoster({ ...editingPoster, ctaLabel: e.target.value })}
                        placeholder="Explore Offers"
                        className="w-full px-3.5 py-2 text-sm border border-zinc-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-zinc-700 mb-1">Opens Category</label>
                      <select
                        value={editingPoster.categoryFilter}
                        onChange={(e) =>
                          setEditingPoster({ ...editingPoster, categoryFilter: e.target.value })
                        }
                        className="w-full px-3.5 py-2 text-sm border border-zinc-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
                      >
                        <option value="All">All Services</option>
                        {Array.from(
                          new Set([
                            ...DEFAULT_CATEGORIES,
                            ...storeData.categories.map((c) => c.name),
                            ...storeData.services.map((s) => s.category),
                          ]),
                        )
                          .filter(Boolean)
                          .map((catName) => (
                            <option key={catName} value={catName}>
                              {catName}
                            </option>
                          ))}
                      </select>
                    </div>
                  </div>

                  <label className="flex items-center gap-2.5 text-sm text-zinc-800 cursor-pointer pt-1">
                    <input
                      type="checkbox"
                      checked={editingPoster.active}
                      onChange={(e) => setEditingPoster({ ...editingPoster, active: e.target.checked })}
                      className="w-4 h-4 accent-[#0F766E] rounded"
                    />
                    <span>Show in &ldquo;Special Offers&rdquo; poster carousel</span>
                  </label>
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-zinc-200">
                <button
                  type="button"
                  onClick={() => setEditingPoster(null)}
                  className="px-4 py-2 text-sm font-medium text-zinc-700 bg-zinc-100 hover:bg-zinc-200 rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 px-5 py-2 text-sm font-semibold text-white bg-[#0F766E] hover:bg-[#0D5F58] rounded-lg cursor-pointer disabled:opacity-60"
                >
                  <Check className="w-4 h-4" />
                  <span>{saving ? 'Saving...' : 'Save Offer Poster'}</span>
                </button>
              </div>
            </form>
          )}

          {/* IN THE SPOTLIGHT SLIDES TAB (/spotlights) */}
          {activeTab === 'spotlights' && !editingSpotlight && (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <h3 className="font-display text-sm font-bold text-zinc-900">
                    In the Spotlight Slider Cards
                  </h3>
                  <p className="text-xs text-zinc-500">
                    Upload images &amp; green offer badges for the horizontal &ldquo;In the spotlight&rdquo; slider
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setIsNewSpotlight(true);
                    setEditingSpotlight(createEmptySpotlight());
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#0F766E] hover:bg-[#0D5F58] rounded-lg cursor-pointer shrink-0"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Spotlight Card</span>
                </button>
              </div>

              {storeData.spotlights.length === 0 ? (
                <div className="border border-zinc-200 rounded-xl p-8 text-center text-sm text-zinc-500">
                  No spotlight cards created yet. Click Add Spotlight Card to launch one.
                </div>
              ) : (
                <div className="divide-y divide-zinc-200 border border-zinc-200 rounded-xl overflow-hidden">
                  {storeData.spotlights.map((item) => (
                    <div
                      key={item.id}
                      className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white"
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <div className="w-20 h-12 rounded-lg overflow-hidden bg-zinc-100 shrink-0">
                          <ResilientImage src={item.image} alt={item.title} className="w-full h-full object-cover" />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <h4 className="text-sm font-semibold text-zinc-900 truncate">{item.title}</h4>
                            {item.badgeText && (
                              <span className="px-2 py-0.5 text-[10px] font-bold rounded bg-[#1B7A4A] text-white shrink-0">
                                {item.badgeText}
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-zinc-500 truncate mt-0.5">{item.subtitle}</p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          disabled={saving}
                          onClick={() => handleToggleSpotlightActive(item)}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg cursor-pointer ${
                            item.active
                              ? 'bg-emerald-50 text-[#0F766E]'
                              : 'bg-zinc-100 text-zinc-600'
                          }`}
                        >
                          {item.active ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                          <span>{item.active ? 'Visible' : 'Hidden'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setIsNewSpotlight(false);
                            setEditingSpotlight({ ...item });
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-zinc-700 bg-zinc-100 hover:bg-zinc-200 rounded-lg cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          disabled={saving}
                          onClick={() => handleDeleteSpotlight(item.id)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-red-700 bg-red-50 hover:bg-red-100 rounded-lg cursor-pointer disabled:opacity-60"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Delete</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ADD / EDIT SPOTLIGHT CARD FORM */}
          {activeTab === 'spotlights' && editingSpotlight && (
            <form onSubmit={handleSaveSpotlightForm} className="space-y-6">
              <div className="flex items-center justify-between pb-3 border-b border-zinc-200">
                <h3 className="font-display text-base font-bold text-zinc-900">
                  {isNewSpotlight ? 'Add Spotlight Card' : `Edit Spotlight: ${editingSpotlight.title}`}
                </h3>
                <button
                  type="button"
                  onClick={() => setEditingSpotlight(null)}
                  className="text-xs font-medium text-zinc-600 hover:text-zinc-900 cursor-pointer"
                >
                  Back to list
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-3">
                  <label className="block text-xs font-semibold text-zinc-700">Spotlight Card Image</label>
                  <div className="aspect-[16/9] rounded-xl overflow-hidden bg-zinc-100 border border-zinc-200">
                    <ResilientImage
                      src={editingSpotlight.image}
                      alt={editingSpotlight.title || 'Spotlight preview'}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <label className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold text-zinc-800 bg-zinc-100 hover:bg-zinc-200 rounded-lg cursor-pointer">
                    <ImagePlus className="w-4 h-4" />
                    <span>Upload Spotlight Image from Device</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleSpotlightImageUpload}
                      className="hidden"
                    />
                  </label>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-medium text-zinc-700 mb-1">
                      Top Green Offer Badge (Optional, e.g. Up to ₹200 off)
                    </label>
                    <input
                      type="text"
                      maxLength={40}
                      value={editingSpotlight.badgeText || ''}
                      onChange={(e) =>
                        setEditingSpotlight({ ...editingSpotlight, badgeText: e.target.value })
                      }
                      placeholder="e.g. Up to ₹200 off or Free Visit"
                      className="w-full px-3.5 py-2 text-sm border border-zinc-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-zinc-700 mb-1">Spotlight Title *</label>
                    <input
                      type="text"
                      required
                      maxLength={120}
                      value={editingSpotlight.title}
                      onChange={(e) => setEditingSpotlight({ ...editingSpotlight, title: e.target.value })}
                      placeholder="e.g. Home Care & Purifier Checkup"
                      className="w-full px-3.5 py-2 text-sm border border-zinc-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-zinc-700 mb-1">Spotlight Subtitle</label>
                    <textarea
                      rows={2}
                      maxLength={300}
                      value={editingSpotlight.subtitle}
                      onChange={(e) => setEditingSpotlight({ ...editingSpotlight, subtitle: e.target.value })}
                      placeholder="e.g. Flat ₹200 off on plumbing & deep cleaning this week."
                      className="w-full px-3.5 py-2 text-sm border border-zinc-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-zinc-700 mb-1">Button Label</label>
                      <input
                        type="text"
                        maxLength={60}
                        value={editingSpotlight.ctaLabel}
                        onChange={(e) => setEditingSpotlight({ ...editingSpotlight, ctaLabel: e.target.value })}
                        placeholder="Book now"
                        className="w-full px-3.5 py-2 text-sm border border-zinc-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-zinc-700 mb-1">Opens Category</label>
                      <select
                        value={editingSpotlight.categoryFilter}
                        onChange={(e) =>
                          setEditingSpotlight({ ...editingSpotlight, categoryFilter: e.target.value })
                        }
                        className="w-full px-3.5 py-2 text-sm border border-zinc-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
                      >
                        <option value="All">All Services</option>
                        {Array.from(
                          new Set([
                            ...DEFAULT_CATEGORIES,
                            ...storeData.categories.map((c) => c.name),
                            ...storeData.services.map((s) => s.category),
                          ]),
                        )
                          .filter(Boolean)
                          .map((catName) => (
                            <option key={catName} value={catName}>
                              {catName}
                            </option>
                          ))}
                      </select>
                    </div>
                  </div>

                  <label className="flex items-center gap-2.5 text-sm text-zinc-800 cursor-pointer pt-1">
                    <input
                      type="checkbox"
                      checked={editingSpotlight.active}
                      onChange={(e) => setEditingSpotlight({ ...editingSpotlight, active: e.target.checked })}
                      className="w-4 h-4 accent-[#0F766E] rounded"
                    />
                    <span>Show in &ldquo;In the spotlight&rdquo; slider on homepage</span>
                  </label>
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-zinc-200">
                <button
                  type="button"
                  onClick={() => setEditingSpotlight(null)}
                  className="px-4 py-2 text-sm font-medium text-zinc-700 bg-zinc-100 hover:bg-zinc-200 rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 px-5 py-2 text-sm font-semibold text-white bg-[#0F766E] hover:bg-[#0D5F58] rounded-lg cursor-pointer disabled:opacity-60"
                >
                  <Check className="w-4 h-4" />
                  <span>{saving ? 'Saving...' : 'Save Spotlight Card'}</span>
                </button>
              </div>
            </form>
          )}

          {/* COUPONS TAB LIST */}
          {activeTab === 'coupons' && !editingCoupon && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="font-display text-sm font-bold text-zinc-900">
                    Discount Coupons (Services &amp; Products Separate)
                  </h3>
                  <p className="text-xs text-zinc-500">
                    Service coupons only show in Home Service carts; Product coupons only show in Shop Product carts.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setIsNewCoupon(true);
                      setEditingCoupon(createEmptyCoupon('service'));
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#18181B] hover:bg-zinc-800 rounded-lg cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Service Coupon</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsNewCoupon(true);
                      setEditingCoupon(createEmptyCoupon('product'));
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#0F766E] hover:bg-[#0D5F58] rounded-lg cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Product Coupon</span>
                  </button>
                </div>
              </div>

              {/* Coupon Scope Filter */}
              <div className="flex flex-wrap items-center gap-2">
                {(
                  [
                    { id: 'All', label: `All (${storeData.coupons.length})` },
                    {
                      id: 'service',
                      label: `Service Coupons (${storeData.coupons.filter((c) => (c.appliesTo ?? 'service') === 'service').length})`,
                    },
                    {
                      id: 'product',
                      label: `Product Coupons (${storeData.coupons.filter((c) => c.appliesTo === 'product').length})`,
                    },
                  ] as const
                ).map((chip) => (
                  <button
                    key={chip.id}
                    type="button"
                    onClick={() => setCouponScopeFilter(chip.id)}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                      couponScopeFilter === chip.id
                        ? 'bg-[#18181B] text-white border-[#18181B]'
                        : 'bg-zinc-50 text-zinc-700 border-zinc-200 hover:border-zinc-400'
                    }`}
                  >
                    {chip.label}
                  </button>
                ))}
              </div>

              {(() => {
                const visibleCoupons = storeData.coupons.filter((c) => {
                  const target = c.appliesTo === 'product' ? 'product' : 'service';
                  return couponScopeFilter === 'All' || target === couponScopeFilter;
                });

                if (visibleCoupons.length === 0) {
                  return (
                    <div className="border border-zinc-200 rounded-xl p-8 text-center text-sm text-zinc-500">
                      No coupons in this section yet. Click Add Service Coupon or Add Product Coupon to create one.
                    </div>
                  );
                }

                return (
                  <div className="divide-y divide-zinc-200 border border-zinc-200 rounded-xl overflow-hidden">
                    {visibleCoupons.map((coupon) => {
                      const isProductCoupon = coupon.appliesTo === 'product';
                      return (
                        <div
                          key={coupon.id}
                          className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200 text-[#0F766E] flex items-center justify-center shrink-0">
                              <Tag className="w-4 h-4" />
                            </div>
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <h4 className="text-sm font-mono font-bold text-zinc-900 truncate">
                                  {coupon.code}
                                </h4>
                                <span
                                  className={`px-2 py-0.5 text-[10px] font-bold rounded ${
                                    isProductCoupon
                                      ? 'bg-amber-100 text-amber-900'
                                      : 'bg-zinc-100 text-zinc-800'
                                  }`}
                                >
                                  {isProductCoupon ? 'Product Coupon' : 'Service Coupon'}
                                </span>
                              </div>
                              <p className="text-xs text-zinc-500 mt-0.5 tabular-nums">
                                Minus <strong className="text-[#0F766E]">₹{coupon.discountAmount}</strong> from{' '}
                                {isProductCoupon ? 'Product order' : 'Service booking'} total
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              disabled={saving}
                              onClick={() => handleToggleCouponActive(coupon)}
                              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg cursor-pointer ${
                                coupon.active
                                  ? 'bg-emerald-50 text-[#0F766E]'
                                  : 'bg-zinc-100 text-zinc-600'
                              }`}
                            >
                              {coupon.active ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                              <span>{coupon.active ? 'Active' : 'Disabled'}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setIsNewCoupon(false);
                                setEditingCoupon({
                                  ...coupon,
                                  appliesTo: coupon.appliesTo === 'product' ? 'product' : 'service',
                                });
                              }}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-zinc-700 bg-zinc-100 hover:bg-zinc-200 rounded-lg cursor-pointer"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                              <span>Edit</span>
                            </button>
                            <button
                              type="button"
                              disabled={saving}
                              onClick={() => handleDeleteCoupon(coupon.id)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-red-700 bg-red-50 hover:bg-red-100 rounded-lg cursor-pointer disabled:opacity-60"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>Delete</span>
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                );
              })()}
            </div>
          )}

          {/* ADD / EDIT COUPON FORM */}
          {activeTab === 'coupons' && editingCoupon && (
            <form onSubmit={handleSaveCouponForm} className="max-w-lg space-y-5">
              <div className="flex items-center justify-between pb-3 border-b border-zinc-200">
                <h3 className="font-display text-base font-bold text-zinc-900">
                  {isNewCoupon
                    ? editingCoupon.appliesTo === 'product'
                      ? 'Add Product Discount Coupon'
                      : 'Add Service Discount Coupon'
                    : `Edit Coupon: ${editingCoupon.code}`}
                </h3>
                <button
                  type="button"
                  onClick={() => setEditingCoupon(null)}
                  className="text-xs font-medium text-zinc-600 hover:text-zinc-900 cursor-pointer"
                >
                  Back to list
                </button>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-zinc-700">
                  Coupon Valid For *
                </label>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() =>
                      setEditingCoupon({ ...editingCoupon, appliesTo: 'service' })
                    }
                    className={`px-3.5 py-2.5 text-xs font-semibold rounded-xl border transition-all cursor-pointer ${
                      (editingCoupon.appliesTo ?? 'service') === 'service'
                        ? 'bg-[#18181B] text-white border-[#18181B] shadow-xs'
                        : 'bg-white text-zinc-700 border-zinc-300 hover:border-zinc-500'
                    }`}
                  >
                    Home Services Only
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setEditingCoupon({ ...editingCoupon, appliesTo: 'product' })
                    }
                    className={`px-3.5 py-2.5 text-xs font-semibold rounded-xl border transition-all cursor-pointer ${
                      editingCoupon.appliesTo === 'product'
                        ? 'bg-[#0F766E] text-white border-[#0F766E] shadow-xs'
                        : 'bg-white text-zinc-700 border-zinc-300 hover:border-zinc-500'
                    }`}
                  >
                    Shop Products Only
                  </button>
                </div>
                <p className="text-[11px] text-zinc-500">
                  {editingCoupon.appliesTo === 'product'
                    ? 'Shown & valid only when customer adds Shop Products to their cart.'
                    : 'Shown & valid only when customer books Home Services.'}
                </p>
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">
                  Coupon Name / Code *
                </label>
                <input
                  type="text"
                  required
                  maxLength={40}
                  value={editingCoupon.code}
                  onChange={(e) =>
                    setEditingCoupon({
                      ...editingCoupon,
                      code: e.target.value.toUpperCase(),
                    })
                  }
                  placeholder={
                    editingCoupon.appliesTo === 'product'
                      ? 'e.g. PROD50, SHOP100, ITEM50'
                      : 'e.g. SAVE100, DIWALI50, AURANGABAD'
                  }
                  className="w-full px-3.5 py-2.5 text-sm font-mono font-semibold uppercase border border-zinc-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">
                  Discount / Minus Amount (₹) *
                </label>
                <input
                  type="number"
                  required
                  min={1}
                  max={100000}
                  value={editingCoupon.discountAmount}
                  onChange={(e) =>
                    setEditingCoupon({
                      ...editingCoupon,
                      discountAmount: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                  placeholder="e.g. 100"
                  className="w-full px-3.5 py-2.5 text-sm font-mono border border-zinc-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
                />
                <p className="text-xs text-zinc-500 mt-1">
                  When customer selects this coupon, <strong className="text-zinc-800">₹{editingCoupon.discountAmount}</strong> will be subtracted from their{' '}
                  {editingCoupon.appliesTo === 'product' ? 'product order' : 'service'} total.
                </p>
              </div>

              <label className="flex items-center gap-2.5 text-sm text-zinc-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editingCoupon.active}
                  onChange={(e) =>
                    setEditingCoupon({ ...editingCoupon, active: e.target.checked })
                  }
                  className="w-4 h-4 accent-[#0F766E] rounded"
                />
                <span>Active (customers can select &amp; apply this coupon)</span>
              </label>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-zinc-200">
                <button
                  type="button"
                  onClick={() => setEditingCoupon(null)}
                  className="px-4 py-2 text-sm font-medium text-zinc-700 bg-zinc-100 hover:bg-zinc-200 rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 px-5 py-2 text-sm font-semibold text-white bg-[#0F766E] hover:bg-[#0D5F58] rounded-lg cursor-pointer disabled:opacity-60"
                >
                  <Check className="w-4 h-4" />
                  <span>{saving ? 'Saving...' : 'Save Coupon'}</span>
                </button>
              </div>
            </form>
          )}

          {/* ORDERS & VERIFIED UPI PAYMENTS TAB */}
          {activeTab === 'orders' && (
            <div className="space-y-4">
              <div>
                <h3 className="font-display text-sm font-bold text-zinc-900">
                  Recent Bookings &amp; Orders
                </h3>
                <p className="text-xs text-zinc-500 mt-0.5">
                  View customer Cash on Service bookings placed from your website.
                </p>
              </div>

              {loadingBookings ? (
                <div className="border border-zinc-200 rounded-xl p-8 text-center text-sm text-zinc-500">
                  Loading orders...
                </div>
              ) : bookings.length === 0 ? (
                <div className="border border-zinc-200 rounded-xl p-8 text-center text-sm text-zinc-500">
                  No bookings recorded yet on this server.
                </div>
              ) : (
                <div className="divide-y divide-zinc-200 border border-zinc-200 rounded-xl overflow-hidden">
                  {bookings.map((order) => (
                    <div
                      key={order.orderId}
                      className="p-4 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-xs font-bold text-zinc-900">
                            {order.orderId}
                          </span>
                          <span
                            className={`px-2 py-0.5 text-[10px] font-bold uppercase rounded-md ${
                              order.payment.method === 'upi'
                                ? order.payment.status === 'verification_in_progress'
                                  ? 'bg-amber-100 text-amber-800'
                                  : 'bg-emerald-100 text-[#0F766E]'
                                : 'bg-zinc-100 text-zinc-700'
                            }`}
                          >
                            {order.payment.method === 'upi'
                              ? order.payment.status === 'verification_in_progress'
                                ? `UPI Verification Pending (${order.payment.upiApp || 'UPI'})`
                                : `UPI Verified (${order.payment.upiApp || 'UPI'})`
                              : 'Cash on Service'}
                          </span>
                          {order.payment.utr && (
                            <span className="font-mono text-[11px] bg-zinc-50 border border-zinc-200 px-2 py-0.5 rounded text-zinc-700">
                              UTR: {order.payment.utr}
                            </span>
                          )}
                        </div>
                        <p className="text-sm font-semibold text-zinc-900">
                          {order.customer.name} ·{' '}
                          <span className="font-mono text-xs text-zinc-600">
                            {order.customer.phone}
                          </span>
                        </p>
                        <p className="text-xs text-zinc-500 truncate">
                          {order.customer.address} · {order.customer.preferredDate}{' '}
                          {order.customer.preferredTime}
                        </p>
                        {order.itemsSummary.length > 0 && (
                          <p className="text-xs text-zinc-600 truncate">
                            {order.itemsSummary.join(', ')}
                          </p>
                        )}
                      </div>

                      <div className="sm:text-right shrink-0">
                        <p className="font-mono text-base font-bold text-zinc-900 tabular-nums">
                          ₹{order.totalAmount}
                        </p>
                        <p className="text-[11px] text-zinc-400">
                          {new Date(order.createdAt).toLocaleString('en-IN')}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* SETTINGS TAB */}
          {activeTab === 'settings' && (
            <form onSubmit={handleSaveSettings} className="max-w-lg space-y-5">
              <div>
                <h3 className="font-display text-sm font-bold text-zinc-900">
                  Booking &amp; Visiting Charge Settings
                </h3>
                <p className="text-xs text-zinc-500 mt-0.5">
                  Configure your WhatsApp booking receiver number and standard technician visiting charges.
                </p>
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">
                  WhatsApp Receiver Number (10 digits)
                </label>
                <input
                  type="tel"
                  required
                  value={settingsDraft.whatsappNumber}
                  onChange={(e) =>
                    setSettingsDraft({ ...settingsDraft, whatsappNumber: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 text-sm font-mono border border-zinc-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">
                  Default Visiting Charge for New Services (₹)
                </label>
                <input
                  type="number"
                  min={0}
                  max={100000}
                  value={settingsDraft.defaultVisitingCharge}
                  onChange={(e) =>
                    setSettingsDraft({
                      ...settingsDraft,
                      defaultVisitingCharge: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                  className="w-full px-3.5 py-2.5 text-sm font-mono border border-zinc-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
                />
              </div>

              <label className="flex items-start gap-2.5 text-sm text-zinc-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settingsDraft.singleVisitFeePerOrder}
                  onChange={(e) =>
                    setSettingsDraft({ ...settingsDraft, singleVisitFeePerOrder: e.target.checked })
                  }
                  className="w-4 h-4 accent-[#0F766E] rounded mt-0.5"
                />
                <span>
                  Charge single visiting fee per booking order (recommended when customers book multiple tasks together)
                </span>
              </label>

              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#0F766E] hover:bg-[#0D5F58] rounded-lg cursor-pointer disabled:opacity-60"
              >
                <Check className="w-4 h-4" />
                <span>{saving ? 'Saving...' : 'Save Settings'}</span>
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
