import { getSimulatedTime } from './time';
import { getLiveBtcPrice } from './kash';
import { POLYNATIONAL_SWIFT_TERMINAL, creditPolynationalUsd } from './tattooClientEngine';
import { creditBtcgoDepositUsd, getConstantBtcgoAddress } from './buyBtc';
import { APP_ICON_PATHS, pushSystemNotification } from './notifications';

export type M9Symbol = 'EUR/USD' | 'GBP/JPY' | 'XAU/USD' | 'BTC/USD' | 'USD/NGN';
export type M9Timeframe = 'M1' | 'M5' | 'M15' | 'H1';
export type M9Leverage = 50 | 100 | 500;
export type M9BaseCurrency = 'USD' | 'NGN';
export type M9Side = 'BUY' | 'SELL';

export const M9_USD_TO_NGN = 1550;
export const M9_MIN_DEPOSIT_USD = 100;
export const M9_STOP_OUT_MARGIN_PCT = 20;
export const M9_MIN_TRADEABLE_USD = 1.0;

export interface M9SymbolSpec {
  symbol: M9Symbol;
  name: string;
  digits: number;
  pipSize: number;
  basePrice: number;
  spreadPips: number;
  contractSize: number;
  baseVolPips: number;
  commissionPerLotUsd: number;
}

export const M9_SYMBOLS: M9SymbolSpec[] = [
  { symbol: 'EUR/USD', name: 'Euro vs US Dollar', digits: 5, pipSize: 0.0001, basePrice: 1.06764, spreadPips: 1.6, contractSize: 100_000, baseVolPips: 4.5, commissionPerLotUsd: 7 },
  { symbol: 'GBP/JPY', name: 'British Pound vs Yen', digits: 3, pipSize: 0.01, basePrice: 194.285, spreadPips: 2.8, contractSize: 100_000, baseVolPips: 9.0, commissionPerLotUsd: 8 },
  { symbol: 'XAU/USD', name: 'Gold vs US Dollar', digits: 2, pipSize: 0.1, basePrice: 2648.50, spreadPips: 3.5, contractSize: 100, baseVolPips: 14.0, commissionPerLotUsd: 10 },
  { symbol: 'BTC/USD', name: 'Bitcoin vs US Dollar', digits: 2, pipSize: 1.0, basePrice: 64476.34, spreadPips: 38.0, contractSize: 1, baseVolPips: 85.0, commissionPerLotUsd: 12 },
  { symbol: 'USD/NGN', name: 'US Dollar vs Naira', digits: 2, pipSize: 0.1, basePrice: 1552.40, spreadPips: 4.5, contractSize: 100_000, baseVolPips: 10.0, commissionPerLotUsd: 7 },
];

export function getSymbolSpec(symbol: M9Symbol): M9SymbolSpec {
  return M9_SYMBOLS.find((s) => s.symbol === symbol) || M9_SYMBOLS[0];
}

export interface M9Candle {
  t: number; // simulated ms
  o: number;
  h: number;
  l: number;
  c: number;
  isSweep?: boolean;
}

export interface M9Position {
  id: string;
  accountId: string;
  symbol: M9Symbol;
  side: M9Side;
  lots: number;
  openPrice: number;
  openTime: number;
  sl: number | null;
  tp: number | null;
  initialSl: number | null;
  commissionUsd: number;
  swapUsd: number;
  // Hidden silent engine properties (never displayed as tutorial/hints!)
  edgeScore: number; // 0..1 win probability bias
  edgeDisabled: boolean;
  slMovedFurther: boolean;
  riskPctAtOpen: number;
}

export interface M9ClosedTrade {
  id: string;
  accountId: string;
  symbol: M9Symbol;
  side: M9Side;
  lots: number;
  openPrice: number;
  closePrice: number;
  openTime: number;
  closeTime: number;
  sl: number | null;
  tp: number | null;
  profitUsd: number;
  commissionUsd: number;
  swapUsd: number;
  closeReason: 'MANUAL' | 'SL' | 'TP' | 'STOP OUT';
}

export interface M9Account {
  id: string; // e.g. #M9-482910
  label: string;
  leverage: M9Leverage;
  baseCurrency: M9BaseCurrency;
  balanceUsd: number;
  status: 'active' | 'blown';
  createdAt: number;
  blownAt?: number;
  blowReason?: string;
}

export interface M9DepositSession {
  id: string;
  accountId: string;
  method: 'polynational' | 'crypto';
  amountUsd: number;
  btcAmount?: number;
  btcPriceAtGen?: number;
  targetAccountOrAddress: string;
  accountName: string;
  bankName: string;
  createdAtReal: number;
  status: 'awaiting_payment' | 'paid';
}

export interface M9TransferLog {
  id: string;
  accountId: string;
  kind: 'deposit' | 'withdrawal';
  method: 'polynational' | 'crypto';
  amountUsd: number;
  destination: string;
  delivered: boolean;
  note: string;
  timestamp: number;
}

export interface M9NewsEvent {
  id: string;
  title: string;
  impact: 'HIGH' | 'MEDIUM';
  symbol: M9Symbol;
  direction: 1 | -1;
  timeLabel: string;
  timestamp: number;
  scheduledAt: number;
}

export interface M9ChartDrawing {
  id: string;
  symbol: M9Symbol;
  price: number;
  color: string;
}

export interface M9Store {
  accounts: M9Account[];
  activeAccountId: string | null;
  positions: M9Position[];
  history: M9ClosedTrade[];
  transferLogs: M9TransferLog[];
  depositSession: M9DepositSession | null;
  consumedTxIds: string[];
  newsEvents: M9NewsEvent[];
  drawings: M9ChartDrawing[];
}

const STORAGE_KEY = 'meta9_trader_store_v1';
export const M9_STATE_EVENT = 'meta9_trader_state_updated';

const NEWS_TEMPLATES: { title: string; symbol: M9Symbol; impact: 'HIGH' | 'MEDIUM' }[] = [
  { title: 'US CPI Hot — Core Inflation Surprise', symbol: 'EUR/USD', impact: 'HIGH' },
  { title: 'Central Bank Rate Surprise', symbol: 'GBP/JPY', impact: 'HIGH' },
  { title: 'NFP Jobs Blowout — USD Surge', symbol: 'XAU/USD', impact: 'HIGH' },
  { title: 'SEC Spot ETF Flow Shock', symbol: 'BTC/USD', impact: 'HIGH' },
  { title: 'CBN FX Intervention Update', symbol: 'USD/NGN', impact: 'HIGH' },
  { title: 'ECB Hawkish Statement', symbol: 'EUR/USD', impact: 'MEDIUM' },
  { title: 'US Retail Sales Miss', symbol: 'XAU/USD', impact: 'MEDIUM' },
  { title: 'BoJ Yield Control Rumor', symbol: 'GBP/JPY', impact: 'HIGH' },
];

export function generateM9AccountId(): string {
  return `#M9-${Math.floor(100000 + Math.random() * 899999)}`;
}

export function formatM9Price(symbol: M9Symbol, price: number): string {
  const spec = getSymbolSpec(symbol);
  return price.toFixed(spec.digits);
}

export function formatM9Money(amountUsd: number, currency: M9BaseCurrency = 'USD'): string {
  if (currency === 'NGN') {
    const ngn = amountUsd * M9_USD_TO_NGN;
    return `₦${ngn.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  }
  const sign = amountUsd < 0 ? '-' : '';
  return `${sign}$${Math.abs(amountUsd).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function defaultStore(): M9Store {
  const firstId = generateM9AccountId();
  return {
    accounts: [
      {
        id: firstId,
        label: 'Primary Standard',
        leverage: 100,
        baseCurrency: 'USD',
        balanceUsd: 0,
        status: 'active',
        createdAt: getSimulatedTime(),
      },
    ],
    activeAccountId: firstId,
    positions: [],
    history: [],
    transferLogs: [],
    depositSession: null,
    consumedTxIds: [],
    newsEvents: seedUpcomingNews(),
    drawings: [],
  };
}

function seedUpcomingNews(): M9NewsEvent[] {
  const now = getSimulatedTime();
  return NEWS_TEMPLATES.slice(0, 5).map((tpl, idx) => {
    const sched = now + (idx + 1) * 18 * 60_000;
    const d = new Date(sched);
    return {
      id: `m9news_${Date.now()}_${idx}`,
      title: tpl.title,
      impact: tpl.impact,
      symbol: tpl.symbol,
      direction: Math.random() < 0.5 ? 1 : -1,
      timeLabel: d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      timestamp: now,
      scheduledAt: sched,
    };
  });
}

export function readM9Store(): M9Store {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as M9Store;
      if (parsed && Array.isArray(parsed.accounts) && parsed.accounts.length > 0) {
        return {
          accounts: parsed.accounts,
          activeAccountId: parsed.activeAccountId || parsed.accounts[0].id,
          positions: Array.isArray(parsed.positions) ? parsed.positions : [],
          history: Array.isArray(parsed.history) ? parsed.history : [],
          transferLogs: Array.isArray(parsed.transferLogs) ? parsed.transferLogs : [],
          depositSession: parsed.depositSession || null,
          consumedTxIds: Array.isArray(parsed.consumedTxIds) ? parsed.consumedTxIds : [],
          newsEvents:
            Array.isArray(parsed.newsEvents) && parsed.newsEvents.length > 0
              ? parsed.newsEvents
              : seedUpcomingNews(),
          drawings: Array.isArray(parsed.drawings) ? parsed.drawings : [],
        };
      }
    }
  } catch {
    // fall through
  }
  const fresh = defaultStore();
  writeM9Store(fresh);
  return fresh;
}

export function writeM9Store(store: M9Store): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch {
    // ignore storage errors
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(M9_STATE_EVENT));
  }
}

export function getActiveAccount(store: M9Store): M9Account | null {
  if (!store.activeAccountId) return store.accounts[0] || null;
  return store.accounts.find((a) => a.id === store.activeAccountId) || store.accounts[0] || null;
}

export function openNewM9Account(params: {
  label: string;
  leverage: M9Leverage;
  baseCurrency: M9BaseCurrency;
}): M9Account {
  const store = readM9Store();
  const acct: M9Account = {
    id: generateM9AccountId(),
    label: params.label.trim() || `Account ${store.accounts.length + 1}`,
    leverage: params.leverage,
    baseCurrency: params.baseCurrency,
    balanceUsd: 0,
    status: 'active',
    createdAt: getSimulatedTime(),
  };
  store.accounts = [acct, ...store.accounts];
  store.activeAccountId = acct.id;
  writeM9Store(store);
  return acct;
}

export function selectActiveM9Account(accountId: string): M9Store {
  const store = readM9Store();
  if (store.accounts.some((a) => a.id === accountId)) {
    store.activeAccountId = accountId;
    writeM9Store(store);
  }
  return store;
}

// =========================================================================
// TECHNICAL INDICATORS: EMA 20, EMA 50, RSI 14
// =========================================================================

export function calcEMA(values: number[], period: number): (number | null)[] {
  const out: (number | null)[] = new Array(values.length).fill(null);
  if (values.length < period) return out;
  const k = 2 / (period + 1);
  let sum = 0;
  for (let i = 0; i < period; i++) sum += values[i];
  let ema = sum / period;
  out[period - 1] = ema;
  for (let i = period; i < values.length; i++) {
    ema = values[i] * k + ema * (1 - k);
    out[i] = ema;
  }
  return out;
}

export function calcRSI(values: number[], period = 14): (number | null)[] {
  const out: (number | null)[] = new Array(values.length).fill(null);
  if (values.length <= period) return out;
  let gains = 0;
  let losses = 0;
  for (let i = 1; i <= period; i++) {
    const diff = values[i] - values[i - 1];
    if (diff >= 0) gains += diff;
    else losses -= diff;
  }
  let avgGain = gains / period;
  let avgLoss = losses / period;
  out[period] = avgLoss === 0 ? 100 : 100 - 100 / (1 + avgGain / avgLoss);
  for (let i = period + 1; i < values.length; i++) {
    const diff = values[i] - values[i - 1];
    avgGain = (avgGain * (period - 1) + Math.max(0, diff)) / period;
    avgLoss = (avgLoss * (period - 1) + Math.max(0, -diff)) / period;
    out[i] = avgLoss === 0 ? 100 : 100 - 100 / (1 + avgGain / avgLoss);
  }
  return out;
}

// =========================================================================
// MARKET SIMULATION ENGINE (CANDLES, SPREAD, SWEEPS, NEWS)
// =========================================================================

const TF_MS: Record<M9Timeframe, number> = {
  M1: 60_000,
  M5: 5 * 60_000,
  M15: 15 * 60_000,
  H1: 60 * 60_000,
};

const TF_VOL_MULT: Record<M9Timeframe, number> = {
  M1: 0.65,
  M5: 1.0,
  M15: 1.55,
  H1: 2.6,
};

export function generateInitialCandles(symbol: M9Symbol, tf: M9Timeframe, count = 72): M9Candle[] {
  const spec = getSymbolSpec(symbol);
  const startBase = symbol === 'BTC/USD' ? getLiveBtcPrice() || spec.basePrice : spec.basePrice;
  const now = getSimulatedTime();
  const stepMs = TF_MS[tf];
  const vol = spec.baseVolPips * spec.pipSize * TF_VOL_MULT[tf];

  const candles: M9Candle[] = [];
  let price = startBase * (1 + (Math.random() - 0.5) * 0.004);
  let trendDrift = (Math.random() - 0.5) * vol * 0.25;

  for (let i = count; i > 0; i--) {
    if (i % 14 === 0) trendDrift = (Math.random() - 0.5) * vol * 0.35;
    const o = price;
    const body = (Math.random() - 0.49) * vol * 1.15 + trendDrift;
    const c = Math.max(spec.pipSize * 10, o + body);
    const isSweep = (tf === 'M1' || tf === 'M5' || tf === 'M15') && Math.random() < 0.14;
    const wickUp = Math.random() * vol * (isSweep ? 1.8 : 0.7);
    const wickDn = Math.random() * vol * (isSweep ? 1.8 : 0.7);
    const h = Math.max(o, c) + wickUp;
    const l = Math.max(spec.pipSize * 5, Math.min(o, c) - wickDn);
    candles.push({
      t: now - i * stepMs,
      o: Number(o.toFixed(spec.digits)),
      h: Number(h.toFixed(spec.digits)),
      l: Number(l.toFixed(spec.digits)),
      c: Number(c.toFixed(spec.digits)),
      isSweep,
    });
    price = c;
  }
  return candles;
}

export function getQuotesForBid(symbol: M9Symbol, bid: number): { bid: number; ask: number; spreadPips: number } {
  const spec = getSymbolSpec(symbol);
  const spreadPips = spec.spreadPips * (0.9 + Math.random() * 0.35);
  const ask = bid + spreadPips * spec.pipSize;
  return {
    bid: Number(bid.toFixed(spec.digits)),
    ask: Number(ask.toFixed(spec.digits)),
    spreadPips: Number(spreadPips.toFixed(1)),
  };
}

export function calcPositionPnlUsd(pos: M9Position, bid: number, ask: number): number {
  const spec = getSymbolSpec(pos.symbol);
  const exitPrice = pos.side === 'BUY' ? bid : ask;
  const priceDiff = pos.side === 'BUY' ? exitPrice - pos.openPrice : pos.openPrice - exitPrice;
  const rawUnits = priceDiff * spec.contractSize * pos.lots;
  // Convert quote currency profit to USD
  let usd = rawUnits;
  if (pos.symbol === 'GBP/JPY') {
    usd = rawUnits / 154.0;
  } else if (pos.symbol === 'USD/NGN') {
    usd = rawUnits / M9_USD_TO_NGN;
  }
  return Math.round((usd - pos.swapUsd) * 100) / 100;
}

export function calcRequiredMarginUsd(symbol: M9Symbol, lots: number, price: number, leverage: M9Leverage): number {
  const spec = getSymbolSpec(symbol);
  let notionalUsd = spec.contractSize * lots * price;
  if (symbol === 'EUR/USD') {
    notionalUsd = spec.contractSize * lots * price;
  } else if (symbol === 'GBP/JPY') {
    notionalUsd = (spec.contractSize * lots * price) / 154.0;
  } else if (symbol === 'USD/NGN') {
    notionalUsd = spec.contractSize * lots;
  }
  return Math.max(0.01, Math.round((notionalUsd / leverage) * 100) / 100);
}

// =========================================================================
// SILENT SECRET EDGE EVALUATOR (NEVER SHOWN AS TUTORIAL/POPUP!)
// =========================================================================

export function evaluateHiddenTradeEdge(params: {
  side: M9Side;
  balanceUsd: number;
  openPrice: number;
  sl: number | null;
  tp: number | null;
  lots: number;
  symbol: M9Symbol;
  h1Candles: M9Candle[];
  entryCandles: M9Candle[];
}): { edgeScore: number; riskPct: number; edgeDisabled: boolean } {
  const spec = getSymbolSpec(params.symbol);
  const hour = new Date(getSimulatedTime()).getHours();
  const inOverlap = hour >= 13 && hour < 17; // 13:00–17:00 London/NY overlap

  // Higher timeframe EMA 50 alignment (H1)
  const h1Closes = params.h1Candles.map((c) => c.c);
  const h1Ema50 = calcEMA(h1Closes, Math.min(50, Math.max(5, h1Closes.length - 1)));
  const lastH1Ema = h1Ema50[h1Ema50.length - 1] ?? params.openPrice;
  const lastH1Close = h1Closes[h1Closes.length - 1] ?? params.openPrice;
  const htfAligned =
    params.side === 'BUY' ? lastH1Close > lastH1Ema : lastH1Close < lastH1Ema;

  // Liquidity sweep + RSI extreme on M15/M5
  const recent = params.entryCandles.slice(-8);
  const closes = params.entryCandles.map((c) => c.c);
  const rsiSeries = calcRSI(closes, 14);
  const lastRsi = rsiSeries[rsiSeries.length - 1] ?? 50;
  let sweepDetected = false;
  if (recent.length >= 4) {
    const prev = recent.slice(0, -1);
    const last = recent[recent.length - 1];
    const swingHigh = Math.max(...prev.map((c) => c.h));
    const swingLow = Math.min(...prev.map((c) => c.l));
    if (params.side === 'BUY') {
      sweepDetected = last.l < swingLow && last.c > swingLow && lastRsi < 30;
    } else {
      sweepDetected = last.h > swingHigh && last.c < swingHigh && lastRsi > 70;
    }
  }

  // Risk % & Reward-to-Risk discipline
  let riskPct = 100;
  let rrOk = false;
  if (params.sl !== null && params.balanceUsd > 0) {
    const slDist = Math.abs(params.openPrice - params.sl);
    const slMoney =
      params.symbol === 'GBP/JPY'
        ? (slDist * spec.contractSize * params.lots) / 154.0
        : params.symbol === 'USD/NGN'
          ? (slDist * spec.contractSize * params.lots) / M9_USD_TO_NGN
          : slDist * spec.contractSize * params.lots;
    riskPct = (slMoney / params.balanceUsd) * 100;
    if (params.tp !== null && slDist > 0) {
      const tpDist = Math.abs(params.tp - params.openPrice);
      rrOk = tpDist / slDist >= 1.9;
    }
  }

  // Hidden penalty: risking > 10% disables edge
  if (riskPct > 10) {
    return { edgeScore: 0.22, riskPct, edgeDisabled: true };
  }

  const all4Aligned = inOverlap && htfAligned && sweepDetected && riskPct <= 2.0 && rrOk;
  if (all4Aligned) {
    return { edgeScore: 0.78 + Math.random() * 0.07, riskPct, edgeDisabled: false };
  }
  if (!htfAligned) {
    return { edgeScore: 0.30, riskPct, edgeDisabled: false };
  }
  return { edgeScore: inOverlap ? 0.48 : 0.36, riskPct, edgeDisabled: false };
}

// =========================================================================
// ORDER EXECUTION & STOP-OUT LOGIC
// =========================================================================

export function placeM9Order(params: {
  symbol: M9Symbol;
  side: M9Side;
  lots: number;
  bid: number;
  ask: number;
  sl: number | null;
  tp: number | null;
  h1Candles: M9Candle[];
  entryCandles: M9Candle[];
}): { ok: boolean; error?: string; position?: M9Position; store?: M9Store } {
  const store = readM9Store();
  const acct = getActiveAccount(store);
  if (!acct) return { ok: false, error: 'No active account.' };
  if (acct.status === 'blown') {
    return { ok: false, error: 'Account is blown. Open a new trading account to continue.' };
  }
  const lots = Math.max(0.01, Math.round(params.lots * 100) / 100);
  if (acct.balanceUsd < M9_MIN_TRADEABLE_USD) {
    return { ok: false, error: 'Insufficient balance. Deposit funds in Settings first.' };
  }

  const spec = getSymbolSpec(params.symbol);
  // Realistic slippage slightly worsens fill
  const slippage = Math.random() * spec.pipSize * 0.8;
  const fillPrice =
    params.side === 'BUY'
      ? Number((params.ask + slippage).toFixed(spec.digits))
      : Number((params.bid - slippage).toFixed(spec.digits));

  const requiredMargin = calcRequiredMarginUsd(params.symbol, lots, fillPrice, acct.leverage);
  const usedMargin = store.positions
    .filter((p) => p.accountId === acct.id)
    .reduce((sum, p) => sum + calcRequiredMarginUsd(p.symbol, p.lots, p.openPrice, acct.leverage), 0);
  const freeMargin = acct.balanceUsd - usedMargin;

  if (requiredMargin > freeMargin) {
    return {
      ok: false,
      error: `Not enough free margin ($${freeMargin.toFixed(2)} free, $${requiredMargin.toFixed(2)} required).`,
    };
  }

  const commissionUsd = Math.round(spec.commissionPerLotUsd * lots * 100) / 100;
  const edge = evaluateHiddenTradeEdge({
    side: params.side,
    balanceUsd: acct.balanceUsd,
    openPrice: fillPrice,
    sl: params.sl,
    tp: params.tp,
    lots,
    symbol: params.symbol,
    h1Candles: params.h1Candles,
    entryCandles: params.entryCandles,
  });

  const pos: M9Position = {
    id: `m9pos_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    accountId: acct.id,
    symbol: params.symbol,
    side: params.side,
    lots,
    openPrice: fillPrice,
    openTime: getSimulatedTime(),
    sl: params.sl,
    tp: params.tp,
    initialSl: params.sl,
    commissionUsd,
    swapUsd: 0,
    edgeScore: edge.edgeScore,
    edgeDisabled: edge.edgeDisabled,
    slMovedFurther: false,
    riskPctAtOpen: edge.riskPct,
  };

  acct.balanceUsd = Math.round((acct.balanceUsd - commissionUsd) * 100) / 100;
  store.positions = [pos, ...store.positions];
  writeM9Store(store);
  return { ok: true, position: pos, store };
}

export function modifyM9PositionSlTp(
  posId: string,
  newSl: number | null,
  newTp: number | null
): M9Store {
  const store = readM9Store();
  store.positions = store.positions.map((p) => {
    if (p.id !== posId) return p;
    let slMovedFurther = p.slMovedFurther;
    if (p.sl !== null && newSl !== null) {
      if (p.side === 'BUY' && newSl < p.sl) slMovedFurther = true;
      if (p.side === 'SELL' && newSl > p.sl) slMovedFurther = true;
    }
    return {
      ...p,
      sl: newSl,
      tp: newTp,
      slMovedFurther,
      edgeDisabled: p.edgeDisabled || slMovedFurther,
      edgeScore: slMovedFurther ? 0.2 : p.edgeScore,
    };
  });
  writeM9Store(store);
  return store;
}

export function closeM9Position(
  posId: string,
  bid: number,
  ask: number,
  reason: 'MANUAL' | 'SL' | 'TP' | 'STOP OUT' = 'MANUAL'
): M9Store {
  const store = readM9Store();
  const target = store.positions.find((p) => p.id === posId);
  if (!target) return store;
  const acct = store.accounts.find((a) => a.id === target.accountId);
  const closePrice = target.side === 'BUY' ? bid : ask;
  const profitUsd = calcPositionPnlUsd(target, bid, ask);

  if (acct) {
    acct.balanceUsd = Math.max(0, Math.round((acct.balanceUsd + profitUsd) * 100) / 100);
  }

  const closed: M9ClosedTrade = {
    id: `m9cl_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
    accountId: target.accountId,
    symbol: target.symbol,
    side: target.side,
    lots: target.lots,
    openPrice: target.openPrice,
    closePrice,
    openTime: target.openTime,
    closeTime: getSimulatedTime(),
    sl: target.sl,
    tp: target.tp,
    profitUsd,
    commissionUsd: target.commissionUsd,
    swapUsd: target.swapUsd,
    closeReason: reason,
  };

  store.positions = store.positions.filter((p) => p.id !== posId);
  store.history = [closed, ...store.history].slice(0, 200);
  writeM9Store(store);
  return store;
}

export function evaluateAccountRiskAndTriggers(
  quotes: Record<M9Symbol, { bid: number; ask: number }>
): { store: M9Store; blewAccount: boolean; triggeredEvents: string[] } {
  const store = readM9Store();
  const triggeredEvents: string[] = [];
  let blewAccount = false;
  let dirty = false;

  const acct = getActiveAccount(store);
  if (!acct || acct.status === 'blown') {
    return { store, blewAccount: false, triggeredEvents };
  }

  // 1. Check SL / TP triggers first
  const acctPositions = store.positions.filter((p) => p.accountId === acct.id);
  for (const pos of [...acctPositions]) {
    const q = quotes[pos.symbol];
    if (!q) continue;
    const exitPrice = pos.side === 'BUY' ? q.bid : q.ask;
    const hitSl =
      pos.sl !== null &&
      ((pos.side === 'BUY' && exitPrice <= pos.sl) || (pos.side === 'SELL' && exitPrice >= pos.sl));
    const hitTp =
      pos.tp !== null &&
      ((pos.side === 'BUY' && exitPrice >= pos.tp) || (pos.side === 'SELL' && exitPrice <= pos.tp));

    if (hitSl || hitTp) {
      const reason = hitTp ? 'TP' : 'SL';
      const pnl = calcPositionPnlUsd(pos, q.bid, q.ask);
      acct.balanceUsd = Math.max(0, Math.round((acct.balanceUsd + pnl) * 100) / 100);
      store.positions = store.positions.filter((p) => p.id !== pos.id);
      store.history.unshift({
        id: `m9cl_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
        accountId: pos.accountId,
        symbol: pos.symbol,
        side: pos.side,
        lots: pos.lots,
        openPrice: pos.openPrice,
        closePrice: exitPrice,
        openTime: pos.openTime,
        closeTime: getSimulatedTime(),
        sl: pos.sl,
        tp: pos.tp,
        profitUsd: pnl,
        commissionUsd: pos.commissionUsd,
        swapUsd: pos.swapUsd,
        closeReason: reason,
      });
      triggeredEvents.push(`${pos.symbol} ${pos.side} hit ${reason} (${pnl >= 0 ? '+' : ''}$${pnl.toFixed(2)})`);
      dirty = true;
    }
  }

  // 2. Check Equity & Margin Level Stop-Out (<= 20% margin level)
  const remaining = store.positions.filter((p) => p.accountId === acct.id);
  if (remaining.length > 0) {
    const floating = remaining.reduce((sum, p) => {
      const q = quotes[p.symbol];
      return sum + (q ? calcPositionPnlUsd(p, q.bid, q.ask) : 0);
    }, 0);
    const usedMargin = remaining.reduce(
      (sum, p) => sum + calcRequiredMarginUsd(p.symbol, p.lots, p.openPrice, acct.leverage),
      0
    );
    const equity = acct.balanceUsd + floating;
    const marginLevelPct = usedMargin > 0 ? (equity / usedMargin) * 100 : Infinity;

    if (marginLevelPct <= M9_STOP_OUT_MARGIN_PCT || equity <= 0) {
      // Force-close EVERY open position and lock the account as blown
      for (const pos of remaining) {
        const q = quotes[pos.symbol] || { bid: pos.openPrice, ask: pos.openPrice };
        const closePrice = pos.side === 'BUY' ? q.bid : q.ask;
        const pnl = calcPositionPnlUsd(pos, q.bid, q.ask);
        store.history.unshift({
          id: `m9so_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
          accountId: pos.accountId,
          symbol: pos.symbol,
          side: pos.side,
          lots: pos.lots,
          openPrice: pos.openPrice,
          closePrice,
          openTime: pos.openTime,
          closeTime: getSimulatedTime(),
          sl: pos.sl,
          tp: pos.tp,
          profitUsd: pnl,
          commissionUsd: pos.commissionUsd,
          swapUsd: pos.swapUsd,
          closeReason: 'STOP OUT',
        });
      }
      store.positions = store.positions.filter((p) => p.accountId !== acct.id);
      acct.balanceUsd = Math.max(0, Math.round(equity * 100) / 100);
      if (acct.balanceUsd < M9_MIN_TRADEABLE_USD) acct.balanceUsd = 0;
      acct.status = 'blown';
      acct.blownAt = getSimulatedTime();
      acct.blowReason = 'Margin Call / Account Blown — Equity fell below the 20% stop-out level.';
      blewAccount = true;
      dirty = true;
      triggeredEvents.push('MARGIN CALL / STOP OUT — Account Blown!');
    }
  }

  if (dirty) {
    store.history = store.history.slice(0, 200);
    writeM9Store(store);
  }
  return { store, blewAccount, triggeredEvents };
}

// =========================================================================
// DEPOSIT (POLYNATIONAL / CRYPTO BTC) — PERSISTENT MODAL UNTIL PAID
// =========================================================================

export function createM9DepositSession(params: {
  method: 'polynational' | 'crypto';
  amountUsd: number;
}): { ok: boolean; error?: string; session?: M9DepositSession } {
  const store = readM9Store();
  const acct = getActiveAccount(store);
  if (!acct) return { ok: false, error: 'No active account.' };
  if (acct.status === 'blown') {
    return { ok: false, error: 'Cannot deposit into a blown account. Open a new account first.' };
  }
  const amountUsd = Math.round(Number(params.amountUsd) * 100) / 100;
  if (!Number.isFinite(amountUsd) || amountUsd < M9_MIN_DEPOSIT_USD) {
    return { ok: false, error: `Minimum deposit is $${M9_MIN_DEPOSIT_USD.toFixed(2)} USD.` };
  }

  let session: M9DepositSession;
  if (params.method === 'polynational') {
    const acctNum =
      'M9' + String(Math.floor(1000000000 + Math.random() * 8999999999));
    session = {
      id: `m9dep_${Date.now()}`,
      accountId: acct.id,
      method: 'polynational',
      amountUsd,
      targetAccountOrAddress: acctNum,
      accountName: 'Meta9.0 Trader Ltd',
      bankName: 'Polynational Clearing',
      createdAtReal: Date.now(),
      status: 'awaiting_payment',
    };
  } else {
    const btcPrice = getLiveBtcPrice() || 64476.34;
    const btcAmount = Math.round((amountUsd / btcPrice) * 1e8) / 1e8;
    const charset = 'qpzry9x8gf2tvdw0s3jn54khce6mua7l';
    let suffix = '';
    for (let i = 0; i < 38; i++) {
      suffix += charset[Math.floor(Math.random() * charset.length)];
    }
    session = {
      id: `m9dep_${Date.now()}`,
      accountId: acct.id,
      method: 'crypto',
      amountUsd,
      btcAmount,
      btcPriceAtGen: btcPrice,
      targetAccountOrAddress: `bc1q${suffix}`,
      accountName: 'Meta9.0 BTC Desk',
      bankName: 'Bitcoin (Native SegWit)',
      createdAtReal: Date.now(),
      status: 'awaiting_payment',
    };
  }

  store.depositSession = session;
  writeM9Store(store);
  return { ok: true, session };
}

export function cancelM9DepositSession(): void {
  const store = readM9Store();
  store.depositSession = null;
  writeM9Store(store);
}

export function checkAndVerifyM9Deposit(): { verified: boolean; store: M9Store; message?: string } {
  const store = readM9Store();
  const sess = store.depositSession;
  if (!sess || sess.status !== 'awaiting_payment') {
    return { verified: false, store };
  }
  const acct = store.accounts.find((a) => a.id === sess.accountId);
  if (!acct) return { verified: false, store };

  if (sess.method === 'polynational') {
    let wires: any[] = [];
    try {
      const raw = localStorage.getItem('polynational_wire_history');
      wires = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(wires)) wires = [];
    } catch {
      wires = [];
    }
    const targetNorm = sess.targetAccountOrAddress.trim().toLowerCase();
    const match = wires.find((w) => {
      if (!w || !w.id || store.consumedTxIds.includes(w.id)) return false;
      const acctMatch = String(w.accountNumber || w.iban || '').trim().toLowerCase() === targetNorm;
      const currMatch = String(w.currency || '').toUpperCase() === 'USD';
      const amtMatch = Number(w.amount) >= sess.amountUsd - 0.01;
      return acctMatch && currMatch && amtMatch;
    });

    if (match) {
      const credited = Math.round(Number(match.amount) * 100) / 100;
      acct.balanceUsd = Math.round((acct.balanceUsd + credited) * 100) / 100;
      store.consumedTxIds = [match.id, ...store.consumedTxIds].slice(0, 120);
      store.depositSession = null;
      store.transferLogs.unshift({
        id: `m9log_${Date.now()}`,
        accountId: acct.id,
        kind: 'deposit',
        method: 'polynational',
        amountUsd: credited,
        destination: sess.targetAccountOrAddress,
        delivered: true,
        note: `Confirmed via Polynational wire`,
        timestamp: getSimulatedTime(),
      });
      writeM9Store(store);
      pushSystemNotification({
        appName: 'Meta9.0trader',
        iconPath: APP_ICON_PATHS.system,
        title: 'Meta9.0trader',
        messagePreview: `Deposit of $${credited.toFixed(2)} confirmed on ${acct.id}.`,
        timestamp: new Date(getSimulatedTime()).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }),
      });
      return { verified: true, store, message: `Deposit of $${credited.toFixed(2)} confirmed!` };
    }
  } else {
    let btcTxs: any[] = [];
    try {
      const raw = localStorage.getItem('btcgo_transactions');
      btcTxs = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(btcTxs)) btcTxs = [];
    } catch {
      btcTxs = [];
    }
    const addrLower = sess.targetAccountOrAddress.trim().toLowerCase();
    const minBtc = (sess.btcAmount || 0) * 0.985;
    const match = btcTxs.find((tx) => {
      if (!tx || !tx.id || store.consumedTxIds.includes(tx.id)) return false;
      const isOut = tx.direction === 'outgoing' || tx.type === 'Sent';
      const addrMatch = String(tx.addressOrDest || '').trim().toLowerCase() === addrLower;
      const amtOk = Number(tx.btcAmount) >= minBtc || Number(tx.usdAmount) >= sess.amountUsd - 1;
      return isOut && addrMatch && amtOk;
    });

    if (match) {
      const credited = Math.round(Math.max(sess.amountUsd, Number(match.usdAmount) || sess.amountUsd) * 100) / 100;
      acct.balanceUsd = Math.round((acct.balanceUsd + credited) * 100) / 100;
      store.consumedTxIds = [match.id, ...store.consumedTxIds].slice(0, 120);
      store.depositSession = null;
      store.transferLogs.unshift({
        id: `m9log_${Date.now()}`,
        accountId: acct.id,
        kind: 'deposit',
        method: 'crypto',
        amountUsd: credited,
        destination: sess.targetAccountOrAddress,
        delivered: true,
        note: `Confirmed BTC deposit (${Number(match.btcAmount).toFixed(6)} BTC)`,
        timestamp: getSimulatedTime(),
      });
      writeM9Store(store);
      pushSystemNotification({
        appName: 'Meta9.0trader',
        iconPath: APP_ICON_PATHS.system,
        title: 'Meta9.0trader',
        messagePreview: `BTC deposit ($${credited.toFixed(2)}) confirmed on ${acct.id}.`,
        timestamp: new Date(getSimulatedTime()).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }),
      });
      return { verified: true, store, message: `BTC deposit of $${credited.toFixed(2)} confirmed!` };
    }
  }

  return { verified: false, store };
}

// =========================================================================
// WITHDRAWAL (EXACT MATCH OR FUNDS ARE LOST!)
// =========================================================================

export function executeM9Withdrawal(params: {
  destination: 'polynational' | 'btcgo';
  amountUsd: number;
  targetIdentifier: string;
}): { ok: boolean; error?: string; delivered?: boolean; store?: M9Store; message?: string } {
  const store = readM9Store();
  const acct = getActiveAccount(store);
  if (!acct) return { ok: false, error: 'No active account.' };

  const amount = Math.round(Number(params.amountUsd) * 100) / 100;
  const target = (params.targetIdentifier || '').trim();

  if (!Number.isFinite(amount) || amount <= 0) {
    return { ok: false, error: 'Enter a valid withdrawal amount greater than $0.00.' };
  }
  if (amount > acct.balanceUsd) {
    return {
      ok: false,
      error: `Amount exceeds your trading balance ($${acct.balanceUsd.toFixed(2)} available).`,
    };
  }
  if (!target) {
    return {
      ok: false,
      error:
        params.destination === 'polynational'
          ? 'Enter the SWIFT Routing Terminal.'
          : 'Enter the destination BTC address.',
    };
  }

  // Always deduct from Meta9.0trader IMMEDIATELY!
  acct.balanceUsd = Math.max(0, Math.round((acct.balanceUsd - amount) * 100) / 100);

  let delivered = false;
  if (params.destination === 'polynational') {
    delivered = target.toUpperCase() === POLYNATIONAL_SWIFT_TERMINAL;
    if (delivered) {
      creditPolynationalUsd(amount, 'Meta9.0trader');
    }
  } else {
    const userBtcAddr = getConstantBtcgoAddress();
    delivered = target.toLowerCase() === userBtcAddr.toLowerCase();
    if (delivered) {
      creditBtcgoDepositUsd(amount, 'Meta9.0trader');
    }
  }

  store.transferLogs.unshift({
    id: `m9wd_${Date.now()}`,
    accountId: acct.id,
    kind: 'withdrawal',
    method: params.destination === 'polynational' ? 'polynational' : 'crypto',
    amountUsd: amount,
    destination: target,
    delivered,
    note: delivered
      ? `Dispatched to ${params.destination === 'polynational' ? 'Polynational' : 'BTCgo'}`
      : `Broadcasted (unverified routing details)`,
    timestamp: getSimulatedTime(),
  });
  writeM9Store(store);

  return {
    ok: true,
    delivered,
    store,
    message: `Withdrawal of $${amount.toFixed(2)} submitted to ${target}.`,
  };
}
