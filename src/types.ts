export interface PriceListItem {
  id: string;
  name: string;
  price: number;
}

export interface ServiceItem {
  id: string;
  name: string;
  category: string;
  description: string;
  image: string;
  originalPrice: number;
  discountPrice: number;
  visitingCharge: number;
  duration: string;
  priceList: PriceListItem[];
}

export interface PosterItem {
  id: string;
  title: string;
  subtitle: string;
  ctaLabel: string;
  badgeText?: string;
  categoryFilter: string;
  image: string;
  active: boolean;
}

export interface SpotlightItem {
  id: string;
  title: string;
  subtitle: string;
  ctaLabel: string;
  badgeText: string;
  categoryFilter: string;
  image: string;
  active: boolean;
}

export interface CategoryTileItem {
  id: string;
  name: string;
  subtitle: string;
  badge: string;
  image: string;
  sortOrder: number;
  active: boolean;
}

export interface CouponItem {
  id: string;
  code: string;
  discountAmount: number;
  active: boolean;
}

export type PaymentMethod = 'cash' | 'upi';

export interface StoreSettings {
  whatsappNumber: string;
  defaultVisitingCharge: number;
  singleVisitFeePerOrder: boolean;
  upiId?: string;
  upiAccountNumber?: string;
  upiQrImage?: string;
  seededDefaults?: boolean;
}

export interface StoreData {
  services: ServiceItem[];
  posters: PosterItem[];
  spotlights: SpotlightItem[];
  categories: CategoryTileItem[];
  coupons: CouponItem[];
  settings: StoreSettings;
}

export interface CartEntry {
  cartKey: string;
  serviceId: string;
  priceListItemId?: string;
  quantity: number;
}

export interface CustomerBookingDetails {
  name: string;
  phone: string;
  address: string;
  preferredDate: string;
  preferredTime: string;
  notes: string;
}

export interface BookingPaymentInfo {
  method: PaymentMethod;
  status: 'cash_on_service' | 'verification_in_progress' | 'verified';
  amount: number;
  orderId: string;
  utr?: string;
  upiApp?: string;
  verifiedAt?: string;
}

export interface BookingOrderRecord {
  orderId: string;
  customer: CustomerBookingDetails;
  payment: BookingPaymentInfo;
  itemsSummary: string[];
  totalAmount: number;
  createdAt: string;
}

export interface CustomServiceBookingDetails {
  serviceNeeded: string;
  category: string;
  name: string;
  phone: string;
  address: string;
  preferredDate: string;
  preferredTime: string;
  notes: string;
}
