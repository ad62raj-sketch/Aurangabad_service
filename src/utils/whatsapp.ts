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
): string {
  const lines: string[] = [
    '*NEW HOME SERVICE BOOKING — AURANGABAD SERVICE*',
    '',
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
