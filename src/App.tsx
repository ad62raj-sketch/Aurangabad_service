import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Check,
  Lock,
  Minus,
  Plus,
  Search,
  ShoppingBag,
  Wrench,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { AdminLockModal } from './components/AdminLockModal.tsx';
import { AdminPanel } from './components/AdminPanel.tsx';
import { CartDrawer } from './components/CartDrawer.tsx';
import { CategoryServicesModal } from './components/CategoryServicesModal.tsx';
import { ConfettiCelebration } from './components/ConfettiCelebration.tsx';
import { CustomServiceModal } from './components/CustomServiceModal.tsx';
import { Header } from './components/Header.tsx';
import { InstagramFollowModal } from './components/InstagramFollowModal.tsx';
import { MixServicesCarousel } from './components/MixServicesCarousel.tsx';
import { PaymentSuccessOverlay } from './components/PaymentSuccessOverlay.tsx';
import { PosterCarousel } from './components/PosterCarousel.tsx';
import { ProductDetailModal } from './components/ProductDetailModal.tsx';
import { ProductsSection } from './components/ProductsSection.tsx';
import { RateCardAddonsModal } from './components/RateCardAddonsModal.tsx';
import { ResilientImage } from './components/ResilientImage.tsx';
import { ServiceCard } from './components/ServiceCard.tsx';
import { ServiceDetailModal } from './components/ServiceDetailModal.tsx';
import { SplashScreen } from './components/SplashScreen.tsx';
import { SpotlightCarousel } from './components/SpotlightCarousel.tsx';
import { WhatsAppHelpWidget } from './components/WhatsAppHelpWidget.tsx';
import { DEFAULT_STORE_DATA } from './data/defaultData.ts';
import {
  markStoreSeededInDb,
  seedInitialStoreToDb,
  seedStarterProductsOnceInDb,
  subscribeToStoreData,
} from './services/firestoreStore.ts';
import type {
  CartEntry,
  CategoryTileItem,
  CouponItem,
  PosterItem,
  ProductItem,
  ServiceItem,
  SpotlightItem,
  StoreData,
  StoreSettings,
} from './types.ts';
import {
  calculateBillSummary,
  getCartKey,
  getProductCartKey,
} from './utils/whatsapp.ts';

const LOCAL_CART_KEY = 'aurangabad_service_cart_v1';

export default function App() {
  const [dbServices, setDbServices] = useState<ServiceItem[] | null>(null);
  const [dbProducts, setDbProducts] = useState<ProductItem[] | null>(null);
  const [dbPosters, setDbPosters] = useState<PosterItem[] | null>(null);
  const [dbSpotlights, setDbSpotlights] = useState<SpotlightItem[] | null>(null);
  const [dbCategories, setDbCategories] = useState<CategoryTileItem[] | null>(null);
  const [dbCoupons, setDbCoupons] = useState<CouponItem[] | null>(null);
  const [dbSettings, setDbSettings] = useState<StoreSettings | null>(null);
  const [settingsLoaded, setSettingsLoaded] = useState<boolean>(false);

  const [cart, setCart] = useState<CartEntry[]>(() => {
    try {
      const saved = localStorage.getItem(LOCAL_CART_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as Partial<CartEntry>[];
        if (Array.isArray(parsed)) {
          return parsed
            .filter((item): item is Partial<CartEntry> & { quantity: number } =>
              Boolean(
                item &&
                  typeof item.quantity === 'number' &&
                  item.quantity > 0 &&
                  ((item.itemType === 'product' && typeof item.productId === 'string') ||
                    typeof item.serviceId === 'string'),
              ),
            )
            .map((item) => {
              if (item.itemType === 'product' && typeof item.productId === 'string') {
                return {
                  cartKey: item.cartKey || getProductCartKey(item.productId, item.variantId),
                  itemType: 'product' as const,
                  productId: item.productId,
                  ...(item.variantId ? { variantId: item.variantId } : {}),
                  quantity: item.quantity,
                };
              }
              const serviceId = item.serviceId as string;
              return {
                cartKey: item.cartKey || getCartKey(serviceId, item.priceListItemId),
                itemType: 'service' as const,
                serviceId,
                ...(item.priceListItemId ? { priceListItemId: item.priceListItemId } : {}),
                quantity: item.quantity,
              };
            })
            .filter((entry, _idx, arr) => entry.itemType === arr[0]?.itemType);
        }
      }
    } catch {
      // Ignore invalid localStorage cache
    }
    return [];
  });

  const [searchQuery, setSearchQuery] = useState<string>('');
  const [searchDropdownOpen, setSearchDropdownOpen] = useState<boolean>(false);
  const searchContainerRef = useRef<HTMLDivElement | null>(null);

  const [cartOpen, setCartOpen] = useState<boolean>(() => {
    try {
      const savedCheckout = sessionStorage.getItem('aurangabad_active_checkout_v1');
      if (savedCheckout) {
        const parsed = JSON.parse(savedCheckout) as { checkoutStep?: string };
        return parsed.checkoutStep === 'confirmed';
      }
    } catch {
      // Ignore storage read errors
    }
    return false;
  });
  const [cartPopupVisible, setCartPopupVisible] = useState<boolean>(false);
  const [lastAddedServiceName, setLastAddedServiceName] = useState<string>('');
  const [detailService, setDetailService] = useState<ServiceItem | null>(null);
  const [detailProductState, setDetailProductState] = useState<{
    product: ProductItem;
    variantId?: string;
  } | null>(null);
  const detailProduct = detailProductState?.product ?? null;
  const [addonsServiceId, setAddonsServiceId] = useState<string | null>(null);
  const [customServiceModalOpen, setCustomServiceModalOpen] = useState<boolean>(false);
  const [couponCelebration, setCouponCelebration] = useState<{
    visible: boolean;
    code: string;
    discountAmount: number;
  }>({
    visible: false,
    code: '',
    discountAmount: 0,
  });

  const [showSplash, setShowSplash] = useState<boolean>(true);
  const [modalCategory, setModalCategory] = useState<string | null>(null);
  const [igReady, setIgReady] = useState<boolean>(false);
  const [igModalOpen, setIgModalOpen] = useState<boolean>(false);
  const [paymentSuccess, setPaymentSuccess] = useState<{
    visible: boolean;
    amount: number;
    orderId?: string;
  }>({
    visible: false,
    amount: 0,
  });
  const paymentDoneCallbackRef = useRef<(() => void) | null>(null);

  const [cartConflictPrompt, setCartConflictPrompt] = useState<{
    incomingType: 'service' | 'product';
    incomingName: string;
    onConfirmReplace: () => void;
  } | null>(null);

  // Admin password lock state
  const [lockModalOpen, setLockModalOpen] = useState<boolean>(false);
  const [adminPanelOpen, setAdminPanelOpen] = useState<boolean>(false);
  const [passwordUnlocked, setPasswordUnlocked] = useState<boolean>(false);
  const autoSeededRef = useRef<boolean>(false);
  const productsSeededRef = useRef<boolean>(false);

  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(event.target as Node)
      ) {
        setSearchDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  // Subscribe to real-time Firestore collections
  useEffect(() => {
    const { unsubscribe } = subscribeToStoreData({
      onServices: (services) => {
        setDbServices(services);
      },
      onProducts: (products) => {
        setDbProducts(products);
      },
      onPosters: (posters) => {
        setDbPosters(posters);
      },
      onSpotlights: (spotlights) => {
        setDbSpotlights(spotlights);
      },
      onCategories: (categoriesList) => {
        setDbCategories(categoriesList);
      },
      onCoupons: (coupons) => {
        setDbCoupons(coupons);
      },
      onSettings: (settings) => {
        setSettingsLoaded(true);
        setDbSettings(settings);
      },
      onError: (err) => {
        console.error('Live store subscription warning:', err.message);
      },
    });
    return () => unsubscribe();
  }, []);

  const allCollectionsLoaded =
    settingsLoaded &&
    dbServices !== null &&
    dbProducts !== null &&
    dbPosters !== null &&
    dbSpotlights !== null &&
    dbCategories !== null &&
    dbCoupons !== null;

  const dbInitialized = useMemo(() => {
    if (dbSettings !== null) return true;
    return (
      (dbServices?.length ?? 0) > 0 ||
      (dbProducts?.length ?? 0) > 0 ||
      (dbPosters?.length ?? 0) > 0 ||
      (dbSpotlights?.length ?? 0) > 0 ||
      (dbCategories?.length ?? 0) > 0 ||
      (dbCoupons?.length ?? 0) > 0
    );
  }, [dbSettings, dbServices, dbProducts, dbPosters, dbSpotlights, dbCategories, dbCoupons]);

  // Seed defaults ONLY once on a completely empty brand-new database.
  // Never re-seed if settings/store or any documents already exist in Firestore.
  useEffect(() => {
    if (!passwordUnlocked || !allCollectionsLoaded || autoSeededRef.current) {
      return;
    }
    if (dbSettings && dbSettings.seededDefaults !== true) {
      autoSeededRef.current = true;
      markStoreSeededInDb().catch(() => {
        autoSeededRef.current = false;
      });
      return;
    }
    if (!dbInitialized) {
      autoSeededRef.current = true;
      seedInitialStoreToDb(DEFAULT_STORE_DATA).catch(() => {
        autoSeededRef.current = false;
      });
    } else {
      autoSeededRef.current = true;
    }
  }, [passwordUnlocked, allCollectionsLoaded, dbInitialized, dbSettings]);

  // One-time seed for starter products on existing initialized stores
  useEffect(() => {
    if (!allCollectionsLoaded || productsSeededRef.current) {
      return;
    }
    if (dbSettings && dbSettings.seededProducts !== true) {
      productsSeededRef.current = true;
      seedStarterProductsOnceInDb(DEFAULT_STORE_DATA.products).catch(() => {
        productsSeededRef.current = false;
      });
    } else if (dbSettings?.seededProducts === true) {
      productsSeededRef.current = true;
    }
  }, [allCollectionsLoaded, dbSettings]);

  useEffect(() => {
    try {
      localStorage.setItem(LOCAL_CART_KEY, JSON.stringify(cart));
    } catch {
      // Ignore quota errors
    }
  }, [cart]);

  const storeData: StoreData = useMemo(() => {
    if (!dbInitialized) {
      return DEFAULT_STORE_DATA;
    }
    const productsList =
      dbSettings?.seededProducts === true
        ? dbProducts ?? []
        : dbProducts && dbProducts.length > 0
          ? dbProducts
          : DEFAULT_STORE_DATA.products;

    return {
      services: dbServices ?? [],
      products: productsList,
      posters: dbPosters ?? [],
      spotlights: dbSpotlights ?? [],
      categories: dbCategories ?? [],
      coupons: dbCoupons ?? [],
      settings: {
        ...DEFAULT_STORE_DATA.settings,
        ...(dbSettings ?? {}),
        upiId: dbSettings?.upiId || DEFAULT_STORE_DATA.settings.upiId,
        upiAccountNumber:
          dbSettings?.upiAccountNumber || DEFAULT_STORE_DATA.settings.upiAccountNumber,
        upiQrImage: dbSettings?.upiQrImage || DEFAULT_STORE_DATA.settings.upiQrImage,
      },
    };
  }, [dbInitialized, dbServices, dbProducts, dbPosters, dbSpotlights, dbCategories, dbCoupons, dbSettings]);

  const categories = useMemo(() => {
    const unique = new Set<string>(['All']);
    storeData.categories.forEach((c) => {
      if (c.active && c.name.trim()) unique.add(c.name.trim());
    });
    storeData.services.forEach((s) => {
      if (s.category.trim()) unique.add(s.category.trim());
    });
    return Array.from(unique);
  }, [storeData.categories, storeData.services]);

  const homeCategoryTiles = useMemo(() => {
    const activeConfigured = storeData.categories
      .filter((c) => c.active)
      .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));

    const existingNames = new Set(activeConfigured.map((c) => c.name.trim().toLowerCase()));
    const hiddenNames = new Set(
      storeData.categories
        .filter((c) => !c.active)
        .map((c) => c.name.trim().toLowerCase()),
    );

    const extraFromServices: CategoryTileItem[] = [];
    storeData.services.forEach((svc) => {
      const cat = svc.category.trim();
      const key = cat.toLowerCase();
      if (cat && !existingNames.has(key) && !hiddenNames.has(key)) {
        existingNames.add(key);
        extraFromServices.push({
          id: `auto-${key.replace(/[^a-z0-9]+/g, '-')}`,
          name: cat,
          subtitle: `${cat} home services`,
          badge: '',
          image: svc.image,
          sortOrder: 900,
          active: true,
        });
      }
    });

    return [...activeConfigured, ...extraFromServices];
  }, [storeData.categories, storeData.services]);

  const filteredServices = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return storeData.services.filter((svc) => {
      if (!q) return true;
      return (
        svc.name.toLowerCase().includes(q) ||
        svc.description.toLowerCase().includes(q) ||
        svc.category.toLowerCase().includes(q) ||
        svc.priceList.some((item) => item.name.toLowerCase().includes(q))
      );
    });
  }, [storeData.services, searchQuery]);

  const searchRecommendations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return storeData.services.slice(0, 6);
    return storeData.services.filter(
      (svc) =>
        svc.name.toLowerCase().includes(q) ||
        svc.description.toLowerCase().includes(q) ||
        svc.category.toLowerCase().includes(q) ||
        svc.priceList.some((item) => item.name.toLowerCase().includes(q)),
    );
  }, [storeData.services, searchQuery]);

  const mixedServices = useMemo(() => {
    const byCategory = new Map<string, ServiceItem[]>();
    storeData.services.forEach((svc) => {
      const cat = svc.category.trim() || 'General';
      const list = byCategory.get(cat) ?? [];
      list.push(svc);
      byCategory.set(cat, list);
    });
    const buckets = Array.from(byCategory.values());
    const picked: ServiceItem[] = [];
    let round = 0;
    while (picked.length < storeData.services.length) {
      let addedInRound = false;
      for (const bucket of buckets) {
        if (round < bucket.length) {
          picked.push(bucket[round]);
          addedInRound = true;
        }
      }
      if (!addedInRound) break;
      round += 1;
    }
    return picked;
  }, [storeData.services]);

  const addonsService = useMemo(
    () => (addonsServiceId ? storeData.services.find((s) => s.id === addonsServiceId) ?? null : null),
    [addonsServiceId, storeData.services],
  );

  const totalCartItems = useMemo(
    () => cart.reduce((sum, entry) => sum + entry.quantity, 0),
    [cart],
  );

  const cartBill = useMemo(
    () =>
      calculateBillSummary(
        cart,
        storeData.services,
        storeData.settings,
        undefined,
        storeData.products,
      ),
    [cart, storeData.services, storeData.settings, storeData.products],
  );

  useEffect(() => {
    if (totalCartItems === 0) {
      setCartPopupVisible(false);
    }
  }, [totalCartItems]);

  // Trigger top Instagram follow notification 10 seconds after opening the website
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setIgReady(true);
    }, 10000);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!igReady) return;
    const anyBlockingModalOpen =
      showSplash ||
      cartOpen ||
      adminPanelOpen ||
      lockModalOpen ||
      Boolean(modalCategory) ||
      Boolean(detailService) ||
      Boolean(detailProduct) ||
      Boolean(addonsService) ||
      Boolean(cartConflictPrompt) ||
      customServiceModalOpen ||
      couponCelebration.visible ||
      paymentSuccess.visible;

    if (!anyBlockingModalOpen) {
      setIgModalOpen(true);
      setIgReady(false);
    }
  }, [
    showSplash,
    igReady,
    cartOpen,
    adminPanelOpen,
    lockModalOpen,
    modalCategory,
    detailService,
    detailProduct,
    addonsService,
    cartConflictPrompt,
    customServiceModalOpen,
    couponCelebration.visible,
    paymentSuccess.visible,
  ]);

  const getCartQty = (serviceId: string): number =>
    cart.find((c) => c.cartKey === getCartKey(serviceId))?.quantity ?? 0;

  const getProductQty = (productId: string, variantId?: string): number =>
    cart.find((c) => c.cartKey === getProductCartKey(productId, variantId))?.quantity ?? 0;

  const getSubItemQty = (serviceId: string, priceListItemId: string): number =>
    cart.find((c) => c.cartKey === getCartKey(serviceId, priceListItemId))?.quantity ?? 0;

  const hasProductInCart = cart.some((c) => c.quantity > 0 && c.itemType === 'product');
  const hasServiceInCart = cart.some((c) => c.quantity > 0 && c.itemType !== 'product');

  const handleAddToCart = (serviceId: string, openAddonsPrompt = true) => {
    const addedSvc = storeData.services.find((s) => s.id === serviceId);
    const key = getCartKey(serviceId);
    const applyAdd = (replaceExisting = false) => {
      setCart((prev) => {
        if (replaceExisting) {
          return [{ cartKey: key, itemType: 'service', serviceId, quantity: 1 }];
        }
        const existing = prev.find((c) => c.cartKey === key);
        if (existing) {
          return prev.map((c) =>
            c.cartKey === key ? { ...c, quantity: c.quantity + 1 } : c,
          );
        }
        return [...prev, { cartKey: key, itemType: 'service', serviceId, quantity: 1 }];
      });
      setLastAddedServiceName(addedSvc?.name ?? 'Service');
      setCartPopupVisible(true);

      if (openAddonsPrompt && addedSvc && addedSvc.priceList.length > 0) {
        setAddonsServiceId(addedSvc.id);
      }
    };

    if (hasProductInCart) {
      setCartConflictPrompt({
        incomingType: 'service',
        incomingName: addedSvc?.name ?? 'Home Service',
        onConfirmReplace: () => {
          applyAdd(true);
          setCartConflictPrompt(null);
        },
      });
      return;
    }

    applyAdd(false);
  };

  const handleAddProductToCart = (productId: string, variantId?: string) => {
    const addedProd = storeData.products.find((p) => p.id === productId);
    const addedVariant =
      variantId && addedProd?.variants?.length
        ? addedProd.variants.find((v) => v.id === variantId)
        : undefined;
    const key = getProductCartKey(productId, variantId);
    const productLabel = addedProd
      ? addedVariant
        ? `${addedProd.name} (${addedVariant.label})`
        : addedProd.name
      : 'Product';

    const applyAdd = (replaceExisting = false) => {
      setCart((prev) => {
        if (replaceExisting) {
          return [
            {
              cartKey: key,
              itemType: 'product',
              productId,
              ...(variantId ? { variantId } : {}),
              quantity: 1,
            },
          ];
        }
        const existing = prev.find((c) => c.cartKey === key);
        if (existing) {
          return prev.map((c) =>
            c.cartKey === key ? { ...c, quantity: c.quantity + 1 } : c,
          );
        }
        return [
          ...prev,
          {
            cartKey: key,
            itemType: 'product',
            productId,
            ...(variantId ? { variantId } : {}),
            quantity: 1,
          },
        ];
      });
      setLastAddedServiceName(productLabel);
      setCartPopupVisible(true);
    };

    if (hasServiceInCart) {
      setCartConflictPrompt({
        incomingType: 'product',
        incomingName: productLabel,
        onConfirmReplace: () => {
          applyAdd(true);
          setCartConflictPrompt(null);
        },
      });
      return;
    }

    applyAdd(false);
  };

  const handleAddSubItemToCart = (serviceId: string, priceListItemId: string) => {
    const parentSvc = storeData.services.find((s) => s.id === serviceId);
    const subItem = parentSvc?.priceList.find((p) => p.id === priceListItemId);
    const key = getCartKey(serviceId, priceListItemId);
    const itemLabel = subItem?.name ?? parentSvc?.name ?? 'Service';

    const applyAdd = (replaceExisting = false) => {
      setCart((prev) => {
        if (replaceExisting) {
          return [{ cartKey: key, itemType: 'service', serviceId, priceListItemId, quantity: 1 }];
        }
        const existing = prev.find((c) => c.cartKey === key);
        if (existing) {
          return prev.map((c) =>
            c.cartKey === key ? { ...c, quantity: c.quantity + 1 } : c,
          );
        }
        return [...prev, { cartKey: key, itemType: 'service', serviceId, priceListItemId, quantity: 1 }];
      });
      setLastAddedServiceName(itemLabel);
      setCartPopupVisible(true);
    };

    if (hasProductInCart) {
      setCartConflictPrompt({
        incomingType: 'service',
        incomingName: itemLabel,
        onConfirmReplace: () => {
          applyAdd(true);
          setCartConflictPrompt(null);
        },
      });
      return;
    }

    applyAdd(false);
  };

  const handleUpdateCartQty = (cartKey: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((c) =>
          c.cartKey === cartKey ? { ...c, quantity: c.quantity + delta } : c,
        )
        .filter((c) => c.quantity > 0),
    );
    if (delta > 0) {
      const entry = cart.find((c) => c.cartKey === cartKey);
      if (entry?.itemType === 'product' && entry.productId) {
        const prod = storeData.products.find((p) => p.id === entry.productId);
        const variant =
          entry.variantId && prod?.variants?.length
            ? prod.variants.find((v) => v.id === entry.variantId)
            : undefined;
        setLastAddedServiceName(
          prod
            ? variant
              ? `${prod.name} (${variant.label})`
              : prod.name
            : 'Product',
        );
      } else {
        const svc = entry?.serviceId
          ? storeData.services.find((s) => s.id === entry.serviceId)
          : undefined;
        const subItem =
          entry?.priceListItemId && svc
            ? svc.priceList.find((p) => p.id === entry.priceListItemId)
            : undefined;
        setLastAddedServiceName(subItem?.name ?? svc?.name ?? 'Service');
      }
      setCartPopupVisible(true);
    }
  };

  const handleRemoveFromCart = (cartKey: string) => {
    setCart((prev) => prev.filter((c) => c.cartKey !== cartKey));
  };

  const handleClearCart = () => {
    setCart([]);
    setCartPopupVisible(false);
  };

  const handleOpenAdmin = () => {
    if (passwordUnlocked) {
      setAdminPanelOpen(true);
    } else {
      setLockModalOpen(true);
    }
  };

  return (
    <div id="top" className="min-h-screen flex flex-col bg-[#FAFAFA] text-zinc-900">
      <SplashScreen
        visible={showSplash}
        onFinish={() => setShowSplash(false)}
      />

      <Header
        totalCartItems={totalCartItems}
        onOpenCart={() => setCartOpen(true)}
        onSelectCategory={(cat) => {
          setModalCategory(cat);
        }}
      />

      <main className="flex-1 bg-white">
        {/* Promotional Offer Posters Banner Carousel (Above Categories) */}
        <PosterCarousel
          posters={storeData.posters}
          onSelectCategory={(cat) => setModalCategory(cat || 'All')}
        />

        {/* Urban-Style Search + Category Tiles Showcase */}
        <section className="bg-white border-b border-zinc-200/80">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-5 pb-8 sm:py-9 space-y-6">
            {/* Compact Brand Header + Prominent Rounded Search Bar */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <img
                  src="/assets/aistudio/Screenshot_2026_0927_113853_f7dc6904.png"
                  alt="Aurangabad Service"
                  className="h-10 sm:h-12 w-auto rounded-lg border border-zinc-200 bg-white object-contain shrink-0"
                />
                <div>
                  <h1 className="font-display text-lg sm:text-2xl font-bold tracking-tight text-zinc-900 leading-tight [text-wrap:balance]">
                    Home Services in Aurangabad
                  </h1>
                  <p className="text-xs sm:text-sm text-zinc-500">
                    Tap any category below to browse &amp; book services on Cash
                  </p>
                </div>
              </div>

              {/* Search Bar ("Search for a service") */}
              <div ref={searchContainerRef} className="relative w-full md:w-96 z-30">
                <div className="flex items-center bg-white border border-zinc-300 rounded-full shadow-xs focus-within:ring-2 focus-within:ring-[#0F766E] focus-within:border-transparent overflow-hidden px-3.5">
                  <Search className="w-4 h-4 text-zinc-500 shrink-0" />
                  <input
                    type="search"
                    value={searchQuery}
                    onFocus={() => setSearchDropdownOpen(true)}
                    onChange={(e) => {
                      setSearchQuery(e.target.value);
                      setSearchDropdownOpen(true);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Escape') setSearchDropdownOpen(false);
                    }}
                    placeholder="Search for a service"
                    aria-label="Search for a service"
                    className="flex-1 min-w-0 px-3 py-2.5 sm:py-3 text-sm bg-transparent focus:outline-none"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      aria-label="Clear search"
                      className="p-1 text-zinc-400 hover:text-zinc-700 cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>

                {searchDropdownOpen && (
                  <div className="absolute left-0 right-0 top-full mt-2 bg-white border border-zinc-200 rounded-2xl shadow-2xl overflow-hidden">
                    <div className="px-4 py-2.5 bg-zinc-50 border-b border-zinc-200 flex items-center justify-between">
                      <span className="text-xs font-semibold text-zinc-600">
                        {searchQuery.trim()
                          ? `Matching Services (${searchRecommendations.length})`
                          : 'Recommended Services'}
                      </span>
                      <button
                        type="button"
                        onClick={() => setSearchDropdownOpen(false)}
                        aria-label="Close recommendations"
                        className="text-zinc-400 hover:text-zinc-700 p-0.5 cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="max-h-72 overflow-y-auto divide-y divide-zinc-100">
                      {searchRecommendations.length === 0 ? (
                        <div className="px-4 py-5 text-center space-y-1">
                          <p className="text-sm font-semibold text-zinc-900">
                            No matching service found for &ldquo;{searchQuery}&rdquo;
                          </p>
                          <p className="text-xs text-zinc-500">
                            Use &ldquo;Book Your Own Service&rdquo; below to request it on WhatsApp.
                          </p>
                        </div>
                      ) : (
                        searchRecommendations.map((svc) => {
                          const qty = getCartQty(svc.id);
                          return (
                            <div
                              key={svc.id}
                              className="px-3.5 py-2.5 flex items-center justify-between gap-3 hover:bg-zinc-50 transition-colors"
                            >
                              <button
                                type="button"
                                onClick={() => {
                                  setSearchDropdownOpen(false);
                                  setDetailService(svc);
                                }}
                                className="flex items-center gap-3 min-w-0 text-left flex-1 cursor-pointer"
                              >
                                <div className="w-11 h-11 rounded-lg overflow-hidden bg-zinc-100 shrink-0">
                                  <ResilientImage
                                    src={svc.image}
                                    alt={svc.name}
                                    className="w-full h-full object-cover"
                                  />
                                </div>
                                <div className="min-w-0">
                                  <p className="text-sm font-semibold text-zinc-900 truncate">
                                    {svc.name}
                                  </p>
                                  <p className="text-xs text-zinc-500 truncate tabular-nums">
                                    {svc.category} ·{' '}
                                    <span className="font-mono font-semibold text-zinc-800">
                                      ₹{svc.discountPrice}
                                    </span>
                                    {svc.priceList.length > 0 && (
                                      <span> · {svc.priceList.length} Rate Card tasks</span>
                                    )}
                                  </p>
                                </div>
                              </button>

                              {qty === 0 ? (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSearchDropdownOpen(false);
                                    handleAddToCart(svc.id, true);
                                  }}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-white bg-[#0F766E] hover:bg-[#0D5F58] rounded-lg transition-colors shrink-0 cursor-pointer"
                                >
                                  <Plus className="w-3.5 h-3.5" />
                                  <span>Add</span>
                                </button>
                              ) : (
                                <div className="inline-flex items-center bg-[#18181B] text-white rounded-lg px-1 py-0.5 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() => handleUpdateCartQty(svc.id, -1)}
                                    aria-label={`Decrease quantity for ${svc.name}`}
                                    className="p-1 hover:bg-white/15 rounded cursor-pointer"
                                  >
                                    <Minus className="w-3 h-3" />
                                  </button>
                                  <span className="font-mono tabular-nums text-xs font-semibold px-2">
                                    {qty}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => handleUpdateCartQty(svc.id, 1)}
                                    aria-label={`Increase quantity for ${svc.name}`}
                                    className="p-1 hover:bg-white/15 rounded cursor-pointer"
                                  >
                                    <Plus className="w-3 h-3" />
                                  </button>
                                </div>
                              )}
                            </div>
                          );
                        })
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setSearchDropdownOpen(false);
                        setCustomServiceModalOpen(true);
                      }}
                      className="w-full px-4 py-3 bg-emerald-50 hover:bg-emerald-100/90 border-t border-emerald-200 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-8 h-8 rounded-lg bg-[#0F766E] text-white flex items-center justify-center shrink-0">
                          <Wrench className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-[#0F766E]">
                            Book Your Own Service
                          </p>
                          <p className="text-[11px] text-zinc-600 truncate">
                            Can&apos;t find it? Request custom service on WhatsApp
                          </p>
                        </div>
                      </div>
                      <ArrowRight className="w-4 h-4 text-[#0F766E] shrink-0" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Mixed Services Showcase (3 Visible at Once, Single Row Horizontal Slider Above Service Categories) */}
        <MixServicesCarousel
          services={mixedServices}
          getCartQty={getCartQty}
          onAdd={(id) => handleAddToCart(id, true)}
          onUpdateQty={handleUpdateCartQty}
          onViewDetails={(svc) => setDetailService(svc)}
          onViewAll={() => setModalCategory('All')}
        />

        {/* Service Categories Tiles Grid */}
        <section aria-label="Service Categories" className="bg-white border-b border-zinc-200/80">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-7 sm:py-9 space-y-5">
            <div className="flex items-end justify-between gap-3">
              <div>
                <h2 className="font-display text-lg sm:text-xl font-bold text-zinc-900 tracking-tight [text-wrap:balance]">
                  Service Categories
                </h2>
                <p className="text-xs sm:text-sm text-zinc-500 mt-0.5">
                  Tap any category to explore all services &amp; rate cards
                </p>
              </div>
            </div>

            {/* 3-Column Urban-Style Category Tiles Grid (Click any tile -> opens all services inside!) */}
            <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-5 gap-3 sm:gap-5 pt-1">
              {homeCategoryTiles.map((tile) => {
                const isNewBadge = tile.badge.trim().toLowerCase() === 'new';
                return (
                  <button
                    key={tile.id}
                    type="button"
                    onClick={() => setModalCategory(tile.name)}
                    className="group flex flex-col items-center text-center cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E] rounded-2xl p-0.5"
                  >
                    <div className="relative w-full aspect-[4/3] rounded-2xl bg-[#F4F5F7] group-hover:bg-[#EAECEF] border border-zinc-200/70 flex items-center justify-center p-2.5 sm:p-4 transition-all duration-200 group-hover:-translate-y-0.5 group-hover:shadow-sm">
                      <ResilientImage
                        src={tile.image}
                        alt={tile.name}
                        fallbackLabel={tile.name}
                        className="w-full h-full object-contain rounded-xl transition-transform duration-300 group-hover:scale-[1.04]"
                      />
                      {tile.badge.trim() && (
                        <span
                          className={`absolute -bottom-2 left-1/2 -translate-x-1/2 px-2 py-0.5 text-[10px] font-bold rounded-md whitespace-nowrap shadow-2xs ${
                            isNewBadge
                              ? 'bg-[#9D174D] text-white'
                              : 'bg-white text-[#1B7A4A] border border-emerald-200'
                          }`}
                        >
                          {tile.badge.trim()}
                        </span>
                      )}
                    </div>
                    <span className="mt-3 text-xs sm:text-sm font-semibold text-zinc-900 leading-snug line-clamp-2 group-hover:text-[#0F766E] transition-colors">
                      {tile.name}
                    </span>
                  </button>
                );
              })}

              {/* "All services" 9-Dot Grid Tile */}
              <button
                type="button"
                onClick={() => setModalCategory('All')}
                className="group flex flex-col items-center text-center cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E] rounded-2xl p-0.5"
              >
                <div className="relative w-full aspect-[4/3] rounded-2xl bg-[#F4F5F7] group-hover:bg-[#EAECEF] border border-zinc-200/70 flex items-center justify-center p-3 transition-all duration-200 group-hover:-translate-y-0.5 group-hover:shadow-sm">
                  <svg
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                    className="w-8 h-8 sm:w-10 sm:h-10 text-zinc-900 group-hover:text-[#0F766E] transition-colors"
                    fill="currentColor"
                  >
                    <circle cx="5" cy="5" r="2.1" />
                    <circle cx="12" cy="5" r="2.1" />
                    <circle cx="19" cy="5" r="2.1" />
                    <circle cx="5" cy="12" r="2.1" />
                    <circle cx="12" cy="12" r="2.1" />
                    <circle cx="19" cy="12" r="2.1" />
                    <circle cx="5" cy="19" r="2.1" />
                    <circle cx="12" cy="19" r="2.1" />
                    <circle cx="19" cy="19" r="2.1" />
                  </svg>
                </div>
                <span className="mt-3 text-xs sm:text-sm font-semibold text-zinc-900 leading-snug group-hover:text-[#0F766E] transition-colors">
                  All services
                </span>
              </button>
            </div>
          </div>
        </section>

        {/* Separate "In the spotlight" Horizontal Peeking Slider */}
        <SpotlightCarousel
          spotlights={storeData.spotlights}
          onSelectCategory={(cat) => setModalCategory(cat || 'All')}
        />

        {/* Shop Products & Essentials (Below In the Spotlight) */}
        <ProductsSection
          products={storeData.products}
          customCategories={storeData.settings.productCategories}
          getProductQty={getProductQty}
          onAddProduct={handleAddProductToCart}
          onUpdateQty={handleUpdateCartQty}
          onViewProduct={(prod, variantId) =>
            setDetailProductState({ product: prod, variantId })
          }
        />

        {/* Search Results (shown only when actively searching by keyword) */}
        {searchQuery.trim() && (
          <section id="services" className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-xl sm:text-2xl font-bold text-zinc-900 tracking-tight">
                  Search Results ({filteredServices.length})
                </h2>
                <p className="text-xs sm:text-sm text-zinc-500 mt-0.5">
                  Tap any service to view its full rate card &amp; book on Cash
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl border bg-white text-zinc-800 border-zinc-300 hover:border-zinc-500 transition-colors cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                <span>Clear Search</span>
              </button>
            </div>

            {filteredServices.length === 0 ? (
              <div className="bg-[#FAFAFA] border border-zinc-200 rounded-2xl p-10 text-center space-y-4">
                <p className="font-display text-base font-semibold text-zinc-900">
                  No services found matching &ldquo;{searchQuery}&rdquo;
                </p>
                <div className="flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="px-4 py-2.5 text-xs font-semibold text-white bg-[#18181B] rounded-lg cursor-pointer"
                  >
                    Clear Search
                  </button>
                  <button
                    type="button"
                    onClick={() => setCustomServiceModalOpen(true)}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-white bg-[#0F766E] hover:bg-[#0D5F58] rounded-lg cursor-pointer"
                  >
                    <Wrench className="w-3.5 h-3.5" />
                    <span>Book Your Own Service</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-5 lg:gap-6">
                {filteredServices.map((service) => (
                  <ServiceCard
                    key={service.id}
                    service={service}
                    quantity={getCartQty(service.id)}
                    onAdd={(id) => handleAddToCart(id, true)}
                    onUpdateQty={handleUpdateCartQty}
                    onViewDetails={(svc) => setDetailService(svc)}
                  />
                ))}
              </div>
            )}
          </section>
        )}

        {/* How Booking Works Video Guide & Service Promises */}
        <section className="bg-[#FAFAFA] border-t border-zinc-200">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 space-y-8">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-5 bg-white border border-zinc-200 rounded-2xl p-5 sm:p-6">
              <div>
                <p className="font-display text-sm font-bold text-zinc-900">Same-Day Visit</p>
                <p className="text-xs text-zinc-500 mt-1">Fast technician dispatch across Aurangabad city</p>
              </div>
              <div>
                <p className="font-display text-sm font-bold text-zinc-900">Transparent Rate Cards</p>
                <p className="text-xs text-zinc-500 mt-1">Cut original prices &amp; itemized task price lists</p>
              </div>
              <div>
                <p className="font-display text-sm font-bold text-zinc-900">Cash on Service</p>
                <p className="text-xs text-zinc-500 mt-1 tabular-nums">
                  Pay cash after work done · Visit fee ₹{storeData.settings.defaultVisitingCharge}
                </p>
              </div>
              <div>
                <p className="font-display text-sm font-bold text-zinc-900">Direct WhatsApp Booking</p>
                <p className="text-xs text-zinc-500 mt-1 tabular-nums">
                  Instant booking sent to {storeData.settings.whatsappNumber}
                </p>
              </div>
            </div>

            <div className="bg-white border border-zinc-200 rounded-2xl p-4 sm:p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#0F766E]">
                    Quick Guide
                  </p>
                  <h2 className="font-display text-lg sm:text-xl font-bold text-zinc-900 tracking-tight">
                    How Booking Works — Video Guide
                  </h2>
                </div>
                <p className="text-xs text-zinc-500">
                  Pick Category · Add Service · Book on WhatsApp · Pay Cash After Work
                </p>
              </div>

              <div className="relative rounded-xl overflow-hidden border border-zinc-200 bg-zinc-950">
                <video
                  autoPlay
                  muted
                  loop
                  playsInline
                  controls
                  preload="auto"
                  className="w-full aspect-video max-h-[360px] object-contain mx-auto bg-zinc-950"
                >
                  <source src="/assets/booking-steps-guide.mp4" type="video/mp4" />
                </video>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-zinc-200 bg-[#FAFAFA] pb-20 sm:pb-12">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <img
              src="/assets/aistudio/Screenshot_2026_0927_113853_f7dc6904.png"
              alt="Aurangabad Service Logo"
              className="h-12 w-auto rounded-lg border border-zinc-200 bg-white object-contain"
            />
            <div>
              <p className="font-display text-sm font-bold text-zinc-900">Aurangabad Service</p>
              <p className="text-xs text-zinc-500 mt-0.5">
                Home Plumbing, Electrical &amp; Deep Cleaning · Aurangabad
              </p>
            </div>
          </div>

          <div className="text-xs text-zinc-500 space-y-1 sm:text-right">
            <p>
              WhatsApp Booking Desk:{' '}
              <a
                href={`https://wa.me/91${storeData.settings.whatsappNumber}`}
                target="_blank"
                rel="noopener noreferrer"
                className="font-mono font-semibold text-zinc-800 hover:text-[#0F766E]"
              >
                +91 {storeData.settings.whatsappNumber}
              </a>
            </p>
            <p>© {new Date().getFullYear()} Aurangabad Service. All rights reserved.</p>
          </div>
        </div>
      </footer>

      {/* Bottom-Left Corner Password-Locked Admin Trigger */}
      <button
        type="button"
        onClick={handleOpenAdmin}
        className="fixed bottom-4 left-4 z-40 inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-zinc-800 bg-white border border-zinc-300 hover:border-zinc-900 rounded-lg shadow-md transition-colors cursor-pointer"
      >
        <Lock className="w-3.5 h-3.5 text-zinc-600" />
        <span>{passwordUnlocked ? 'Admin Panel' : 'Admin'}</span>
      </button>

      {/* Floating "May I help you?" WhatsApp Help Widget */}
      {!showSplash &&
        !cartOpen &&
        !adminPanelOpen &&
        !lockModalOpen &&
        !modalCategory &&
        !detailService &&
        !detailProduct &&
        !addonsService &&
        !customServiceModalOpen &&
        !igModalOpen &&
        !paymentSuccess.visible && (
          <WhatsAppHelpWidget
            whatsappNumber={storeData.settings.whatsappNumber}
          />
        )}

      {/* Bottom-Right Corner Floating "Book Your Own Service" Pop-up */}
      {!showSplash &&
        !cartOpen &&
        !adminPanelOpen &&
        !lockModalOpen &&
        !modalCategory &&
        !detailService &&
        !detailProduct &&
        !addonsService &&
        !customServiceModalOpen &&
        !igModalOpen &&
        !paymentSuccess.visible && (
          <button
            type="button"
            onClick={() => setCustomServiceModalOpen(true)}
            className="fixed bottom-4 right-4 z-40 inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-white bg-[#0F766E] hover:bg-[#0D5F58] border border-emerald-700/40 rounded-lg shadow-lg transition-all hover:-translate-y-0.5 cursor-pointer"
          >
            <Wrench className="w-3.5 h-3.5 shrink-0" />
            <span>Book Your Own Service</span>
          </button>
        )}

      {/* Instant Bottom "Go to Cart" Pop-up on Add to Cart */}
      <AnimatePresence>
        {cartPopupVisible &&
          totalCartItems > 0 &&
          !cartOpen &&
          !adminPanelOpen &&
          !lockModalOpen &&
          !modalCategory &&
          !detailService &&
          !detailProduct &&
          !addonsService &&
          !customServiceModalOpen &&
          !igModalOpen && (
            <motion.div
              initial={{ opacity: 0, y: 28, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 24, scale: 0.97 }}
              transition={{ duration: 0.22, ease: 'easeOut' }}
              role="status"
              aria-live="polite"
              className="fixed bottom-16 inset-x-3 sm:bottom-16 sm:left-auto sm:right-4 sm:inset-x-auto sm:w-full sm:max-w-md z-40 bg-[#18181B] text-white rounded-2xl shadow-2xl border border-zinc-700/80 px-4 py-3 flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-[#0F766E] flex items-center justify-center shrink-0">
                  <Check className="w-4 h-4 text-white" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-emerald-300 truncate">
                    {lastAddedServiceName ? `${lastAddedServiceName} added` : 'Added to Cart'}
                  </p>
                  <p className="text-sm font-bold text-white tabular-nums truncate">
                    {totalCartItems} {totalCartItems === 1 ? 'Item' : 'Items'} · ₹{cartBill.grandTotal}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setCartPopupVisible(false);
                    setCartOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#0F766E] hover:bg-[#0D5F58] rounded-xl transition-colors whitespace-nowrap cursor-pointer shadow-sm"
                >
                  <ShoppingBag className="w-3.5 h-3.5" />
                  <span>Go to Cart</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setCartPopupVisible(false)}
                  aria-label="Dismiss cart popup"
                  className="p-1.5 text-zinc-400 hover:text-white hover:bg-white/10 rounded-lg transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </motion.div>
          )}
      </AnimatePresence>

      {/* Instant Rate Card Sub-Services Modal when adding a service with Rate Card */}
      <RateCardAddonsModal
        service={addonsService}
        mainQty={addonsService ? getCartQty(addonsService.id) : 0}
        getSubItemQty={getSubItemQty}
        totalCartItems={totalCartItems}
        grandTotal={cartBill.grandTotal}
        onClose={() => setAddonsServiceId(null)}
        onAddMain={(id) => handleAddToCart(id, false)}
        onAddSubItem={handleAddSubItemToCart}
        onUpdateQty={handleUpdateCartQty}
        onOpenCart={() => setCartOpen(true)}
      />

      {/* Book Your Own Service Custom Request Modal */}
      <CustomServiceModal
        open={customServiceModalOpen}
        initialServiceText={searchQuery}
        settings={storeData.settings}
        categories={categories}
        onClose={() => setCustomServiceModalOpen(false)}
      />

      {/* Category Services Modal (Opens when clicking any category tile or spotlight card) */}
      <CategoryServicesModal
        category={modalCategory}
        categories={categories}
        categoryTiles={storeData.categories}
        services={storeData.services}
        coupons={storeData.coupons}
        defaultVisitingCharge={storeData.settings.defaultVisitingCharge}
        totalCartItems={totalCartItems}
        grandTotal={cartBill.grandTotal}
        getCartQty={getCartQty}
        onSelectCategory={(cat) => setModalCategory(cat)}
        onAdd={(id) => handleAddToCart(id, true)}
        onUpdateQty={handleUpdateCartQty}
        onViewDetails={(svc) => setDetailService(svc)}
        onOpenCustomRequest={() => {
          setModalCategory(null);
          setCustomServiceModalOpen(true);
        }}
        onOpenCart={() => setCartOpen(true)}
        onClose={() => setModalCategory(null)}
      />

      {/* Rate Card / Service Detail Modal */}
      <ServiceDetailModal
        service={detailService}
        quantity={detailService ? getCartQty(detailService.id) : 0}
        getSubItemQty={getSubItemQty}
        totalCartItems={totalCartItems}
        onClose={() => setDetailService(null)}
        onAdd={(id) => handleAddToCart(id, false)}
        onAddSubItem={handleAddSubItemToCart}
        onUpdateQty={handleUpdateCartQty}
        onOpenCart={() => setCartOpen(true)}
      />

      {/* Product Detail Modal */}
      <ProductDetailModal
        product={detailProduct}
        initialVariantId={detailProductState?.variantId}
        getProductQty={getProductQty}
        onClose={() => setDetailProductState(null)}
        onAdd={handleAddProductToCart}
        onUpdateQty={handleUpdateCartQty}
        onOpenCart={() => setCartOpen(true)}
      />

      {/* Slide-over Cart & WhatsApp Checkout Drawer */}
      <CartDrawer
        open={cartOpen}
        cart={cart}
        services={storeData.services}
        products={storeData.products}
        coupons={storeData.coupons}
        settings={storeData.settings}
        onClose={() => setCartOpen(false)}
        onUpdateQty={handleUpdateCartQty}
        onRemove={handleRemoveFromCart}
        onClearCart={handleClearCart}
        onCouponApplied={(code, discountAmount) =>
          setCouponCelebration({
            visible: true,
            code,
            discountAmount,
          })
        }
        onPaymentVerified={({ amount, orderId, onOverlayDone }) => {
          paymentDoneCallbackRef.current = onOverlayDone;
          setPaymentSuccess({
            visible: true,
            amount,
            orderId,
          });
        }}
      />

      {/* Full-Screen Green Booking Confirmation Overlay */}
      <PaymentSuccessOverlay
        visible={paymentSuccess.visible}
        amount={paymentSuccess.amount}
        orderId={paymentSuccess.orderId}
        onComplete={() => {
          setPaymentSuccess((prev) => ({ ...prev, visible: false }));
          const cb = paymentDoneCallbackRef.current;
          paymentDoneCallbackRef.current = null;
          if (cb) cb();
        }}
      />

      {/* Coupon Applied Celebration Popup + Dual-Side Confetti */}
      <ConfettiCelebration
        visible={couponCelebration.visible}
        couponCode={couponCelebration.code}
        discountAmount={couponCelebration.discountAmount}
        onClose={() => setCouponCelebration((prev) => ({ ...prev, visible: false }))}
      />

      {/* 10-Second Instagram Follow Popup */}
      <InstagramFollowModal
        open={igModalOpen}
        onClose={() => setIgModalOpen(false)}
      />

      {/* Admin Password Lock Modal */}
      <AdminLockModal
        open={lockModalOpen}
        onClose={() => setLockModalOpen(false)}
        onUnlock={() => {
          setPasswordUnlocked(true);
          setLockModalOpen(false);
          setAdminPanelOpen(true);
        }}
      />

      {/* Admin Control Panel */}
      <AdminPanel
        open={adminPanelOpen}
        storeData={storeData}
        dbInitialized={dbInitialized}
        onClose={() => setAdminPanelOpen(false)}
        onLock={() => {
          setPasswordUnlocked(false);
          setAdminPanelOpen(false);
        }}
      />

      {/* Separate Service vs Product Cart Conflict Modal */}
      {cartConflictPrompt && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/55 backdrop-blur-[2px]"
          onClick={() => setCartConflictPrompt(null)}
          role="dialog"
          aria-modal="true"
          aria-label="Separate cart notice"
        >
          <div
            className="bg-white border border-zinc-200 rounded-2xl w-full max-w-md p-6 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="font-display text-base font-bold text-zinc-900">
                  Services &amp; Products are Booked Separately
                </h3>
                <p className="text-xs text-zinc-500 mt-1 leading-relaxed">
                  {cartConflictPrompt.incomingType === 'product'
                    ? 'Your cart currently has Home Services. Services and Shop Products cannot be combined in the same order.'
                    : 'Your cart currently has Shop Products. Services and Shop Products cannot be combined in the same order.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCartConflictPrompt(null)}
                aria-label="Close notice"
                className="p-1 text-zinc-400 hover:text-zinc-900 rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="bg-zinc-50 border border-zinc-200 rounded-xl p-3 text-xs text-zinc-700">
              To add <strong className="text-zinc-900">{cartConflictPrompt.incomingName}</strong>, either checkout your current cart first or clear it to start a new order.
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => {
                  setCartConflictPrompt(null);
                  setCartOpen(true);
                }}
                className="flex-1 px-4 py-2.5 text-xs font-semibold text-zinc-800 bg-zinc-100 hover:bg-zinc-200 rounded-xl cursor-pointer"
              >
                Open Current Cart
              </button>
              <button
                type="button"
                onClick={cartConflictPrompt.onConfirmReplace}
                className="flex-1 px-4 py-2.5 text-xs font-semibold text-white bg-[#0F766E] hover:bg-[#0D5F58] rounded-xl cursor-pointer"
              >
                Clear Cart &amp; Add This
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
