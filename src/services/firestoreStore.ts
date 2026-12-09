import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase.ts';
import type {
  CategoryTileItem,
  CouponItem,
  PosterItem,
  PriceListItem,
  ServiceItem,
  SpotlightItem,
  StoreData,
  StoreSettings,
} from '../types.ts';

function sanitizeId(rawId: string, prefix: string): string {
  const cleaned = rawId.replace(/[^a-zA-Z0-9_\-]/g, '-').slice(0, 120);
  return cleaned || `${prefix}-${Date.now()}`;
}

function sanitizePriceList(items: PriceListItem[]): PriceListItem[] {
  return items
    .filter((row) => row.name.trim().length > 0)
    .slice(0, 30)
    .map((row, idx) => ({
      id: sanitizeId(row.id || `row-${idx}`, 'row'),
      name: row.name.trim().slice(0, 160),
      price: Math.min(1000000, Math.max(0, Number(row.price) || 0)),
    }));
}

function buildServicePayload(service: ServiceItem) {
  const id = sanitizeId(service.id, 'svc');
  return {
    id,
    name: service.name.trim().slice(0, 140) || 'Home Service',
    category: service.category.trim().slice(0, 60) || 'General',
    description: service.description.trim().slice(0, 600),
    image: (service.image || '').slice(0, 300000),
    originalPrice: Math.min(1000000, Math.max(0, Number(service.originalPrice) || 0)),
    discountPrice: Math.min(1000000, Math.max(0, Number(service.discountPrice) || 0)),
    visitingCharge: Math.min(100000, Math.max(0, Number(service.visitingCharge) || 0)),
    duration: (service.duration || '').trim().slice(0, 60),
    priceList: sanitizePriceList(service.priceList || []),
  };
}

function buildPosterPayload(poster: PosterItem) {
  const id = sanitizeId(poster.id, 'poster');
  return {
    id,
    title: poster.title.trim().slice(0, 120) || 'Special Offer',
    subtitle: poster.subtitle.trim().slice(0, 300),
    ctaLabel: (poster.ctaLabel || 'Book now').trim().slice(0, 60),
    badgeText: (poster.badgeText || '').trim().slice(0, 40),
    categoryFilter: (poster.categoryFilter || 'All').trim().slice(0, 60),
    image: (poster.image || '').slice(0, 300000),
    active: Boolean(poster.active),
  };
}

function buildSpotlightPayload(spotlight: SpotlightItem) {
  const id = sanitizeId(spotlight.id, 'spotlight');
  return {
    id,
    title: spotlight.title.trim().slice(0, 120) || 'Spotlight Offer',
    subtitle: spotlight.subtitle.trim().slice(0, 300),
    ctaLabel: (spotlight.ctaLabel || 'Book now').trim().slice(0, 60),
    badgeText: (spotlight.badgeText || '').trim().slice(0, 40),
    categoryFilter: (spotlight.categoryFilter || 'All').trim().slice(0, 60),
    image: (spotlight.image || '').slice(0, 300000),
    active: Boolean(spotlight.active),
  };
}

function buildCategoryTilePayload(category: CategoryTileItem) {
  const id = sanitizeId(category.id, 'cat');
  return {
    id,
    name: category.name.trim().slice(0, 60) || 'Home Service',
    subtitle: (category.subtitle || '').trim().slice(0, 120),
    badge: (category.badge || '').trim().slice(0, 30),
    image: (category.image || '').slice(0, 300000),
    sortOrder: Math.min(1000, Math.max(0, Number(category.sortOrder) || 0)),
    active: Boolean(category.active),
  };
}

function buildSettingsPayload(settings: StoreSettings) {
  const digits = String(settings.whatsappNumber || '9661912470').replace(/\D/g, '').slice(-15);
  const whatsappNumber = digits.length >= 10 ? digits : '9661912470';
  const upiId = String(settings.upiId || 'ad62raj@okicici').trim().slice(0, 100) || 'ad62raj@okicici';
  const upiAccountNumber =
    String(settings.upiAccountNumber || '9661912470').replace(/\D/g, '').slice(0, 20) || '9661912470';
  const upiQrImage = String(
    settings.upiQrImage || '/assets/aistudio/Screenshot_2026_1202_022246_22248bbc.png',
  ).slice(0, 300000);

  return {
    whatsappNumber,
    defaultVisitingCharge: Math.min(100000, Math.max(0, Number(settings.defaultVisitingCharge) || 0)),
    singleVisitFeePerOrder: Boolean(settings.singleVisitFeePerOrder),
    upiId,
    upiAccountNumber,
    upiQrImage,
  };
}

function buildCouponPayload(coupon: CouponItem) {
  const id = sanitizeId(coupon.id, 'coupon');
  const code = coupon.code.trim().toUpperCase().slice(0, 40) || 'SAVE50';
  return {
    id,
    code,
    discountAmount: Math.min(100000, Math.max(0, Number(coupon.discountAmount) || 0)),
    active: Boolean(coupon.active),
  };
}

export interface StoreListenersResult {
  unsubscribe: () => void;
}

export function subscribeToStoreData(callbacks: {
  onServices: (services: ServiceItem[], emptyInDb: boolean) => void;
  onPosters: (posters: PosterItem[], emptyInDb: boolean) => void;
  onSpotlights: (spotlights: SpotlightItem[], emptyInDb: boolean) => void;
  onCategories: (categories: CategoryTileItem[], emptyInDb: boolean) => void;
  onCoupons: (coupons: CouponItem[], emptyInDb: boolean) => void;
  onSettings: (settings: StoreSettings | null) => void;
  onError: (err: Error) => void;
}): StoreListenersResult {
  const unsubServices = onSnapshot(
    collection(db, 'services'),
    (snapshot) => {
      const list: ServiceItem[] = snapshot.docs.map((d) => ({
        ...(d.data() as ServiceItem),
        id: d.id,
      }));
      callbacks.onServices(list, snapshot.empty);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'services');
      } catch (e) {
        callbacks.onError(e instanceof Error ? e : new Error(String(e)));
      }
    },
  );

  const unsubPosters = onSnapshot(
    collection(db, 'posters'),
    (snapshot) => {
      const list: PosterItem[] = snapshot.docs.map((d) => ({
        ...(d.data() as PosterItem),
        id: d.id,
      }));
      callbacks.onPosters(list, snapshot.empty);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'posters');
      } catch (e) {
        callbacks.onError(e instanceof Error ? e : new Error(String(e)));
      }
    },
  );

  const unsubSpotlights = onSnapshot(
    collection(db, 'spotlights'),
    (snapshot) => {
      const list: SpotlightItem[] = snapshot.docs.map((d) => ({
        ...(d.data() as SpotlightItem),
        id: d.id,
      }));
      callbacks.onSpotlights(list, snapshot.empty);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'spotlights');
      } catch (e) {
        callbacks.onError(e instanceof Error ? e : new Error(String(e)));
      }
    },
  );

  const unsubCategories = onSnapshot(
    collection(db, 'categories'),
    (snapshot) => {
      const list: CategoryTileItem[] = snapshot.docs
        .map((d) => ({
          ...(d.data() as CategoryTileItem),
          id: d.id,
        }))
        .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
      callbacks.onCategories(list, snapshot.empty);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'categories');
      } catch (e) {
        callbacks.onError(e instanceof Error ? e : new Error(String(e)));
      }
    },
  );

  const unsubCoupons = onSnapshot(
    collection(db, 'coupons'),
    (snapshot) => {
      const list: CouponItem[] = snapshot.docs.map((d) => ({
        ...(d.data() as CouponItem),
        id: d.id,
      }));
      callbacks.onCoupons(list, snapshot.empty);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'coupons');
      } catch (e) {
        callbacks.onError(e instanceof Error ? e : new Error(String(e)));
      }
    },
  );

  const unsubSettings = onSnapshot(
    doc(db, 'settings', 'store'),
    (snapshot) => {
      if (snapshot.exists()) {
        callbacks.onSettings(snapshot.data() as StoreSettings);
      } else {
        callbacks.onSettings(null);
      }
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, 'settings/store');
      } catch (e) {
        callbacks.onError(e instanceof Error ? e : new Error(String(e)));
      }
    },
  );

  return {
    unsubscribe: () => {
      unsubServices();
      unsubPosters();
      unsubSpotlights();
      unsubCategories();
      unsubCoupons();
      unsubSettings();
    },
  };
}

export async function upsertServiceInDb(service: ServiceItem, isNew: boolean): Promise<void> {
  const payload = buildServicePayload(service);
  const ref = doc(db, 'services', payload.id);
  const path = `services/${payload.id}`;
  try {
    if (isNew) {
      await setDoc(ref, {
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      const snap = await getDoc(ref);
      if (!snap.exists()) {
        await setDoc(ref, {
          ...payload,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } else {
        const { id: _ignoreId, ...updatable } = payload;
        await updateDoc(ref, {
          ...updatable,
          updatedAt: serverTimestamp(),
        });
      }
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function deleteServiceInDb(serviceId: string): Promise<void> {
  const path = `services/${serviceId}`;
  try {
    await deleteDoc(doc(db, 'services', serviceId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function upsertPosterInDb(poster: PosterItem, isNew: boolean): Promise<void> {
  const payload = buildPosterPayload(poster);
  const ref = doc(db, 'posters', payload.id);
  const path = `posters/${payload.id}`;
  try {
    if (isNew) {
      await setDoc(ref, {
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      const snap = await getDoc(ref);
      if (!snap.exists()) {
        await setDoc(ref, {
          ...payload,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } else {
        const { id: _ignoreId, ...updatable } = payload;
        await updateDoc(ref, {
          ...updatable,
          updatedAt: serverTimestamp(),
        });
      }
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function deletePosterInDb(posterId: string): Promise<void> {
  const path = `posters/${posterId}`;
  try {
    await deleteDoc(doc(db, 'posters', posterId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function upsertSpotlightInDb(spotlight: SpotlightItem, isNew: boolean): Promise<void> {
  const payload = buildSpotlightPayload(spotlight);
  const ref = doc(db, 'spotlights', payload.id);
  const path = `spotlights/${payload.id}`;
  try {
    if (isNew) {
      await setDoc(ref, {
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      const snap = await getDoc(ref);
      if (!snap.exists()) {
        await setDoc(ref, {
          ...payload,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } else {
        const { id: _ignoreId, ...updatable } = payload;
        await updateDoc(ref, {
          ...updatable,
          updatedAt: serverTimestamp(),
        });
      }
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function deleteSpotlightInDb(spotlightId: string): Promise<void> {
  const path = `spotlights/${spotlightId}`;
  try {
    await deleteDoc(doc(db, 'spotlights', spotlightId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function upsertCategoryTileInDb(
  category: CategoryTileItem,
  isNew: boolean,
): Promise<void> {
  const payload = buildCategoryTilePayload(category);
  const ref = doc(db, 'categories', payload.id);
  const path = `categories/${payload.id}`;
  try {
    if (isNew) {
      await setDoc(ref, {
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      const snap = await getDoc(ref);
      if (!snap.exists()) {
        await setDoc(ref, {
          ...payload,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } else {
        const { id: _ignoreId, ...updatable } = payload;
        await updateDoc(ref, {
          ...updatable,
          updatedAt: serverTimestamp(),
        });
      }
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function deleteCategoryTileInDb(categoryId: string): Promise<void> {
  const path = `categories/${categoryId}`;
  try {
    await deleteDoc(doc(db, 'categories', categoryId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function upsertCouponInDb(coupon: CouponItem, isNew: boolean): Promise<void> {
  const payload = buildCouponPayload(coupon);
  const ref = doc(db, 'coupons', payload.id);
  const path = `coupons/${payload.id}`;
  try {
    if (isNew) {
      await setDoc(ref, {
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      const snap = await getDoc(ref);
      if (!snap.exists()) {
        await setDoc(ref, {
          ...payload,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } else {
        const { id: _ignoreId, ...updatable } = payload;
        await updateDoc(ref, {
          ...updatable,
          updatedAt: serverTimestamp(),
        });
      }
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function deleteCouponInDb(couponId: string): Promise<void> {
  const path = `coupons/${couponId}`;
  try {
    await deleteDoc(doc(db, 'coupons', couponId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveSettingsInDb(settings: StoreSettings): Promise<void> {
  const payload = buildSettingsPayload(settings);
  const path = 'settings/store';
  try {
    await setDoc(doc(db, 'settings', 'store'), {
      ...payload,
      seededDefaults: true,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function markStoreSeededInDb(): Promise<void> {
  const settingsRef = doc(db, 'settings', 'store');
  try {
    const snap = await getDoc(settingsRef);
    if (snap.exists() && snap.data()?.seededDefaults !== true) {
      await updateDoc(settingsRef, {
        seededDefaults: true,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, 'settings/store');
  }
}

export async function seedInitialStoreToDb(
  data: StoreData,
  options?: { force?: boolean; skipId?: string },
): Promise<void> {
  const path = 'services/batch-seed';
  try {
    const settingsRef = doc(db, 'settings', 'store');
    const settingsSnap = await getDoc(settingsRef);

    // Never re-seed default items if store settings already exist in Firestore,
    // so admin deletions and edits remain permanent across reloads and devices.
    if (settingsSnap.exists() && !options?.force) {
      if (settingsSnap.data()?.seededDefaults !== true) {
        await updateDoc(settingsRef, {
          seededDefaults: true,
          updatedAt: serverTimestamp(),
        });
      }
      return;
    }

    const skipId = options?.skipId;
    const batch = writeBatch(db);
    let hasWrites = false;

    for (const svc of data.services) {
      const payload = buildServicePayload(svc);
      if (skipId && payload.id === skipId) continue;
      const ref = doc(db, 'services', payload.id);
      const snap = await getDoc(ref);
      if (!snap.exists()) {
        batch.set(ref, {
          ...payload,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        hasWrites = true;
      }
    }

    for (const poster of data.posters) {
      const payload = buildPosterPayload(poster);
      if (skipId && payload.id === skipId) continue;
      const ref = doc(db, 'posters', payload.id);
      const snap = await getDoc(ref);
      if (!snap.exists()) {
        batch.set(ref, {
          ...payload,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        hasWrites = true;
      }
    }

    for (const spotlight of data.spotlights) {
      const payload = buildSpotlightPayload(spotlight);
      if (skipId && payload.id === skipId) continue;
      const ref = doc(db, 'spotlights', payload.id);
      const snap = await getDoc(ref);
      if (!snap.exists()) {
        batch.set(ref, {
          ...payload,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        hasWrites = true;
      }
    }

    for (const cat of data.categories) {
      const payload = buildCategoryTilePayload(cat);
      if (skipId && payload.id === skipId) continue;
      const ref = doc(db, 'categories', payload.id);
      const snap = await getDoc(ref);
      if (!snap.exists()) {
        batch.set(ref, {
          ...payload,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        hasWrites = true;
      }
    }

    for (const coupon of data.coupons) {
      const payload = buildCouponPayload(coupon);
      if (skipId && payload.id === skipId) continue;
      const ref = doc(db, 'coupons', payload.id);
      const snap = await getDoc(ref);
      if (!snap.exists()) {
        batch.set(ref, {
          ...payload,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        hasWrites = true;
      }
    }

    if (!settingsSnap.exists()) {
      const settingsPayload = buildSettingsPayload(data.settings);
      batch.set(settingsRef, {
        ...settingsPayload,
        seededDefaults: true,
        updatedAt: serverTimestamp(),
      });
      hasWrites = true;
    } else if (settingsSnap.data()?.seededDefaults !== true) {
      batch.update(settingsRef, {
        seededDefaults: true,
        updatedAt: serverTimestamp(),
      });
      hasWrites = true;
    }

    if (hasWrites) {
      await batch.commit();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function validateUtrFormat(rawUtr: string): { valid: boolean; cleaned: string; reason?: string } {
  const cleaned = rawUtr.replace(/\D/g, '');
  if (cleaned.length !== 12) {
    return {
      valid: false,
      cleaned,
      reason: 'Please enter the exact 12-digit UPI Ref / UTR number from your payment receipt.',
    };
  }
  if (/^(\d)\1{11}$/.test(cleaned)) {
    return {
      valid: false,
      cleaned,
      reason: 'That does not look like a valid bank UTR reference number.',
    };
  }
  if (cleaned === '123456789012' || cleaned === '012345678901' || cleaned === '987654321098') {
    return {
      valid: false,
      cleaned,
      reason: 'Please enter the actual 12-digit UTR number from your UPI transaction.',
    };
  }
  return { valid: true, cleaned };
}

export async function verifyAndClaimUpiInDb(params: {
  utr: string;
  orderId: string;
  amount: number;
}): Promise<{ ok: boolean; error?: string }> {
  const check = validateUtrFormat(params.utr);
  if (!check.valid) {
    return { ok: false, error: check.reason || 'Invalid 12-digit UTR number.' };
  }

  const utr = check.cleaned;
  const claimRef = doc(db, 'upi_claims', utr);

  try {
    const existingSnap = await getDoc(claimRef);
    if (existingSnap.exists()) {
      return {
        ok: false,
        error: 'This 12-digit UPI Ref / UTR number has already been used for another order.',
      };
    }

    await setDoc(claimRef, {
      utr,
      orderId: params.orderId.slice(0, 80),
      amount: Math.min(1000000, Math.max(0, Number(params.amount) || 0)),
      createdAt: serverTimestamp(),
    });

    return { ok: true };
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    if (msg.includes('PERMISSION_DENIED') || msg.includes('Missing or insufficient permissions')) {
      return {
        ok: false,
        error: 'This UTR number is already registered or could not be verified.',
      };
    }
    return {
      ok: false,
      error: 'Unable to verify payment right now. Please check your connection and try again.',
    };
  }
}
