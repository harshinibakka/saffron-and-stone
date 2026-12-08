import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express, { type NextFunction, type Request, type Response } from 'express';

type DishCategory = 'Bowls' | 'Sandwiches' | 'Sides' | 'Mains' | 'Sweets';
type OrderStatus = 'Preparing' | 'Out for delivery' | 'Delivered' | 'Cancelled';

interface DishRecord {
  id: string;
  name: string;
  category: DishCategory;
  price: number;
  description: string;
  image: string;
  tag: string;
  rating: string;
  reviewCount: string;
  available: boolean;
}

interface OrderItemRecord {
  id: string;
  name: string;
  price: number;
  quantity: number;
}

interface OrderRecord {
  orderNumber: string;
  customerName: string;
  customerEmail?: string;
  customerPhone?: string;
  addressSummary: string;
  items: OrderItemRecord[];
  subtotal: number;
  tax: number;
  delivery: number;
  total: number;
  notes?: string;
  status: OrderStatus;
  placedAt: string;
}

interface AdminAuthRecord {
  salt: string;
  hash: string;
  claimedAt: string;
}

interface StoreData {
  adminAuth: AdminAuthRecord | null;
  menu: DishRecord[];
  orders: OrderRecord[];
}

const VALID_CATEGORIES: DishCategory[] = [
  'Bowls',
  'Sandwiches',
  'Sides',
  'Mains',
  'Sweets',
];

const VALID_STATUSES: OrderStatus[] = [
  'Preparing',
  'Out for delivery',
  'Delivered',
  'Cancelled',
];

const INITIAL_MENU: DishRecord[] = [
  {
    id: 'garden-bowl',
    name: 'The Garden Bowl',
    category: 'Bowls',
    price: 14,
    description: 'Herby grains, roasted greens, avocado & lemon tahini.',
    image: '/src/assets/images/dish_garden_bowl_1796712898910.jpg',
    tag: 'Bestseller',
    rating: '4.9',
    reviewCount: '120+',
    available: true,
  },
  {
    id: 'crisp-chicken',
    name: 'Crispy Chicken Sando',
    category: 'Sandwiches',
    price: 16,
    description: 'Buttermilk chicken, crunchy slaw & house pickles.',
    image: '/src/assets/images/dish_chicken_sando_1796712898746.jpg',
    tag: 'House Favorite',
    rating: '4.8',
    reviewCount: '120+',
    available: true,
  },
  {
    id: 'truffle-fries',
    name: 'Rosemary Truffle Fries',
    category: 'Sides',
    price: 8,
    description: 'Golden shoestring fries, parmesan & fresh rosemary.',
    image: '/src/assets/images/dish_truffle_fries_1796712898861.jpg',
    tag: 'Great for Sharing',
    rating: '4.7',
    reviewCount: '120+',
    available: true,
  },
  {
    id: 'tomato-pasta',
    name: 'Sunday Tomato Pasta',
    category: 'Mains',
    price: 18,
    description: 'Slow-roasted tomatoes, basil & a little parmesan.',
    image: '/src/assets/images/dish_tomato_pasta_1796712899210.jpg',
    tag: 'Slow & Lovely',
    rating: '4.9',
    reviewCount: '120+',
    available: true,
  },
  {
    id: 'miso-salmon',
    name: 'Maple Miso Salmon',
    category: 'Mains',
    price: 22,
    description: 'Sweet miso glaze, sesame rice & seasonal vegetables.',
    image: '/src/assets/images/dish_miso_salmon_1796712900525.jpg',
    tag: "Chef's Pick",
    rating: '4.8',
    reviewCount: '120+',
    available: true,
  },
  {
    id: 'lemon-cake',
    name: 'Olive Oil Lemon Cake',
    category: 'Sweets',
    price: 9,
    description: 'Tender citrus cake, whipped mascarpone & berries.',
    image: '/src/assets/images/dish_lemon_cake_1796712900457.jpg',
    tag: 'Sweet Finish',
    rating: '4.9',
    reviewCount: '120+',
    available: true,
  },
];

const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_PATH = path.resolve(DATA_DIR, 'store.json');
const SESSION_SECRET =
  process.env.ADMIN_SESSION_SECRET?.trim() || crypto.randomBytes(32).toString('hex');
const TOKEN_TTL_MS = 1000 * 60 * 60 * 12;

function readStore(): StoreData {
  try {
    if (!fs.existsSync(STORE_PATH)) {
      const initial: StoreData = {
        adminAuth: null,
        menu: INITIAL_MENU,
        orders: [],
      };
      writeStore(initial);
      return initial;
    }
    const raw = fs.readFileSync(STORE_PATH, 'utf8');
    const parsed = JSON.parse(raw) as Partial<StoreData>;
    return {
      adminAuth: parsed.adminAuth ?? null,
      menu: Array.isArray(parsed.menu) && parsed.menu.length > 0 ? parsed.menu : INITIAL_MENU,
      orders: Array.isArray(parsed.orders) ? parsed.orders : [],
    };
  } catch {
    return {
      adminAuth: null,
      menu: INITIAL_MENU,
      orders: [],
    };
  }
}

function writeStore(data: StoreData): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpPath = `${STORE_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), 'utf8');
  fs.renameSync(tmpPath, STORE_PATH);
}

function hashPasscode(passcode: string, salt: string): string {
  return crypto.scryptSync(passcode, salt, 64).toString('hex');
}

function safeEqualStrings(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function getEnvPasscode(): string {
  return (process.env.ADMIN_PASSCODE ?? '').trim();
}

function verifyPasscode(candidate: string, store: StoreData): boolean {
  const envPass = getEnvPasscode();
  if (envPass) {
    return safeEqualStrings(candidate, envPass);
  }
  if (!store.adminAuth) {
    return false;
  }
  const derivedHex = hashPasscode(candidate, store.adminAuth.salt);
  return safeEqualStrings(derivedHex, store.adminAuth.hash);
}

function issueAdminToken(): string {
  const payload = Buffer.from(
    JSON.stringify({
      role: 'admin',
      exp: Date.now() + TOKEN_TTL_MS,
      nonce: crypto.randomBytes(8).toString('hex'),
    }),
    'utf8',
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  return `${payload}.${sig}`;
}

function verifyAdminToken(token: string): boolean {
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [payload, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  if (!safeEqualStrings(sig, expectedSig)) return false;

  try {
    const decoded = JSON.parse(
      Buffer.from(payload, 'base64url').toString('utf8'),
    ) as { role?: string; exp?: number };
    return (
      decoded.role === 'admin' &&
      typeof decoded.exp === 'number' &&
      decoded.exp > Date.now()
    );
  } catch {
    return false;
  }
}

function requireAdminAuth(req: Request, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Admin authentication required.' });
    return;
  }
  const token = authHeader.slice('Bearer '.length).trim();
  if (!verifyAdminToken(token)) {
    res.status(401).json({ error: 'Invalid or expired admin session.' });
    return;
  }
  next();
}

function sanitizeImagePath(raw: unknown): string {
  if (typeof raw !== 'string') {
    return '/src/assets/images/dish_garden_bowl_1796712898910.jpg';
  }
  const trimmed = raw.trim();
  if (trimmed.startsWith('/src/assets/images/')) {
    return trimmed;
  }
  return '/src/assets/images/dish_garden_bowl_1796712898910.jpg';
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '256kb' }));

  // Public menu endpoint
  app.get('/api/menu', (_req: Request, res: Response) => {
    const store = readStore();
    res.json({ dishes: store.menu });
  });

  // Public order submission endpoint (records placed customer/guest orders)
  app.post('/api/orders', (req: Request, res: Response) => {
    const body = req.body as Record<string, unknown>;
    const orderNumber = typeof body.orderNumber === 'string' ? body.orderNumber.trim().slice(0, 32) : '';
    const customerName = typeof body.customerName === 'string' ? body.customerName.trim().slice(0, 120) : '';
    const addressSummary = typeof body.addressSummary === 'string' ? body.addressSummary.trim().slice(0, 240) : '';
    const rawItems = Array.isArray(body.items) ? body.items : [];

    if (!orderNumber || !customerName || !addressSummary || rawItems.length === 0) {
      res.status(400).json({ error: 'Invalid order payload.' });
      return;
    }

    const items: OrderItemRecord[] = rawItems
      .slice(0, 50)
      .map((entry) => {
        const item = entry as Record<string, unknown>;
        return {
          id: typeof item.id === 'string' ? item.id.slice(0, 64) : 'item',
          name: typeof item.name === 'string' ? item.name.slice(0, 120) : 'Dish',
          price: typeof item.price === 'number' && Number.isFinite(item.price) ? Math.max(0, item.price) : 0,
          quantity:
            typeof item.quantity === 'number' && Number.isInteger(item.quantity)
              ? Math.max(1, Math.min(99, item.quantity))
              : 1,
        };
      });

    const subtotal =
      typeof body.subtotal === 'number' && Number.isFinite(body.subtotal)
        ? Math.max(0, Math.round(body.subtotal * 100) / 100)
        : items.reduce((s, i) => s + i.price * i.quantity, 0);
    const tax =
      typeof body.tax === 'number' && Number.isFinite(body.tax)
        ? Math.max(0, Math.round(body.tax * 100) / 100)
        : Math.round(subtotal * 0.08 * 100) / 100;
    const delivery =
      typeof body.delivery === 'number' && Number.isFinite(body.delivery)
        ? Math.max(0, Math.round(body.delivery * 100) / 100)
        : 0;
    const total = Math.round((subtotal + tax + delivery) * 100) / 100;

    const newOrder: OrderRecord = {
      orderNumber,
      customerName,
      customerEmail:
        typeof body.customerEmail === 'string' ? body.customerEmail.trim().slice(0, 140) : undefined,
      customerPhone:
        typeof body.customerPhone === 'string' ? body.customerPhone.trim().slice(0, 40) : undefined,
      addressSummary,
      items,
      subtotal,
      tax,
      delivery,
      total,
      notes: typeof body.notes === 'string' && body.notes.trim() ? body.notes.trim().slice(0, 400) : undefined,
      status: 'Preparing',
      placedAt: new Date().toISOString(),
    };

    const store = readStore();
    store.orders = [newOrder, ...store.orders].slice(0, 500);
    writeStore(store);

    res.status(201).json({ order: newOrder });
  });

  // Admin auth status
  app.get('/api/admin/status', (_req: Request, res: Response) => {
    const store = readStore();
    const envManaged = Boolean(getEnvPasscode());
    const configured = envManaged || Boolean(store.adminAuth);
    res.json({ configured, envManaged });
  });

  // One-time first-run admin setup (only allowed when ADMIN_PASSCODE is unset and not yet claimed)
  app.post('/api/admin/claim', (req: Request, res: Response) => {
    const store = readStore();
    if (getEnvPasscode() || store.adminAuth) {
      res.status(409).json({ error: 'Admin passcode is already configured.' });
      return;
    }

    const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode.trim() : '';
    if (passcode.length < 8) {
      res.status(400).json({ error: 'Passcode must be at least 8 characters.' });
      return;
    }

    const salt = crypto.randomBytes(16).toString('hex');
    const hash = hashPasscode(passcode, salt);
    store.adminAuth = {
      salt,
      hash,
      claimedAt: new Date().toISOString(),
    };
    writeStore(store);

    const token = issueAdminToken();
    res.status(201).json({ token });
  });

  // Admin login
  app.post('/api/admin/login', (req: Request, res: Response) => {
    const store = readStore();
    if (!getEnvPasscode() && !store.adminAuth) {
      res.status(400).json({ error: 'Admin passcode has not been set up yet.' });
      return;
    }

    const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode.trim() : '';
    if (!passcode || !verifyPasscode(passcode, store)) {
      res.status(401).json({ error: 'Invalid admin passcode.' });
      return;
    }

    const token = issueAdminToken();
    res.json({ token });
  });

  // Protected: list orders
  app.get('/api/admin/orders', requireAdminAuth, (_req: Request, res: Response) => {
    const store = readStore();
    res.json({ orders: store.orders });
  });

  // Protected: update order status
  app.patch('/api/admin/orders/:orderNumber', requireAdminAuth, (req: Request, res: Response) => {
    const orderNumber = String(req.params.orderNumber || '').trim();
    const status = req.body?.status as OrderStatus;
    if (!VALID_STATUSES.includes(status)) {
      res.status(400).json({ error: 'Invalid order status.' });
      return;
    }

    const store = readStore();
    const idx = store.orders.findIndex((o) => o.orderNumber === orderNumber);
    if (idx === -1) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }

    store.orders[idx] = { ...store.orders[idx], status };
    writeStore(store);
    res.json({ order: store.orders[idx] });
  });

  // Protected: add menu item
  app.post('/api/admin/menu', requireAdminAuth, (req: Request, res: Response) => {
    const body = req.body as Record<string, unknown>;
    const name = typeof body.name === 'string' ? body.name.trim().slice(0, 80) : '';
    const category = body.category as DishCategory;
    const price = Number(body.price);
    const description = typeof body.description === 'string' ? body.description.trim().slice(0, 220) : '';
    const tag = typeof body.tag === 'string' && body.tag.trim() ? body.tag.trim().slice(0, 40) : 'Seasonal';

    if (!name || !VALID_CATEGORIES.includes(category) || !Number.isFinite(price) || price <= 0 || !description) {
      res.status(400).json({ error: 'Please provide a valid name, category, positive price, and description.' });
      return;
    }

    const slug = name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 40);
    const id = `${slug || 'dish'}-${Date.now().toString(36).slice(-4)}`;

    const newDish: DishRecord = {
      id,
      name,
      category,
      price: Math.round(price * 100) / 100,
      description,
      image: sanitizeImagePath(body.image),
      tag,
      rating: '5.0',
      reviewCount: 'New',
      available: body.available !== false,
    };

    const store = readStore();
    store.menu = [...store.menu, newDish];
    writeStore(store);
    res.status(201).json({ dish: newDish });
  });

  // Protected: update menu item
  app.patch('/api/admin/menu/:id', requireAdminAuth, (req: Request, res: Response) => {
    const id = String(req.params.id || '').trim();
    const body = req.body as Record<string, unknown>;

    const store = readStore();
    const idx = store.menu.findIndex((d) => d.id === id);
    if (idx === -1) {
      res.status(404).json({ error: 'Dish not found.' });
      return;
    }

    const current = store.menu[idx];
    const nextPrice =
      body.price !== undefined ? Number(body.price) : current.price;
    if (!Number.isFinite(nextPrice) || nextPrice <= 0) {
      res.status(400).json({ error: 'Price must be greater than zero.' });
      return;
    }

    const nextCategory =
      typeof body.category === 'string' && VALID_CATEGORIES.includes(body.category as DishCategory)
        ? (body.category as DishCategory)
        : current.category;

    const updated: DishRecord = {
      ...current,
      name: typeof body.name === 'string' && body.name.trim() ? body.name.trim().slice(0, 80) : current.name,
      category: nextCategory,
      price: Math.round(nextPrice * 100) / 100,
      description:
        typeof body.description === 'string' && body.description.trim()
          ? body.description.trim().slice(0, 220)
          : current.description,
      tag: typeof body.tag === 'string' && body.tag.trim() ? body.tag.trim().slice(0, 40) : current.tag,
      available: typeof body.available === 'boolean' ? body.available : current.available,
    };

    store.menu[idx] = updated;
    writeStore(store);
    res.json({ dish: updated });
  });

  // Protected: remove menu item
  app.delete('/api/admin/menu/:id', requireAdminAuth, (req: Request, res: Response) => {
    const id = String(req.params.id || '').trim();
    const store = readStore();
    const next = store.menu.filter((d) => d.id !== id);
    if (next.length === store.menu.length) {
      res.status(404).json({ error: 'Dish not found.' });
      return;
    }
    store.menu = next;
    writeStore(store);
    res.json({ ok: true });
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`Saffron & Stone server listening on http://0.0.0.0:${port}`);
  });
}

void startServer();
