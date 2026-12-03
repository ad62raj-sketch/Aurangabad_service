import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const ADMIN_PIN = process.env.ADMIN_PIN || '2009';
const DATA_DIR = path.join(__dirname, 'data');
const STORE_FILE = path.join(DATA_DIR, 'store.json');
const BOOKINGS_FILE = path.join(DATA_DIR, 'bookings.json');

interface PriceListItem {
  id: string;
  name: string;
  price: number;
}

interface ServiceItem {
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

interface PosterItem {
  id: string;
  title: string;
  subtitle: string;
  ctaLabel: string;
  categoryFilter: string;
  image: string;
  active: boolean;
}

interface StoreSettings {
  whatsappNumber: string;
  defaultVisitingCharge: number;
  singleVisitFeePerOrder: boolean;
}

interface StoreData {
  services: ServiceItem[];
  posters: PosterItem[];
  settings: StoreSettings;
}

const INITIAL_STORE_DATA: StoreData = {
  settings: {
    whatsappNumber: '9661912470',
    defaultVisitingCharge: 99,
    singleVisitFeePerOrder: true,
  },
  posters: [
    {
      id: 'poster-monsoon-care',
      title: 'Aurangabad Home Care Special',
      subtitle: 'Flat ₹200 off on full home plumbing, wiring & deep cleaning packages booked today.',
      ctaLabel: 'Explore Offers',
      categoryFilter: 'All',
      image: '/src/assets/images/poster_home_offer_1795698576892.jpg',
      active: true,
    },
  ],
  services: [
    {
      id: 'svc-plumbing-tap-leak',
      name: 'Tap, Mixer & Leakage Repair',
      category: 'Plumbing',
      description: 'Quick fix for dripping taps, bathroom wall mixers, angle valves, and wash basin waste pipes.',
      image: '/src/assets/images/service_plumbing_1795698575213.jpg',
      originalPrice: 499,
      discountPrice: 299,
      visitingCharge: 99,
      duration: '45 mins',
      priceList: [
        { id: 'pl-1', name: 'Tap / Bib Cock Replacement', price: 149 },
        { id: 'pl-2', name: 'Wall Mixer Servicing & Spindle Fix', price: 299 },
        { id: 'pl-3', name: 'Wash Basin Waste Pipe & Bottle Trap', price: 249 },
        { id: 'pl-4', name: 'Angle Valve / Jet Spray Installation', price: 179 },
      ],
    },
    {
      id: 'svc-plumbing-tank-motor',
      name: 'Overhead Tank & Motor Plumbing',
      category: 'Plumbing',
      description: 'Complete checkup of water motor pipeline, ball valve installation, and concealed leakage detection.',
      image: '/src/assets/images/service_plumbing_1795698575213.jpg',
      originalPrice: 899,
      discountPrice: 549,
      visitingCharge: 99,
      duration: '90 mins',
      priceList: [
        { id: 'pl-5', name: 'Automatic Tank Float Valve Setup', price: 349 },
        { id: 'pl-6', name: 'Submersible / Booster Pump Connection', price: 549 },
        { id: 'pl-7', name: 'Drainage Blockage Clearing (Kitchen/Bath)', price: 399 },
        { id: 'pl-8', name: 'Toilet Flush Tank Mechanism Repair', price: 329 },
      ],
    },
    {
      id: 'svc-electric-switch-mcb',
      name: 'Switchboard, Fan & MCB Repair',
      category: 'Electric',
      description: 'Safe repair and installation of modular switchboards, ceiling fans, regulators, and MCB trip issues.',
      image: '/src/assets/images/service_electrical_1795698575869.jpg',
      originalPrice: 449,
      discountPrice: 249,
      visitingCharge: 99,
      duration: '45 mins',
      priceList: [
        { id: 'el-1', name: 'Modular Switch / Socket Replacement', price: 129 },
        { id: 'el-2', name: 'Ceiling Fan Installation / Capacitor Change', price: 249 },
        { id: 'el-3', name: 'MCB / Fuse Box Fault Diagnosis', price: 299 },
        { id: 'el-4', name: 'LED Tubelight / Chandelier Mounting', price: 199 },
      ],
    },
    {
      id: 'svc-electric-inverter-ac',
      name: 'Inverter Wiring & Appliance Point',
      category: 'Electric',
      description: 'Dedicated heavy-load 16A power points for AC/geyser and complete home inverter backup wiring.',
      image: '/src/assets/images/service_electrical_1795698575869.jpg',
      originalPrice: 999,
      discountPrice: 649,
      visitingCharge: 99,
      duration: '2 hrs',
      priceList: [
        { id: 'el-5', name: 'Single Battery Inverter Setup & Check', price: 499 },
        { id: 'el-6', name: '16A Heavy Power Socket (AC / Geyser)', price: 349 },
        { id: 'el-7', name: 'Full Room Concealed Re-wiring (Per Point)', price: 299 },
        { id: 'el-8', name: 'Earthing Check & Voltage Stabilizer Setup', price: 399 },
      ],
    },
    {
      id: 'svc-cleaning-kitchen-bath',
      name: 'Deep Kitchen & Bathroom Sanitization',
      category: 'Cleaning',
      description: 'Intensive grease removal, chimney exterior scrubbing, tile descaling, and bathroom disinfection.',
      image: '/src/assets/images/service_cleaning_1795698576859.jpg',
      originalPrice: 1499,
      discountPrice: 999,
      visitingCharge: 0,
      duration: '3 hrs',
      priceList: [
        { id: 'cl-1', name: '1 Bathroom Hard-Water Descaling', price: 449 },
        { id: 'cl-2', name: 'Kitchen Platform, Sink & Exhaust Degreasing', price: 699 },
        { id: 'cl-3', name: 'Kitchen Chimney Filter Deep Wash', price: 499 },
        { id: 'cl-4', name: 'Combo: Kitchen + 2 Bathrooms Deep Clean', price: 1399 },
      ],
    },
    {
      id: 'svc-cleaning-full-home',
      name: 'Complete 2BHK / 3BHK Home Deep Clean',
      category: 'Cleaning',
      description: 'Floor machine scrubbing, window track vacuuming, wardrobe wiping, and sofa dry-vacuuming.',
      image: '/src/assets/images/service_cleaning_1795698576859.jpg',
      originalPrice: 3499,
      discountPrice: 2299,
      visitingCharge: 0,
      duration: '5 hrs',
      priceList: [
        { id: 'cl-5', name: '1 BHK Unfurnished Deep Cleaning', price: 1599 },
        { id: 'cl-6', name: '2 BHK Furnished Deep Cleaning', price: 2299 },
        { id: 'cl-7', name: '3 BHK Furnished Deep Cleaning', price: 2999 },
        { id: 'cl-8', name: '5-Seater Sofa Shampoo & Vacuum', price: 699 },
      ],
    },
  ],
};

function ensureStoreFile(): StoreData {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(STORE_FILE)) {
    fs.writeFileSync(STORE_FILE, JSON.stringify(INITIAL_STORE_DATA, null, 2), 'utf-8');
    return INITIAL_STORE_DATA;
  }
  try {
    const raw = fs.readFileSync(STORE_FILE, 'utf-8');
    const parsed = JSON.parse(raw) as StoreData;
    if (!parsed || !Array.isArray(parsed.services) || !Array.isArray(parsed.posters) || !parsed.settings) {
      throw new Error('Invalid store format');
    }
    return parsed;
  } catch {
    fs.writeFileSync(STORE_FILE, JSON.stringify(INITIAL_STORE_DATA, null, 2), 'utf-8');
    return INITIAL_STORE_DATA;
  }
}

function saveStoreFile(data: StoreData): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(STORE_FILE, JSON.stringify(data, null, 2), 'utf-8');
}

interface StoredBookingRecord {
  orderId: string;
  customer: {
    name: string;
    phone: string;
    address: string;
    preferredDate: string;
    preferredTime: string;
    notes: string;
  };
  payment: {
    method: 'cash' | 'upi';
    status: 'cash_on_service' | 'verification_in_progress' | 'verified';
    amount: number;
    orderId: string;
    utr?: string;
    upiApp?: string;
    verifiedAt?: string;
  };
  itemsSummary: string[];
  totalAmount: number;
  createdAt: string;
}

function readBookingsFile(): StoredBookingRecord[] {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(BOOKINGS_FILE)) {
    return [];
  }
  try {
    const raw = fs.readFileSync(BOOKINGS_FILE, 'utf-8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as StoredBookingRecord[]) : [];
  } catch {
    return [];
  }
}

function appendBookingRecord(record: StoredBookingRecord): void {
  const existing = readBookingsFile();
  const next = [record, ...existing].slice(0, 200);
  fs.writeFileSync(BOOKINGS_FILE, JSON.stringify(next, null, 2), 'utf-8');
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '15mb' }));

  app.get('/api/store', (_req, res) => {
    const data = ensureStoreFile();
    res.json(data);
  });

  app.post('/api/admin/verify', (req, res) => {
    const pin = typeof req.body?.pin === 'string' ? req.body.pin.trim() : '';
    if (pin !== ADMIN_PIN) {
      res.status(401).json({ ok: false, error: 'Incorrect PIN' });
      return;
    }
    res.json({ ok: true });
  });

  app.put('/api/admin/store', (req, res) => {
    const pinHeader = req.headers['x-admin-pin'];
    const pin = typeof pinHeader === 'string' ? pinHeader.trim() : '';
    if (pin !== ADMIN_PIN) {
      res.status(401).json({ error: 'Unauthorized: invalid admin PIN' });
      return;
    }

    const body = req.body as Partial<StoreData>;
    if (!body || !Array.isArray(body.services) || !Array.isArray(body.posters) || !body.settings) {
      res.status(400).json({ error: 'Invalid store payload' });
      return;
    }

    const sanitized: StoreData = {
      services: body.services,
      posters: body.posters,
      settings: {
        whatsappNumber: String(body.settings.whatsappNumber || '9661912470').replace(/\D/g, '').slice(-10) || '9661912470',
        defaultVisitingCharge: Math.max(0, Number(body.settings.defaultVisitingCharge) || 0),
        singleVisitFeePerOrder: Boolean(body.settings.singleVisitFeePerOrder),
      },
    };

    saveStoreFile(sanitized);
    res.json(sanitized);
  });

  app.post('/api/payments/verify-upi', (req, res) => {
    const body = req.body ?? {};
    const rawUtr = typeof body.utr === 'string' ? body.utr.replace(/\D/g, '') : '';
    const orderId =
      typeof body.orderId === 'string' && body.orderId.trim()
        ? body.orderId.trim().slice(0, 80)
        : `AS-${Date.now()}`;
    const amount = Math.max(0, Math.min(1000000, Number(body.amount) || 0));
    const upiApp = typeof body.upiApp === 'string' ? body.upiApp.trim().slice(0, 40) : 'UPI App';

    if (rawUtr.length !== 12) {
      res.status(400).json({
        verified: false,
        error: 'Please enter a valid 12-digit UPI Ref / UTR number.',
      });
      return;
    }

    if (
      /^(\d)\1{11}$/.test(rawUtr) ||
      rawUtr === '123456789012' ||
      rawUtr === '012345678901' ||
      rawUtr === '987654321098'
    ) {
      res.status(400).json({
        verified: false,
        error: 'Please enter the genuine 12-digit UTR number from your UPI transaction.',
      });
      return;
    }

    const bookings = readBookingsFile();
    const duplicate = bookings.find(
      (b) => b.payment?.method === 'upi' && b.payment?.utr === rawUtr && b.orderId !== orderId,
    );
    if (duplicate) {
      res.status(409).json({
        verified: false,
        error: 'This 12-digit UTR number is already verified against an existing order.',
      });
      return;
    }

    const customerRaw = body.customer ?? {};
    const customer = {
      name: String(customerRaw.name || '').trim().slice(0, 120),
      phone: String(customerRaw.phone || '').trim().slice(0, 30),
      address: String(customerRaw.address || '').trim().slice(0, 400),
      preferredDate: String(customerRaw.preferredDate || '').trim().slice(0, 30),
      preferredTime: String(customerRaw.preferredTime || '').trim().slice(0, 30),
      notes: String(customerRaw.notes || '').trim().slice(0, 300),
    };

    const itemsSummary = Array.isArray(body.itemsSummary)
      ? body.itemsSummary.slice(0, 40).map((item: unknown) => String(item).slice(0, 160))
      : [];

    const verifiedAt = new Date().toISOString();
    appendBookingRecord({
      orderId,
      customer,
      payment: {
        method: 'upi',
        status: 'verification_in_progress',
        amount,
        orderId,
        utr: rawUtr,
        upiApp,
        verifiedAt,
      },
      itemsSummary,
      totalAmount: amount,
      createdAt: verifiedAt,
    });

    res.json({
      verified: true,
      orderId,
      utr: rawUtr,
      verifiedAt,
    });
  });

  app.post('/api/bookings/cash', (req, res) => {
    const body = req.body ?? {};
    const orderId =
      typeof body.orderId === 'string' && body.orderId.trim()
        ? body.orderId.trim().slice(0, 80)
        : `AS-${Date.now()}`;
    const amount = Math.max(0, Math.min(1000000, Number(body.amount) || 0));
    const customerRaw = body.customer ?? {};
    const customer = {
      name: String(customerRaw.name || '').trim().slice(0, 120),
      phone: String(customerRaw.phone || '').trim().slice(0, 30),
      address: String(customerRaw.address || '').trim().slice(0, 400),
      preferredDate: String(customerRaw.preferredDate || '').trim().slice(0, 30),
      preferredTime: String(customerRaw.preferredTime || '').trim().slice(0, 30),
      notes: String(customerRaw.notes || '').trim().slice(0, 300),
    };
    const itemsSummary = Array.isArray(body.itemsSummary)
      ? body.itemsSummary.slice(0, 40).map((item: unknown) => String(item).slice(0, 160))
      : [];

    const createdAt = new Date().toISOString();
    appendBookingRecord({
      orderId,
      customer,
      payment: {
        method: 'cash',
        status: 'cash_on_service',
        amount,
        orderId,
      },
      itemsSummary,
      totalAmount: amount,
      createdAt,
    });

    res.json({ ok: true, orderId });
  });

  app.get('/api/admin/bookings', (req, res) => {
    const pinHeader = req.headers['x-admin-pin'];
    const pin = typeof pinHeader === 'string' ? pinHeader.trim() : '';
    if (pin !== ADMIN_PIN) {
      res.status(401).json({ error: 'Unauthorized: invalid admin PIN' });
      return;
    }
    res.json({ bookings: readBookingsFile() });
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Aurangabad Service server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
