import { getSimulatedTime } from './time';
import { pushSystemNotification } from './notifications';

export const FOODORA_CHECKOUT_SESSION_KEY = 'foodoraCheckoutSession';
export const FOODORA_CART_KEY = 'foodora_cart_v1';
export const FOODORA_ORDERS_KEY = 'foodora_orders_v1';
export const FOODORA_FRIDGE_KEY = 'foodora_fridge_inventory_v1';
export const FOODORA_MEDS_KEY = 'foodora_medicine_inventory_v1';
export const FOODORA_STATE_EVENT = 'foodora_state_changed';
export const FOODORA_ACCOUNT_NAME = 'Foodora';
export const FOODORA_BANK_NAME = 'MoniPay MFB';

export type FoodCategory =
  | 'Rice & Beans'
  | 'Yam & Plantain'
  | 'Soups'
  | 'Swallows'
  | 'Pasta & Noodles'
  | 'Street & Grill'
  | 'Breakfast & Snacks';

export interface FoodoraFoodItem {
  id: string;
  name: string;
  priceNGN: number;
  energy: number;
  category: FoodCategory;
  image: string;
  description: string;
}

export type DrugKind = 'malaria' | 'antibiotic';

export interface FoodoraDrugItem {
  id: string;
  name: string;
  brand: string;
  kind: DrugKind;
  priceNGN: number;
  cureDurationMs: number;
  cureLabel: string;
  dosageNote: string;
  tierLabel: string;
  colorClass: string;
}

export interface FoodoraCartItem {
  kind: 'food' | 'drug';
  id: string;
  name: string;
  priceNGN: number;
  quantity: number;
  energy?: number;
  image?: string;
  drugKind?: DrugKind;
  cureDurationMs?: number;
  cureLabel?: string;
}

export interface FoodoraCheckoutSession {
  orderId: string;
  accountNumber: string;
  accountName: string;
  bankName: string;
  totalNGN: number;
  items: FoodoraCartItem[];
  createdAtMs: number;
  status: 'awaiting_payment' | 'paid';
  paidTxId?: string;
  paidAtMs?: number;
}

export interface FoodoraFridgeItem {
  id: string;
  name: string;
  priceNGN: number;
  energy: number;
  category: FoodCategory;
  image: string;
  quantity: number;
  addedAtMs: number;
}

export interface FoodoraMedicineItem {
  id: string;
  name: string;
  brand: string;
  kind: DrugKind;
  priceNGN: number;
  cureDurationMs: number;
  cureLabel: string;
  quantity: number;
  addedAtMs: number;
}

export interface FoodoraOrderRecord {
  orderId: string;
  accountNumber: string;
  totalNGN: number;
  items: FoodoraCartItem[];
  paidAtMs: number;
  txId: string;
}

function f(
  num: number,
  name: string,
  priceNGN: number,
  energy: number,
  category: FoodCategory,
  description: string
): FoodoraFoodItem {
  const pad = String(num).padStart(2, '0');
  return {
    id: `food_${pad}`,
    name,
    priceNGN,
    energy,
    category,
    image: `/assets/foodora/food_${pad}.jpg`,
    description,
  };
}

export const FOODORA_FOODS: FoodoraFoodItem[] = [
  f(1, 'Jollof Rice with Chicken', 6200, 35, 'Rice & Beans', 'Smoky party jollof served with spiced grilled chicken.'),
  f(2, 'Fried Rice with Chicken', 5500, 34, 'Rice & Beans', 'Savory vegetable fried rice paired with crispy chicken.'),
  f(3, 'White Rice and Beef Stew', 4500, 32, 'Rice & Beans', 'Steamed white rice topped with rich tomato beef stew.'),
  f(4, 'Coconut Rice', 4000, 30, 'Rice & Beans', 'Fragrant rice simmered in coconut milk and herbs.'),
  f(5, 'Ofada Rice and Ayamase', 5500, 37, 'Rice & Beans', 'Local unpolished rice with spicy green pepper sauce.'),
  f(6, 'Ewa Agoyin', 2500, 28, 'Rice & Beans', 'Soft mashed beans with dark smoky pepper sauce.'),
  f(7, 'Beans Porridge', 2500, 31, 'Rice & Beans', 'Slow-cooked honey beans simmered in palm oil.'),
  f(8, 'Beans and Plantain', 3000, 35, 'Rice & Beans', 'Hearty beans porridge served with sweet fried plantain.'),
  f(9, 'Yam Porridge', 3000, 32, 'Yam & Plantain', 'Asaro yam chunks cooked in rich tomato palm oil sauce.'),
  f(10, 'Boiled Yam and Egg Sauce', 3500, 29, 'Yam & Plantain', 'Tender boiled yam paired with peppered scrambled eggs.'),
  f(11, 'Fried Yam and Pepper Sauce', 2500, 27, 'Yam & Plantain', 'Golden crispy yam chips with spicy ata dindin dip.'),
  f(12, 'Fried Plantain', 1500, 18, 'Yam & Plantain', 'Sweet caramelized ripe plantain slices (dodo).'),
  f(13, 'Boiled Plantain and Vegetable Sauce', 3000, 25, 'Yam & Plantain', 'Boiled plantain with sautéed leafy green sauce.'),
  f(14, 'Moi Moi', 500, 15, 'Breakfast & Snacks', 'Steamed spiced bean pudding, rich in protein.'),
  f(15, 'Akara', 500, 13, 'Breakfast & Snacks', 'Crispy golden deep-fried black-eyed pea fritters.'),
  f(16, 'Puff Puff (4 pieces)', 400, 12, 'Breakfast & Snacks', 'Soft warm Nigerian sweet dough balls.'),
  f(17, 'Beef Suya', 3000, 24, 'Street & Grill', 'Char-grilled beef skewers dusted in fiery yaji spice.'),
  f(18, 'Chicken Suya', 3500, 26, 'Street & Grill', 'Juicy flame-grilled chicken marinated in suya spice.'),
  f(19, 'Asun', 4000, 25, 'Street & Grill', 'Smoky diced roasted goat meat tossed in habanero.'),
  f(20, 'Goat Meat Pepper Soup', 3500, 22, 'Soups', 'Aromatic spicy broth packed with tender goat meat.'),
  f(21, 'Catfish Pepper Soup', 4500, 23, 'Soups', 'Fresh point-and-kill catfish simmered in hot herbs.'),
  f(22, 'Egusi Soup', 3000, 28, 'Soups', 'Rich melon seed soup with assorted meat and greens.'),
  f(23, 'Oha Soup', 3500, 27, 'Soups', 'Traditional Igbo soup crafted with tender oha leaves.'),
  f(24, 'Bitterleaf Soup', 3000, 28, 'Soups', 'Classic onugbu soup simmered in savory stock.'),
  f(25, 'Ogbono Soup', 3000, 28, 'Soups', 'Silky draw soup cooked with wild mango seeds.'),
  f(26, 'Okra Soup', 2800, 26, 'Soups', 'Fresh chopped okra soup with rich seasonings.'),
  f(27, 'Efo Riro', 3500, 29, 'Soups', 'Yoruba vegetable stew loaded with peppers and protein.'),
  f(28, 'Afang Soup', 3500, 30, 'Soups', 'Nutrient-dense afang and waterleaf soup from Calabar.'),
  f(29, 'Nsala Soup', 3700, 29, 'Soups', 'Delicate white soup infused with utazi and yam.'),
  f(30, 'Garri (Eba) with Any Soup', 3500, 50, 'Swallows', 'Energizing eba paired with your favorite rich soup.'),
  f(31, 'Amala and Ewedu', 3500, 38, 'Swallows', 'Smooth yam flour swallow with ewedu and gbegiri.'),
  f(32, 'Pounded Yam and Egusi', 4500, 43, 'Swallows', 'Fluffy pounded yam served with classic egusi soup.'),
  f(33, 'Fufu and Bitterleaf Soup', 3500, 39, 'Swallows', 'Soft cassava fufu with comforting bitterleaf soup.'),
  f(34, 'Semovita and Ogbono', 3500, 40, 'Swallows', 'Velvety semovita paired with rich ogbono draw soup.'),
  f(35, 'Wheat and Vegetable Soup', 3500, 37, 'Swallows', 'Wholesome wheat swallow with leafy efo riro.'),
  f(36, 'Starch and Banga Soup', 4500, 44, 'Swallows', 'Delta starch paired with aromatic palm fruit soup.'),
  f(37, 'Eba and Okra Soup', 3000, 42, 'Swallows', 'Warm yellow eba served with spicy seafood okra.'),
  f(38, 'Tuwo Shinkafa and Miyan Kuka', 3500, 40, 'Swallows', 'Northern rice swallow with earthy baobab leaf soup.'),
  f(39, 'Tuwo Masara', 3000, 37, 'Swallows', 'Smooth cornmeal swallow ideal with thick stews.'),
  f(40, 'Rice and Beans', 3000, 34, 'Rice & Beans', 'Classic combo of fluffy rice, beans, stew, and plantain.'),
  f(41, 'Jollof Spaghetti', 3000, 28, 'Pasta & Noodles', 'Smoky peppered spaghetti cooked jollof-style.'),
  f(42, 'Spaghetti and Egg Sauce', 3500, 30, 'Pasta & Noodles', 'Savory spaghetti topped with seasoned egg sauce.'),
  f(43, 'Macaroni Stir-fry', 3000, 27, 'Pasta & Noodles', 'Wok-tossed macaroni with crunchy veggies and spice.'),
  f(44, 'Indomie with Egg', 2000, 23, 'Pasta & Noodles', 'Quick spiced noodles served with fried egg.'),
  f(45, 'Indomie Chicken Special', 3500, 29, 'Pasta & Noodles', 'Loaded stir-fry noodles with shredded chicken.'),
  f(46, 'Egg Fried Rice', 3500, 29, 'Rice & Beans', 'Golden rice tossed with egg, peas, and sweet corn.'),
  f(47, 'Rice and Beans Porridge', 3000, 35, 'Rice & Beans', 'One-pot comforting rice and beans palm oil porridge.'),
  f(48, 'Yam and Garden Egg Sauce', 3000, 29, 'Yam & Plantain', 'Boiled yam slices with chunky garden egg stew.'),
  f(49, 'Roasted Yam and Sauce', 2000, 25, 'Yam & Plantain', 'Smoky charcoal-roasted yam with spicy palm oil dip.'),
  f(50, 'Boli and Groundnuts', 1500, 20, 'Street & Grill', 'Fire-roasted ripe plantain paired with roasted peanuts.'),
  f(51, 'Boli and Roasted Fish', 4000, 32, 'Street & Grill', 'Port Harcourt-style roasted plantain with spiced fish.'),
  f(52, 'Roasted Corn', 700, 12, 'Street & Grill', 'Freshly flame-roasted sweet corn on the cob.'),
  f(53, 'Roasted Yam and Corn', 1500, 22, 'Street & Grill', 'Classic street duo of roasted yam and sweet corn.'),
  f(54, 'Akara and Pap', 1500, 23, 'Breakfast & Snacks', 'Warm crispy bean cakes paired with silky ogi.'),
  f(55, 'Custard with Milk', 1200, 14, 'Breakfast & Snacks', 'Creamy warm vanilla custard enriched with milk.'),
  f(56, 'Pap with Milk', 1000, 13, 'Breakfast & Snacks', 'Smooth traditional akamu sweetened with warm milk.'),
  f(57, 'Bread and Fried Egg', 1500, 20, 'Breakfast & Snacks', 'Toasted bread sandwich filled with peppered egg.'),
  f(58, 'Bread, Butter and Tea', 1500, 19, 'Breakfast & Snacks', 'Soft buttered bread served with hot milky tea.'),
  f(59, 'Agege Bread', 1000, 12, 'Breakfast & Snacks', 'Stretchy, pillowy fresh-baked Lagos Agege loaf.'),
  f(60, 'Egg Roll', 700, 16, 'Breakfast & Snacks', 'Crispy golden dough wrapped around a boiled egg.'),
];

export const FOODORA_CATEGORIES: ('All' | FoodCategory)[] = [
  'All',
  'Rice & Beans',
  'Swallows',
  'Soups',
  'Yam & Plantain',
  'Pasta & Noodles',
  'Street & Grill',
  'Breakfast & Snacks',
];

export const FOODORA_DRUGS: FoodoraDrugItem[] = [
  // Malaria drugs: ₦1,500 – ₦6,500 (most expensive cures faster)
  {
    id: 'drug_malaria_basic',
    name: 'Basic Antimalarial',
    brand: 'ChloroCare 250mg',
    kind: 'malaria',
    priceNGN: 1500,
    cureDurationMs: 12 * 3_600_000,
    cureLabel: 'Cures in 12 hrs',
    dosageNote: 'Standard budget malaria tablets. Steady recovery.',
    tierLabel: 'Economy',
    colorClass: 'from-amber-500 to-orange-500',
  },
  {
    id: 'drug_malaria_standard',
    name: 'Standard ACT Tabs',
    brand: 'CoartemPlus',
    kind: 'malaria',
    priceNGN: 3000,
    cureDurationMs: 6 * 3_600_000,
    cureLabel: 'Cures in 6 hrs',
    dosageNote: 'Dual-action artemisinin combo. Twice as fast.',
    tierLabel: 'Standard',
    colorClass: 'from-orange-500 to-rose-500',
  },
  {
    id: 'drug_malaria_forte',
    name: 'Rapid ACT Forte',
    brand: 'LonartPro DS',
    kind: 'malaria',
    priceNGN: 4800,
    cureDurationMs: 2 * 3_600_000,
    cureLabel: 'Cures in 2 hrs',
    dosageNote: 'High-strength formula that clears fever quickly.',
    tierLabel: 'Fast Relief',
    colorClass: 'from-rose-500 to-pink-600',
  },
  {
    id: 'drug_malaria_express',
    name: 'Express Malaria Kit',
    brand: 'MalariStat Max',
    kind: 'malaria',
    priceNGN: 6500,
    cureDurationMs: 30 * 60_000,
    cureLabel: 'Cures in 30 mins',
    dosageNote: 'Fastest premium malaria recovery pack available.',
    tierLabel: 'Fastest',
    colorClass: 'from-emerald-500 to-teal-600',
  },
  // Antibiotics (for sickness from not feeding properly): over ₦8,500
  {
    id: 'drug_abx_standard',
    name: 'Broad-Spectrum Antibiotics',
    brand: 'AmoxiMax 500mg',
    kind: 'antibiotic',
    priceNGN: 9000,
    cureDurationMs: 6 * 3_600_000,
    cureLabel: 'Cures in 6 hrs',
    dosageNote: 'Treats sickness caused by poor feeding or hunger.',
    tierLabel: 'Standard Rx',
    colorClass: 'from-sky-500 to-blue-600',
  },
  {
    id: 'drug_abx_forte',
    name: 'Dual Antibiotic Course',
    brand: 'ZithroShield Forte',
    kind: 'antibiotic',
    priceNGN: 12500,
    cureDurationMs: 2 * 3_600_000,
    cureLabel: 'Cures in 2 hrs',
    dosageNote: 'Stronger dual-course antibiotic for faster recovery.',
    tierLabel: 'Strong Rx',
    colorClass: 'from-indigo-500 to-violet-600',
  },
  {
    id: 'drug_abx_ultra',
    name: 'Recovery Antibiotic Pack',
    brand: 'BioCure Ultra',
    kind: 'antibiotic',
    priceNGN: 16500,
    cureDurationMs: 30 * 60_000,
    cureLabel: 'Cures in 30 mins',
    dosageNote: 'Rapid clinical recovery pack for severe weakness.',
    tierLabel: 'Express Rx',
    colorClass: 'from-purple-600 to-fuchsia-600',
  },
];

export function emitFoodoraStateChange(): void {
  window.dispatchEvent(new Event(FOODORA_STATE_EVENT));
}

export function generateFoodoraAccountNumber(): string {
  const prefixes = ['80', '81', '90', '70', '91'];
  const prefix = prefixes[Math.floor(Math.random() * prefixes.length)];
  const rest = Math.floor(10000000 + Math.random() * 89999999).toString();
  return `${prefix}${rest}`.slice(0, 10);
}

export function readFoodoraCart(): FoodoraCartItem[] {
  try {
    const raw = localStorage.getItem(FOODORA_CART_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function writeFoodoraCart(items: FoodoraCartItem[]): void {
  try {
    localStorage.setItem(FOODORA_CART_KEY, JSON.stringify(items));
  } catch {
    // ignore
  }
  emitFoodoraStateChange();
}

export function readFoodoraFridge(): FoodoraFridgeItem[] {
  try {
    const raw = localStorage.getItem(FOODORA_FRIDGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function writeFoodoraFridge(items: FoodoraFridgeItem[]): void {
  try {
    localStorage.setItem(FOODORA_FRIDGE_KEY, JSON.stringify(items));
  } catch {
    // ignore
  }
  emitFoodoraStateChange();
}

export function readFoodoraMedicines(): FoodoraMedicineItem[] {
  try {
    const raw = localStorage.getItem(FOODORA_MEDS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function writeFoodoraMedicines(items: FoodoraMedicineItem[]): void {
  try {
    localStorage.setItem(FOODORA_MEDS_KEY, JSON.stringify(items));
  } catch {
    // ignore
  }
  emitFoodoraStateChange();
}

export function readFoodoraCheckoutSession(): FoodoraCheckoutSession | null {
  try {
    const raw = localStorage.getItem(FOODORA_CHECKOUT_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as FoodoraCheckoutSession;
    if (!parsed || !parsed.accountNumber || !Array.isArray(parsed.items)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function writeFoodoraCheckoutSession(session: FoodoraCheckoutSession | null): void {
  try {
    if (!session) {
      localStorage.removeItem(FOODORA_CHECKOUT_SESSION_KEY);
    } else {
      localStorage.setItem(FOODORA_CHECKOUT_SESSION_KEY, JSON.stringify(session));
    }
  } catch {
    // ignore
  }
  emitFoodoraStateChange();
}

export function createFoodoraCheckoutSession(items: FoodoraCartItem[]): FoodoraCheckoutSession {
  const totalNGN = items.reduce((sum, item) => sum + item.priceNGN * item.quantity, 0);
  const nowSim = getSimulatedTime();
  const session: FoodoraCheckoutSession = {
    orderId: `FD-${String(nowSim).slice(-6)}-${Math.floor(100 + Math.random() * 899)}`,
    accountNumber: generateFoodoraAccountNumber(),
    accountName: FOODORA_ACCOUNT_NAME,
    bankName: FOODORA_BANK_NAME,
    totalNGN,
    items,
    createdAtMs: nowSim,
    status: 'awaiting_payment',
  };
  writeFoodoraCheckoutSession(session);
  return session;
}

export function readFoodoraOrders(): FoodoraOrderRecord[] {
  try {
    const raw = localStorage.getItem(FOODORA_ORDERS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function getActiveMailRecipient(): { email: string; name: string } {
  try {
    const rawEmail = localStorage.getItem('mail_user_email') || localStorage.getItem('life_active_email') || '';
    const first = localStorage.getItem('ios_firstName') || '';
    const last = localStorage.getItem('ios_lastName') || '';
    const full = `${first} ${last}`.trim() || localStorage.getItem('mail_user_name') || 'Customer';
    return {
      email: rawEmail || 'customer@gmail.com',
      name: full,
    };
  } catch {
    return { email: 'customer@gmail.com', name: 'Customer' };
  }
}

export function sendFoodoraReceiptEmail(session: FoodoraCheckoutSession, txId: string): void {
  const { email, name } = getActiveMailRecipient();
  const lines = session.items.map(
    (item) =>
      `• ${item.name} ×${item.quantity} — ₦${(item.priceNGN * item.quantity).toLocaleString()}${
        item.kind === 'food' && item.energy ? ` (+${item.energy * item.quantity} energy)` : item.cureLabel ? ` (${item.cureLabel})` : ''
      }`
  );
  const hasFood = session.items.some((i) => i.kind === 'food');
  const hasDrug = session.items.some((i) => i.kind === 'drug');
  const whereText =
    hasFood && hasDrug
      ? 'Your meals are now stored in your Refrigerator app and your medicines are ready in your Profile & Refrigerator medicine cabinet.'
      : hasFood
      ? 'Your meals have been delivered and stored in your Refrigerator app. Open Refrigerator anytime to eat and restore energy.'
      : 'Your medicines are now stored in your Profile & Refrigerator medicine cabinet. Open either app to take them.';

  const subject = `Foodora Health Order Confirmed — ${session.orderId}`;
  const body = [
    `Hi ${name},`,
    ``,
    `Thank you for your order with Foodora Health! We received your MoniPay transfer.`,
    ``,
    `Order ID: ${session.orderId}`,
    `Paid To: ${FOODORA_ACCOUNT_NAME} (${session.accountNumber})`,
    `Payment Reference: ${txId}`,
    `Total Paid: ₦${session.totalNGN.toLocaleString()}`,
    ``,
    `Items Ordered:`,
    ...lines,
    ``,
    whereText,
    ``,
    `Stay nourished & healthy,`,
    `Foodora Health Team`,
  ].join('\n');

  window.dispatchEvent(
    new CustomEvent('send_virtual_mail', {
      detail: {
        sender: 'Foodora Health',
        senderEmail: 'orders@foodorahealth.com',
        toName: name,
        toEmail: email,
        subject,
        preview: `Order ${session.orderId} confirmed — ₦${session.totalNGN.toLocaleString()} paid to Foodora.`,
        body,
      },
    })
  );
}

/**
 * Checks MoniPay outbound transactions for a transfer matching the active Foodora checkout session.
 */
export function findMatchingFoodoraMoniPayTransfer(
  session: FoodoraCheckoutSession
): { id: string; amount: number; timestampMs: number } | null {
  try {
    const raw = localStorage.getItem('monipay_transactions');
    if (!raw) return null;
    const txs = JSON.parse(raw);
    if (!Array.isArray(txs)) return null;
    const targetAcct = String(session.accountNumber).replace(/\D/g, '');
    const usedIds = new Set(readFoodoraOrders().map((o) => o.txId));

    for (const tx of txs) {
      if (!tx || tx.type !== 'outbound') continue;
      const txId = String(tx.id || '');
      if (usedIds.has(txId)) continue;
      const txAcct = String(tx.accountNo || '').replace(/\D/g, '');
      const txSubtitle = String(tx.subtitle || '');
      const txReceiver = String(tx.receiverName || '').toLowerCase();
      const matchesAcct = txAcct === targetAcct || txSubtitle.includes(targetAcct);
      const matchesReceiver = txReceiver.includes('foodora') || matchesAcct;
      const txAmount = Number(tx.amount || 0);
      const txTime = Number(tx.timestampMs || 0);

      if (
        matchesAcct &&
        matchesReceiver &&
        Math.abs(txAmount - session.totalNGN) <= 1 &&
        (txTime === 0 || txTime >= session.createdAtMs - 120_000)
      ) {
        return { id: txId, amount: txAmount, timestampMs: txTime || getSimulatedTime() };
      }
    }
  } catch {
    // ignore
  }
  return null;
}

/**
 * Verifies & completes a pending Foodora Health checkout once paid via MoniPay.
 */
export function checkAndCompletePendingFoodoraCheckout(): FoodoraOrderRecord | null {
  const session = readFoodoraCheckoutSession();
  if (!session || session.status !== 'awaiting_payment') return null;

  const matched = findMatchingFoodoraMoniPayTransfer(session);
  if (!matched) return null;

  const nowSim = getSimulatedTime();

  // 1. Add purchased foods to Refrigerator
  const fridge = readFoodoraFridge();
  const nextFridge = [...fridge];
  const meds = readFoodoraMedicines();
  const nextMeds = [...meds];

  for (const item of session.items) {
    if (item.kind === 'food') {
      const foodMeta = FOODORA_FOODS.find((fItem) => fItem.id === item.id);
      if (!foodMeta) continue;
      const existing = nextFridge.find((fItem) => fItem.id === foodMeta.id);
      if (existing) {
        existing.quantity += item.quantity;
        existing.addedAtMs = nowSim;
      } else {
        nextFridge.unshift({
          ...foodMeta,
          quantity: item.quantity,
          addedAtMs: nowSim,
        });
      }
    } else if (item.kind === 'drug') {
      const drugMeta = FOODORA_DRUGS.find((dItem) => dItem.id === item.id);
      if (!drugMeta) continue;
      const existing = nextMeds.find((mItem) => mItem.id === drugMeta.id);
      if (existing) {
        existing.quantity += item.quantity;
        existing.addedAtMs = nowSim;
      } else {
        nextMeds.unshift({
          id: drugMeta.id,
          name: drugMeta.name,
          brand: drugMeta.brand,
          kind: drugMeta.kind,
          priceNGN: drugMeta.priceNGN,
          cureDurationMs: drugMeta.cureDurationMs,
          cureLabel: drugMeta.cureLabel,
          quantity: item.quantity,
          addedAtMs: nowSim,
        });
      }
    }
  }

  writeFoodoraFridge(nextFridge);
  writeFoodoraMedicines(nextMeds);

  // 2. Record order & clear cart
  const record: FoodoraOrderRecord = {
    orderId: session.orderId,
    accountNumber: session.accountNumber,
    totalNGN: session.totalNGN,
    items: session.items,
    paidAtMs: nowSim,
    txId: matched.id,
  };
  try {
    const orders = [record, ...readFoodoraOrders()].slice(0, 50);
    localStorage.setItem(FOODORA_ORDERS_KEY, JSON.stringify(orders));
  } catch {
    // ignore
  }
  writeFoodoraCart([]);

  // 3. Mark session as paid so persistent modal shows completion confirmation when user returns
  const paidSession: FoodoraCheckoutSession = {
    ...session,
    status: 'paid',
    paidTxId: matched.id,
    paidAtMs: nowSim,
  };
  writeFoodoraCheckoutSession(paidSession);

  // 4. Send receipt email to Mail
  sendFoodoraReceiptEmail(paidSession, matched.id);

  // 5. Notify user
  const nowFormatted = new Date(nowSim).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  const body = `Order ${session.orderId} paid (₦${session.totalNGN.toLocaleString()}). Delivered to Refrigerator & receipt emailed!`;
  pushSystemNotification({
    title: 'Foodora Health',
    messagePreview: body,
    timestamp: nowFormatted,
  });
  window.dispatchEvent(
    new CustomEvent('app_trigger_custom_notification', {
      detail: { title: 'Foodora Health', body, alreadyPersisted: true },
    })
  );

  // 6. Trigger profile sync to Firebase
  window.dispatchEvent(new Event('life_profile_request_sync'));

  return record;
}
