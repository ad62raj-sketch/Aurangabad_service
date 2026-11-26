import type { CartEntry, CustomerBookingDetails, ServiceItem, StoreSettings } from '../types.ts';

export interface BillSummary {
  itemsSubtotal: number;
  originalSubtotal: number;
  totalSavings: number;
  visitingCharge: number;
  grandTotal: number;
}

export function calculateBillSummary(
  cart: CartEntry[],
  services: ServiceItem[],
  settings: StoreSettings,
): BillSummary {
  let itemsSubtotal = 0;
  let originalSubtotal = 0;
  let visitingCharge = 0;

  const visitChargesInCart: number[] = [];

  for (const entry of cart) {
    const svc = services.find((s) => s.id === entry.serviceId);
    if (!svc || entry.quantity <= 0) continue;

    itemsSubtotal += svc.discountPrice * entry.quantity;
    originalSubtotal += Math.max(svc.originalPrice, svc.discountPrice) * entry.quantity;

    const svcVisit = typeof svc.visitingCharge === 'number' ? svc.visitingCharge : settings.defaultVisitingCharge;
    if (svcVisit > 0) {
      visitChargesInCart.push(svcVisit);
    }
  }

  if (visitChargesInCart.length > 0) {
    visitingCharge = settings.singleVisitFeePerOrder
      ? Math.max(...visitChargesInCart)
      : visitChargesInCart.reduce((acc, v) => acc + v, 0);
  }

  const totalSavings = Math.max(0, originalSubtotal - itemsSubtotal);
  const grandTotal = itemsSubtotal + visitingCharge;

  return {
    itemsSubtotal,
    originalSubtotal,
    totalSavings,
    visitingCharge,
    grandTotal,
  };
}

export function buildWhatsAppMessage(
  cart: CartEntry[],
  services: ServiceItem[],
  customer: CustomerBookingDetails,
  bill: BillSummary,
): string {
  const lines: string[] = [
    '*NEW HOME SERVICE BOOKING — AURANGABAD SERVICE*',
    '',
    '*Customer Details:*',
    `Name: ${customer.name.trim()}`,
    `Phone: ${customer.phone.trim()}`,
    `Address: ${customer.address.trim()}`,
    `Preferred Slot: ${customer.timeSlot}`,
  ];

  if (customer.notes.trim()) {
    lines.push(`Notes: ${customer.notes.trim()}`);
  }

  lines.push('', '*Booked Services:*');

  cart.forEach((entry, idx) => {
    const svc = services.find((s) => s.id === entry.serviceId);
    if (!svc || entry.quantity <= 0) return;
    const lineTotal = svc.discountPrice * entry.quantity;
    lines.push(
      `${idx + 1}. ${svc.name} (${svc.category}) x ${entry.quantity} — Rs.${lineTotal} (MRP Rs.${svc.originalPrice * entry.quantity})`,
    );
  });

  lines.push(
    '',
    '*Bill Summary:*',
    `Services Total: Rs.${bill.itemsSubtotal}`,
    `Visiting Charge: ${bill.visitingCharge > 0 ? `Rs.${bill.visitingCharge}` : 'Free'}`,
    `Total Savings: Rs.${bill.totalSavings}`,
    `*Grand Total Payable: Rs.${bill.grandTotal}*`,
  );

  return lines.join('\n');
}

export function buildWhatsAppUrl(whatsappNumber: string, message: string): string {
  const digits = whatsappNumber.replace(/\D/g, '');
  const fullNumber = digits.length === 10 ? `91${digits}` : digits || '919661912470';
  return `https://wa.me/${fullNumber}?text=${encodeURIComponent(message)}`;
}
