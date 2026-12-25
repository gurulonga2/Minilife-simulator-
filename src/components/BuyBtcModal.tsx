import React, { useEffect, useState } from 'react';
import { Bitcoin, Loader2, X, ArrowRight, CheckCircle2 } from 'lucide-react';
import {
  FiatPayCurrency,
  formatFiatValue,
  getCurrencySymbol,
  getFiatPerUsd,
  getLiveBtcMarketRate,
} from '../lib/buyBtc';

interface BuyBtcModalProps {
  open: boolean;
  onClose: () => void;
  sourceApp: 'MoniPay' | 'Polynational';
  /** Available balance map keyed by fiat currency */
  balances: Partial<Record<FiatPayCurrency, number>>;
  /** Currencies allowed to purchase with */
  allowedCurrencies: FiatPayCurrency[];
  defaultCurrency: FiatPayCurrency;
  accentClass?: string;
  onConfirmPurchase: (params: {
    fiatCurrency: FiatPayCurrency;
    fiatAmount: number;
    usdAmount: number;
    btcAmount: number;
    btcPriceAtTx: number;
  }) => void;
}

export const BuyBtcModal: React.FC<BuyBtcModalProps> = ({
  open,
  onClose,
  sourceApp,
  balances,
  allowedCurrencies,
  defaultCurrency,
  onConfirmPurchase,
}) => {
  const [payCurrency, setPayCurrency] = useState<FiatPayCurrency>(defaultCurrency);
  const [inputMode, setInputMode] = useState<'USD' | 'BTC'>('USD');
  const [amountText, setAmountText] = useState('');
  const [liveRate, setLiveRate] = useState<number>(() => getLiveBtcMarketRate());
  const [stage, setStage] = useState<'input' | 'loading' | 'queued'>('input');

  useEffect(() => {
    if (!open) {
      setStage('input');
      setAmountText('');
      return;
    }
    setPayCurrency(defaultCurrency);
    setLiveRate(getLiveBtcMarketRate());
    const id = window.setInterval(() => {
      setLiveRate(getLiveBtcMarketRate());
    }, 2500);
    return () => window.clearInterval(id);
  }, [open, defaultCurrency]);

  if (!open) return null;

  const rawNum = parseFloat(amountText);
  const validNum = Number.isFinite(rawNum) && rawNum > 0 ? rawNum : 0;

  const usdAmount = inputMode === 'USD' ? validNum : validNum * liveRate;
  const btcAmount = inputMode === 'BTC' ? validNum : liveRate > 0 ? validNum / liveRate : 0;
  const fiatCost = usdAmount * getFiatPerUsd(payCurrency);
  const availableBal = Number(balances[payCurrency] ?? 0);
  const hasEnoughBalance = validNum > 0 && fiatCost <= availableBal + 0.001;
  const insufficient = validNum > 0 && fiatCost > availableBal + 0.001;

  const handleNext = () => {
    if (!hasEnoughBalance || stage !== 'input') return;
    setStage('loading');
    const captured = {
      fiatCurrency: payCurrency,
      fiatAmount: Number(fiatCost.toFixed(2)),
      usdAmount: Number(usdAmount.toFixed(2)),
      btcAmount: Number(btcAmount.toFixed(8)),
      btcPriceAtTx: liveRate,
    };
    // Loads for 2 seconds, then triggers the background 3-second BTCgo credit
    window.setTimeout(() => {
      onConfirmPurchase(captured);
      setStage('queued');
      window.setTimeout(() => {
        setStage('input');
        setAmountText('');
        onClose();
      }, 650);
    }, 2000);
  };

  return (
    <div className="absolute inset-0 z-[95] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn">
      <div className="w-full max-w-[330px] rounded-3xl bg-zinc-950 border border-white/15 text-white p-5 shadow-2xl space-y-4">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl bg-amber-500/20 border border-amber-400/30 flex items-center justify-center text-amber-400">
              <Bitcoin className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-black tracking-tight leading-none">Buy BTC</h3>
              <p className="text-[10px] text-zinc-400 mt-0.5">
                Live BTCgo Rate · ${liveRate.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={stage === 'loading'}
            className="w-8 h-8 rounded-full bg-zinc-900 hover:bg-zinc-800 text-zinc-300 flex items-center justify-center cursor-pointer disabled:opacity-40"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {stage === 'loading' ? (
          <div className="py-10 flex flex-col items-center justify-center gap-3 text-center">
            <Loader2 className="w-8 h-8 text-amber-400 animate-spin" />
            <p className="text-xs font-bold text-white">Processing your BTC order...</p>
            <p className="text-[10.5px] text-zinc-400">
              Converting {formatFiatValue(fiatCost, payCurrency)} → {btcAmount.toFixed(8)} BTC
            </p>
          </div>
        ) : stage === 'queued' ? (
          <div className="py-10 flex flex-col items-center justify-center gap-2.5 text-center">
            <CheckCircle2 className="w-9 h-9 text-emerald-400" />
            <p className="text-xs font-bold text-white">Order Submitted</p>
            <p className="text-[10.5px] text-zinc-400">
              BTCgo will be credited shortly.
            </p>
          </div>
        ) : (
          <>
            {/* Currency selector for Polynational (multiple international currencies) */}
            {allowedCurrencies.length > 1 && (
              <div>
                <label className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 block mb-1.5">
                  Pay With Currency
                </label>
                <div className="grid grid-cols-3 gap-1.5">
                  {allowedCurrencies.map((curr) => (
                    <button
                      key={curr}
                      type="button"
                      onClick={() => setPayCurrency(curr)}
                      className={`py-2 rounded-xl text-[11px] font-extrabold border transition cursor-pointer ${
                        payCurrency === curr
                          ? 'bg-amber-500 text-zinc-950 border-amber-400'
                          : 'bg-zinc-900 text-zinc-300 border-white/10 hover:bg-zinc-800'
                      }`}
                    >
                      {curr} ({getCurrencySymbol(curr)})
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Available Balance display */}
            <div className="rounded-2xl bg-zinc-900 border border-white/10 px-3.5 py-2.5 flex items-center justify-between text-[11px]">
              <span className="text-zinc-400 font-medium">{sourceApp} {payCurrency}</span>
              <span className="font-extrabold text-white tabular-nums">
                {formatFiatValue(availableBal, payCurrency)}
              </span>
            </div>

            {/* USD / BTC Toggle */}
            <div className="grid grid-cols-2 gap-1.5 bg-zinc-900 p-1 rounded-xl border border-white/10">
              {(['USD', 'BTC'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => {
                    setInputMode(m);
                    setAmountText('');
                  }}
                  className={`py-1.5 rounded-lg text-[11px] font-extrabold transition cursor-pointer ${
                    inputMode === m
                      ? 'bg-amber-500 text-zinc-950 shadow'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  Enter in {m}
                </button>
              ))}
            </div>

            {/* Amount Input */}
            <div>
              <label className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 block mb-1">
                Amount ({inputMode})
              </label>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-extrabold text-amber-400">
                  {inputMode === 'USD' ? '$' : '₿'}
                </span>
                <input
                  type="number"
                  step="any"
                  min="0"
                  value={amountText}
                  onChange={(e) => setAmountText(e.target.value)}
                  placeholder={inputMode === 'USD' ? '0.00' : '0.00000000'}
                  className="w-full bg-zinc-900 border border-white/15 focus:border-amber-400/70 rounded-xl pl-8 pr-3 py-2.5 text-sm font-mono font-bold text-white outline-none"
                />
              </div>
            </div>

            {/* Live Conversion Summary */}
            <div className="rounded-2xl bg-zinc-900/90 border border-white/10 p-3 space-y-1.5 text-[11px]">
              <div className="flex items-center justify-between">
                <span className="text-zinc-400">You receive</span>
                <span className="font-mono font-extrabold text-amber-400">
                  {btcAmount.toFixed(8)} BTC
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-zinc-400">USD equivalent</span>
                <span className="font-mono font-bold text-zinc-200">
                  {formatFiatValue(usdAmount, 'USD')}
                </span>
              </div>
              <div className="flex items-center justify-between pt-1.5 border-t border-white/10">
                <span className="text-zinc-300 font-bold">Cost in {payCurrency}</span>
                <span
                  className={`font-mono font-black ${
                    insufficient ? 'text-rose-400' : 'text-emerald-400'
                  }`}
                >
                  {formatFiatValue(fiatCost, payCurrency)}
                </span>
              </div>
            </div>

            {insufficient && (
              <p className="text-[10.5px] text-rose-400 font-semibold text-center">
                Insufficient {payCurrency} balance to complete this purchase.
              </p>
            )}

            <button
              type="button"
              disabled={!hasEnoughBalance}
              onClick={handleNext}
              className={`w-full py-3 rounded-2xl text-xs font-black flex items-center justify-center gap-1.5 transition ${
                hasEnoughBalance
                  ? 'bg-amber-500 hover:bg-amber-400 text-zinc-950 cursor-pointer active:scale-[0.98]'
                  : 'bg-zinc-800 text-zinc-500 cursor-not-allowed opacity-70'
              }`}
            >
              <span>Next</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </>
        )}
      </div>
    </div>
  );
};
