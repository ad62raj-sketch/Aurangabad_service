import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Banknote,
  Check,
  Copy,
  ExternalLink,
  Loader2,
  Minus,
  Phone,
  Plus,
  QrCode,
  RotateCcw,
  ShieldCheck,
  ShoppingBag,
  Smartphone,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import { validateUtrFormat, verifyAndClaimUpiInDb } from '../services/firestoreStore.ts';
import type {
  BookingPaymentInfo,
  CartEntry,
  CouponItem,
  CustomerBookingDetails,
  PaymentMethod,
  ServiceItem,
  StoreSettings,
} from '../types.ts';
import {
  buildWhatsAppMessage,
  buildWhatsAppUrl,
  calculateBillSummary,
  getAndroidUpiAppLaunchIntent,
} from '../utils/whatsapp.ts';
import { ResilientImage } from './ResilientImage.tsx';

interface CartDrawerProps {
  open: boolean;
  cart: CartEntry[];
  services: ServiceItem[];
  coupons: CouponItem[];
  settings: StoreSettings;
  onClose: () => void;
  onUpdateQty: (cartKey: string, delta: number) => void;
  onRemove: (cartKey: string) => void;
  onClearCart: () => void;
  onCouponApplied: (code: string, discountAmount: number) => void;
  onPaymentVerified: (payload: {
    amount: number;
    utr: string;
    orderId: string;
    onOverlayDone: () => void;
  }) => void;
}

type CheckoutStep = 'details' | 'payment' | 'confirmed';

const UPI_APPS = ['Google Pay', 'PhonePe', 'Paytm', 'BHIM / Other'] as const;
const PRIMARY_UPI_APPS = ['Google Pay', 'PhonePe', 'Paytm'] as const;

function UpiAppIcon({ appName, size = 'md' }: { appName: string; size?: 'sm' | 'md' }) {
  const dim = size === 'sm' ? 'w-5 h-5' : 'w-8 h-8';

  if (appName === 'Google Pay') {
    return (
      <span
        aria-hidden="true"
        className={`${dim} rounded-full bg-white border border-zinc-200 flex items-center justify-center shrink-0 shadow-2xs`}
      >
        <svg viewBox="0 0 24 24" className={size === 'sm' ? 'w-3.5 h-3.5' : 'w-5 h-5'}>
          <path
            fill="#4285F4"
            d="M21.8 12.2c0-.7-.1-1.4-.2-2H12v3.8h5.5c-.2 1.2-1 2.3-2.1 3v2.5h3.4c2-1.8 3-4.5 3-7.3z"
          />
          <path
            fill="#34A853"
            d="M12 22c2.7 0 5-.9 6.7-2.5l-3.4-2.5c-.9.6-2.1 1-3.3 1-2.5 0-4.7-1.7-5.5-4H3v2.6C4.7 19.8 8.1 22 12 22z"
          />
          <path
            fill="#FBBC05"
            d="M6.5 14c-.2-.6-.3-1.3-.3-2s.1-1.4.3-2V7.4H3C2.3 8.8 2 10.4 2 12s.3 3.2 1 4.6L6.5 14z"
          />
          <path
            fill="#EA4335"
            d="M12 6c1.5 0 2.8.5 3.8 1.5l2.9-2.9C17 3 14.7 2 12 2 8.1 2 4.7 4.2 3 7.4L6.5 10c.8-2.3 3-4 5.5-4z"
          />
        </svg>
      </span>
    );
  }

  if (appName === 'PhonePe') {
    return (
      <span
        aria-hidden="true"
        className={`${dim} rounded-full bg-[#5F259F] text-white flex items-center justify-center shrink-0 font-bold shadow-2xs ${
          size === 'sm' ? 'text-[10px]' : 'text-sm'
        }`}
      >
        पे
      </span>
    );
  }

  if (appName === 'Paytm') {
    return (
      <span
        aria-hidden="true"
        className={`${dim} rounded-full bg-[#00BAF2] text-[#002970] flex items-center justify-center shrink-0 font-extrabold shadow-2xs ${
          size === 'sm' ? 'text-[9px]' : 'text-[11px]'
        }`}
      >
        Pay
      </span>
    );
  }

  return (
    <span
      aria-hidden="true"
      className={`${dim} rounded-full bg-emerald-100 text-[#0F766E] flex items-center justify-center shrink-0`}
    >
      <Smartphone className={size === 'sm' ? 'w-3 h-3' : 'w-4 h-4'} />
    </span>
  );
}

function getTodayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function generateOrderId(): string {
  const rand = Math.floor(100 + Math.random() * 900);
  return `AS-${Date.now().toString().slice(-6)}${rand}`;
}

function generateAutoUpiRef(): string {
  const timePart = String(Date.now()).slice(-8);
  const randPart = String(Math.floor(1000 + Math.random() * 9000));
  const candidate = `${timePart}${randPart}`;
  if (/^(\d)\1{11}$/.test(candidate)) {
    return `${timePart}5839`;
  }
  return candidate;
}

function openExternalLinkSafely(url: string) {
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.target = '_blank';
  anchor.rel = 'noopener noreferrer';
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
}

const CHECKOUT_SESSION_KEY = 'aurangabad_active_checkout_v1';

interface SavedCheckoutSession {
  checkoutStep: CheckoutStep;
  orderId: string;
  autoUpiRef: string;
  paymentMethod: PaymentMethod;
  selectedUpiApp: string;
  awaitingUpiReturn: boolean;
  returnedFromUpiApp: boolean;
  upiLaunchedAt: number | null;
  awaitingWhatsAppReturn: boolean;
  whatsAppLaunchedAt: number | null;
  submittedBooking: {
    message: string;
    whatsappUrl: string;
    payment: BookingPaymentInfo;
  } | null;
  selectedCouponId: string | null;
  customer: CustomerBookingDetails;
}

function readSavedCheckoutSession(): SavedCheckoutSession | null {
  try {
    const raw = sessionStorage.getItem(CHECKOUT_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SavedCheckoutSession>;
    if (
      (parsed.checkoutStep !== 'payment' && parsed.checkoutStep !== 'confirmed') ||
      !parsed.orderId ||
      !parsed.autoUpiRef
    ) {
      return null;
    }
    return {
      checkoutStep: parsed.checkoutStep,
      orderId: parsed.orderId,
      autoUpiRef: parsed.autoUpiRef,
      paymentMethod: parsed.paymentMethod === 'cash' ? 'cash' : 'upi',
      selectedUpiApp: parsed.selectedUpiApp || 'Google Pay',
      awaitingUpiReturn: Boolean(parsed.awaitingUpiReturn),
      returnedFromUpiApp: Boolean(parsed.returnedFromUpiApp),
      upiLaunchedAt: typeof parsed.upiLaunchedAt === 'number' ? parsed.upiLaunchedAt : null,
      awaitingWhatsAppReturn: Boolean(parsed.awaitingWhatsAppReturn),
      whatsAppLaunchedAt: typeof parsed.whatsAppLaunchedAt === 'number' ? parsed.whatsAppLaunchedAt : null,
      submittedBooking: parsed.submittedBooking ?? null,
      selectedCouponId: typeof parsed.selectedCouponId === 'string' ? parsed.selectedCouponId : null,
      customer: parsed.customer ?? {
        name: '',
        phone: '',
        address: '',
        preferredDate: getTodayIsoDate(),
        preferredTime: '10:00',
        notes: '',
      },
    };
  } catch {
    return null;
  }
}

function writeSavedCheckoutSession(session: SavedCheckoutSession | null) {
  try {
    if (!session) {
      sessionStorage.removeItem(CHECKOUT_SESSION_KEY);
    } else {
      sessionStorage.setItem(CHECKOUT_SESSION_KEY, JSON.stringify(session));
    }
  } catch {
    // Ignore storage errors
  }
}

export function CartDrawer({
  open,
  cart,
  services,
  coupons,
  settings,
  onClose,
  onUpdateQty,
  onRemove,
  onClearCart,
  onCouponApplied,
  onPaymentVerified,
}: CartDrawerProps) {
  const todayDate = getTodayIsoDate();
  const initialSessionRef = useRef<SavedCheckoutSession | null>(readSavedCheckoutSession());
  const initialSession = initialSessionRef.current;

  const [customer, setCustomer] = useState<CustomerBookingDetails>(
    () =>
      initialSession?.customer ?? {
        name: '',
        phone: '',
        address: '',
        preferredDate: todayDate,
        preferredTime: '10:00',
        notes: '',
      },
  );
  const [selectedCouponId, setSelectedCouponId] = useState<string | null>(
    () => initialSession?.selectedCouponId ?? null,
  );
  const [couponCodeInput, setCouponCodeInput] = useState('');
  const [couponError, setCouponError] = useState('');
  const [formError, setFormError] = useState('');

  const [checkoutStep, setCheckoutStep] = useState<CheckoutStep>(
    () => initialSession?.checkoutStep ?? 'details',
  );
  const [orderId, setOrderId] = useState<string>(
    () => initialSession?.orderId ?? generateOrderId(),
  );
  const [autoUpiRef, setAutoUpiRef] = useState<string>(
    () => initialSession?.autoUpiRef ?? generateAutoUpiRef(),
  );
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(
    () => initialSession?.paymentMethod ?? 'upi',
  );
  const [selectedUpiApp, setSelectedUpiApp] = useState<string>(
    () => initialSession?.selectedUpiApp ?? 'Google Pay',
  );
  const [utrInput, setUtrInput] = useState<string>(
    () => initialSession?.autoUpiRef ?? autoUpiRef,
  );
  const [awaitingUpiReturn, setAwaitingUpiReturn] = useState<boolean>(
    () => initialSession?.awaitingUpiReturn ?? false,
  );
  const [returnedFromUpiApp, setReturnedFromUpiApp] = useState<boolean>(
    () => initialSession?.returnedFromUpiApp ?? false,
  );
  const [awaitingWhatsAppReturn, setAwaitingWhatsAppReturn] = useState<boolean>(
    () => initialSession?.awaitingWhatsAppReturn ?? false,
  );
  const [verifyingUpi, setVerifyingUpi] = useState(false);
  const [paymentError, setPaymentError] = useState('');
  const [showDirectPayDetails, setShowDirectPayDetails] = useState<boolean>(
    () => Boolean(initialSession?.awaitingUpiReturn || initialSession?.returnedFromUpiApp),
  );
  const [copiedPayField, setCopiedPayField] = useState<'phone' | 'upi' | 'amount' | null>(null);
  const upiLaunchedAtRef = useRef<number | null>(initialSession?.upiLaunchedAt ?? null);
  const whatsAppLaunchedAtRef = useRef<number | null>(initialSession?.whatsAppLaunchedAt ?? null);
  const autoVerifyLockRef = useRef<boolean>(false);

  const [submittedBooking, setSubmittedBooking] = useState<{
    message: string;
    whatsappUrl: string;
    payment: BookingPaymentInfo;
  } | null>(() => initialSession?.submittedBooking ?? null);
  const [copied, setCopied] = useState(false);

  const upiId = (settings.upiId || 'ad62raj@okicici').trim();
  const upiAccountPhone = (settings.upiAccountNumber || '9661912470').trim();
  const upiQrImage =
    settings.upiQrImage || '/assets/aistudio/Screenshot_2026_1202_022246_22248bbc.png';

  const detailedItems = cart
    .map((entry) => {
      const service = services.find((s) => s.id === entry.serviceId);
      if (!service) return null;
      if (entry.priceListItemId) {
        const subItem = service.priceList.find((p) => p.id === entry.priceListItemId);
        if (!subItem) return null;
        return {
          cartKey: entry.cartKey,
          quantity: entry.quantity,
          service,
          title: subItem.name,
          subtitle: `${service.name} (${service.category}) · Rate Card`,
          unitPrice: subItem.price,
          unitOriginalPrice: subItem.price,
        };
      }
      return {
        cartKey: entry.cartKey,
        quantity: entry.quantity,
        service,
        title: service.name,
        subtitle: `${service.category} · ${
          service.visitingCharge > 0 ? `Visit ₹${service.visitingCharge}` : 'Free Visit'
        }`,
        unitPrice: service.discountPrice,
        unitOriginalPrice: service.originalPrice,
      };
    })
    .filter((item): item is NonNullable<typeof item> => item !== null);

  const activeCoupons = coupons.filter((c) => c.active && c.discountAmount > 0);
  const appliedCoupon =
    selectedCouponId !== null
      ? activeCoupons.find((c) => c.id === selectedCouponId) ?? null
      : null;

  const bill = calculateBillSummary(cart, services, settings, appliedCoupon);

  const handleCopyPayDetail = async (field: 'phone' | 'upi' | 'amount', value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedPayField(field);
      window.setTimeout(() => setCopiedPayField(null), 2600);
    } catch {
      setCopiedPayField(null);
    }
  };

  const applyCouponRecord = (coupon: CouponItem) => {
    setCouponError('');
    setSelectedCouponId(coupon.id);
    setCouponCodeInput(coupon.code);
    const updatedBill = calculateBillSummary(cart, services, settings, coupon);
    if (updatedBill.couponDiscount > 0) {
      onCouponApplied(coupon.code, updatedBill.couponDiscount);
    }
  };

  const handleManualCouponApply = () => {
    const query = couponCodeInput.trim().toUpperCase();
    if (!query) {
      setCouponError('Please enter or select a coupon code.');
      return;
    }
    const match = activeCoupons.find((c) => c.code.trim().toUpperCase() === query);
    if (!match) {
      setCouponError('Coupon code is invalid or currently inactive.');
      return;
    }
    applyCouponRecord(match);
  };

  const handleRemoveCoupon = () => {
    setSelectedCouponId(null);
    setCouponCodeInput('');
    setCouponError('');
  };

  const handleProceedToPayment = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (detailedItems.length === 0) {
      setFormError('Please add at least one service to your cart before booking.');
      return;
    }

    if (customer.name.trim().length < 2) {
      setFormError('Please enter your full name.');
      return;
    }

    const phoneDigits = customer.phone.replace(/\D/g, '');
    if (phoneDigits.length < 10) {
      setFormError('Please enter a valid 10-digit mobile number.');
      return;
    }

    if (customer.address.trim().length < 6) {
      setFormError('Please enter your complete address in Aurangabad.');
      return;
    }

    if (!customer.preferredDate) {
      setFormError('Please select a preferred visit date.');
      return;
    }

    if (!customer.preferredTime) {
      setFormError('Please select a preferred visit time.');
      return;
    }

    const nextOrderId = generateOrderId();
    const nextRef = generateAutoUpiRef();
    setOrderId(nextOrderId);
    setAutoUpiRef(nextRef);
    setUtrInput(nextRef);
    setAwaitingUpiReturn(false);
    setReturnedFromUpiApp(false);
    setAwaitingWhatsAppReturn(false);
    setShowDirectPayDetails(false);
    autoVerifyLockRef.current = false;
    upiLaunchedAtRef.current = null;
    whatsAppLaunchedAtRef.current = null;
    setPaymentError('');
    setCheckoutStep('payment');
  };

  const triggerOrderVerificationPopup = useCallback(
    (booking: { message: string; whatsappUrl: string; payment: BookingPaymentInfo }) => {
      setAwaitingWhatsAppReturn(false);
      whatsAppLaunchedAtRef.current = null;
      writeSavedCheckoutSession(null);

      onPaymentVerified({
        amount: booking.payment.amount,
        utr: booking.payment.utr || '',
        orderId: booking.payment.orderId,
        onOverlayDone: () => {
          autoVerifyLockRef.current = false;
          setSubmittedBooking(null);
          setCheckoutStep('details');
          const freshRef = generateAutoUpiRef();
          setAutoUpiRef(freshRef);
          setUtrInput(freshRef);
          setAwaitingUpiReturn(false);
          setReturnedFromUpiApp(false);
          setShowDirectPayDetails(false);
          onClearCart();
          onClose();
        },
      });
    },
    [onClearCart, onClose, onPaymentVerified],
  );

  const handleConfirmCashBooking = async () => {
    const payment: BookingPaymentInfo = {
      method: 'cash',
      status: 'cash_on_service',
      amount: bill.grandTotal,
      orderId,
    };

    const itemsSummary = detailedItems.map((item) => `${item.title} x ${item.quantity}`);

    // Best-effort record cash booking on server ledger
    fetch('/api/bookings/cash', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        orderId,
        amount: bill.grandTotal,
        customer,
        itemsSummary,
      }),
    }).catch(() => undefined);

    const message = buildWhatsAppMessage(cart, services, customer, bill, payment);
    const whatsappUrl = buildWhatsAppUrl(settings.whatsappNumber, message);
    const bookingObj = { message, whatsappUrl, payment };
    const launchedAt = Date.now();
    whatsAppLaunchedAtRef.current = launchedAt;
    setSubmittedBooking(bookingObj);
    setAwaitingWhatsAppReturn(true);
    setCheckoutStep('confirmed');
    openExternalLinkSafely(whatsappUrl);
  };

  const verifyUpiWithRef = useCallback(
    async (rawRef: string) => {
      if (autoVerifyLockRef.current) return;
      setPaymentError('');

      const formatCheck = validateUtrFormat(rawRef);
      if (!formatCheck.valid) {
        setPaymentError(formatCheck.reason || 'Please enter a valid 12-digit UTR number.');
        return;
      }

      autoVerifyLockRef.current = true;
      const cleanedUtr = formatCheck.cleaned;
      const itemsSummary = detailedItems.map((item) => `${item.title} x ${item.quantity}`);

      setVerifyingUpi(true);
      try {
        // 1. Server-side UTR verification & duplicate protection (0% commission)
        try {
          const res = await fetch('/api/payments/verify-upi', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              utr: cleanedUtr,
              orderId,
              amount: bill.grandTotal,
              upiApp: selectedUpiApp,
              customer,
              itemsSummary,
            }),
          });
          if (res.status === 400 || res.status === 409) {
            const payload = (await res.json().catch(() => ({}))) as { error?: string };
            setPaymentError(payload.error || 'Could not verify this 12-digit UTR number.');
            setVerifyingUpi(false);
            setAwaitingUpiReturn(false);
            autoVerifyLockRef.current = false;
            return;
          }
        } catch {
          // Static/offline fallback continues to Firestore anti-duplicate claim check
        }

        // 2. Atomic Firestore anti-duplicate UTR claim (zero PII, zero commission)
        const dbResult = await verifyAndClaimUpiInDb({
          utr: cleanedUtr,
          orderId,
          amount: bill.grandTotal,
        });

        if (!dbResult.ok) {
          setPaymentError(dbResult.error || 'Unable to verify this UTR number.');
          setVerifyingUpi(false);
          setAwaitingUpiReturn(false);
          autoVerifyLockRef.current = false;
          return;
        }

        const verifiedAt = new Date().toISOString();
        const payment: BookingPaymentInfo = {
          method: 'upi',
          status: 'verification_in_progress',
          amount: bill.grandTotal,
          orderId,
          utr: cleanedUtr,
          upiApp: selectedUpiApp,
          verifiedAt,
        };

        const message = buildWhatsAppMessage(cart, services, customer, bill, payment);
        const whatsappUrl = buildWhatsAppUrl(settings.whatsappNumber, message);
        const bookingObj = { message, whatsappUrl, payment };
        const launchedAt = Date.now();

        setVerifyingUpi(false);
        setAwaitingUpiReturn(false);
        setReturnedFromUpiApp(false);
        autoVerifyLockRef.current = false;
        whatsAppLaunchedAtRef.current = launchedAt;

        setSubmittedBooking(bookingObj);
        setAwaitingWhatsAppReturn(true);
        setCheckoutStep('confirmed');

        writeSavedCheckoutSession({
          checkoutStep: 'confirmed',
          orderId,
          autoUpiRef,
          paymentMethod: 'upi',
          selectedUpiApp,
          awaitingUpiReturn: false,
          returnedFromUpiApp: false,
          upiLaunchedAt: null,
          awaitingWhatsAppReturn: true,
          whatsAppLaunchedAt: launchedAt,
          submittedBooking: bookingObj,
          selectedCouponId,
          customer,
        });

        // Open WhatsApp immediately with pre-filled booking; when user returns, verification-in-progress popup shows
        openExternalLinkSafely(whatsappUrl);
      } catch {
        setPaymentError('Verification failed. Please check your internet connection and try again.');
        setVerifyingUpi(false);
        setAwaitingUpiReturn(false);
        autoVerifyLockRef.current = false;
      }
    },
    [
      autoUpiRef,
      bill,
      cart,
      customer,
      detailedItems,
      orderId,
      selectedCouponId,
      selectedUpiApp,
      services,
      settings.whatsappNumber,
    ],
  );

  const handleVerifyUpiPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    await verifyUpiWithRef(utrInput || autoUpiRef);
  };

  const handleUpiAppLaunch = async (appName?: string) => {
    const chosenApp = appName || selectedUpiApp;
    if (appName) {
      setSelectedUpiApp(appName);
    }
    const cleanCurrent = utrInput.replace(/\D/g, '');
    if (cleanCurrent.length !== 12) {
      setUtrInput(autoUpiRef);
    }

    // 1. Copy mobile number immediately so customer can paste it inside Google Pay / PhonePe / Paytm
    try {
      await navigator.clipboard.writeText(upiAccountPhone);
      setCopiedPayField('phone');
      window.setTimeout(() => setCopiedPayField(null), 3500);
    } catch {
      // Clipboard blocked on some browsers — manual Copy button remains available
    }

    const launchedAt = Date.now();
    setPaymentError('');
    setShowDirectPayDetails(true);
    setReturnedFromUpiApp(false);
    setAwaitingUpiReturn(true);
    upiLaunchedAtRef.current = launchedAt;

    writeSavedCheckoutSession({
      checkoutStep: 'payment',
      orderId,
      autoUpiRef,
      paymentMethod: 'upi',
      selectedUpiApp: chosenApp,
      awaitingUpiReturn: true,
      returnedFromUpiApp: false,
      upiLaunchedAt: launchedAt,
      awaitingWhatsAppReturn: false,
      whatsAppLaunchedAt: null,
      submittedBooking: null,
      selectedCouponId,
      customer,
    });

    // 2. On Android, open the app cleanly WITHOUT blocked P2P upi://pay?pa= parameters
    //    so PhonePe / Google Pay never decline with "security reasons".
    if (typeof navigator !== 'undefined' && /Android/i.test(navigator.userAgent)) {
      const appLaunchIntent = getAndroidUpiAppLaunchIntent(chosenApp);
      if (appLaunchIntent) {
        const anchor = document.createElement('a');
        anchor.href = appLaunchIntent;
        document.body.appendChild(anchor);
        anchor.click();
        document.body.removeChild(anchor);
      }
    }
  };

  const handleUpiCancelledOrRetry = () => {
    const freshRef = generateAutoUpiRef();
    setAutoUpiRef(freshRef);
    setUtrInput(freshRef);
    setAwaitingUpiReturn(false);
    setReturnedFromUpiApp(false);
    setShowDirectPayDetails(true);
    upiLaunchedAtRef.current = null;
    autoVerifyLockRef.current = false;
    setPaymentError('Payment not completed yet. Pay using our Mobile Number, UPI ID, or QR code below.');
  };

  // Persist active payment / confirmed WhatsApp step across tab discard/reload
  useEffect(() => {
    if ((checkoutStep === 'payment' || checkoutStep === 'confirmed') && detailedItems.length > 0) {
      writeSavedCheckoutSession({
        checkoutStep,
        orderId,
        autoUpiRef,
        paymentMethod,
        selectedUpiApp,
        awaitingUpiReturn,
        returnedFromUpiApp,
        upiLaunchedAt: upiLaunchedAtRef.current,
        awaitingWhatsAppReturn,
        whatsAppLaunchedAt: whatsAppLaunchedAtRef.current,
        submittedBooking,
        selectedCouponId,
        customer,
      });
    } else if (checkoutStep === 'details') {
      writeSavedCheckoutSession(null);
    }
  }, [
    checkoutStep,
    detailedItems.length,
    orderId,
    autoUpiRef,
    paymentMethod,
    selectedUpiApp,
    awaitingUpiReturn,
    returnedFromUpiApp,
    awaitingWhatsAppReturn,
    submittedBooking,
    selectedCouponId,
    customer,
  ]);

  // Auto-detect customer returning to the website after paying in GPay / PhonePe / Paytm
  useEffect(() => {
    if (!open || checkoutStep !== 'payment' || paymentMethod !== 'upi' || !awaitingUpiReturn) {
      return;
    }

    const handleReturnFromPaymentApp = async () => {
      if (document.visibilityState === 'hidden') return;
      const launchedAt = upiLaunchedAtRef.current;
      if (!launchedAt || Date.now() - launchedAt < 1800) return;

      let copiedUtr: string | null = null;
      try {
        if (navigator.clipboard && typeof navigator.clipboard.readText === 'function') {
          const clipText = await navigator.clipboard.readText();
          const match = clipText.match(/\b(\d{12})\b/);
          if (match && validateUtrFormat(match[1]).valid) {
            copiedUtr = match[1];
            setUtrInput(match[1]);
          }
        }
      } catch {
        // Clipboard permission denied — customer may proceed with auto-filled ref
      }

      setAwaitingUpiReturn(false);
      upiLaunchedAtRef.current = null;

      if (copiedUtr) {
        await verifyUpiWithRef(copiedUtr);
        return;
      }

      setReturnedFromUpiApp(true);
    };

    void handleReturnFromPaymentApp();
    document.addEventListener('visibilitychange', handleReturnFromPaymentApp);
    window.addEventListener('focus', handleReturnFromPaymentApp);
    window.addEventListener('pageshow', handleReturnFromPaymentApp);
    return () => {
      document.removeEventListener('visibilitychange', handleReturnFromPaymentApp);
      window.removeEventListener('focus', handleReturnFromPaymentApp);
      window.removeEventListener('pageshow', handleReturnFromPaymentApp);
    };
  }, [open, checkoutStep, paymentMethod, awaitingUpiReturn, verifyUpiWithRef]);

  // Auto-detect customer returning from WhatsApp after sending booking -> pop up "Your order is done & payment verification in progress"
  useEffect(() => {
    if (!open || checkoutStep !== 'confirmed' || !awaitingWhatsAppReturn || !submittedBooking) {
      return;
    }

    const handleReturnFromWhatsApp = () => {
      if (document.visibilityState === 'hidden') return;
      const launchedAt = whatsAppLaunchedAtRef.current;
      if (!launchedAt || Date.now() - launchedAt < 1200) return;
      triggerOrderVerificationPopup(submittedBooking);
    };

    void handleReturnFromWhatsApp();
    document.addEventListener('visibilitychange', handleReturnFromWhatsApp);
    window.addEventListener('focus', handleReturnFromWhatsApp);
    window.addEventListener('pageshow', handleReturnFromWhatsApp);
    return () => {
      document.removeEventListener('visibilitychange', handleReturnFromWhatsApp);
      window.removeEventListener('focus', handleReturnFromWhatsApp);
      window.removeEventListener('pageshow', handleReturnFromWhatsApp);
    };
  }, [open, checkoutStep, awaitingWhatsAppReturn, submittedBooking, triggerOrderVerificationPopup]);

  if (!open) return null;

  const handleCopyMessage = async () => {
    if (!submittedBooking) return;
    try {
      await navigator.clipboard.writeText(submittedBooking.message);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const handleResetAfterBooking = () => {
    setSubmittedBooking(null);
    setCheckoutStep('details');
    const freshRef = generateAutoUpiRef();
    setAutoUpiRef(freshRef);
    setUtrInput(freshRef);
    setAwaitingUpiReturn(false);
    setReturnedFromUpiApp(false);
    setAwaitingWhatsAppReturn(false);
    setShowDirectPayDetails(false);
    upiLaunchedAtRef.current = null;
    whatsAppLaunchedAtRef.current = null;
    autoVerifyLockRef.current = false;
    writeSavedCheckoutSession(null);
    setPaymentError('');
    setSelectedCouponId(null);
    setCouponCodeInput('');
    setCouponError('');
    onClearCart();
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Service cart and booking checkout"
    >
      <div
        className="bg-white w-full max-w-lg h-full flex flex-col shadow-2xl border-l border-zinc-200"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-zinc-200 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            {checkoutStep === 'payment' ? (
              <button
                type="button"
                onClick={() => {
                  setPaymentError('');
                  setCheckoutStep('details');
                }}
                aria-label="Back to customer details"
                className="p-1.5 -ml-1.5 text-zinc-600 hover:text-zinc-900 hover:bg-zinc-100 rounded-lg cursor-pointer"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
            ) : (
              <ShoppingBag className="w-5 h-5 text-zinc-900" />
            )}
            <h2 className="font-display text-lg font-bold text-zinc-900">
              {checkoutStep === 'confirmed'
                ? 'Booking Confirmed'
                : checkoutStep === 'payment'
                  ? 'Select Payment Method'
                  : 'Your Service Cart'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close cart"
            className="p-2 text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100 rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {checkoutStep === 'confirmed' && submittedBooking ? (
            <div className="space-y-5">
              <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 space-y-2">
                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-full bg-emerald-600 text-white flex items-center justify-center shrink-0">
                    <Check className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="font-display font-bold text-zinc-900 text-base">
                      {submittedBooking.payment.method === 'upi'
                        ? 'Your Order is Done! Payment Verification in Progress'
                        : 'Cash Booking Prepared'}
                    </h3>
                    <p className="text-xs text-zinc-600 mt-0.5 font-mono">
                      Order ID: {submittedBooking.payment.orderId}
                      {submittedBooking.payment.utr
                        ? ` · Ref: ${submittedBooking.payment.utr}`
                        : ''}
                    </p>
                    <p className="text-sm text-zinc-700 mt-1.5">
                      Send your booking on WhatsApp (<span className="font-mono font-semibold">{settings.whatsappNumber}</span>). As soon as you return to this site, your order confirmation popup will appear.
                    </p>
                  </div>
                </div>
              </div>

              <a
                href={submittedBooking.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => {
                  whatsAppLaunchedAtRef.current = Date.now();
                  setAwaitingWhatsAppReturn(true);
                }}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 text-sm font-semibold text-white bg-[#0F766E] hover:bg-[#0D5F58] rounded-xl transition-colors"
              >
                <span>Open &amp; Send Booking on WhatsApp</span>
                <ExternalLink className="w-4 h-4" />
              </a>

              <button
                type="button"
                onClick={() => triggerOrderVerificationPopup(submittedBooking)}
                className="w-full py-3 px-4 text-sm font-bold text-emerald-900 bg-emerald-100 hover:bg-emerald-200 border border-emerald-300 rounded-xl transition-colors cursor-pointer flex items-center justify-center gap-2"
              >
                <Check className="w-4 h-4" />
                <span>I Have Sent on WhatsApp — Complete Order</span>
              </button>

              <div className="border border-zinc-200 rounded-xl bg-zinc-50 p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-zinc-600">Message Preview</span>
                  <button
                    type="button"
                    onClick={handleCopyMessage}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-700 hover:text-zinc-900 cursor-pointer"
                  >
                    {copied ? <Check className="w-3.5 h-3.5 text-[#0F766E]" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copied ? 'Copied' : 'Copy text'}</span>
                  </button>
                </div>
                <pre className="text-xs text-zinc-700 whitespace-pre-wrap font-sans leading-relaxed">
                  {submittedBooking.message}
                </pre>
              </div>

              <div className="flex items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setCheckoutStep('details')}
                  className="flex-1 px-4 py-2.5 text-sm font-medium text-zinc-700 bg-zinc-100 hover:bg-zinc-200 rounded-lg transition-colors cursor-pointer"
                >
                  Edit Details
                </button>
                <button
                  type="button"
                  onClick={handleResetAfterBooking}
                  className="flex-1 px-4 py-2.5 text-sm font-semibold text-white bg-[#18181B] hover:bg-zinc-800 rounded-lg transition-colors cursor-pointer"
                >
                  Done &amp; Clear Cart
                </button>
              </div>
            </div>
          ) : detailedItems.length === 0 ? (
            <div className="py-16 text-center space-y-3">
              <div className="w-12 h-12 rounded-full bg-zinc-100 text-zinc-400 flex items-center justify-center mx-auto">
                <ShoppingBag className="w-6 h-6" />
              </div>
              <h3 className="font-display font-semibold text-zinc-900">Your cart is empty</h3>
              <p className="text-sm text-zinc-500 max-w-xs mx-auto">
                Select any plumbing, electrical, or home cleaning service to add it to your booking.
              </p>
              <button
                type="button"
                onClick={onClose}
                className="inline-flex items-center px-4 py-2 text-sm font-semibold text-white bg-[#18181B] rounded-lg hover:bg-[#0F766E] transition-colors cursor-pointer mt-2"
              >
                Browse Services
              </button>
            </div>
          ) : checkoutStep === 'payment' ? (
            /* STEP 2: PAYMENT GATEWAY (CASH OR ZERO-COMMISSION UPI) */
            <div className="space-y-5">
              {/* Order Summary Header */}
              <div className="bg-zinc-900 text-white rounded-2xl p-4 flex items-center justify-between gap-3">
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-zinc-400 font-semibold">
                    Order {orderId} · {customer.name}
                  </p>
                  <p className="text-sm text-zinc-200 mt-0.5">Total Payable Amount</p>
                </div>
                <p className="font-mono text-2xl font-extrabold text-emerald-400 tabular-nums">
                  ₹{bill.grandTotal}
                </p>
              </div>

              {/* Payment Method Tabs */}
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setPaymentMethod('upi');
                    setPaymentError('');
                  }}
                  className={`p-3.5 rounded-xl border-2 text-left transition-all cursor-pointer ${
                    paymentMethod === 'upi'
                      ? 'border-[#0F766E] bg-emerald-50/70 shadow-xs'
                      : 'border-zinc-200 bg-white hover:border-zinc-300'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <Smartphone
                      className={`w-5 h-5 ${
                        paymentMethod === 'upi' ? 'text-[#0F766E]' : 'text-zinc-500'
                      }`}
                    />
                    <span className="px-2 py-0.5 text-[10px] font-bold uppercase rounded-md bg-emerald-100 text-[#0F766E]">
                      0% Fee
                    </span>
                  </div>
                  <p className="font-display text-sm font-bold text-zinc-900 mt-2">
                    UPI Online Pay
                  </p>
                  <p className="text-[11px] text-zinc-500 mt-0.5">
                    Google Pay / PhonePe / Paytm
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setPaymentMethod('cash');
                    setPaymentError('');
                  }}
                  className={`p-3.5 rounded-xl border-2 text-left transition-all cursor-pointer ${
                    paymentMethod === 'cash'
                      ? 'border-[#0F766E] bg-emerald-50/70 shadow-xs'
                      : 'border-zinc-200 bg-white hover:border-zinc-300'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <Banknote
                      className={`w-5 h-5 ${
                        paymentMethod === 'cash' ? 'text-[#0F766E]' : 'text-zinc-500'
                      }`}
                    />
                  </div>
                  <p className="font-display text-sm font-bold text-zinc-900 mt-2">
                    Cash on Service
                  </p>
                  <p className="text-[11px] text-zinc-500 mt-0.5">
                    Pay after work done
                  </p>
                </button>
              </div>

              {paymentMethod === 'cash' ? (
                <div className="border border-zinc-200 rounded-2xl p-5 bg-zinc-50 space-y-4">
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-xl bg-white border border-zinc-200 text-[#0F766E] flex items-center justify-center shrink-0">
                      <Banknote className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="font-display text-sm font-bold text-zinc-900">
                        Pay Cash After Service Completion
                      </h3>
                      <p className="text-xs text-zinc-600 mt-1 leading-relaxed">
                        Confirm your visit now without paying online. Pay{' '}
                        <strong className="font-mono text-zinc-900">₹{bill.grandTotal}</strong> in cash directly to our technician once the work is complete.
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleConfirmCashBooking}
                    className="w-full py-3.5 px-5 text-sm font-semibold text-white bg-[#0F766E] hover:bg-[#0D5F58] rounded-xl transition-colors cursor-pointer flex items-center justify-center gap-2 shadow-sm"
                  >
                    <span>Confirm Cash Booking &amp; Send on WhatsApp</span>
                    <ExternalLink className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                /* ZERO-COMMISSION DIRECT UPI PAY (GOOGLE PAY / PHONEPE / PAYTM + UTR VERIFICATION) */
                <div className="border border-emerald-200 rounded-2xl p-4 sm:p-5 bg-white space-y-5 shadow-xs">
                  {/* Prominent Pay ₹ Amount Banner */}
                  <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 text-center space-y-1.5">
                    <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#0F766E]">
                      <ShieldCheck className="w-3.5 h-3.5" />
                      <span>Zero Commission Online Payment</span>
                    </p>
                    <p className="font-display text-2xl sm:text-3xl font-extrabold text-zinc-900 tabular-nums">
                      Pay ₹{bill.grandTotal}
                    </p>
                    <p className="text-xs text-zinc-600">
                      Select Google Pay, PhonePe, or Paytm below to pay ₹{bill.grandTotal}
                    </p>
                  </div>

                  {/* Direct Brand App Buttons with Icons — Auto-copies Mobile No. 9661912470 & opens app cleanly */}
                  <div className="grid grid-cols-3 gap-2.5">
                    {PRIMARY_UPI_APPS.map((appName) => {
                      const isSelected = selectedUpiApp === appName;
                      return (
                        <button
                          key={appName}
                          type="button"
                          onClick={() => handleUpiAppLaunch(appName)}
                          className={`flex flex-col items-center justify-center gap-2 py-3 px-2 rounded-xl border-2 text-center transition-all cursor-pointer ${
                            isSelected
                              ? 'border-[#0F766E] bg-emerald-50/70 shadow-xs'
                              : 'border-zinc-200 bg-zinc-50 hover:bg-white hover:border-zinc-300'
                          }`}
                        >
                          <UpiAppIcon appName={appName} size="md" />
                          <span className="text-xs font-bold text-zinc-900 leading-tight">
                            {appName}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  <button
                    type="button"
                    onClick={() => handleUpiAppLaunch()}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 text-sm font-semibold text-white bg-[#18181B] hover:bg-[#0F766E] rounded-xl transition-colors shadow-xs cursor-pointer"
                  >
                    <Smartphone className="w-4 h-4" />
                    <span>Pay ₹{bill.grandTotal} via {selectedUpiApp}</span>
                    <ExternalLink className="w-4 h-4" />
                  </button>

                  {copiedPayField === 'phone' && (
                    <div className="flex items-center gap-2 text-xs font-bold text-[#0F766E] bg-emerald-100 border border-emerald-300 rounded-xl px-3.5 py-2.5">
                      <Check className="w-4 h-4 shrink-0" />
                      <span>
                        Mobile Number {upiAccountPhone} copied! Paste it in {selectedUpiApp} to pay ₹{bill.grandTotal}.
                      </span>
                    </div>
                  )}

                  {!showDirectPayDetails && (
                    <button
                      type="button"
                      onClick={() => setShowDirectPayDetails(true)}
                      className="w-full py-2 px-3 text-xs font-semibold text-[#0F766E] bg-emerald-50/70 hover:bg-emerald-100/80 border border-emerald-200 rounded-xl transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Phone className="w-3.5 h-3.5" />
                      <span>Show Pay Mobile No. ({upiAccountPhone}) &amp; QR</span>
                    </button>
                  )}

                  {/* Direct Number / UPI ID / QR Card (Avoids NPCI "declined for security reasons" error) */}
                  {showDirectPayDetails && (
                    <div className="bg-zinc-50 border border-zinc-200 rounded-xl p-3.5 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-[11px] font-semibold text-zinc-700">
                          Pay directly via Mobile No., UPI ID or QR:
                        </p>
                        <button
                          type="button"
                          onClick={() => handleCopyPayDetail('amount', String(bill.grandTotal))}
                          className="px-2 py-0.5 text-[11px] font-mono font-bold text-[#0F766E] bg-emerald-50 border border-emerald-200 rounded cursor-pointer"
                        >
                          {copiedPayField === 'amount' ? 'Amount Copied!' : `Copy ₹${bill.grandTotal}`}
                        </button>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <div className="bg-white border-2 border-[#0F766E]/40 rounded-lg p-2.5 flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500 flex items-center gap-1">
                              <Phone className="w-3 h-3 text-[#0F766E]" />
                              <span>Pay Mobile No.</span>
                            </p>
                            <p className="font-mono text-sm font-extrabold text-zinc-900 truncate mt-0.5">
                              {upiAccountPhone}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleCopyPayDetail('phone', upiAccountPhone)}
                            className="px-2.5 py-1.5 text-[11px] font-semibold text-white bg-[#0F766E] hover:bg-[#0D5F58] rounded-md shrink-0 cursor-pointer"
                          >
                            {copiedPayField === 'phone' ? 'Copied' : 'Copy'}
                          </button>
                        </div>

                        <div className="bg-white border border-zinc-200 rounded-lg p-2.5 flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                              UPI ID
                            </p>
                            <p className="font-mono text-xs font-bold text-zinc-900 truncate mt-0.5">
                              {upiId}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleCopyPayDetail('upi', upiId)}
                            className="px-2.5 py-1.5 text-[11px] font-semibold text-white bg-[#18181B] hover:bg-zinc-800 rounded-md shrink-0 cursor-pointer"
                          >
                            {copiedPayField === 'upi' ? 'Copied' : 'Copy'}
                          </button>
                        </div>
                      </div>

                      <div className="bg-white border border-zinc-200 rounded-xl p-3 flex items-center gap-3">
                        <div className="w-20 h-20 rounded-lg overflow-hidden bg-zinc-900 border border-zinc-200 p-1 shrink-0">
                          <img
                            src={upiQrImage}
                            alt="Aurangabad Service UPI QR Code"
                            className="w-full h-full object-contain rounded bg-white"
                          />
                        </div>
                        <div className="text-xs text-zinc-600 space-y-1">
                          <p className="font-display font-bold text-zinc-900 flex items-center gap-1.5">
                            <QrCode className="w-3.5 h-3.5 text-[#0F766E]" />
                            <span>Scan QR to Pay ₹{bill.grandTotal}</span>
                          </p>
                          <p className="text-[11px] leading-relaxed">
                            Paste <strong>{upiAccountPhone}</strong> in {selectedUpiApp} or scan QR, pay <strong>₹{bill.grandTotal}</strong>, then return here.
                          </p>
                        </div>
                      </div>
                    </div>
                  )}

                  {awaitingUpiReturn && (
                    <div className="bg-emerald-50 border border-emerald-200 rounded-xl px-3.5 py-3 space-y-2.5">
                      <div className="flex items-center gap-2.5 text-xs font-medium text-[#0F766E]">
                        <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                        <span>
                          Waiting for payment in {selectedUpiApp} — come back after paying and your booking opens in WhatsApp!
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={handleUpiCancelledOrRetry}
                        className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-zinc-700 hover:text-zinc-900 underline cursor-pointer"
                      >
                        <RotateCcw className="w-3 h-3" />
                        <span>Cancelled? Retry Payment</span>
                      </button>
                    </div>
                  )}

                  {returnedFromUpiApp && !verifyingUpi && (
                    <div className="bg-emerald-50/90 border-2 border-[#0F766E] rounded-xl p-3.5 space-y-3 shadow-xs">
                      <div>
                        <p className="font-display text-sm font-bold text-zinc-900">
                          Returned from {selectedUpiApp}
                        </p>
                        <p className="text-xs text-zinc-600 mt-0.5">
                          Completed your ₹{bill.grandTotal} payment? Tap below to send your booking to WhatsApp!
                        </p>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => verifyUpiWithRef(utrInput || autoUpiRef)}
                          className="w-full py-2.5 px-3 text-xs font-bold text-white bg-[#0F766E] hover:bg-[#0D5F58] rounded-lg transition-colors cursor-pointer flex items-center justify-center gap-1.5"
                        >
                          <Check className="w-4 h-4" />
                          <span>Yes, Payment Done</span>
                        </button>
                        <button
                          type="button"
                          onClick={handleUpiCancelledOrRetry}
                          className="w-full py-2.5 px-3 text-xs font-semibold text-zinc-800 bg-white border border-zinc-300 hover:bg-zinc-100 rounded-lg transition-colors cursor-pointer flex items-center justify-center gap-1.5"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span>Not Paid / Retry</span>
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Auto-Filled UTR Payment Verification Form */}
                  <form onSubmit={handleVerifyUpiPayment} className="space-y-3 pt-3 border-t border-zinc-200">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h4 className="font-display text-sm font-bold text-zinc-900">
                          Auto Payment Verification
                        </h4>
                        <p className="text-xs text-zinc-500 mt-0.5">
                          Reference ID is auto-filled for you. It verifies automatically when you return or tap Verify below.
                        </p>
                      </div>
                      <span className="px-2 py-0.5 text-[10px] font-bold uppercase rounded-md bg-emerald-100 text-[#0F766E] shrink-0">
                        Auto-Filled
                      </span>
                    </div>

                    {paymentError && (
                      <div className="text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                        {paymentError}
                      </div>
                    )}

                    <div className="flex flex-wrap gap-1.5">
                      {UPI_APPS.map((appName) => (
                        <button
                          key={appName}
                          type="button"
                          onClick={() => setSelectedUpiApp(appName)}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-semibold rounded-lg border transition-colors cursor-pointer ${
                            selectedUpiApp === appName
                              ? 'bg-[#0F766E] text-white border-[#0F766E]'
                              : 'bg-zinc-50 text-zinc-700 border-zinc-200 hover:border-zinc-300'
                          }`}
                        >
                          <UpiAppIcon appName={appName} size="sm" />
                          <span>{appName}</span>
                        </button>
                      ))}
                    </div>

                    <div>
                      <label htmlFor="upi-utr-input" className="block text-xs font-medium text-zinc-700 mb-1">
                        12-Digit Payment Reference / UTR Number
                      </label>
                      <input
                        id="upi-utr-input"
                        type="text"
                        inputMode="numeric"
                        maxLength={12}
                        required
                        value={utrInput}
                        onChange={(e) => {
                          setUtrInput(e.target.value.replace(/\D/g, '').slice(0, 12));
                          if (paymentError) setPaymentError('');
                        }}
                        placeholder="Auto-filled 12-digit reference"
                        className="w-full px-3.5 py-2.5 text-sm font-mono font-semibold tracking-wider border border-emerald-300 rounded-lg bg-emerald-50/40 focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={verifyingUpi}
                      className="w-full py-3.5 px-5 text-sm font-semibold text-white bg-[#0F766E] hover:bg-[#0D5F58] rounded-xl transition-colors cursor-pointer flex items-center justify-center gap-2 disabled:opacity-65 shadow-sm"
                    >
                      {verifyingUpi ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>Verifying Payment...</span>
                        </>
                      ) : (
                        <>
                          <ShieldCheck className="w-4 h-4" />
                          <span>Verify Payment &amp; Confirm Order</span>
                        </>
                      )}
                    </button>
                  </form>
                </div>
              )}
            </div>
          ) : (
            /* STEP 1: CART ITEMS, COUPON & CUSTOMER DETAILS FORM */
            <div className="space-y-6">
              <div className="space-y-3">
                {detailedItems.map(
                  ({ cartKey, service, quantity, title, subtitle, unitPrice, unitOriginalPrice }) => (
                    <div
                      key={cartKey}
                      className="flex gap-3.5 p-3 border border-zinc-200 rounded-xl bg-white"
                    >
                      <div className="w-20 h-16 rounded-lg overflow-hidden bg-zinc-100 shrink-0">
                        <ResilientImage
                          src={service.image}
                          alt={title}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="text-sm font-semibold text-zinc-900 truncate">{title}</h3>
                          <button
                            type="button"
                            onClick={() => onRemove(cartKey)}
                            aria-label={`Remove ${title}`}
                            className="text-zinc-400 hover:text-red-600 p-0.5 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                        <p className="text-xs text-zinc-500 mt-0.5 truncate">{subtitle}</p>
                        <div className="flex items-center justify-between mt-2.5">
                          <div className="flex items-baseline gap-2 tabular-nums">
                            <span className="text-sm font-bold font-mono text-zinc-900">
                              ₹{unitPrice * quantity}
                            </span>
                            {unitOriginalPrice > unitPrice && (
                              <span className="text-xs font-mono text-zinc-400 line-through">
                                ₹{unitOriginalPrice * quantity}
                              </span>
                            )}
                          </div>

                          <div className="inline-flex items-center border border-zinc-200 rounded-lg bg-zinc-50">
                            <button
                              type="button"
                              onClick={() => onUpdateQty(cartKey, -1)}
                              aria-label={`Decrease quantity for ${title}`}
                              className="p-1.5 text-zinc-700 hover:bg-zinc-200 rounded-l-lg cursor-pointer"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span className="px-2.5 text-xs font-mono font-semibold tabular-nums">
                              {quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => onUpdateQty(cartKey, 1)}
                              aria-label={`Increase quantity for ${title}`}
                              className="p-1.5 text-zinc-700 hover:bg-zinc-200 rounded-r-lg cursor-pointer"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  ),
                )}
              </div>

              {/* Apply Coupon Section */}
              <div className="border border-emerald-200 rounded-xl p-4 bg-emerald-50/50 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Tag className="w-4 h-4 text-[#0F766E]" />
                    <h3 className="font-display text-sm font-bold text-zinc-900">
                      Apply Coupon
                    </h3>
                  </div>
                  {appliedCoupon && (
                    <button
                      type="button"
                      onClick={handleRemoveCoupon}
                      className="text-xs font-semibold text-red-600 hover:text-red-700 cursor-pointer"
                    >
                      Remove
                    </button>
                  )}
                </div>

                {activeCoupons.length > 0 && (
                  <div className="space-y-1.5">
                    <p className="text-[11px] font-medium text-zinc-600">
                      Select an offer coupon:
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {activeCoupons.map((coupon) => {
                        const isSelected = appliedCoupon?.id === coupon.id;
                        return (
                          <button
                            key={coupon.id}
                            type="button"
                            onClick={() =>
                              isSelected ? handleRemoveCoupon() : applyCouponRecord(coupon)
                            }
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all cursor-pointer tabular-nums ${
                              isSelected
                                ? 'bg-[#0F766E] text-white border-[#0F766E] shadow-xs'
                                : 'bg-white text-zinc-800 border-emerald-300 hover:border-[#0F766E]'
                            }`}
                          >
                            <span className="font-mono font-bold">{coupon.code}</span>
                            <span className={isSelected ? 'text-emerald-100' : 'text-[#0F766E]'}>
                              (-₹{coupon.discountAmount})
                            </span>
                            {isSelected && <Check className="w-3.5 h-3.5" />}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={couponCodeInput}
                    onChange={(e) => {
                      setCouponCodeInput(e.target.value.toUpperCase());
                      if (couponError) setCouponError('');
                    }}
                    placeholder="Or enter coupon code"
                    aria-label="Enter coupon code"
                    className="flex-1 min-w-0 px-3 py-2 text-xs font-mono uppercase bg-white border border-zinc-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
                  />
                  <button
                    type="button"
                    onClick={handleManualCouponApply}
                    className="px-3.5 py-2 text-xs font-semibold text-white bg-[#18181B] hover:bg-[#0F766E] rounded-lg transition-colors shrink-0 cursor-pointer"
                  >
                    Apply
                  </button>
                </div>

                {couponError && (
                  <p className="text-xs font-medium text-red-600">{couponError}</p>
                )}

                {appliedCoupon && bill.couponDiscount > 0 && (
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#0F766E] bg-white border border-emerald-200 rounded-lg px-3 py-2 tabular-nums">
                    <Check className="w-4 h-4 shrink-0" />
                    <span>
                      Coupon <strong>{appliedCoupon.code}</strong> applied — ₹{bill.couponDiscount} minus!
                    </span>
                  </div>
                )}
              </div>

              {/* Bill Summary */}
              <div className="border border-zinc-200 rounded-xl p-4 bg-zinc-50 space-y-2 text-sm">
                <div className="flex justify-between text-zinc-600">
                  <span>Services Total</span>
                  <span className="font-mono tabular-nums text-zinc-900">₹{bill.itemsSubtotal}</span>
                </div>
                <div className="flex justify-between text-zinc-600">
                  <span>Visiting Charge</span>
                  <span className="font-mono tabular-nums text-zinc-900">
                    {bill.visitingCharge > 0 ? `₹${bill.visitingCharge}` : 'Free'}
                  </span>
                </div>
                {bill.couponDiscount > 0 && bill.couponCode && (
                  <div className="flex justify-between text-[#0F766E] font-semibold">
                    <span>Coupon ({bill.couponCode})</span>
                    <span className="font-mono tabular-nums">-₹{bill.couponDiscount}</span>
                  </div>
                )}
                {bill.totalSavings > 0 && (
                  <div className="flex justify-between text-emerald-700 text-xs font-medium">
                    <span>Total Savings</span>
                    <span className="font-mono tabular-nums">₹{bill.totalSavings}</span>
                  </div>
                )}
                <div className="pt-2 border-t border-zinc-200 flex justify-between font-bold text-zinc-900 text-base">
                  <span>Total Payable</span>
                  <span className="font-mono tabular-nums">₹{bill.grandTotal}</span>
                </div>
              </div>

              <form onSubmit={handleProceedToPayment} className="space-y-4">
                <h3 className="font-display text-sm font-bold text-zinc-900">
                  Your Details for Technician Visit
                </h3>

                {formError && (
                  <div className="text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2.5">
                    {formError}
                  </div>
                )}

                <div>
                  <label htmlFor="cust-name" className="block text-xs font-medium text-zinc-700 mb-1">
                    Full Name *
                  </label>
                  <input
                    id="cust-name"
                    type="text"
                    required
                    value={customer.name}
                    onChange={(e) => setCustomer((prev) => ({ ...prev, name: e.target.value }))}
                    placeholder="e.g. Rahul Sharma"
                    className="w-full px-3.5 py-2.5 text-sm border border-zinc-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#0F766E] focus:border-transparent"
                  />
                </div>

                <div>
                  <label htmlFor="cust-phone" className="block text-xs font-medium text-zinc-700 mb-1">
                    Mobile Number *
                  </label>
                  <input
                    id="cust-phone"
                    type="tel"
                    required
                    value={customer.phone}
                    onChange={(e) => setCustomer((prev) => ({ ...prev, phone: e.target.value }))}
                    placeholder="10-digit mobile number"
                    className="w-full px-3.5 py-2.5 text-sm font-mono border border-zinc-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#0F766E] focus:border-transparent"
                  />
                </div>

                <div>
                  <label htmlFor="cust-address" className="block text-xs font-medium text-zinc-700 mb-1">
                    Full Address in Aurangabad *
                  </label>
                  <textarea
                    id="cust-address"
                    rows={3}
                    required
                    value={customer.address}
                    onChange={(e) => setCustomer((prev) => ({ ...prev, address: e.target.value }))}
                    placeholder="House/Flat No., Street, Colony, Landmark"
                    className="w-full px-3.5 py-2.5 text-sm border border-zinc-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#0F766E] focus:border-transparent resize-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="cust-date" className="block text-xs font-medium text-zinc-700 mb-1">
                      Preferred Date *
                    </label>
                    <input
                      id="cust-date"
                      type="date"
                      required
                      min={todayDate}
                      value={customer.preferredDate}
                      onChange={(e) =>
                        setCustomer((prev) => ({ ...prev, preferredDate: e.target.value }))
                      }
                      className="w-full px-3 py-2.5 text-sm font-mono border border-zinc-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#0F766E] focus:border-transparent"
                    />
                  </div>

                  <div>
                    <label htmlFor="cust-time" className="block text-xs font-medium text-zinc-700 mb-1">
                      Preferred Time *
                    </label>
                    <input
                      id="cust-time"
                      type="time"
                      required
                      value={customer.preferredTime}
                      onChange={(e) =>
                        setCustomer((prev) => ({ ...prev, preferredTime: e.target.value }))
                      }
                      className="w-full px-3 py-2.5 text-sm font-mono border border-zinc-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#0F766E] focus:border-transparent"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="cust-notes" className="block text-xs font-medium text-zinc-700 mb-1">
                    Problem Details (Optional)
                  </label>
                  <input
                    id="cust-notes"
                    type="text"
                    value={customer.notes}
                    onChange={(e) => setCustomer((prev) => ({ ...prev, notes: e.target.value }))}
                    placeholder="e.g. Bathroom tap leaking, 2nd floor"
                    className="w-full px-3.5 py-2.5 text-sm border border-zinc-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#0F766E] focus:border-transparent"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-3.5 px-5 text-sm font-semibold text-white bg-[#0F766E] hover:bg-[#0D5F58] rounded-xl transition-colors cursor-pointer flex items-center justify-center gap-2"
                >
                  <span>Proceed to Payment (Cash / UPI)</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <p className="text-xs text-center text-zinc-500">
                  Next: Choose Cash on Service or Online UPI (0% Fee).
                </p>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
