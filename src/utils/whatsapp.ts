import type {
  BookingPaymentInfo,
  CartEntry,
  CouponItem,
  CustomServiceBookingDetails,
  CustomerBookingDetails,
  ServiceItem,
  StoreSettings,
} from '../types.ts';

export interface BillSummary {
  itemsSubtotal: number;
  originalSubtotal: number;
  totalSavings: number;
  visitingCharge: number;
  couponCode?: string;
  couponDiscount: number;
  grandTotal: number;
}

export function getCartKey(serviceId: string, priceListItemId?: string): string {
  return priceListItemId ? `${serviceId}::${priceListItemId}` : serviceId;
}

export function calculateBillSummary(
  cart: CartEntry[],
  services: ServiceItem[],
  settings: StoreSettings,
  appliedCoupon?: CouponItem | null,
): BillSummary {
  let itemsSubtotal = 0;
  let originalSubtotal = 0;
  let visitingCharge = 0;

  const visitChargeByServiceId = new Map<string, number>();

  for (const entry of cart) {
    const svc = services.find((s) => s.id === entry.serviceId);
    if (!svc || entry.quantity <= 0) continue;

    if (entry.priceListItemId) {
      const subItem = svc.priceList.find((p) => p.id === entry.priceListItemId);
      if (!subItem) continue;
      itemsSubtotal += subItem.price * entry.quantity;
      originalSubtotal += subItem.price * entry.quantity;
    } else {
      itemsSubtotal += svc.discountPrice * entry.quantity;
      originalSubtotal += Math.max(svc.originalPrice, svc.discountPrice) * entry.quantity;
    }

    const svcVisit = typeof svc.visitingCharge === 'number' ? svc.visitingCharge : settings.defaultVisitingCharge;
    if (svcVisit > 0 && !visitChargeByServiceId.has(svc.id)) {
      visitChargeByServiceId.set(svc.id, svcVisit);
    }
  }

  const visitCharges = Array.from(visitChargeByServiceId.values());
  if (visitCharges.length > 0) {
    visitingCharge = settings.singleVisitFeePerOrder
      ? Math.max(...visitCharges)
      : visitCharges.reduce((acc, v) => acc + v, 0);
  }

  const preCouponTotal = itemsSubtotal + visitingCharge;
  const rawCouponDiscount =
    appliedCoupon && appliedCoupon.active && appliedCoupon.discountAmount > 0
      ? appliedCoupon.discountAmount
      : 0;
  const couponDiscount = Math.min(preCouponTotal, Math.max(0, rawCouponDiscount));
  const totalSavings = Math.max(0, originalSubtotal - itemsSubtotal) + couponDiscount;
  const grandTotal = Math.max(0, preCouponTotal - couponDiscount);

  return {
    itemsSubtotal,
    originalSubtotal,
    totalSavings,
    visitingCharge,
    ...(appliedCoupon && couponDiscount > 0 ? { couponCode: appliedCoupon.code } : {}),
    couponDiscount,
    grandTotal,
  };
}

function formatDateForMessage(dateStr: string): string {
  if (!dateStr) return 'Not specified';
  const parts = dateStr.split('-');
  if (parts.length !== 3) return dateStr;
  const year = Number(parts[0]);
  const month = Number(parts[1]) - 1;
  const day = Number(parts[2]);
  const d = new Date(year, month, day);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

function formatTimeForMessage(timeStr: string): string {
  if (!timeStr) return 'Not specified';
  const parts = timeStr.split(':');
  if (parts.length < 2) return timeStr;
  const hours = Number(parts[0]);
  const minutes = Number(parts[1]);
  if (Number.isNaN(hours) || Number.isNaN(minutes)) return timeStr;
  const period = hours >= 12 ? 'PM' : 'AM';
  const hour12 = hours % 12 === 0 ? 12 : hours % 12;
  return `${String(hour12).padStart(2, '0')}:${String(minutes).padStart(2, '0')} ${period}`;
}

export function buildWhatsAppMessage(
  cart: CartEntry[],
  services: ServiceItem[],
  customer: CustomerBookingDetails,
  bill: BillSummary,
  payment?: BookingPaymentInfo,
): string {
  const lines: string[] = [
    '*NEW HOME SERVICE BOOKING — AURANGABAD SERVICE*',
    '',
    ...(payment ? [`*Order ID:* ${payment.orderId}`, ''] : []),
    '*Customer Details:*',
    `Name: ${customer.name.trim()}`,
    `Phone: ${customer.phone.trim()}`,
    `Address: ${customer.address.trim()}`,
    `Preferred Date: ${formatDateForMessage(customer.preferredDate)}`,
    `Preferred Time: ${formatTimeForMessage(customer.preferredTime)}`,
  ];

  if (customer.notes.trim()) {
    lines.push(`Notes: ${customer.notes.trim()}`);
  }

  lines.push('', '*Booked Services:*');

  let itemNumber = 0;
  cart.forEach((entry) => {
    const svc = services.find((s) => s.id === entry.serviceId);
    if (!svc || entry.quantity <= 0) return;

    if (entry.priceListItemId) {
      const subItem = svc.priceList.find((p) => p.id === entry.priceListItemId);
      if (!subItem) return;
      itemNumber += 1;
      const lineTotal = subItem.price * entry.quantity;
      lines.push(
        `${itemNumber}. ${subItem.name} (${svc.name} · ${svc.category}) x ${entry.quantity} — Rs.${lineTotal}`,
      );
      return;
    }

    itemNumber += 1;
    const lineTotal = svc.discountPrice * entry.quantity;
    lines.push(
      `${itemNumber}. ${svc.name} (${svc.category}) x ${entry.quantity} — Rs.${lineTotal} (MRP Rs.${svc.originalPrice * entry.quantity})`,
    );
  });

  lines.push(
    '',
    '*Bill Summary:*',
    `Services Total: Rs.${bill.itemsSubtotal}`,
    `Visiting Charge: ${bill.visitingCharge > 0 ? `Rs.${bill.visitingCharge}` : 'Free'}`,
  );

  if (bill.couponDiscount > 0 && bill.couponCode) {
    lines.push(`Coupon Applied (${bill.couponCode}): -Rs.${bill.couponDiscount}`);
  }

  lines.push(
    `Total Savings: Rs.${bill.totalSavings}`,
    `*Grand Total Payable: Rs.${bill.grandTotal}*`,
  );

  if (payment) {
    lines.push('', '*Payment Details:*');
    if (payment.method === 'upi') {
      lines.push(
        'Payment Method: Online UPI (0% Fee)',
        payment.status === 'verification_in_progress'
          ? 'Payment Status: VERIFICATION IN PROGRESS (Paid via UPI)'
          : 'Payment Status: VERIFIED & PAID',
        ...(payment.upiApp ? [`UPI App: ${payment.upiApp}`] : []),
        ...(payment.utr ? [`UPI Ref / UTR: ${payment.utr}`] : []),
        `Amount Paid: Rs.${payment.amount}`,
      );
    } else {
      lines.push(
        'Payment Method: Cash on Service (Pay After Work)',
        `Amount Payable on Visit: Rs.${payment.amount}`,
      );
    }
  }

  return lines.join('\n');
}

export function buildCustomServiceWhatsAppMessage(details: CustomServiceBookingDetails): string {
  const lines: string[] = [
    '*BOOK YOUR OWN SERVICE REQUEST — AURANGABAD SERVICE*',
    '',
    '*Requested Service:*',
    `Service Needed: ${details.serviceNeeded.trim()}`,
    `Category: ${details.category.trim() || 'Custom / Other'}`,
    '',
    '*Customer Details:*',
    `Name: ${details.name.trim()}`,
    `Phone: ${details.phone.trim()}`,
    `Address: ${details.address.trim()}`,
    `Preferred Date: ${formatDateForMessage(details.preferredDate)}`,
    `Preferred Time: ${formatTimeForMessage(details.preferredTime)}`,
  ];

  if (details.notes.trim()) {
    lines.push(`Extra Details: ${details.notes.trim()}`);
  }

  lines.push('', '_Please confirm technician availability & quote._');
  return lines.join('\n');
}

export function buildWhatsAppUrl(whatsappNumber: string, message: string): string {
  const digits = whatsappNumber.replace(/\D/g, '');
  const fullNumber = digits.length === 10 ? `91${digits}` : digits || '919661912470';
  return `https://wa.me/${fullNumber}?text=${encodeURIComponent(message)}`;
}

export function buildUpiPaymentUri(params: {
  upiId: string;
  merchantName: string;
  amount: number;
  note: string;
}): string {
  const pa = params.upiId.trim() || 'ad62raj@okicici';
  const pn = params.merchantName.trim() || 'Aurangabad Service';
  const am = Math.max(1, Number(params.amount) || 0).toFixed(2);
  const tn = params.note.trim().slice(0, 50) || 'Aurangabad Service Booking';
  return `upi://pay?pa=${encodeURIComponent(pa)}&pn=${encodeURIComponent(pn)}&am=${am}&cu=INR&tn=${encodeURIComponent(tn)}`;
}

export function getAndroidUpiAppPackage(appName: string): string | null {
  switch (appName) {
    case 'Google Pay':
      return 'com.google.android.apps.nbu.paisa.user';
    case 'PhonePe':
      return 'com.phonepe.app';
    case 'Paytm':
      return 'net.one97.paytm';
    default:
      return null;
  }
}

export function getAndroidUpiAppLaunchIntent(appName: string): string | null {
  const pkg = getAndroidUpiAppPackage(appName);
  if (!pkg) return null;
  return `intent://#Intent;action=android.intent.action.MAIN;category=android.intent.category.LAUNCHER;package=${pkg};end`;
}
