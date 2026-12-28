import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Archive,
  ArrowDownLeft,
  ArrowUpDown,
  ArrowUpRight,
  BarChart2,
  Bell,
  Check,
  Copy,
  Crosshair,
  History,
  Minus,
  Plus,
  RefreshCw,
  Settings,
  TrendingUp,
  X,
} from 'lucide-react';
import {
  M9_MIN_DEPOSIT_USD,
  M9_SYMBOLS,
  M9_STATE_EVENT,
  M9BaseCurrency,
  M9Candle,
  M9Leverage,
  M9Position,
  M9Side,
  M9Store,
  M9Symbol,
  M9Timeframe,
  calcEMA,
  calcPositionPnlUsd,
  calcRSI,
  calcRequiredMarginUsd,
  cancelM9DepositSession,
  checkAndVerifyM9Deposit,
  closeM9Position,
  createM9DepositSession,
  evaluateAccountRiskAndTriggers,
  executeM9Withdrawal,
  formatM9Money,
  formatM9Price,
  generateInitialCandles,
  getActiveAccount,
  getQuotesForBid,
  getSymbolSpec,
  modifyM9PositionSlTp,
  openNewM9Account,
  placeM9Order,
  readM9Store,
  selectActiveM9Account,
  writeM9Store,
} from '../lib/meta9Trader';
import { getSimulatedTime } from '../lib/time';

interface Meta9TraderSiteProps {
  onTriggerNotification?: (title: string, body: string) => void;
  addLog?: (msg: string) => void;
}

type M9Tab = 'quotes' | 'charts' | 'trade' | 'history' | 'settings';

const TIMEFRAMES: M9Timeframe[] = ['M1', 'M5', 'M15', 'H1'];

export const Meta9TraderSite: React.FC<Meta9TraderSiteProps> = ({
  onTriggerNotification,
  addLog,
}) => {
  const [store, setStore] = useState<M9Store>(() => readM9Store());
  const [activeTab, setActiveTab] = useState<M9Tab>('charts');
  const [selectedSymbol, setSelectedSymbol] = useState<M9Symbol>('EUR/USD');
  const [timeframe, setTimeframe] = useState<M9Timeframe>('M5');

  // Indicator & chart tools
  const [showEma20, setShowEma20] = useState(true);
  const [showEma50, setShowEma50] = useState(true);
  const [showRsi, setShowRsi] = useState(true);
  const [crosshairOn, setCrosshairOn] = useState(false);
  const [crosshairPos, setCrosshairPos] = useState<{ xPct: number; yPct: number } | null>(null);
  const [drawMode, setDrawMode] = useState(false);
  const [showIndicatorsMenu, setShowIndicatorsMenu] = useState(false);
  const [showNewsDrawer, setShowNewsDrawer] = useState(false);

  // Order ticket state
  const [orderModalOpen, setOrderModalOpen] = useState(false);
  const [lotSize, setLotSize] = useState('0.10');
  const [slInput, setSlInput] = useState('');
  const [tpInput, setTpInput] = useState('');
  const [orderErr, setOrderErr] = useState<string | null>(null);

  // Edit SL/TP mid-trade modal
  const [editingPos, setEditingPos] = useState<M9Position | null>(null);
  const [editSl, setEditSl] = useState('');
  const [editTp, setEditTp] = useState('');

  // Account Signup modal
  const [newAcctOpen, setNewAcctOpen] = useState(false);
  const [newAcctLabel, setNewAcctLabel] = useState('');
  const [newAcctLeverage, setNewAcctLeverage] = useState<M9Leverage>(100);
  const [newAcctCurrency, setNewAcctCurrency] = useState<M9BaseCurrency>('USD');

  // Deposit / Withdraw modals in Settings
  const [depositPickerOpen, setDepositPickerOpen] = useState(false);
  const [depositMethod, setDepositMethod] = useState<'polynational' | 'crypto'>('polynational');
  const [depositAmount, setDepositAmount] = useState('100');
  const [depositErr, setDepositErr] = useState<string | null>(null);
  const [depositStatusMsg, setDepositStatusMsg] = useState<string | null>(null);

  const [withdrawOpen, setWithdrawOpen] = useState(false);
  const [withdrawDest, setWithdrawDest] = useState<'polynational' | 'btcgo'>('polynational');
  const [withdrawAmt, setWithdrawAmt] = useState('');
  const [withdrawTarget, setWithdrawTarget] = useState('');
  const [withdrawErr, setWithdrawErr] = useState<string | null>(null);
  const [withdrawMsg, setWithdrawMsg] = useState<string | null>(null);

  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [toast, setToast] = useState<{ kind: 'ok' | 'err' | 'news'; text: string } | null>(null);

  const showToast = useCallback((text: string, kind: 'ok' | 'err' | 'news' = 'ok') => {
    setToast({ kind, text });
    window.setTimeout(() => {
      setToast((prev) => (prev?.text === text ? null : prev));
    }, 3500);
  }, []);

  // Stable refs so parent re-renders never reset our live market intervals
  const showToastRef = useRef(showToast);
  showToastRef.current = showToast;
  const onTriggerNotificationRef = useRef(onTriggerNotification);
  onTriggerNotificationRef.current = onTriggerNotification;
  const addLogRef = useRef(addLog);
  addLogRef.current = addLog;

  const copyText = (id: string, val: string) => {
    navigator.clipboard?.writeText(val).catch(() => {});
    setCopiedId(id);
    window.setTimeout(() => setCopiedId((p) => (p === id ? null : p)), 1500);
  };

  // Immutable candle history per symbol + timeframe (guarantees SVG re-renders every tick)
  const buildInitialCandlesMap = (): Record<string, M9Candle[]> => {
    const map: Record<string, M9Candle[]> = {};
    M9_SYMBOLS.forEach((s) => {
      TIMEFRAMES.forEach((tf) => {
        map[`${s.symbol}_${tf}`] = generateInitialCandles(s.symbol, tf, 72);
      });
    });
    return map;
  };

  const [candlesMap, setCandlesMap] = useState<Record<string, M9Candle[]>>(buildInitialCandlesMap);
  const candlesMapRef = useRef<Record<string, M9Candle[]>>(candlesMap);
  candlesMapRef.current = candlesMap;
  const tickCountRef = useRef(0);

  const getOrInitCandles = useCallback((sym: M9Symbol, tf: M9Timeframe): M9Candle[] => {
    const key = `${sym}_${tf}`;
    return candlesMapRef.current[key] || generateInitialCandles(sym, tf, 72);
  }, []);

  const [quotes, setQuotes] = useState<Record<M9Symbol, { bid: number; ask: number; spreadPips: number }>>(() => {
    const init: any = {};
    M9_SYMBOLS.forEach((s) => {
      const cs = candlesMapRef.current[`${s.symbol}_M5`];
      const last = cs?.[cs.length - 1]?.c ?? s.basePrice;
      init[s.symbol] = getQuotesForBid(s.symbol, last);
    });
    return init;
  });

  const storeRef = useRef<M9Store>(store);
  storeRef.current = store;

  // Sync store events
  useEffect(() => {
    const sync = () => setStore(readM9Store());
    window.addEventListener(M9_STATE_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(M9_STATE_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  // Live Deposit Verification polling (modal stays active until paid!)
  useEffect(() => {
    if (!store.depositSession) return;
    const verify = () => {
      const res = checkAndVerifyM9Deposit();
      if (res.verified) {
        setStore(res.store);
        setDepositStatusMsg(null);
        showToastRef.current(res.message || 'Deposit confirmed!');
        onTriggerNotificationRef.current?.('Meta9.0trader', res.message || 'Deposit confirmed.');
        addLogRef.current?.(`Meta9.0trader: ${res.message || 'Deposit verified'}`);
      }
    };
    verify();
    const timer = window.setInterval(verify, 1200);
    window.addEventListener('polynational_external_update', verify);
    window.addEventListener('btcgo_external_update', verify);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('polynational_external_update', verify);
      window.removeEventListener('btcgo_external_update', verify);
    };
  }, [Boolean(store.depositSession)]);

  // Continuous 24/7 Live Market Tick Engine (every 800ms, including weekends/Sundays)
  // Always produces brand-new immutable candle arrays & candle objects so chart, price line,
  // Quotes tab, and floating P/L re-render smoothly on every single tick.
  useEffect(() => {
    const tick = window.setInterval(() => {
      tickCountRef.current += 1;
      const tickNo = tickCountRef.current;
      const curStore = storeRef.current;
      const acct = getActiveAccount(curStore);
      const nextQuotes: Record<M9Symbol, { bid: number; ask: number; spreadPips: number }> = {} as any;
      const nowSim = getSimulatedTime();

      // Occasional news spike (~1.0% per tick across all symbols)
      const fireNews = Math.random() < 0.01;
      let newsSymbol: M9Symbol | null = null;
      let newsDir: 1 | -1 = 1;
      if (fireNews) {
        const picked = M9_SYMBOLS[Math.floor(Math.random() * M9_SYMBOLS.length)];
        newsSymbol = picked.symbol;
        newsDir = Math.random() < 0.5 ? 1 : -1;
        const newsTitles = [
          `US CPI Hot — Volatility spike on ${newsSymbol}`,
          `Central Bank Rate Surprise — ${newsSymbol} surging`,
          `Red-folder News Shock — ${newsSymbol} rapid swing`,
        ];
        const title = newsTitles[Math.floor(Math.random() * newsTitles.length)];
        showToastRef.current(`NEWS: ${title}`, 'news');
        onTriggerNotificationRef.current?.('Meta9.0trader News', title);
        addLogRef.current?.(`Meta9.0trader News: ${title}`);
      }

      const prevMap = candlesMapRef.current;
      const nextMap: Record<string, M9Candle[]> = {};

      M9_SYMBOLS.forEach((spec) => {
        const sym = spec.symbol;
        const m5Prev = prevMap[`${sym}_M5`] || generateInitialCandles(sym, 'M5', 72);
        const lastBid = m5Prev[m5Prev.length - 1]?.c ?? spec.basePrice;

        // Subtle bias from any open position's hidden edge score (silent!)
        const openForSym = curStore.positions.filter(
          (p) => p.symbol === sym && (!acct || p.accountId === acct.id)
        );
        let bias = 0;
        if (openForSym.length > 0) {
          const p = openForSym[0];
          const desiredDir = p.side === 'BUY' ? 1 : -1;
          if (p.edgeDisabled) {
            bias = -desiredDir * 0.55;
          } else {
            bias = desiredDir * (p.edgeScore - 0.5) * 0.7;
          }
        }

        const isNewsTarget = newsSymbol === sym;
        const fakeoutWick = Math.random() < 0.08;
        const vol = spec.baseVolPips * spec.pipSize;
        // Guarantee visible movement on every tick (avoid dead zero deltas)
        const dirNoise = Math.random() - 0.5;
        const rawDelta = isNewsTarget
          ? newsDir * vol * (3.2 + Math.random() * 2.5)
          : (dirNoise + bias * 0.28) * vol * 0.85;
        const ensuredDelta =
          Math.abs(rawDelta) < spec.pipSize * 0.4
            ? (rawDelta >= 0 ? 1 : -1) * spec.pipSize * (0.5 + Math.random() * 0.9)
            : rawDelta;

        const newBid = Number(Math.max(spec.pipSize * 10, lastBid + ensuredDelta).toFixed(spec.digits));

        // Update all timeframes immutably & spawn a new candle every few ticks so chart scrolls left
        TIMEFRAMES.forEach((tf) => {
          const key = `${sym}_${tf}`;
          const prevList = prevMap[key] || generateInitialCandles(sym, tf, 72);
          const last = prevList[prevList.length - 1];
          const tfMult = tf === 'M1' ? 0.55 : tf === 'M5' ? 1 : tf === 'M15' ? 1.45 : 2.1;
          const wickBoost = fakeoutWick && (tf === 'M1' || tf === 'M5') ? vol * tfMult * 1.4 : 0;

          const spawnEvery = tf === 'M1' ? 4 : tf === 'M5' ? 5 : tf === 'M15' ? 7 : 10;
          const shouldSpawn = tickNo % spawnEvery === 0;

          if (shouldSpawn) {
            const newCandle: M9Candle = {
              t: nowSim + tickNo,
              o: last.c,
              h: Number(
                (Math.max(last.c, newBid) + wickBoost * (Math.random() < 0.5 ? 1 : 0.25)).toFixed(spec.digits)
              ),
              l: Number(
                Math.max(
                  spec.pipSize * 5,
                  Math.min(last.c, newBid) - wickBoost * (Math.random() < 0.5 ? 1 : 0.25)
                ).toFixed(spec.digits)
              ),
              c: newBid,
              isSweep: fakeoutWick,
            };
            const sliced = prevList.length >= 90 ? prevList.slice(prevList.length - 89) : prevList;
            nextMap[key] = [...sliced, newCandle];
          } else {
            const updatedLast: M9Candle = {
              ...last,
              c: newBid,
              h: Number(
                Math.max(last.h, newBid + (isNewsTarget ? vol * 0.6 : 0) + wickBoost * 0.35).toFixed(spec.digits)
              ),
              l: Number(
                Math.max(
                  spec.pipSize * 5,
                  Math.min(last.l, newBid - (isNewsTarget ? vol * 0.6 : 0) - wickBoost * 0.35)
                ).toFixed(spec.digits)
              ),
            };
            nextMap[key] = [...prevList.slice(0, prevList.length - 1), updatedLast];
          }
        });

        nextQuotes[sym] = getQuotesForBid(sym, newBid);
      });

      candlesMapRef.current = nextMap;
      setCandlesMap(nextMap);
      setQuotes(nextQuotes);

      const riskRes = evaluateAccountRiskAndTriggers(nextQuotes);
      if (riskRes.triggeredEvents.length > 0) {
        setStore(riskRes.store);
        riskRes.triggeredEvents.forEach((ev) => {
          showToastRef.current(ev, ev.includes('BLOWN') || ev.includes('STOP OUT') ? 'err' : 'ok');
          onTriggerNotificationRef.current?.('Meta9.0trader', ev);
          addLogRef.current?.(`Meta9.0trader: ${ev}`);
        });
      }
    }, 800);

    return () => window.clearInterval(tick);
  }, []);

  const activeAccount = useMemo(() => getActiveAccount(store), [store]);
  const isBlown = activeAccount?.status === 'blown';
  const currency: M9BaseCurrency = activeAccount?.baseCurrency || 'USD';

  const accountPositions = useMemo(
    () => (activeAccount ? store.positions.filter((p) => p.accountId === activeAccount.id) : []),
    [store.positions, activeAccount]
  );

  const accountHistory = useMemo(
    () => (activeAccount ? store.history.filter((h) => h.accountId === activeAccount.id) : []),
    [store.history, activeAccount]
  );

  const floatingPnlUsd = useMemo(
    () =>
      accountPositions.reduce((sum, p) => {
        const q = quotes[p.symbol];
        return sum + (q ? calcPositionPnlUsd(p, q.bid, q.ask) : 0);
      }, 0),
    [accountPositions, quotes]
  );

  const usedMarginUsd = useMemo(
    () =>
      accountPositions.reduce(
        (sum, p) =>
          sum +
          calcRequiredMarginUsd(p.symbol, p.lots, p.openPrice, activeAccount?.leverage || 100),
        0
      ),
    [accountPositions, activeAccount]
  );

  const balanceUsd = activeAccount?.balanceUsd || 0;
  const equityUsd = balanceUsd + floatingPnlUsd;
  const freeMarginUsd = equityUsd - usedMarginUsd;
  const marginLevelPct = usedMarginUsd > 0 ? (equityUsd / usedMarginUsd) * 100 : null;

  const currentCandles = candlesMap[`${selectedSymbol}_${timeframe}`] || getOrInitCandles(selectedSymbol, timeframe);
  const currentQuote = quotes[selectedSymbol] || getQuotesForBid(selectedSymbol, getSymbolSpec(selectedSymbol).basePrice);
  const currentSpec = getSymbolSpec(selectedSymbol);

  const chartCloses = useMemo(() => currentCandles.map((c) => c.c), [currentCandles]);
  const ema20 = useMemo(() => calcEMA(chartCloses, 20), [chartCloses]);
  const ema50 = useMemo(() => calcEMA(chartCloses, 50), [chartCloses]);
  const rsi14 = useMemo(() => calcRSI(chartCloses, 14), [chartCloses]);
  const lastRsi = rsi14[rsi14.length - 1] ?? null;

  // History stats
  const totalNetProfit = accountHistory.reduce((s, t) => s + t.profitUsd, 0);
  const totalCommSwap = accountHistory.reduce((s, t) => s + t.commissionUsd + t.swapUsd, 0);
  const winCount = accountHistory.filter((t) => t.profitUsd > 0).length;
  const winRatePct = accountHistory.length > 0 ? (winCount / accountHistory.length) * 100 : 0;

  const handlePlaceOrder = (side: M9Side) => {
    setOrderErr(null);
    const parsedLots = parseFloat(lotSize);
    if (!Number.isFinite(parsedLots) || parsedLots < 0.01) {
      setOrderErr('Lot size must be at least 0.01.');
      return;
    }
    const parsedSl = slInput.trim() ? parseFloat(slInput) : null;
    const parsedTp = tpInput.trim() ? parseFloat(tpInput) : null;
    if (parsedSl !== null && (!Number.isFinite(parsedSl) || parsedSl <= 0)) {
      setOrderErr('Enter a valid Stop Loss price.');
      return;
    }
    if (parsedTp !== null && (!Number.isFinite(parsedTp) || parsedTp <= 0)) {
      setOrderErr('Enter a valid Take Profit price.');
      return;
    }

    const res = placeM9Order({
      symbol: selectedSymbol,
      side,
      lots: parsedLots,
      bid: currentQuote.bid,
      ask: currentQuote.ask,
      sl: parsedSl,
      tp: parsedTp,
      h1Candles: getOrInitCandles(selectedSymbol, 'H1'),
      entryCandles: getOrInitCandles(selectedSymbol, timeframe === 'H1' ? 'M15' : timeframe),
    });

    if (!res.ok) {
      setOrderErr(res.error || 'Order rejected.');
      return;
    }
    if (res.store) setStore(res.store);
    setOrderModalOpen(false);
    setSlInput('');
    setTpInput('');
    showToast(`${side} ${parsedLots.toFixed(2)} ${selectedSymbol} @ ${formatM9Price(selectedSymbol, res.position!.openPrice)}`);
    setActiveTab('trade');
  };

  const handleCreateAccount = (e: React.FormEvent) => {
    e.preventDefault();
    openNewM9Account({
      label: newAcctLabel.trim() || `Account #${store.accounts.length + 1}`,
      leverage: newAcctLeverage,
      baseCurrency: newAcctCurrency,
    });
    setStore(readM9Store());
    setNewAcctLabel('');
    setNewAcctOpen(false);
    showToast('New trading account opened ($0.00). Deposit funds in Settings.');
  };

  const handleStartDeposit = (e: React.FormEvent) => {
    e.preventDefault();
    setDepositErr(null);
    const res = createM9DepositSession({
      method: depositMethod,
      amountUsd: parseFloat(depositAmount),
    });
    if (!res.ok) {
      setDepositErr(res.error || 'Could not start deposit.');
      return;
    }
    setStore(readM9Store());
    setDepositPickerOpen(false);
    setDepositStatusMsg(null);
  };

  const handleWithdrawSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setWithdrawErr(null);
    setWithdrawMsg(null);
    const res = executeM9Withdrawal({
      destination: withdrawDest,
      amountUsd: parseFloat(withdrawAmt),
      targetIdentifier: withdrawTarget,
    });
    if (!res.ok) {
      setWithdrawErr(res.error || 'Withdrawal failed.');
      return;
    }
    if (res.store) setStore(res.store);
    setWithdrawMsg(res.message || 'Withdrawal broadcasted.');
    setWithdrawAmt('');
    setWithdrawTarget('');
    addLog?.(`Meta9.0trader: ${res.message}`);
  };

  // =========================================================================
  // CANDLESTICK CHART RENDERING (SVG — matches MT5 dark screenshot exactly!)
  // =========================================================================
  const visibleCandles = currentCandles.slice(-56);
  const startIdx = currentCandles.length - visibleCandles.length;
  const minP = Math.min(...visibleCandles.map((c) => c.l), currentQuote.bid);
  const maxP = Math.max(...visibleCandles.map((c) => c.h), currentQuote.ask);
  const pad = Math.max(currentSpec.pipSize * 4, (maxP - minP) * 0.1);
  const yMin = minP - pad;
  const yMax = maxP + pad;
  const yRange = Math.max(currentSpec.pipSize, yMax - yMin);

  const chartW = 540;
  const chartH = 310;
  const priceToY = (p: number) => chartH - ((p - yMin) / yRange) * chartH;
  const stepX = chartW / Math.max(1, visibleCandles.length);
  const bodyW = Math.max(2.5, stepX * 0.58);

  const buildEmaPath = (series: (number | null)[]) => {
    const pts: string[] = [];
    for (let i = 0; i < visibleCandles.length; i++) {
      const val = series[startIdx + i];
      if (val === null || val === undefined) continue;
      const x = i * stepX + stepX / 2;
      const y = priceToY(val);
      pts.push(`${pts.length === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`);
    }
    return pts.join(' ');
  };

  const symbolDrawings = store.drawings.filter((d) => d.symbol === selectedSymbol);
  const symbolOpenPositions = accountPositions.filter((p) => p.symbol === selectedSymbol);

  const handleChartClick = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const yRatio = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
    const clickedPrice = Number((yMax - yRatio * yRange).toFixed(currentSpec.digits));
    if (drawMode) {
      const next = readM9Store();
      next.drawings.push({
        id: `m9dr_${Date.now()}`,
        symbol: selectedSymbol,
        price: clickedPrice,
        color: '#38bdf8',
      });
      writeM9Store(next);
      setStore(next);
      setDrawMode(false);
      showToast(`Line placed at ${formatM9Price(selectedSymbol, clickedPrice)}`);
    }
  };

  const handleChartMove = (e: React.MouseEvent<SVGSVGElement>) => {
    if (!crosshairOn) return;
    const rect = e.currentTarget.getBoundingClientRect();
    setCrosshairPos({
      xPct: Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width)),
      yPct: Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height)),
    });
  };

  return (
    <div className="-m-3 h-[calc(100%+1.5rem)] bg-black text-zinc-100 flex flex-col font-sans select-none overflow-hidden relative">
      {/* Toast Notification */}
      {toast && (
        <div
          className={`absolute top-12 left-1/2 -translate-x-1/2 z-50 px-3.5 py-2 rounded-lg text-[11px] font-bold shadow-xl border flex items-center gap-2 whitespace-nowrap max-w-[92%] truncate ${
            toast.kind === 'err'
              ? 'bg-rose-950/95 border-rose-500/60 text-rose-200'
              : toast.kind === 'news'
                ? 'bg-amber-950/95 border-amber-500/60 text-amber-200'
                : 'bg-zinc-900/95 border-emerald-500/50 text-emerald-200'
          }`}
        >
          {toast.kind === 'news' && <Bell className="w-3.5 h-3.5 text-amber-400 shrink-0" />}
          <span className="truncate">{toast.text}</span>
        </div>
      )}

      {/* Top MT5-Style Toolbar */}
      <div className="h-11 px-3 bg-[#0a0c0e] border-b border-zinc-800/90 flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="text-[12px] font-black tracking-tight text-white">Meta9.0trader</span>
          {activeAccount && (
            <span
              className={`px-1.5 py-0.5 rounded text-[9px] font-mono font-bold ${
                isBlown
                  ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                  : 'bg-zinc-900 text-zinc-300 border border-zinc-700'
              }`}
            >
              {activeAccount.id} · 1:{activeAccount.leverage}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          {activeTab === 'charts' && (
            <>
              <button
                type="button"
                onClick={() => {
                  setCrosshairOn((v) => !v);
                  setCrosshairPos(null);
                }}
                className={`p-1.5 rounded cursor-pointer ${crosshairOn ? 'bg-sky-500/25 text-sky-300' : 'text-zinc-300 hover:bg-zinc-800'}`}
                title="Crosshair"
              >
                <Crosshair className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setShowIndicatorsMenu((v) => !v)}
                className={`px-1.5 py-1 rounded text-[12px] font-serif italic font-bold cursor-pointer ${
                  showIndicatorsMenu ? 'bg-sky-500/25 text-sky-300' : 'text-zinc-300 hover:bg-zinc-800'
                }`}
                title="Indicators"
              >
                ƒ
              </button>
              <button
                type="button"
                onClick={() => setDrawMode((v) => !v)}
                className={`px-1.5 py-1 rounded text-[10px] font-bold cursor-pointer border ${
                  drawMode
                    ? 'bg-sky-500/25 border-sky-400 text-sky-300'
                    : 'border-transparent text-zinc-300 hover:bg-zinc-800'
                }`}
                title="Place horizontal line"
              >
                —
              </button>
              <button
                type="button"
                onClick={() => {
                  const idx = TIMEFRAMES.indexOf(timeframe);
                  setTimeframe(TIMEFRAMES[(idx + 1) % TIMEFRAMES.length]);
                }}
                className="px-2 py-1 rounded bg-zinc-900 border border-zinc-700 text-[10px] font-bold text-white cursor-pointer"
                title="Cycle Timeframe"
              >
                {timeframe}
              </button>
            </>
          )}
          <button
            type="button"
            onClick={() => setShowNewsDrawer((v) => !v)}
            className={`p-1.5 rounded cursor-pointer relative ${showNewsDrawer ? 'bg-amber-500/20 text-amber-300' : 'text-zinc-300 hover:bg-zinc-800'}`}
            title="Economic Calendar & News"
          >
            <Bell className="w-4 h-4" />
            <span className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full bg-amber-400" />
          </button>
          <button
            type="button"
            disabled={isBlown}
            onClick={() => {
              setOrderErr(null);
              setOrderModalOpen(true);
            }}
            className="px-2.5 py-1 rounded bg-sky-600 hover:bg-sky-500 disabled:bg-zinc-800 disabled:text-zinc-500 text-white text-[10px] font-bold cursor-pointer"
          >
            Order
          </button>
        </div>
      </div>

      {/* Blown Account Banner */}
      {isBlown && (
        <div className="bg-rose-950/90 border-b border-rose-500/60 px-3 py-2 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
            <p className="text-[10.5px] font-bold text-rose-200 leading-tight">
              Margin Call / Account Blown — Equity fell below the 20% stop-out level. Open a new trading account to continue.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setNewAcctOpen(true)}
            className="px-2.5 py-1 rounded bg-rose-600 hover:bg-rose-500 text-white text-[10px] font-bold shrink-0 cursor-pointer"
          >
            Open New Account
          </button>
        </div>
      )}

      {/* Indicators Popup */}
      {showIndicatorsMenu && (
        <div className="absolute top-12 right-16 z-40 bg-[#12161b] border border-zinc-700 rounded-xl p-2.5 w-44 shadow-2xl space-y-1.5 text-[11px]">
          <p className="font-bold text-zinc-400 text-[10px] uppercase">Indicators</p>
          <label className="flex items-center justify-between cursor-pointer py-0.5">
            <span className="text-amber-300 font-semibold">EMA 20</span>
            <input type="checkbox" checked={showEma20} onChange={(e) => setShowEma20(e.target.checked)} />
          </label>
          <label className="flex items-center justify-between cursor-pointer py-0.5">
            <span className="text-sky-400 font-semibold">EMA 50</span>
            <input type="checkbox" checked={showEma50} onChange={(e) => setShowEma50(e.target.checked)} />
          </label>
          <label className="flex items-center justify-between cursor-pointer py-0.5">
            <span className="text-violet-300 font-semibold">RSI (14)</span>
            <input type="checkbox" checked={showRsi} onChange={(e) => setShowRsi(e.target.checked)} />
          </label>
          {symbolDrawings.length > 0 && (
            <button
              type="button"
              onClick={() => {
                const next = readM9Store();
                next.drawings = next.drawings.filter((d) => d.symbol !== selectedSymbol);
                writeM9Store(next);
                setStore(next);
              }}
              className="w-full py-1 rounded bg-zinc-800 hover:bg-zinc-700 text-rose-300 text-[10px] font-bold cursor-pointer mt-1"
            >
              Clear Lines ({symbolDrawings.length})
            </button>
          )}
        </div>
      )}

      {/* Economic Calendar / News Drawer */}
      {showNewsDrawer && (
        <div className="absolute top-12 right-2 z-40 bg-[#0d1116] border border-zinc-700 rounded-xl p-3 w-72 shadow-2xl space-y-2 max-h-72 overflow-y-auto">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-white">Economic Calendar</span>
            <button type="button" onClick={() => setShowNewsDrawer(false)} className="text-zinc-400 hover:text-white cursor-pointer">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          {store.newsEvents.map((ev) => (
            <div key={ev.id} className="p-2 rounded-lg bg-zinc-900 border border-zinc-800 text-[10.5px]">
              <div className="flex items-center justify-between gap-1">
                <span className="font-mono text-zinc-400">{ev.timeLabel} · {ev.symbol}</span>
                <span
                  className={`px-1.5 py-0.5 rounded text-[8.5px] font-black ${
                    ev.impact === 'HIGH' ? 'bg-rose-500/20 text-rose-400' : 'bg-amber-500/20 text-amber-300'
                  }`}
                >
                  {ev.impact}
                </span>
              </div>
              <p className="font-semibold text-zinc-200 mt-0.5">{ev.title}</p>
            </div>
          ))}
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 overflow-y-auto min-h-0 flex flex-col">
        {/* ==================== TAB: QUOTES ==================== */}
        {activeTab === 'quotes' && (
          <div className="flex-1 bg-black divide-y divide-zinc-900">
            <div className="px-3 py-2 flex items-center justify-between text-[10px] font-semibold text-zinc-500 uppercase">
              <span>Symbol</span>
              <div className="flex gap-8 pr-1">
                <span>Bid</span>
                <span>Ask</span>
              </div>
            </div>
            {M9_SYMBOLS.map((spec) => {
              const q = quotes[spec.symbol];
              if (!q) return null;
              const isSelected = selectedSymbol === spec.symbol;
              return (
                <button
                  key={spec.symbol}
                  type="button"
                  onClick={() => {
                    setSelectedSymbol(spec.symbol);
                    setActiveTab('charts');
                  }}
                  className={`w-full px-3 py-3 flex items-center justify-between text-left transition cursor-pointer ${
                    isSelected ? 'bg-zinc-900/80' : 'hover:bg-zinc-950'
                  }`}
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-[13px] font-black text-white">{spec.symbol.replace('/', '')}</span>
                      <span className="text-[9px] font-mono text-zinc-500">sp {q.spreadPips}</span>
                    </div>
                    <p className="text-[10px] text-zinc-500">{spec.name}</p>
                  </div>
                  <div className="flex items-center gap-5 font-mono">
                    <span className="text-[13px] font-bold text-[#26a69a] tabular-nums">
                      {formatM9Price(spec.symbol, q.bid)}
                    </span>
                    <span className="text-[13px] font-bold text-[#ef5350] tabular-nums">
                      {formatM9Price(spec.symbol, q.ask)}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {/* ==================== TAB: CHARTS ==================== */}
        {activeTab === 'charts' && (
          <div className="flex-1 bg-black flex flex-col min-h-0">
            {/* Quick Timeframe & Symbol Header inside chart (MT5 style) */}
            <div className="px-2.5 pt-2 pb-1 flex items-center justify-between gap-2 text-[11px] bg-black shrink-0">
              <div className="flex items-center gap-2 min-w-0">
                <select
                  value={selectedSymbol}
                  onChange={(e) => setSelectedSymbol(e.target.value as M9Symbol)}
                  className="bg-black text-sky-400 font-black text-[12px] outline-none cursor-pointer"
                >
                  {M9_SYMBOLS.map((s) => (
                    <option key={s.symbol} value={s.symbol} className="bg-zinc-950 text-white">
                      {s.symbol.replace('/', '')}
                    </option>
                  ))}
                </select>
                <span className="text-zinc-300 font-bold">{timeframe}</span>
                <span className="text-zinc-500 text-[10px] truncate hidden sm:inline">{currentSpec.name}</span>
              </div>
              <div className="flex items-center gap-1">
                {TIMEFRAMES.map((tf) => (
                  <button
                    key={tf}
                    type="button"
                    onClick={() => setTimeframe(tf)}
                    className={`px-1.5 py-0.5 rounded text-[9.5px] font-bold cursor-pointer ${
                      timeframe === tf ? 'bg-sky-500/20 text-sky-400' : 'text-zinc-500 hover:text-zinc-200'
                    }`}
                  >
                    {tf}
                  </button>
                ))}
              </div>
            </div>

            {/* Candlestick Canvas */}
            <div className="relative flex-1 min-h-[260px] flex bg-black overflow-hidden">
              <svg
                viewBox={`0 0 ${chartW} ${chartH}`}
                preserveAspectRatio="none"
                onClick={handleChartClick}
                onMouseMove={handleChartMove}
                onMouseLeave={() => setCrosshairPos(null)}
                className={`flex-1 h-full w-full ${drawMode ? 'cursor-crosshair' : 'cursor-default'}`}
              >
                {/* Dashed MT5 Gridlines */}
                {[0.15, 0.3, 0.45, 0.6, 0.75, 0.9].map((ratio) => (
                  <line
                    key={`h_${ratio}`}
                    x1={0}
                    x2={chartW}
                    y1={chartH * ratio}
                    y2={chartH * ratio}
                    stroke="#24292f"
                    strokeDasharray="3 4"
                    strokeWidth={0.8}
                  />
                ))}
                {[0.2, 0.4, 0.6, 0.8].map((ratio) => (
                  <line
                    key={`v_${ratio}`}
                    y1={0}
                    y2={chartH}
                    x1={chartW * ratio}
                    x2={chartW * ratio}
                    stroke="#24292f"
                    strokeDasharray="3 4"
                    strokeWidth={0.8}
                  />
                ))}

                {/* User horizontal drawings */}
                {symbolDrawings.map((d) => {
                  const y = priceToY(d.price);
                  return (
                    <line
                      key={d.id}
                      x1={0}
                      x2={chartW}
                      y1={y}
                      y2={y}
                      stroke={d.color}
                      strokeWidth={1.1}
                    />
                  );
                })}

                {/* Open positions Entry / SL / TP lines */}
                {symbolOpenPositions.map((p) => (
                  <React.Fragment key={p.id}>
                    <line
                      x1={0}
                      x2={chartW}
                      y1={priceToY(p.openPrice)}
                      y2={priceToY(p.openPrice)}
                      stroke="#26a69a"
                      strokeDasharray="5 3"
                      strokeWidth={1}
                    />
                    {p.sl !== null && (
                      <line
                        x1={0}
                        x2={chartW}
                        y1={priceToY(p.sl)}
                        y2={priceToY(p.sl)}
                        stroke="#ef5350"
                        strokeDasharray="3 3"
                        strokeWidth={1}
                      />
                    )}
                    {p.tp !== null && (
                      <line
                        x1={0}
                        x2={chartW}
                        y1={priceToY(p.tp)}
                        y2={priceToY(p.tp)}
                        stroke="#38bdf8"
                        strokeDasharray="3 3"
                        strokeWidth={1}
                      />
                    )}
                  </React.Fragment>
                ))}

                {/* Candlesticks */}
                {visibleCandles.map((c, i) => {
                  const x = i * stepX + stepX / 2;
                  const bull = c.c >= c.o;
                  const col = bull ? '#26a69a' : '#ef5350';
                  const yH = priceToY(c.h);
                  const yL = priceToY(c.l);
                  const yTop = priceToY(Math.max(c.o, c.c));
                  const yBot = priceToY(Math.min(c.o, c.c));
                  const hBody = Math.max(1.5, yBot - yTop);
                  return (
                    <g key={`${c.t}_${i}`}>
                      <line x1={x} x2={x} y1={yH} y2={yL} stroke={col} strokeWidth={1.1} />
                      <rect
                        x={x - bodyW / 2}
                        y={yTop}
                        width={bodyW}
                        height={hBody}
                        fill={col}
                      />
                    </g>
                  );
                })}

                {/* EMA 20 & EMA 50 */}
                {showEma20 && (
                  <path d={buildEmaPath(ema20)} fill="none" stroke="#f59e0b" strokeWidth={1.25} />
                )}
                {showEma50 && (
                  <path d={buildEmaPath(ema50)} fill="none" stroke="#38bdf8" strokeWidth={1.25} />
                )}

                {/* Ask & Bid Horizontal Lines */}
                <line
                  x1={0}
                  x2={chartW}
                  y1={priceToY(currentQuote.ask)}
                  y2={priceToY(currentQuote.ask)}
                  stroke="#ef5350"
                  strokeWidth={0.9}
                />
                <line
                  x1={0}
                  x2={chartW}
                  y1={priceToY(currentQuote.bid)}
                  y2={priceToY(currentQuote.bid)}
                  stroke="#26a69a"
                  strokeWidth={0.9}
                />

                {/* Crosshair */}
                {crosshairOn && crosshairPos && (
                  <>
                    <line
                      x1={crosshairPos.xPct * chartW}
                      x2={crosshairPos.xPct * chartW}
                      y1={0}
                      y2={chartH}
                      stroke="#9ca3af"
                      strokeWidth={0.7}
                      strokeDasharray="2 2"
                    />
                    <line
                      x1={0}
                      x2={chartW}
                      y1={crosshairPos.yPct * chartH}
                      y2={crosshairPos.yPct * chartH}
                      stroke="#9ca3af"
                      strokeWidth={0.7}
                      strokeDasharray="2 2"
                    />
                  </>
                )}
              </svg>

              {/* Right-side MT5 Price Axis */}
              <div className="w-[68px] shrink-0 bg-black border-l border-zinc-900 relative font-mono text-[9.5px] text-zinc-400">
                {[0.15, 0.3, 0.45, 0.6, 0.75, 0.9].map((ratio) => {
                  const p = yMax - ratio * yRange;
                  return (
                    <span
                      key={ratio}
                      style={{ top: `${ratio * 100}%` }}
                      className="absolute right-1 -translate-y-1/2 tabular-nums"
                    >
                      {formatM9Price(selectedSymbol, p)}
                    </span>
                  );
                })}
                {/* Live Ask Tag */}
                <span
                  style={{ top: `${Math.max(4, Math.min(92, (priceToY(currentQuote.ask) / chartH) * 100))}%` }}
                  className="absolute right-0 -translate-y-1/2 bg-[#ef5350] text-white px-1 py-0.5 text-[9px] font-bold tabular-nums rounded-l-sm"
                >
                  {formatM9Price(selectedSymbol, currentQuote.ask)}
                </span>
                {/* Live Bid Tag */}
                <span
                  style={{ top: `${Math.max(8, Math.min(96, (priceToY(currentQuote.bid) / chartH) * 100))}%` }}
                  className="absolute right-0 -translate-y-1/2 bg-[#26a69a] text-white px-1 py-0.5 text-[9px] font-bold tabular-nums rounded-l-sm"
                >
                  {formatM9Price(selectedSymbol, currentQuote.bid)}
                </span>
              </div>
            </div>

            {/* Optional RSI Sub-panel */}
            {showRsi && (
              <div className="h-[58px] bg-black border-t border-zinc-800/80 flex items-center shrink-0 relative">
                <span className="absolute top-0.5 left-2 text-[9px] font-mono text-violet-300">
                  RSI(14) {lastRsi !== null ? lastRsi.toFixed(1) : '—'}
                </span>
                <svg viewBox={`0 0 ${chartW} 60`} preserveAspectRatio="none" className="flex-1 h-full w-full">
                  <line x1={0} x2={chartW} y1={18} y2={18} stroke="#2e3440" strokeDasharray="2 3" strokeWidth={0.8} />
                  <line x1={0} x2={chartW} y1={42} y2={42} stroke="#2e3440" strokeDasharray="2 3" strokeWidth={0.8} />
                  <path
                    d={(() => {
                      const pts: string[] = [];
                      for (let i = 0; i < visibleCandles.length; i++) {
                        const val = rsi14[startIdx + i];
                        if (val === null || val === undefined) continue;
                        const x = i * stepX + stepX / 2;
                        const y = 60 - (Math.max(0, Math.min(100, val)) / 100) * 60;
                        pts.push(`${pts.length === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`);
                      }
                      return pts.join(' ');
                    })()}
                    fill="none"
                    stroke="#a78bfa"
                    strokeWidth={1.1}
                  />
                </svg>
                <div className="w-[68px] shrink-0 h-full border-l border-zinc-900 flex flex-col justify-between py-1 pr-1.5 text-right font-mono text-[8.5px] text-zinc-500">
                  <span>70</span>
                  <span>30</span>
                </div>
              </div>
            )}

            {/* Quick Buy / Sell Bar */}
            <div className="px-3 py-2 bg-[#0a0c0e] border-t border-zinc-800 flex items-center gap-2 shrink-0">
              <button
                type="button"
                disabled={isBlown}
                onClick={() => handlePlaceOrder('SELL')}
                className="flex-1 py-2 rounded bg-[#ef5350] hover:bg-rose-500 disabled:bg-zinc-800 disabled:text-zinc-500 text-white font-black text-[11px] flex flex-col items-center leading-tight cursor-pointer"
              >
                <span>SELL</span>
                <span className="font-mono text-[10px] font-normal">{formatM9Price(selectedSymbol, currentQuote.bid)}</span>
              </button>
              <div className="w-20 text-center">
                <span className="block text-[8.5px] text-zinc-500 font-bold uppercase">Lot</span>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  value={lotSize}
                  onChange={(e) => setLotSize(e.target.value)}
                  className="w-full bg-zinc-900 border border-zinc-700 rounded text-center text-[11px] font-mono font-bold text-white py-1 outline-none"
                />
              </div>
              <button
                type="button"
                disabled={isBlown}
                onClick={() => handlePlaceOrder('BUY')}
                className="flex-1 py-2 rounded bg-[#26a69a] hover:bg-teal-500 disabled:bg-zinc-800 disabled:text-zinc-500 text-white font-black text-[11px] flex flex-col items-center leading-tight cursor-pointer"
              >
                <span>BUY</span>
                <span className="font-mono text-[10px] font-normal">{formatM9Price(selectedSymbol, currentQuote.ask)}</span>
              </button>
            </div>
          </div>
        )}

        {/* ==================== TAB: TRADE ==================== */}
        {activeTab === 'trade' && (
          <div className="flex-1 bg-black p-3 space-y-3">
            {/* Balance / Equity / Margin Summary */}
            <div className="bg-[#0d1116] border border-zinc-800 rounded-xl p-3 space-y-1.5 font-mono text-[11px]">
              <div className="flex items-center justify-between pb-1.5 border-b border-zinc-800">
                <span className="text-zinc-400 font-sans font-bold">Floating P/L</span>
                <span
                  className={`text-sm font-black tabular-nums ${
                    floatingPnlUsd >= 0 ? 'text-[#26a69a]' : 'text-[#ef5350]'
                  }`}
                >
                  {floatingPnlUsd >= 0 ? '+' : ''}
                  {formatM9Money(floatingPnlUsd, currency)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-500 font-sans">Balance</span>
                <span className="text-white tabular-nums">{formatM9Money(balanceUsd, currency)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-500 font-sans">Equity</span>
                <span className="text-white tabular-nums">{formatM9Money(equityUsd, currency)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-500 font-sans">Margin</span>
                <span className="text-zinc-300 tabular-nums">{formatM9Money(usedMarginUsd, currency)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-500 font-sans">Free Margin</span>
                <span className="text-zinc-300 tabular-nums">{formatM9Money(freeMarginUsd, currency)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-500 font-sans">Margin Level</span>
                <span
                  className={`tabular-nums font-bold ${
                    marginLevelPct !== null && marginLevelPct < 80 ? 'text-rose-400' : 'text-zinc-200'
                  }`}
                >
                  {marginLevelPct !== null ? `${marginLevelPct.toFixed(1)}%` : '—'}
                </span>
              </div>
            </div>

            {/* Open Positions */}
            <div className="flex items-center justify-between px-0.5">
              <h3 className="text-[11px] font-bold text-zinc-400 uppercase">
                Positions ({accountPositions.length})
              </h3>
              {!isBlown && (
                <button
                  type="button"
                  onClick={() => {
                    setOrderErr(null);
                    setOrderModalOpen(true);
                  }}
                  className="text-[10.5px] font-bold text-sky-400 hover:text-sky-300 cursor-pointer"
                >
                  + New Order
                </button>
              )}
            </div>

            {accountPositions.length === 0 ? (
              <div className="bg-[#0d1116] border border-zinc-800 rounded-xl p-6 text-center text-xs text-zinc-500">
                No open positions.
              </div>
            ) : (
              <div className="space-y-2">
                {accountPositions.map((pos) => {
                  const q = quotes[pos.symbol] || { bid: pos.openPrice, ask: pos.openPrice };
                  const pnl = calcPositionPnlUsd(pos, q.bid, q.ask);
                  return (
                    <div
                      key={pos.id}
                      className="bg-[#0d1116] border border-zinc-800 rounded-xl p-3 space-y-2"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-black text-white">{pos.symbol.replace('/', '')}</span>
                            <span
                              className={`text-[10px] font-black uppercase ${
                                pos.side === 'BUY' ? 'text-sky-400' : 'text-rose-400'
                              }`}
                            >
                              {pos.side} {pos.lots.toFixed(2)}
                            </span>
                          </div>
                          <p className="text-[10px] font-mono text-zinc-500 mt-0.5">
                            {formatM9Price(pos.symbol, pos.openPrice)} →{' '}
                            {formatM9Price(pos.symbol, pos.side === 'BUY' ? q.bid : q.ask)}
                          </p>
                          <p className="text-[9.5px] font-mono text-zinc-500 mt-0.5">
                            SL: {pos.sl !== null ? formatM9Price(pos.symbol, pos.sl) : '—'} · TP:{' '}
                            {pos.tp !== null ? formatM9Price(pos.symbol, pos.tp) : '—'}
                          </p>
                        </div>
                        <span
                          className={`text-sm font-mono font-black tabular-nums ${
                            pnl >= 0 ? 'text-[#26a69a]' : 'text-[#ef5350]'
                          }`}
                        >
                          {pnl >= 0 ? '+' : ''}
                          {formatM9Money(pnl, currency)}
                        </span>
                      </div>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingPos(pos);
                            setEditSl(pos.sl !== null ? String(pos.sl) : '');
                            setEditTp(pos.tp !== null ? String(pos.tp) : '');
                          }}
                          className="flex-1 py-1.5 rounded bg-zinc-800 hover:bg-zinc-700 text-[10.5px] font-bold text-zinc-200 cursor-pointer"
                        >
                          Modify SL/TP
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const next = closeM9Position(pos.id, q.bid, q.ask, 'MANUAL');
                            setStore(next);
                            showToast(`Closed ${pos.symbol} (${pnl >= 0 ? '+' : ''}$${pnl.toFixed(2)})`);
                          }}
                          className="flex-1 py-1.5 rounded bg-rose-600/80 hover:bg-rose-600 text-[10.5px] font-bold text-white cursor-pointer"
                        >
                          Close
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ==================== TAB: HISTORY ==================== */}
        {activeTab === 'history' && (
          <div className="flex-1 bg-black p-3 space-y-3">
            <div className="grid grid-cols-3 gap-2">
              <div className="bg-[#0d1116] border border-zinc-800 rounded-xl p-2.5 text-center">
                <p className="text-[9.5px] text-zinc-500 uppercase font-bold">Net Profit</p>
                <p
                  className={`text-xs font-mono font-black mt-0.5 tabular-nums ${
                    totalNetProfit >= 0 ? 'text-[#26a69a]' : 'text-[#ef5350]'
                  }`}
                >
                  {totalNetProfit >= 0 ? '+' : ''}
                  {formatM9Money(totalNetProfit, currency)}
                </p>
              </div>
              <div className="bg-[#0d1116] border border-zinc-800 rounded-xl p-2.5 text-center">
                <p className="text-[9.5px] text-zinc-500 uppercase font-bold">Win Rate</p>
                <p className="text-xs font-mono font-black text-white mt-0.5 tabular-nums">
                  {winRatePct.toFixed(0)}%
                </p>
              </div>
              <div className="bg-[#0d1116] border border-zinc-800 rounded-xl p-2.5 text-center">
                <p className="text-[9.5px] text-zinc-500 uppercase font-bold">Fees/Swap</p>
                <p className="text-xs font-mono font-black text-zinc-300 mt-0.5 tabular-nums">
                  -{formatM9Money(totalCommSwap, currency)}
                </p>
              </div>
            </div>

            {accountHistory.length === 0 ? (
              <div className="bg-[#0d1116] border border-zinc-800 rounded-xl p-6 text-center text-xs text-zinc-500">
                No closed trades yet.
              </div>
            ) : (
              <div className="space-y-1.5">
                {accountHistory.map((tr) => (
                  <div
                    key={tr.id}
                    className="bg-[#0d1116] border border-zinc-800 rounded-xl px-3 py-2.5 flex items-center justify-between gap-2"
                  >
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-black text-white">{tr.symbol.replace('/', '')}</span>
                        <span className={`text-[10px] font-bold ${tr.side === 'BUY' ? 'text-sky-400' : 'text-rose-400'}`}>
                          {tr.side} {tr.lots.toFixed(2)}
                        </span>
                        <span
                          className={`px-1.5 py-0.5 rounded text-[8.5px] font-black ${
                            tr.closeReason === 'STOP OUT'
                              ? 'bg-rose-500/25 text-rose-300'
                              : tr.closeReason === 'TP'
                                ? 'bg-emerald-500/20 text-emerald-300'
                                : 'bg-zinc-800 text-zinc-400'
                          }`}
                        >
                          {tr.closeReason}
                        </span>
                      </div>
                      <p className="text-[9.5px] font-mono text-zinc-500 mt-0.5">
                        {formatM9Price(tr.symbol, tr.openPrice)} → {formatM9Price(tr.symbol, tr.closePrice)} · fee ${tr.commissionUsd.toFixed(2)}
                      </p>
                    </div>
                    <span
                      className={`text-xs font-mono font-black tabular-nums ${
                        tr.profitUsd >= 0 ? 'text-[#26a69a]' : 'text-[#ef5350]'
                      }`}
                    >
                      {tr.profitUsd >= 0 ? '+' : ''}
                      {formatM9Money(tr.profitUsd, currency)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ==================== TAB: SETTINGS ==================== */}
        {activeTab === 'settings' && (
          <div className="flex-1 bg-black p-3 space-y-3">
            {/* Active Account Card */}
            <div className="bg-[#0d1116] border border-zinc-800 rounded-xl p-3.5 space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-[10px] text-zinc-500 uppercase font-bold">Active Trading Account</p>
                  <p className="text-sm font-black text-white mt-0.5">
                    {activeAccount?.label} <span className="font-mono text-sky-400">{activeAccount?.id}</span>
                  </p>
                  <p className="text-[10.5px] text-zinc-400">
                    Leverage 1:{activeAccount?.leverage} · {activeAccount?.baseCurrency} · Status:{' '}
                    <span className={isBlown ? 'text-rose-400 font-bold' : 'text-emerald-400 font-bold'}>
                      {activeAccount?.status.toUpperCase()}
                    </span>
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-[10px] text-zinc-500 uppercase font-bold">Balance</p>
                  <p className="text-base font-mono font-black text-white tabular-nums">
                    {formatM9Money(balanceUsd, currency)}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-2">
                <button
                  type="button"
                  disabled={isBlown}
                  onClick={() => {
                    setDepositErr(null);
                    setDepositPickerOpen(true);
                  }}
                  className="py-2.5 rounded-lg bg-[#26a69a] hover:bg-teal-500 disabled:bg-zinc-800 disabled:text-zinc-500 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <ArrowDownLeft className="w-4 h-4" /> Deposit
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setWithdrawErr(null);
                    setWithdrawMsg(null);
                    setWithdrawOpen(true);
                  }}
                  className="py-2.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <ArrowUpRight className="w-4 h-4" /> Withdraw
                </button>
              </div>
            </div>

            {/* Accounts List (Active + Archived / Blown Read-Only) */}
            <div className="bg-[#0d1116] border border-zinc-800 rounded-xl p-3 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-zinc-300 flex items-center gap-1.5">
                  <Archive className="w-3.5 h-3.5 text-zinc-400" /> Accounts ({store.accounts.length})
                </span>
                <button
                  type="button"
                  onClick={() => setNewAcctOpen(true)}
                  className="text-[10.5px] font-bold text-sky-400 hover:text-sky-300 cursor-pointer flex items-center gap-1"
                >
                  <Plus className="w-3 h-3" /> Open New Account
                </button>
              </div>

              <div className="space-y-1.5">
                {store.accounts.map((a) => {
                  const selected = a.id === activeAccount?.id;
                  return (
                    <button
                      key={a.id}
                      type="button"
                      onClick={() => setStore(selectActiveM9Account(a.id))}
                      className={`w-full p-2.5 rounded-lg border text-left flex items-center justify-between transition cursor-pointer ${
                        selected
                          ? 'bg-zinc-900 border-sky-500/60'
                          : 'bg-zinc-950 border-zinc-800 hover:border-zinc-700'
                      }`}
                    >
                      <div>
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-bold text-white">{a.label}</span>
                          <span className="text-[10px] font-mono text-zinc-400">{a.id}</span>
                          {a.status === 'blown' && (
                            <span className="px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-300 text-[8.5px] font-black uppercase">
                              Blown
                            </span>
                          )}
                        </div>
                        <p className="text-[10px] text-zinc-500">
                          1:{a.leverage} · {a.baseCurrency}
                        </p>
                      </div>
                      <span className="text-xs font-mono font-bold text-white tabular-nums">
                        {formatM9Money(a.balanceUsd, a.baseCurrency)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Transfer Logs */}
            {store.transferLogs.length > 0 && (
              <div className="bg-[#0d1116] border border-zinc-800 rounded-xl p-3 space-y-2">
                <p className="text-[11px] font-bold text-zinc-300">Recent Transfers</p>
                <div className="space-y-1.5">
                  {store.transferLogs.slice(0, 10).map((lg) => (
                    <div key={lg.id} className="flex items-center justify-between text-[10.5px] bg-zinc-950 border border-zinc-800 rounded-lg px-2.5 py-2">
                      <div className="min-w-0">
                        <p className="font-bold text-zinc-200 capitalize">
                          {lg.kind} · {lg.method}
                        </p>
                        <p className="text-[9.5px] font-mono text-zinc-500 truncate">{lg.destination}</p>
                      </div>
                      <span className={`font-mono font-bold tabular-nums ${lg.kind === 'deposit' ? 'text-[#26a69a]' : 'text-sky-400'}`}>
                        {lg.kind === 'deposit' ? '+' : '-'}${lg.amountUsd.toFixed(2)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Bottom MT5-Style Navigation Bar */}
      <div className="h-14 bg-[#0a0c0e] border-t border-zinc-800 flex items-center justify-around shrink-0">
        {(
          [
            { id: 'quotes', label: 'Quotes', icon: ArrowUpDown },
            { id: 'charts', label: 'Charts', icon: BarChart2 },
            { id: 'trade', label: 'Trade', icon: TrendingUp },
            { id: 'history', label: 'History', icon: History },
            { id: 'settings', label: 'Settings', icon: Settings },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`flex flex-col items-center justify-center gap-0.5 flex-1 h-full cursor-pointer transition ${
                active ? 'text-sky-400' : 'text-zinc-500 hover:text-zinc-300'
              }`}
            >
              <div className="relative">
                <Icon className="w-4.5 h-4.5" />
                {item.id === 'trade' && accountPositions.length > 0 && (
                  <span className="absolute -top-1 -right-2 px-1 rounded-full bg-sky-500 text-black text-[8px] font-black leading-tight">
                    {accountPositions.length}
                  </span>
                )}
              </div>
              <span className="text-[9.5px] font-bold">{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* ==================== MODAL: NEW ORDER ==================== */}
      {orderModalOpen && (
        <div className="absolute inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="bg-[#11151b] border border-zinc-700 rounded-2xl w-full max-w-[330px] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-black text-white">{selectedSymbol} Market Order</span>
              <button type="button" onClick={() => setOrderModalOpen(false)} className="text-zinc-400 hover:text-white cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex items-center justify-between bg-zinc-950 rounded-xl px-3 py-2 border border-zinc-800">
              <button
                type="button"
                onClick={() => setLotSize(String(Math.max(0.01, Number(((parseFloat(lotSize) || 0.1) - 0.05).toFixed(2)))))}
                className="p-1 text-zinc-400 hover:text-white cursor-pointer"
              >
                <Minus className="w-4 h-4" />
              </button>
              <input
                type="number"
                step="0.01"
                min="0.01"
                value={lotSize}
                onChange={(e) => setLotSize(e.target.value)}
                className="w-24 text-center bg-transparent text-white font-mono font-black text-sm outline-none"
              />
              <button
                type="button"
                onClick={() => setLotSize(String(Number(((parseFloat(lotSize) || 0.1) + 0.05).toFixed(2))))}
                className="p-1 text-zinc-400 hover:text-white cursor-pointer"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[10px] text-rose-400 font-bold uppercase block mb-1">Stop Loss (SL)</label>
                <input
                  type="number"
                  step="any"
                  value={slInput}
                  onChange={(e) => setSlInput(e.target.value)}
                  placeholder="Optional"
                  className="w-full px-2.5 py-2 rounded-lg bg-zinc-950 border border-zinc-700 text-xs font-mono text-white outline-none"
                />
              </div>
              <div>
                <label className="text-[10px] text-emerald-400 font-bold uppercase block mb-1">Take Profit (TP)</label>
                <input
                  type="number"
                  step="any"
                  value={tpInput}
                  onChange={(e) => setTpInput(e.target.value)}
                  placeholder="Optional"
                  className="w-full px-2.5 py-2 rounded-lg bg-zinc-950 border border-zinc-700 text-xs font-mono text-white outline-none"
                />
              </div>
            </div>
            {orderErr && <p className="text-[11px] text-rose-400">{orderErr}</p>}
            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                disabled={isBlown}
                onClick={() => handlePlaceOrder('SELL')}
                className="py-2.5 rounded-xl bg-[#ef5350] hover:bg-rose-500 disabled:bg-zinc-800 text-white font-black text-xs cursor-pointer"
              >
                SELL {formatM9Price(selectedSymbol, currentQuote.bid)}
              </button>
              <button
                type="button"
                disabled={isBlown}
                onClick={() => handlePlaceOrder('BUY')}
                className="py-2.5 rounded-xl bg-[#26a69a] hover:bg-teal-500 disabled:bg-zinc-800 text-white font-black text-xs cursor-pointer"
              >
                BUY {formatM9Price(selectedSymbol, currentQuote.ask)}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================== MODAL: MODIFY SL/TP ==================== */}
      {editingPos && (
        <div className="absolute inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="bg-[#11151b] border border-zinc-700 rounded-2xl w-full max-w-[300px] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-black text-white">Modify {editingPos.symbol}</span>
              <button type="button" onClick={() => setEditingPos(null)} className="text-zinc-400 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[10px] text-rose-400 font-bold block mb-1">SL</label>
                <input
                  type="number"
                  step="any"
                  value={editSl}
                  onChange={(e) => setEditSl(e.target.value)}
                  className="w-full px-2.5 py-2 rounded-lg bg-zinc-950 border border-zinc-700 text-xs font-mono text-white outline-none"
                />
              </div>
              <div>
                <label className="text-[10px] text-emerald-400 font-bold block mb-1">TP</label>
                <input
                  type="number"
                  step="any"
                  value={editTp}
                  onChange={(e) => setEditTp(e.target.value)}
                  className="w-full px-2.5 py-2 rounded-lg bg-zinc-950 border border-zinc-700 text-xs font-mono text-white outline-none"
                />
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                const sl = editSl.trim() ? parseFloat(editSl) : null;
                const tp = editTp.trim() ? parseFloat(editTp) : null;
                const next = modifyM9PositionSlTp(editingPos.id, sl, tp);
                setStore(next);
                setEditingPos(null);
                showToast('Position updated.');
              }}
              className="w-full py-2.5 rounded-xl bg-sky-600 text-white font-bold text-xs cursor-pointer"
            >
              Save Changes
            </button>
          </div>
        </div>
      )}

      {/* ==================== MODAL: OPEN NEW ACCOUNT ==================== */}
      {newAcctOpen && (
        <div className="absolute inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <form onSubmit={handleCreateAccount} className="bg-[#11151b] border border-zinc-700 rounded-2xl w-full max-w-[330px] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-black text-white">Open New Account</span>
              <button type="button" onClick={() => setNewAcctOpen(false)} className="text-zinc-400 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div>
              <label className="text-[10px] text-zinc-400 font-bold block mb-1">Account Label</label>
              <input
                type="text"
                value={newAcctLabel}
                onChange={(e) => setNewAcctLabel(e.target.value)}
                placeholder="e.g. Swing Funded"
                className="w-full px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-700 text-xs text-white outline-none"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[10px] text-zinc-400 font-bold block mb-1">Leverage</label>
                <select
                  value={newAcctLeverage}
                  onChange={(e) => setNewAcctLeverage(Number(e.target.value) as M9Leverage)}
                  className="w-full px-2.5 py-2 rounded-lg bg-zinc-950 border border-zinc-700 text-xs text-white outline-none"
                >
                  <option value={50}>1:50</option>
                  <option value={100}>1:100</option>
                  <option value={500}>1:500</option>
                </select>
              </div>
              <div>
                <label className="text-[10px] text-zinc-400 font-bold block mb-1">Base Currency</label>
                <select
                  value={newAcctCurrency}
                  onChange={(e) => setNewAcctCurrency(e.target.value as M9BaseCurrency)}
                  className="w-full px-2.5 py-2 rounded-lg bg-zinc-950 border border-zinc-700 text-xs text-white outline-none"
                >
                  <option value="USD">USD</option>
                  <option value="NGN">NGN</option>
                </select>
              </div>
            </div>
            <p className="text-[10.5px] text-zinc-400">
              New accounts start at <span className="text-white font-bold">$0.00</span>. Fund it from Polynational or BTCgo after opening.
            </p>
            <button type="submit" className="w-full py-2.5 rounded-xl bg-sky-600 text-white font-bold text-xs cursor-pointer">
              Create Account
            </button>
          </form>
        </div>
      )}

      {/* ==================== MODAL: DEPOSIT PICKER ==================== */}
      {depositPickerOpen && !store.depositSession && (
        <div className="absolute inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <form onSubmit={handleStartDeposit} className="bg-[#11151b] border border-zinc-700 rounded-2xl w-full max-w-[330px] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-black text-white">Deposit Funds</span>
              <button type="button" onClick={() => setDepositPickerOpen(false)} className="text-zinc-400 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setDepositMethod('polynational')}
                className={`py-2.5 rounded-xl border text-xs font-bold cursor-pointer ${
                  depositMethod === 'polynational'
                    ? 'bg-sky-500/20 border-sky-400 text-sky-300'
                    : 'bg-zinc-950 border-zinc-800 text-zinc-400'
                }`}
              >
                Polynational
              </button>
              <button
                type="button"
                onClick={() => setDepositMethod('crypto')}
                className={`py-2.5 rounded-xl border text-xs font-bold cursor-pointer ${
                  depositMethod === 'crypto'
                    ? 'bg-amber-500/20 border-amber-400 text-amber-300'
                    : 'bg-zinc-950 border-zinc-800 text-zinc-400'
                }`}
              >
                Crypto (BTC)
              </button>
            </div>
            <div>
              <label className="text-[10px] text-zinc-400 font-bold block mb-1">
                Amount (USD · Min ${M9_MIN_DEPOSIT_USD})
              </label>
              <input
                type="number"
                step="1"
                min={M9_MIN_DEPOSIT_USD}
                value={depositAmount}
                onChange={(e) => setDepositAmount(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-700 text-xs font-mono text-white outline-none"
              />
            </div>
            {depositErr && <p className="text-[11px] text-rose-400">{depositErr}</p>}
            <button type="submit" className="w-full py-2.5 rounded-xl bg-[#26a69a] text-white font-bold text-xs cursor-pointer">
              Generate Payment Details
            </button>
          </form>
        </div>
      )}

      {/* ==================== PERSISTENT ACTIVE DEPOSIT MODAL ==================== */}
      {store.depositSession && (
        <div className="absolute inset-0 z-50 bg-black/85 flex items-center justify-center p-4">
          <div className="bg-[#11151b] border border-emerald-500/40 rounded-2xl w-full max-w-[350px] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Activity className="w-4 h-4 text-[#26a69a]" />
                <span className="text-sm font-black text-white">
                  Awaiting {store.depositSession.method === 'polynational' ? 'Polynational' : 'BTC'} Deposit
                </span>
              </div>
              <span className="px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 text-[9.5px] font-bold">
                Active
              </span>
            </div>

            <div className="bg-zinc-950 border border-zinc-800 rounded-xl p-3 space-y-2 text-[11px]">
              <div className="flex justify-between">
                <span className="text-zinc-500">Account Name</span>
                <span className="text-white font-bold">{store.depositSession.accountName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-500">Channel</span>
                <span className="text-zinc-200 font-semibold">{store.depositSession.bankName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-500">Amount (USD)</span>
                <span className="text-emerald-400 font-mono font-black">${store.depositSession.amountUsd.toFixed(2)}</span>
              </div>
              {store.depositSession.method === 'crypto' && store.depositSession.btcAmount && (
                <div className="flex justify-between">
                  <span className="text-zinc-500">Exact BTC</span>
                  <span className="text-amber-300 font-mono font-black">{store.depositSession.btcAmount.toFixed(8)} BTC</span>
                </div>
              )}
              <div className="pt-1 border-t border-zinc-800">
                <span className="text-[10px] text-zinc-500 block mb-1">
                  {store.depositSession.method === 'polynational' ? 'Account Number / IBAN' : 'BTC Deposit Address'}
                </span>
                <div className="flex items-center gap-2">
                  <span className="flex-1 text-[10.5px] font-mono text-white break-all bg-zinc-900 p-2 rounded-lg">
                    {store.depositSession.targetAccountOrAddress}
                  </span>
                  <button
                    type="button"
                    onClick={() => copyText('dep_addr', store.depositSession!.targetAccountOrAddress)}
                    className="p-2 rounded-lg bg-zinc-800 text-white cursor-pointer shrink-0"
                  >
                    {copiedId === 'dep_addr' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>
            </div>

            <p className="text-[10.5px] text-zinc-400 leading-relaxed">
              {store.depositSession.method === 'polynational'
                ? 'Open Polynational Bank, send a USD wire to this exact account number and amount, then return here.'
                : 'Open BTCgo, send BTC to this exact address and amount, then return here.'}
            </p>
            {depositStatusMsg && <p className="text-[10.5px] text-amber-300">{depositStatusMsg}</p>}

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  cancelM9DepositSession();
                  setStore(readM9Store());
                }}
                className="flex-1 py-2 rounded-xl bg-zinc-800 text-zinc-300 text-xs font-bold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  const res = checkAndVerifyM9Deposit();
                  if (res.verified) {
                    setStore(res.store);
                    showToast(res.message || 'Deposit confirmed!');
                  } else {
                    setDepositStatusMsg('Transfer not detected yet. Waiting automatically...');
                  }
                }}
                className="flex-1 py-2 rounded-xl bg-[#26a69a] text-white text-xs font-bold flex items-center justify-center gap-1 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" /> Check Payment
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================== MODAL: WITHDRAW ==================== */}
      {withdrawOpen && (
        <div className="absolute inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <form onSubmit={handleWithdrawSubmit} className="bg-[#11151b] border border-zinc-700 rounded-2xl w-full max-w-[330px] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-black text-white">Withdraw Funds</span>
              <button type="button" onClick={() => setWithdrawOpen(false)} className="text-zinc-400 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setWithdrawDest('polynational')}
                className={`py-2 rounded-xl border text-xs font-bold cursor-pointer ${
                  withdrawDest === 'polynational'
                    ? 'bg-sky-500/20 border-sky-400 text-sky-300'
                    : 'bg-zinc-950 border-zinc-800 text-zinc-400'
                }`}
              >
                Polynational
              </button>
              <button
                type="button"
                onClick={() => setWithdrawDest('btcgo')}
                className={`py-2 rounded-xl border text-xs font-bold cursor-pointer ${
                  withdrawDest === 'btcgo'
                    ? 'bg-amber-500/20 border-amber-400 text-amber-300'
                    : 'bg-zinc-950 border-zinc-800 text-zinc-400'
                }`}
              >
                BTCgo
              </button>
            </div>
            <div>
              <label className="text-[10px] text-zinc-400 font-bold block mb-1">
                Amount (USD · Max ${balanceUsd.toFixed(2)})
              </label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                max={balanceUsd || 0}
                value={withdrawAmt}
                onChange={(e) => setWithdrawAmt(e.target.value)}
                placeholder="0.00"
                className="w-full px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-700 text-xs font-mono text-white outline-none"
              />
            </div>
            <div>
              <label className="text-[10px] text-zinc-400 font-bold block mb-1">
                {withdrawDest === 'polynational' ? 'SWIFT Routing Terminal' : 'Exact BTC Address'}
              </label>
              <input
                type="text"
                value={withdrawTarget}
                onChange={(e) => setWithdrawTarget(e.target.value)}
                placeholder={withdrawDest === 'polynational' ? 'Enter exact terminal' : 'bc1q...'}
                className="w-full px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-700 text-xs font-mono text-white outline-none"
              />
            </div>
            {withdrawErr && <p className="text-[11px] text-rose-400">{withdrawErr}</p>}
            {withdrawMsg && <p className="text-[11px] text-emerald-400">{withdrawMsg}</p>}
            <button type="submit" className="w-full py-2.5 rounded-xl bg-sky-600 text-white font-bold text-xs cursor-pointer">
              Confirm Withdrawal
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
