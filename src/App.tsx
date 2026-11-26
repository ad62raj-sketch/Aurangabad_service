import { useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { ArrowRight, Lock, Search, ShoppingBag } from 'lucide-react';
import { AdminLockModal } from './components/AdminLockModal.tsx';
import { AdminPanel } from './components/AdminPanel.tsx';
import { CartDrawer } from './components/CartDrawer.tsx';
import { FloatingPoster } from './components/FloatingPoster.tsx';
import { Header } from './components/Header.tsx';
import { ResilientImage } from './components/ResilientImage.tsx';
import { ServiceCard } from './components/ServiceCard.tsx';
import { ServiceDetailModal } from './components/ServiceDetailModal.tsx';
import { DEFAULT_STORE_DATA } from './data/defaultData.ts';
import { auth } from './firebase.ts';
import {
  checkIsAdminUser,
  seedInitialStoreToDb,
  subscribeToStoreData,
} from './services/firestoreStore.ts';
import type { CartEntry, PosterItem, ServiceItem, StoreData, StoreSettings } from './types.ts';

const LOCAL_CART_KEY = 'aurangabad_service_cart_v1';

export default function App() {
  const [dbServices, setDbServices] = useState<ServiceItem[] | null>(null);
  const [dbPosters, setDbPosters] = useState<PosterItem[] | null>(null);
  const [dbSettings, setDbSettings] = useState<StoreSettings | null>(null);
  const [dbInitialized, setDbInitialized] = useState<boolean>(false);

  const [cart, setCart] = useState<CartEntry[]>(() => {
    try {
      const saved = localStorage.getItem(LOCAL_CART_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as CartEntry[];
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // Ignore invalid localStorage cache
    }
    return [];
  });

  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [cartOpen, setCartOpen] = useState<boolean>(false);
  const [detailService, setDetailService] = useState<ServiceItem | null>(null);

  // Admin & Auth state
  const [lockModalOpen, setLockModalOpen] = useState<boolean>(false);
  const [adminPanelOpen, setAdminPanelOpen] = useState<boolean>(false);
  const [pinUnlocked, setPinUnlocked] = useState<boolean>(false);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [isAuthorizedAdmin, setIsAuthorizedAdmin] = useState<boolean>(false);
  const autoSeededRef = useRef<boolean>(false);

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

  // Track Firebase Authentication state
  useEffect(() => {
    const unsubAuth = onAuthStateChanged(auth, async (user) => {
      setCurrentUser(user);
      if (!user) {
        setIsAuthorizedAdmin(false);
        return;
      }
      try {
        const allowed = await checkIsAdminUser(user.uid, user.email, user.emailVerified);
        setIsAuthorizedAdmin(allowed);
      } catch {
        setIsAuthorizedAdmin(false);
      }
    });
    return () => unsubAuth();
  }, []);

  // Auto-seed starter catalog into Firestore once when authorized admin signs in and DB is empty
  useEffect(() => {
    if (isAuthorizedAdmin && !dbInitialized && !autoSeededRef.current) {
      autoSeededRef.current = true;
      seedInitialStoreToDb(DEFAULT_STORE_DATA).catch(() => {
        autoSeededRef.current = false;
      });
    }
  }, [isAuthorizedAdmin, dbInitialized]);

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
      settings: dbSettings ?? DEFAULT_STORE_DATA.settings,
    };
  }, [dbInitialized, dbServices, dbPosters, dbSettings]);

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

  const totalCartItems = useMemo(
    () => cart.reduce((sum, entry) => sum + entry.quantity, 0),
    [cart],
  );

  const getCartQty = (serviceId: string): number =>
    cart.find((c) => c.serviceId === serviceId)?.quantity ?? 0;

  const handleAddToCart = (serviceId: string) => {
    setCart((prev) => {
      const existing = prev.find((c) => c.serviceId === serviceId);
      if (existing) {
        return prev.map((c) =>
          c.serviceId === serviceId ? { ...c, quantity: c.quantity + 1 } : c,
        );
      }
      return [...prev, { serviceId, quantity: 1 }];
    });
  };

  const handleUpdateCartQty = (serviceId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((c) =>
          c.serviceId === serviceId ? { ...c, quantity: c.quantity + delta } : c,
        )
        .filter((c) => c.quantity > 0),
    );
  };

  const handleRemoveFromCart = (serviceId: string) => {
    setCart((prev) => prev.filter((c) => c.serviceId !== serviceId));
  };

  const handleClearCart = () => {
    setCart([]);
  };

  const handleOpenAdmin = () => {
    if (pinUnlocked) {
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
        {/* Hero Section */}
        <section className="border-b border-zinc-200 bg-white">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 lg:py-14">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
              <div className="lg:col-span-6 flex flex-col justify-center space-y-5">
                <div className="inline-block w-fit bg-zinc-50 border border-zinc-200 rounded-xl p-2.5">
                  <img
                    src="/assets/aistudio/Screenshot_2026_0927_113853_f7dc6904.png"
                    alt="Aurangabad Service"
                    className="h-14 sm:h-16 w-auto object-contain rounded-lg"
                  />
                </div>

                <h1 className="font-display text-3xl sm:text-4xl lg:text-[2.75rem] font-bold tracking-tight text-zinc-900 leading-[1.12] [text-wrap:balance]">
                  Reliable Plumbing, Electric &amp; Home Cleaning in Aurangabad
                </h1>

                <p className="text-base text-zinc-600 leading-relaxed max-w-xl">
                  Browse fixed discounted service packages, check transparent rate cards and visiting charges upfront, add to your cart, and confirm your technician visit directly on WhatsApp.
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <a
                    href="#services"
                    className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-[#0F766E] hover:bg-[#0D5F58] rounded-xl transition-colors whitespace-nowrap"
                  >
                    <span>Browse Services</span>
                    <ArrowRight className="w-4 h-4" />
                  </a>
                  <button
                    type="button"
                    onClick={() => setCartOpen(true)}
                    className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-zinc-800 bg-zinc-100 hover:bg-zinc-200 rounded-xl transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <ShoppingBag className="w-4 h-4" />
                    <span>View Cart ({totalCartItems})</span>
                  </button>
                </div>
              </div>

              <div className="lg:col-span-6">
                <div className="h-64 sm:h-80 lg:h-full min-h-[300px] rounded-2xl overflow-hidden bg-zinc-100 border border-zinc-200">
                  <ResilientImage
                    src="/src/assets/images/hero_home_services_1795698575380.jpg"
                    alt="Clean modern home interior maintained by Aurangabad Service"
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>
            </div>

            {/* 4-Column Service Promise Strip */}
            <div className="mt-10 pt-8 border-t border-zinc-200 grid grid-cols-2 lg:grid-cols-4 gap-6">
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

            {/* Search Input */}
            <div className="relative w-full md:w-72">
              <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search tap, fan, cleaning..."
                aria-label="Search services"
                className="w-full pl-10 pr-4 py-2.5 text-sm bg-white border border-zinc-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0F766E] focus:border-transparent"
              />
            </div>
          </div>

          {/* Interactive Category Filter Bar */}
          <div className="flex items-center gap-1.5 p-1 bg-zinc-100 rounded-xl w-fit max-w-full overflow-x-auto">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  selectedCategory.toLowerCase() === cat.toLowerCase()
                    ? 'bg-white text-zinc-900 shadow-sm'
                    : 'text-zinc-600 hover:text-zinc-900'
                }`}
              >
                {cat === 'All' ? 'All Services' : cat}
              </button>
            ))}
          </div>

          {/* 3-Column Service Grid */}
          {filteredServices.length === 0 ? (
            <div className="bg-white border border-zinc-200 rounded-2xl p-12 text-center space-y-3">
              <p className="font-display text-base font-semibold text-zinc-900">
                No services found matching your filter
              </p>
              <p className="text-sm text-zinc-500">
                Try clearing your search or switching back to All Services.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory('All');
                  setSearchQuery('');
                }}
                className="px-4 py-2 text-xs font-semibold text-white bg-[#18181B] rounded-lg cursor-pointer"
              >
                Show All Services
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredServices.map((service) => (
                <ServiceCard
                  key={service.id}
                  service={service}
                  quantity={getCartQty(service.id)}
                  onAdd={handleAddToCart}
                  onUpdateQty={handleUpdateCartQty}
                  onViewDetails={(svc) => setDetailService(svc)}
                />
              ))}
            </div>
          )}
        </section>

        {/* How Booking Works Section */}
        <section className="border-t border-zinc-200 bg-white">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 lg:py-16">
            <h2 className="font-display text-2xl font-bold text-zinc-900 mb-8">
              How Booking Works
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              <div className="space-y-2">
                <h3 className="font-display text-base font-semibold text-zinc-900">
                  01. Add Services to Cart
                </h3>
                <p className="text-sm text-zinc-600 leading-relaxed">
                  Choose plumbing, electrical, or cleaning tasks. View the full rate card and discounted pricing before adding.
                </p>
              </div>
              <div className="space-y-2">
                <h3 className="font-display text-base font-semibold text-zinc-900">
                  02. Enter Name, Phone &amp; Address
                </h3>
                <p className="text-sm text-zinc-600 leading-relaxed">
                  Open your cart, review the service total plus visiting charge, and fill in your Aurangabad address and preferred time.
                </p>
              </div>
              <div className="space-y-2">
                <h3 className="font-display text-base font-semibold text-zinc-900">
                  03. Instant WhatsApp Confirmation
                </h3>
                <p className="text-sm text-zinc-600 leading-relaxed">
                  Tap Book Now and your complete itemized booking reaches our WhatsApp desk immediately. Pay after work is done.
                </p>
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

      {/* Bottom-Left Corner PIN-Locked Admin Trigger */}
      <button
        type="button"
        onClick={handleOpenAdmin}
        className="fixed bottom-4 left-4 z-40 inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-zinc-800 bg-white border border-zinc-300 hover:border-zinc-900 rounded-lg shadow-md transition-colors cursor-pointer"
      >
        <Lock className="w-3.5 h-3.5 text-zinc-600" />
        <span>{pinUnlocked ? 'Admin Panel' : 'Admin'}</span>
      </button>

      {/* Floating Promotional Poster Banner */}
      <FloatingPoster
        posters={storeData.posters}
        onSelectCategory={(cat) => setSelectedCategory(cat)}
      />

      {/* Rate Card / Service Detail Modal */}
      <ServiceDetailModal
        service={detailService}
        quantity={detailService ? getCartQty(detailService.id) : 0}
        onClose={() => setDetailService(null)}
        onAdd={handleAddToCart}
        onUpdateQty={handleUpdateCartQty}
        onOpenCart={() => setCartOpen(true)}
      />

      {/* Slide-over Cart & WhatsApp Checkout Drawer */}
      <CartDrawer
        open={cartOpen}
        cart={cart}
        services={storeData.services}
        settings={storeData.settings}
        onClose={() => setCartOpen(false)}
        onUpdateQty={handleUpdateCartQty}
        onRemove={handleRemoveFromCart}
        onClearCart={handleClearCart}
      />

      {/* Admin PIN Lock Modal (PIN: 2009) */}
      <AdminLockModal
        open={lockModalOpen}
        onClose={() => setLockModalOpen(false)}
        onUnlock={() => {
          setPinUnlocked(true);
          setLockModalOpen(false);
          setAdminPanelOpen(true);
        }}
      />

      {/* Admin Control Panel */}
      <AdminPanel
        open={adminPanelOpen}
        storeData={storeData}
        dbInitialized={dbInitialized}
        currentUser={currentUser}
        isAuthorizedAdmin={isAuthorizedAdmin}
        onClose={() => setAdminPanelOpen(false)}
        onLock={() => {
          setPinUnlocked(false);
          setAdminPanelOpen(false);
        }}
      />
    </div>
  );
}
