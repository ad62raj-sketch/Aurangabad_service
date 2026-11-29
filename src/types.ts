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
  categoryFilter: string;
  image: string;
  active: boolean;
}

export interface CouponItem {
  id: string;
  code: string;
  discountAmount: number;
  active: boolean;
}

export interface StoreSettings {
  whatsappNumber: string;
  defaultVisitingCharge: number;
  singleVisitFeePerOrder: boolean;
}

export interface StoreData {
  services: ServiceItem[];
  posters: PosterItem[];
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
