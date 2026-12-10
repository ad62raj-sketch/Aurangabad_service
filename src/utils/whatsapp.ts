import type {
  BookingPaymentInfo,
  CartEntry,
  CouponItem,
  CustomServiceBookingDetails,
  CustomerBookingDetails,
  ProductItem,
  ServiceItem,
  StoreSettings,
} from '../types.ts';

export interface BillSummary {
  servicesSubtotal: number;
  productsSubtotal: number;
  itemsSubtotal: number;
  originalSubtotal: number;
  totalSavings: number;
  visitingCharge: number;
  deliveryCharge: number;
  couponCode?: string;
  couponDiscount: number;
  grandTotal: number;
}

export function getCartKey(serviceId: string, priceListItemId?: string): string {
  return priceListItemId ? `${serviceId}::${priceListItemId}` : serviceId;
}

export function getProductCartKey(productId: string, variantId?: string): string {
  return variantId ? `product::${productId}::${variantId}` : `product::${productId}`;
}

export function calculateBillSummary(
  cart: CartEntry[],
  services: ServiceItem[],
  settings: StoreSettings,
  appliedCoupon?: CouponItem | null,
  products: ProductItem[] = [],
): BillSummary {
  let servicesSubtotal = 0;
  let productsSubtotal = 0;
  let originalSubtotal = 0;
  let visitingCharge = 0;
  let deliveryCharge = 0;

  const visitChargeByServiceId = new Map<string, number>();

  for (const entry of cart) {
    if (entry.quantity <= 0) continue;

    if (entry.itemType === 'product' && entry.productId) {
      const prod = products.find((p) => p.id === entry.productId);
      if (!prod) continue;
      const variant =
        entry.variantId && prod.variants?.length
          ? prod.variants.find((v) => v.id === entry.variantId)
          : undefined;
      const sellPrice = variant ? variant.discountPrice : prod.discountPrice;
      const origPrice = variant ? variant.originalPrice : prod.originalPrice;
      productsSubtotal += sellPrice * entry.quantity;
      originalSubtotal += Math.max(origPrice, sellPrice) * entry.quantity;
      const prodDelivery = Math.max(0, Number(prod.deliveryCharge) || 0);
      if (prodDelivery > deliveryCharge) {
        deliveryCharge = prodDelivery;
      }
      continue;
    }

    if (!entry.serviceId) continue;
    const svc = services.find((s) => s.id === entry.serviceId);
    if (!svc) continue;

    if (entry.priceListItemId) {
      const subItem = svc.priceList.find((p) => p.id === entry.priceListItemId);
      if (!subItem) continue;
      servicesSubtotal += subItem.price * entry.quantity;
      originalSubtotal += subItem.price * entry.quantity;
    } else {
      servicesSubtotal += svc.discountPrice * entry.quantity;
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

  const itemsSubtotal = servicesSubtotal + productsSubtotal;
  const preCouponTotal = itemsSubtotal + visitingCharge + deliveryCharge;

  const isProductCart = productsSubtotal > 0 && servicesSubtotal === 0;
  const isServiceCart = servicesSubtotal > 0;
  const couponTarget = appliedCoupon?.appliesTo === 'product' ? 'product' : 'service';
  const couponMatchesCart =
    Boolean(appliedCoupon && appliedCoupon.active && appliedCoupon.discountAmount > 0) &&
    ((couponTarget === 'product' && isProductCart) || (couponTarget === 'service' && isServiceCart));

  const rawCouponDiscount =
    couponMatchesCart && appliedCoupon ? appliedCoupon.discountAmount : 0;
  const couponDiscount = Math.min(preCouponTotal, Math.max(0, rawCouponDiscount));
  const totalSavings = Math.max(0, originalSubtotal - itemsSubtotal) + couponDiscount;
  const grandTotal = Math.max(0, preCouponTotal - couponDiscount);

  return {
    servicesSubtotal,
    productsSubtotal,
    itemsSubtotal,
    originalSubtotal,
    totalSavings,
    visitingCharge,
    deliveryCharge,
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
  products: ProductItem[] = [],
): string {
  const serviceLines: string[] = [];
  const productLines: string[] = [];

  let svcCount = 0;
  let prodCount = 0;

  cart.forEach((entry) => {
    if (entry.quantity <= 0) return;

    if (entry.itemType === 'product' && entry.productId) {
      const prod = products.find((p) => p.id === entry.productId);
      if (!prod) return;
      const variant =
        entry.variantId && prod.variants?.length
          ? prod.variants.find((v) => v.id === entry.variantId)
          : undefined;
      const sellPrice = variant ? variant.discountPrice : prod.discountPrice;
      const origPrice = variant ? variant.originalPrice : prod.originalPrice;
      prodCount += 1;
      const lineTotal = sellPrice * entry.quantity;
      const unitTag = variant?.label || prod.unit;
      const unitDisplay = unitTag ? ` · ${unitTag}` : '';
      productLines.push(
        `${prodCount}. ${prod.name} (${prod.category}${unitDisplay}) x ${entry.quantity} — Rs.${lineTotal} (MRP Rs.${origPrice * entry.quantity})`,
      );
      return;
    }

    if (!entry.serviceId) return;
    const svc = services.find((s) => s.id === entry.serviceId);
    if (!svc) return;

    if (entry.priceListItemId) {
      const subItem = svc.priceList.find((p) => p.id === entry.priceListItemId);
      if (!subItem) return;
      svcCount += 1;
      const lineTotal = subItem.price * entry.quantity;
      serviceLines.push(
        `${svcCount}. ${subItem.name} (${svc.name} · ${svc.category}) x ${entry.quantity} — Rs.${lineTotal}`,
      );
      return;
    }

    svcCount += 1;
    const lineTotal = svc.discountPrice * entry.quantity;
    serviceLines.push(
      `${svcCount}. ${svc.name} (${svc.category}) x ${entry.quantity} — Rs.${lineTotal} (MRP Rs.${svc.originalPrice * entry.quantity})`,
    );
  });

  const headerTitle =
    productLines.length > 0 && serviceLines.length === 0
      ? '*NEW PRODUCT ORDER — AURANGABAD SERVICE*'
      : productLines.length > 0
        ? '*NEW SERVICE & PRODUCT ORDER — AURANGABAD SERVICE*'
        : '*NEW HOME SERVICE BOOKING — AURANGABAD SERVICE*';

  const lines: string[] = [
    headerTitle,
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

  if (serviceLines.length > 0) {
    lines.push('', '*Booked Services:*', ...serviceLines);
  }

  if (productLines.length > 0) {
    lines.push('', '*Ordered Products:*', ...productLines);
  }

  lines.push('', '*Bill Summary:*');
  if (bill.servicesSubtotal > 0) {
    lines.push(`Services Total: Rs.${bill.servicesSubtotal}`);
    lines.push(
      `Visiting Charge: ${bill.visitingCharge > 0 ? `Rs.${bill.visitingCharge}` : 'Free'}`,
    );
  }
  if (bill.productsSubtotal > 0) {
    lines.push(`Products Total: Rs.${bill.productsSubtotal}`);
    lines.push(
      `Delivery Charge: ${
        bill.deliveryCharge > 0
          ? `Rs.${bill.deliveryCharge} + According to distance — Contact the Owner`
          : 'According to distance — Contact the Owner'
      }`,
    );
  }

  if (bill.couponDiscount > 0 && bill.couponCode) {
    lines.push(`Coupon Applied (${bill.couponCode}): -Rs.${bill.couponDiscount}`);
  }

  lines.push(
    `Total Savings: Rs.${bill.totalSavings}`,
    `*Grand Total Payable: Rs.${bill.grandTotal}*`,
  );

  if (payment) {
    const methodLabel =
      productLines.length > 0 && serviceLines.length === 0
        ? 'Cash on Delivery (Pay on Delivery)'
        : 'Cash on Service';
    const deliveryNote =
      productLines.length > 0 && bill.deliveryCharge === 0
        ? ' (+ Delivery charge as per distance)'
        : '';
    lines.push(
      '',
      '*Payment Details:*',
      `Payment Method: ${methodLabel}`,
      `Amount Payable in Cash: Rs.${payment.amount}${deliveryNote}`,
    );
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
