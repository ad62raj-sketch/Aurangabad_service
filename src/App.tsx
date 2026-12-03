import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  LayoutGrid,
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
import { ConfettiCelebration } from './components/ConfettiCelebration.tsx';
import { CustomServiceModal } from './components/CustomServiceModal.tsx';
import { Header } from './components/Header.tsx';
import { InstagramFollowModal } from './components/InstagramFollowModal.tsx';
import { PaymentSuccessOverlay } from './components/PaymentSuccessOverlay.tsx';
import { PosterCarousel } from './components/PosterCarousel.tsx';
import { RateCardAddonsModal } from './components/RateCardAddonsModal.tsx';
import { ResilientImage } from './components/ResilientImage.tsx';
import { ServiceCard } from './components/ServiceCard.tsx';
import { ServiceDetailModal } from './components/ServiceDetailModal.tsx';
import { WhatsAppHelpWidget } from './components/WhatsAppHelpWidget.tsx';
import { DEFAULT_STORE_DATA } from './data/defaultData.ts';
import { seedInitialStoreToDb, subscribeToStoreData } from './services/firestoreStore.ts';
import type {
  CartEntry,
  CouponItem,
  PosterItem,
  ServiceItem,
  StoreData,
  StoreSettings,
} from './types.ts';
import { calculateBillSummary, getCartKey } from './utils/whatsapp.ts';

const LOCAL_CART_KEY = 'aurangabad_service_cart_v1';

export default function App() {
  const [dbServices, setDbServices] = useState<ServiceItem[] | null>(null);
  const [dbPosters, setDbPosters] = useState<PosterItem[] | null>(null);
  const [dbCoupons, setDbCoupons] = useState<CouponItem[] | null>(null);
  const [dbSettings, setDbSettings] = useState<StoreSettings | null>(null);
  const [dbInitialized, setDbInitialized] = useState<boolean>(false);

  const [cart, setCart] = useState<CartEntry[]>(() => {
    try {
      const saved = localStorage.getItem(LOCAL_CART_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as Partial<CartEntry>[];
        if (Array.isArray(parsed)) {
          return parsed
            .filter((item): item is Partial<CartEntry> & { serviceId: string; quantity: number } =>
              Boolean(item && typeof item.serviceId === 'string' && typeof item.quantity === 'number'),
            )
            .map((item) => ({
              cartKey: item.cartKey || getCartKey(item.serviceId, item.priceListItemId),
              serviceId: item.serviceId,
              ...(item.priceListItemId ? { priceListItemId: item.priceListItemId } : {}),
              quantity: item.quantity,
            }));
        }
      }
    } catch {
      // Ignore invalid localStorage cache
    }
    return [];
  });

  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [searchDropdownOpen, setSearchDropdownOpen] = useState<boolean>(false);
  const searchContainerRef = useRef<HTMLDivElement | null>(null);

  const [cartOpen, setCartOpen] = useState<boolean>(() => {
    try {
      const savedCheckout = sessionStorage.getItem('aurangabad_active_checkout_v1');
      if (savedCheckout) {
        const parsed = JSON.parse(savedCheckout) as { checkoutStep?: string };
        return parsed.checkoutStep === 'payment' || parsed.checkoutStep === 'confirmed';
      }
    } catch {
      // Ignore storage read errors
    }
    return false;
  });
  const [cartPopupVisible, setCartPopupVisible] = useState<boolean>(false);
  const [lastAddedServiceName, setLastAddedServiceName] = useState<string>('');
  const [detailService, setDetailService] = useState<ServiceItem | null>(null);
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

  const [expandedCategories, setExpandedCategories] = useState<Record<string, boolean>>({});
  const [viewAllServicesOpen, setViewAllServicesOpen] = useState<boolean>(false);
  const categorySliderRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const [igReady, setIgReady] = useState<boolean>(false);
  const [igModalOpen, setIgModalOpen] = useState<boolean>(false);
  const [paymentSuccess, setPaymentSuccess] = useState<{
    visible: boolean;
    amount: number;
    utr?: string;
    orderId?: string;
  }>({
    visible: false,
    amount: 0,
  });
  const paymentDoneCallbackRef = useRef<(() => void) | null>(null);

  // Admin password lock state
  const [lockModalOpen, setLockModalOpen] = useState<boolean>(false);
  const [adminPanelOpen, setAdminPanelOpen] = useState<boolean>(false);
  const [passwordUnlocked, setPasswordUnlocked] = useState<boolean>(false);
  const autoSeededRef = useRef<boolean>(false);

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
      onServices: (services, emptyInDb) => {
        if (!emptyInDb) {
          setDbServices(services);
          setDbInitialized(true);
        } else {
          setDbServices((prev) => (prev === null ? null : []));
        }
      },
      onPosters: (posters, emptyInDb) => {
        if (!emptyInDb) {
          setDbPosters(posters);
        } else {
          setDbPosters((prev) => (prev === null ? null : []));
        }
      },
      onCoupons: (coupons, emptyInDb) => {
        if (!emptyInDb) {
          setDbCoupons(coupons);
        } else {
          setDbCoupons((prev) => (prev === null ? null : []));
        }
      },
      onSettings: (settings) => {
        if (settings) {
          setDbSettings(settings);
          setDbInitialized(true);
        }
      },
      onError: (err) => {
        console.error('Live store subscription warning:', err.message);
      },
    });
    return () => unsubscribe();
  }, []);

  // Auto-seed starter catalog into Firestore once when admin unlocks panel and DB is empty
  useEffect(() => {
    if (passwordUnlocked && !dbInitialized && !autoSeededRef.current) {
      autoSeededRef.current = true;
      seedInitialStoreToDb(DEFAULT_STORE_DATA).catch(() => {
        autoSeededRef.current = false;
      });
    }
  }, [passwordUnlocked, dbInitialized]);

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
    return {
      services: dbServices ?? DEFAULT_STORE_DATA.services,
      posters: dbPosters ?? [],
      coupons: dbCoupons ?? DEFAULT_STORE_DATA.coupons,
      settings: {
        ...DEFAULT_STORE_DATA.settings,
        ...(dbSettings ?? {}),
        upiId: dbSettings?.upiId || DEFAULT_STORE_DATA.settings.upiId,
        upiAccountNumber:
          dbSettings?.upiAccountNumber || DEFAULT_STORE_DATA.settings.upiAccountNumber,
        upiQrImage: dbSettings?.upiQrImage || DEFAULT_STORE_DATA.settings.upiQrImage,
      },
    };
  }, [dbInitialized, dbServices, dbPosters, dbCoupons, dbSettings]);

  const categories = useMemo(() => {
    const unique = new Set<string>(['All', 'Plumbing', 'Electric', 'Cleaning']);
    storeData.services.forEach((s) => {
      if (s.category.trim()) unique.add(s.category.trim());
    });
    return Array.from(unique);
  }, [storeData.services]);

  const filteredServices = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return storeData.services.filter((svc) => {
      const matchesCat =
        selectedCategory === 'All' ||
        svc.category.toLowerCase() === selectedCategory.toLowerCase();
      const matchesQuery =
        !q ||
        svc.name.toLowerCase().includes(q) ||
        svc.description.toLowerCase().includes(q) ||
        svc.category.toLowerCase().includes(q) ||
        svc.priceList.some((item) => item.name.toLowerCase().includes(q));
      return matchesCat && matchesQuery;
    });
  }, [storeData.services, selectedCategory, searchQuery]);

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

  const addonsService = useMemo(
    () => (addonsServiceId ? storeData.services.find((s) => s.id === addonsServiceId) ?? null : null),
    [addonsServiceId, storeData.services],
  );

  const totalCartItems = useMemo(
    () => cart.reduce((sum, entry) => sum + entry.quantity, 0),
    [cart],
  );

  const cartBill = useMemo(
    () => calculateBillSummary(cart, storeData.services, storeData.settings),
    [cart, storeData.services, storeData.settings],
  );

  const categorySections = useMemo(() => {
    const activeCategories =
      selectedCategory === 'All'
        ? categories.filter((c) => c !== 'All')
        : [selectedCategory];

    return activeCategories
      .map((cat) => ({
        category: cat,
        services: storeData.services.filter(
          (svc) => svc.category.trim().toLowerCase() === cat.toLowerCase(),
        ),
      }))
      .filter((group) => group.services.length > 0);
  }, [categories, selectedCategory, storeData.services]);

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
      cartOpen ||
      adminPanelOpen ||
      lockModalOpen ||
      Boolean(detailService) ||
      Boolean(addonsService) ||
      customServiceModalOpen ||
      couponCelebration.visible ||
      paymentSuccess.visible;

    if (!anyBlockingModalOpen) {
      setIgModalOpen(true);
      setIgReady(false);
    }
  }, [
    igReady,
    cartOpen,
    adminPanelOpen,
    lockModalOpen,
    detailService,
    addonsService,
    customServiceModalOpen,
    couponCelebration.visible,
    paymentSuccess.visible,
  ]);

  const scrollCategorySlider = (category: string, direction: 'left' | 'right') => {
    const container = categorySliderRefs.current[category];
    if (!container) return;
    const step = Math.max(240, Math.round(container.clientWidth * 0.8));
    container.scrollBy({
      left: direction === 'right' ? step : -step,
      behavior: 'smooth',
    });
  };

  const getCartQty = (serviceId: string): number =>
    cart.find((c) => c.cartKey === getCartKey(serviceId))?.quantity ?? 0;

  const getSubItemQty = (serviceId: string, priceListItemId: string): number =>
    cart.find((c) => c.cartKey === getCartKey(serviceId, priceListItemId))?.quantity ?? 0;

  const handleAddToCart = (serviceId: string, openAddonsPrompt = true) => {
    const addedSvc = storeData.services.find((s) => s.id === serviceId);
    const key = getCartKey(serviceId);
    setCart((prev) => {
      const existing = prev.find((c) => c.cartKey === key);
      if (existing) {
        return prev.map((c) =>
          c.cartKey === key ? { ...c, quantity: c.quantity + 1 } : c,
        );
      }
      return [...prev, { cartKey: key, serviceId, quantity: 1 }];
    });
    setLastAddedServiceName(addedSvc?.name ?? 'Service');
    setCartPopupVisible(true);

    if (openAddonsPrompt && addedSvc && addedSvc.priceList.length > 0) {
      setAddonsServiceId(addedSvc.id);
    }
  };

  const handleAddSubItemToCart = (serviceId: string, priceListItemId: string) => {
    const parentSvc = storeData.services.find((s) => s.id === serviceId);
    const subItem = parentSvc?.priceList.find((p) => p.id === priceListItemId);
    const key = getCartKey(serviceId, priceListItemId);
    setCart((prev) => {
      const existing = prev.find((c) => c.cartKey === key);
      if (existing) {
        return prev.map((c) =>
          c.cartKey === key ? { ...c, quantity: c.quantity + 1 } : c,
        );
      }
      return [...prev, { cartKey: key, serviceId, priceListItemId, quantity: 1 }];
    });
    setLastAddedServiceName(subItem?.name ?? parentSvc?.name ?? 'Service');
    setCartPopupVisible(true);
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
      const svc = entry ? storeData.services.find((s) => s.id === entry.serviceId) : undefined;
      const subItem =
        entry?.priceListItemId && svc
          ? svc.priceList.find((p) => p.id === entry.priceListItemId)
          : undefined;
      setLastAddedServiceName(subItem?.name ?? svc?.name ?? 'Service');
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
      <Header
        totalCartItems={totalCartItems}
        onOpenCart={() => setCartOpen(true)}
        onSelectCategory={(cat) => setSelectedCategory(cat)}
      />

      <main className="flex-1">
        {/* Full-Width Hero Banner with Background Video & Large Logo */}
        <section className="relative w-full overflow-hidden border-b border-zinc-200 bg-zinc-950">
          {/* Background Home Service Video */}
          <video
            autoPlay
            muted
            loop
            playsInline
            preload="auto"
            poster="/src/assets/images/hero_home_services_1795698575380.jpg"
            aria-hidden="true"
            className="absolute inset-0 w-full h-full object-cover"
          >
            <source src="/assets/home-service-hero.mp4" type="video/mp4" />
          </video>

          {/* Contrast Scrim */}
          <div className="absolute inset-0 bg-gradient-to-b from-black/65 via-black/55 to-black/75" />

          {/* Foreground Full-Width Content with Prominent Large Logo */}
          <div className="relative z-10 w-full max-w-6xl mx-auto px-4 sm:px-6 py-14 sm:py-20 lg:py-24 flex flex-col items-center text-center">
            <div className="w-full max-w-2xl bg-white/95 backdrop-blur-sm rounded-2xl p-4 sm:p-6 shadow-2xl border border-white/30 mb-8">
              <img
                src="/assets/aistudio/Screenshot_2026_0927_113853_f7dc6904.png"
                alt="Aurangabad Service"
                className="w-full h-24 sm:h-32 md:h-36 object-contain mx-auto"
              />
            </div>

            <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-white leading-[1.12] max-w-3xl [text-wrap:balance]">
              Reliable Plumbing, Electric &amp; Home Cleaning in Aurangabad
            </h1>

            <p className="text-sm sm:text-base text-zinc-200 leading-relaxed max-w-2xl mt-4">
              Browse fixed discounted service packages, check transparent rate cards and visiting charges upfront, add to your cart, and confirm your technician visit directly on WhatsApp.
            </p>

            <div className="flex flex-wrap items-center justify-center gap-3.5 mt-7">
              <a
                href="#services"
                className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-[#0F766E] hover:bg-[#0D5F58] rounded-xl transition-colors whitespace-nowrap shadow-lg"
              >
                <span>Browse Services</span>
                <ArrowRight className="w-4 h-4" />
              </a>
              <button
                type="button"
                onClick={() => setCartOpen(true)}
                className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-zinc-900 bg-white hover:bg-zinc-100 rounded-xl transition-colors whitespace-nowrap cursor-pointer shadow-lg"
              >
                <ShoppingBag className="w-4 h-4" />
                <span>View Cart ({totalCartItems})</span>
              </button>
            </div>
          </div>
        </section>

        {/* Auto-Sliding Posters Banner (2-second interval) */}
        <PosterCarousel
          posters={storeData.posters}
          onSelectCategory={(cat) => setSelectedCategory(cat)}
        />

        {/* Step-by-Step Booking Guide Video Directly Below Posters */}
        <section className="bg-white border-b border-zinc-200">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-10">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-4">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#0F766E]">
                  Quick Guide
                </p>
                <h2 className="font-display text-xl sm:text-2xl font-bold text-zinc-900 tracking-tight">
                  How Booking Works — Video Guide
                </h2>
              </div>
              <p className="text-xs text-zinc-500">
                Add to Cart · Apply Coupon · Book on WhatsApp · Pay After Work
              </p>
            </div>

            <div className="relative rounded-2xl overflow-hidden border border-zinc-200 bg-zinc-950 shadow-lg">
              <video
                autoPlay
                muted
                loop
                playsInline
                controls
                preload="auto"
                className="w-full aspect-video max-h-[420px] object-contain mx-auto bg-zinc-950"
              >
                <source src="/assets/booking-steps-guide.mp4" type="video/mp4" />
              </video>
            </div>
          </div>
        </section>

        {/* 4-Column Service Promise Strip */}
        <section className="bg-white border-b border-zinc-200">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 grid grid-cols-2 lg:grid-cols-4 gap-6">
            <div>
              <p className="font-display text-sm font-bold text-zinc-900">Same-Day Visit</p>
              <p className="text-xs text-zinc-500 mt-1">Fast technician dispatch across Aurangabad city</p>
            </div>
            <div>
              <p className="font-display text-sm font-bold text-zinc-900">Transparent Rate Cards</p>
              <p className="text-xs text-zinc-500 mt-1">Cut original prices &amp; itemized task price lists</p>
            </div>
            <div>
              <p className="font-display text-sm font-bold text-zinc-900">Upfront Visiting Fee</p>
              <p className="text-xs text-zinc-500 mt-1 tabular-nums">
                Standard visit charge ₹{storeData.settings.defaultVisitingCharge} shown clearly
              </p>
            </div>
            <div>
              <p className="font-display text-sm font-bold text-zinc-900">Direct WhatsApp Booking</p>
              <p className="text-xs text-zinc-500 mt-1 tabular-nums">
                Instant order summary sent to {storeData.settings.whatsappNumber}
              </p>
            </div>
          </div>
        </section>

        {/* Service Catalog Section */}
        <section id="services" className="max-w-6xl mx-auto px-4 sm:px-6 py-12 lg:py-16 space-y-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-zinc-900 tracking-tight">
                Book Home Services Online
              </h2>
              <p className="text-sm text-zinc-600 mt-1">
                Select a service, review its rate card, and add to cart just like online shopping.
              </p>
            </div>

            {/* Search Bar with Clickable Search Button & Live Recommendations Dropdown */}
            <div ref={searchContainerRef} className="relative w-full md:w-96 z-30">
              <div className="flex items-center bg-white border border-zinc-300 rounded-xl shadow-xs focus-within:ring-2 focus-within:ring-[#0F766E] focus-within:border-transparent overflow-hidden">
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
                  placeholder="Search tap, fan, cleaning..."
                  aria-label="Search services"
                  className="flex-1 min-w-0 pl-4 pr-2 py-2.5 text-sm bg-transparent focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setSearchDropdownOpen((prev) => !prev)}
                  aria-label="Search services button"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold text-white bg-[#0F766E] hover:bg-[#0D5F58] transition-colors shrink-0 cursor-pointer"
                >
                  <Search className="w-3.5 h-3.5" />
                  <span>Search</span>
                </button>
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

                  {/* Book Your Own Service Pop-up Trigger */}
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
                          Can&apos;t find it? Enter service &amp; details for WhatsApp
                        </p>
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-[#0F766E] shrink-0" />
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Interactive Category Filter Bar + View All Services + Book Your Own Service */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1.5 p-1 bg-zinc-100 rounded-xl w-fit max-w-full overflow-x-auto">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => {
                    setSelectedCategory(cat);
                    setViewAllServicesOpen(false);
                  }}
                  className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    !viewAllServicesOpen && selectedCategory.toLowerCase() === cat.toLowerCase()
                      ? 'bg-white text-zinc-900 shadow-sm'
                      : 'text-zinc-600 hover:text-zinc-900'
                  }`}
                >
                  {cat === 'All' ? 'All Services' : cat}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setViewAllServicesOpen((prev) => !prev)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl border transition-colors whitespace-nowrap cursor-pointer ${
                  viewAllServicesOpen
                    ? 'bg-[#18181B] text-white border-[#18181B]'
                    : 'bg-white text-zinc-900 border-zinc-300 hover:border-[#0F766E] hover:text-[#0F766E]'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                <span>
                  {viewAllServicesOpen
                    ? 'Back to Slide View'
                    : `View All Services (${storeData.services.length})`}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setCustomServiceModalOpen(true)}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-[#0F766E] bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-xl transition-colors whitespace-nowrap cursor-pointer"
              >
                <Wrench className="w-3.5 h-3.5" />
                <span>Book Your Own Service</span>
              </button>
            </div>
          </div>

          {/* Service Catalog: Search Results / Full Vertical Grid ("View All Services") / Horizontal Category Sliders */}
          {searchQuery.trim() ? (
            filteredServices.length === 0 ? (
              <div className="bg-white border border-zinc-200 rounded-2xl p-12 text-center space-y-4">
                <p className="font-display text-base font-semibold text-zinc-900">
                  No services found matching your search
                </p>
                <p className="text-sm text-zinc-500 max-w-md mx-auto">
                  Try clearing your search or send us a custom request using Book Your Own Service.
                </p>
                <div className="flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedCategory('All');
                      setSearchQuery('');
                    }}
                    className="px-4 py-2.5 text-xs font-semibold text-white bg-[#18181B] rounded-lg cursor-pointer"
                  >
                    Show All Services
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
            )
          ) : viewAllServicesOpen ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-3 border-b border-zinc-200 pb-2.5">
                <div className="flex items-center gap-2.5 min-w-0">
                  <h3 className="font-display text-lg sm:text-xl font-bold text-zinc-900 truncate">
                    All Services
                  </h3>
                  <span className="px-2 py-0.5 text-xs font-mono font-semibold bg-zinc-100 text-zinc-700 rounded-md shrink-0">
                    {filteredServices.length}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setViewAllServicesOpen(false)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-zinc-700 bg-zinc-100 hover:bg-zinc-200 rounded-lg transition-colors shrink-0 cursor-pointer"
                >
                  <span>Back to Slide View</span>
                </button>
              </div>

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
            </div>
          ) : categorySections.length === 0 ? (
            <div className="bg-white border border-zinc-200 rounded-2xl p-12 text-center space-y-4">
              <p className="font-display text-base font-semibold text-zinc-900">
                No services found in this category
              </p>
              <button
                type="button"
                onClick={() => setSelectedCategory('All')}
                className="px-4 py-2.5 text-xs font-semibold text-white bg-[#18181B] rounded-lg cursor-pointer"
              >
                Show All Services
              </button>
            </div>
          ) : (
            <div className="space-y-8">
              {categorySections.map(({ category, services: catServices }) => {
                const isExpanded = Boolean(expandedCategories[category]);

                return (
                  <div key={category} className="space-y-3.5">
                    <div className="flex items-center justify-between gap-2 border-b border-zinc-200 pb-2.5">
                      <div className="flex items-center gap-2 min-w-0">
                        <h3 className="font-display text-lg sm:text-xl font-bold text-zinc-900 truncate">
                          {category} Services
                        </h3>
                        <span className="px-2 py-0.5 text-xs font-mono font-semibold bg-zinc-100 text-zinc-700 rounded-md shrink-0">
                          {catServices.length}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {!isExpanded && (
                          <div className="hidden sm:flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => scrollCategorySlider(category, 'left')}
                              aria-label={`Slide ${category} services left`}
                              className="p-1.5 text-zinc-700 bg-white border border-zinc-200 hover:border-zinc-400 rounded-lg transition-colors cursor-pointer"
                            >
                              <ChevronLeft className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => scrollCategorySlider(category, 'right')}
                              aria-label={`Slide ${category} services right`}
                              className="p-1.5 text-zinc-700 bg-white border border-zinc-200 hover:border-zinc-400 rounded-lg transition-colors cursor-pointer"
                            >
                              <ChevronRight className="w-4 h-4" />
                            </button>
                          </div>
                        )}

                        <button
                          type="button"
                          onClick={() =>
                            setExpandedCategories((prev) => ({
                              ...prev,
                              [category]: !prev[category],
                            }))
                          }
                          className="inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-1.5 text-xs font-semibold text-[#0F766E] bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg transition-colors shrink-0 cursor-pointer"
                        >
                          <span>
                            {isExpanded
                              ? 'Slide View'
                              : `View All Services (${catServices.length})`}
                          </span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {isExpanded ? (
                      <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-5 lg:gap-6">
                        {catServices.map((service) => (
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
                    ) : (
                      <div
                        ref={(el) => {
                          categorySliderRefs.current[category] = el;
                        }}
                        className="-mx-4 px-4 sm:mx-0 sm:px-0 flex flex-nowrap gap-3 sm:gap-4 overflow-x-auto pb-2 snap-x snap-mandatory scroll-smooth"
                      >
                        {catServices.map((service) => (
                          <div
                            key={service.id}
                            className="w-[64%] min-w-[210px] sm:w-[38%] md:w-[36%] lg:w-[28.5%] shrink-0 snap-start"
                          >
                            <ServiceCard
                              service={service}
                              quantity={getCartQty(service.id)}
                              onAdd={(id) => handleAddToCart(id, true)}
                              onUpdateQty={handleUpdateCartQty}
                              onViewDetails={(svc) => setDetailService(svc)}
                            />
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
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
      {!cartOpen &&
        !adminPanelOpen &&
        !lockModalOpen &&
        !detailService &&
        !addonsService &&
        !customServiceModalOpen &&
        !igModalOpen &&
        !paymentSuccess.visible && (
          <WhatsAppHelpWidget
            whatsappNumber={storeData.settings.whatsappNumber}
          />
        )}

      {/* Bottom-Right Corner Floating "Book Your Own Service" Pop-up */}
      {!cartOpen &&
        !adminPanelOpen &&
        !lockModalOpen &&
        !detailService &&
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
          !detailService &&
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
                    {totalCartItems} {totalCartItems === 1 ? 'Service' : 'Services'} · ₹{cartBill.grandTotal}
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

      {/* Slide-over Cart & WhatsApp Checkout Drawer */}
      <CartDrawer
        open={cartOpen}
        cart={cart}
        services={storeData.services}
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
        onPaymentVerified={({ amount, utr, orderId, onOverlayDone }) => {
          paymentDoneCallbackRef.current = onOverlayDone;
          setPaymentSuccess({
            visible: true,
            amount,
            utr,
            orderId,
          });
        }}
      />

      {/* Full-Screen Green Payment Successful Overlay (Auto-dismisses in 3s) */}
      <PaymentSuccessOverlay
        visible={paymentSuccess.visible}
        amount={paymentSuccess.amount}
        utr={paymentSuccess.utr}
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
    </div>
  );
}
