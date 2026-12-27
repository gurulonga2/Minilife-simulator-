import { getLiveBtcPrice } from './kash';
import { getSimulatedTime } from './time';
import { pushSystemNotification } from './notifications';

export const BTC_USD_TO_NGN_RATE = 1550;
export const BTC_EUR_PER_USD = 0.92;
export const BTC_GBP_PER_USD = 0.78;

export type FiatPayCurrency = 'NGN' | 'USD' | 'EUR' | 'GBP';

export function getLiveBtcMarketRate(): number {
  return getLiveBtcPrice();
}

export function getFiatPerUsd(currency: FiatPayCurrency): number {
  switch (currency) {
    case 'NGN':
      return BTC_USD_TO_NGN_RATE;
    case 'EUR':
      return BTC_EUR_PER_USD;
    case 'GBP':
      return BTC_GBP_PER_USD;
    case 'USD':
    default:
      return 1;
  }
}

export function getCurrencySymbol(currency: FiatPayCurrency): string {
  switch (currency) {
    case 'NGN':
      return '₦';
    case 'EUR':
      return '€';
    case 'GBP':
      return '£';
    case 'USD':
    default:
      return '$';
  }
}

export function formatFiatValue(amount: number, currency: FiatPayCurrency): string {
  const sym = getCurrencySymbol(currency);
  const safe = Number.isFinite(amount) ? amount : 0;
  return `${sym}${safe.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function creditBtcgoFromPurchase(params: {
  sourceApp: 'MoniPay' | 'Polynational';
  fiatCurrency: FiatPayCurrency;
  fiatAmount: number;
  usdAmount: number;
  btcAmount: number;
  btcPriceAtTx: number;
  accountHolder: string;
}): { refId: string; newBtcBalance: number } {
  const nowMs = getSimulatedTime();
  const d = new Date(nowMs);
  const timeStr =
    d.toLocaleDateString([], { month: 'short', day: 'numeric' }) +
    ', ' +
    d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const emailTime = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const refId = `BTC-BUY-${Math.floor(100000 + Math.random() * 900000)}`;

  // Credit BTCgo balance
  let nextBtc = params.btcAmount;
  try {
    const rawBal = localStorage.getItem('btcgo_btc_balance');
    const curBal = rawBal ? parseFloat(rawBal) || 0 : 0;
    nextBtc = Number((curBal + params.btcAmount).toFixed(8));
    localStorage.setItem('btcgo_btc_balance', String(nextBtc));
  } catch {
    // ignore
  }

  // Record BTCgo transaction
  try {
    const rawTxs = localStorage.getItem('btcgo_transactions');
    const existing = rawTxs ? JSON.parse(rawTxs) : [];
    const newTx = {
      id: `btc_buy_${nowMs}_${Math.floor(Math.random() * 999)}`,
      type: 'buy',
      btcAmount: Number(params.btcAmount.toFixed(8)),
      usdAmount: Number(params.usdAmount.toFixed(2)),
      btcPriceAtTx: params.btcPriceAtTx,
      source: `${params.sourceApp} (${params.fiatCurrency})`,
      description: `Bought from ${params.sourceApp} (${formatFiatValue(params.fiatAmount, params.fiatCurrency)})`,
      refId,
      timestamp: timeStr,
      timestampMs: nowMs,
      status: 'Completed',
    };
    const nextList = Array.isArray(existing) ? [newTx, ...existing] : [newTx];
    localStorage.setItem('btcgo_transactions', JSON.stringify(nextList));
  } catch {
    // ignore
  }

  window.dispatchEvent(new Event('btcgo_external_update'));
  window.dispatchEvent(new Event('life_profile_request_sync'));

  const fmtBtc = `${params.btcAmount.toFixed(8)} BTC`;
  const fmtFiat = formatFiatValue(params.fiatAmount, params.fiatCurrency);
  const fmtUsd = formatFiatValue(params.usdAmount, 'USD');
  const rateFmt = `$${params.btcPriceAtTx.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

  // Email from source bank (MoniPay or Polynational)
  const senderLabel =
    params.sourceApp === 'MoniPay' ? 'MoniPay Bank' : 'Polynational Swiss Bank';
  const senderEmail =
    params.sourceApp === 'MoniPay' ? 'alerts@monipay.ng' : 'alerts@polynational.ch';
  window.dispatchEvent(
    new CustomEvent('send_virtual_mail', {
      detail: {
        sender: senderLabel,
        senderEmail,
        subject: `BTC Purchase Debit: ${fmtFiat} (${fmtBtc})`,
        preview: `You spent ${fmtFiat} from ${params.sourceApp} to buy ${fmtBtc} via BTCgo.`,
        time: emailTime,
        body: [
          `Hi ${params.accountHolder},`,
          ``,
          `Your Bitcoin purchase from ${params.sourceApp} has been processed.`,
          ``,
          `• Amount Debited: ${fmtFiat}`,
          `• USD Equivalent: ${fmtUsd}`,
          `• BTC Purchased: ${fmtBtc}`,
          `• Live BTC Rate: ${rateFmt}/BTC`,
          `• Destination: BTCgo Wallet`,
          `• Reference: ${refId}`,
          `• Date: ${timeStr}`,
          ``,
          `Thank you for banking with ${params.sourceApp}.`,
        ].join('\n'),
      },
    })
  );

  // Email from BTCgo
  window.dispatchEvent(
    new CustomEvent('send_virtual_mail', {
      detail: {
        sender: 'BTCgo Exchange',
        senderEmail: 'alerts@btcgo.io',
        subject: `BTC Credited: +${fmtBtc} Received from ${params.sourceApp}`,
        preview: `Your BTCgo wallet has been credited with ${fmtBtc} (${fmtUsd}).`,
        time: emailTime,
        body: [
          `Hello ${params.accountHolder},`,
          ``,
          `Your BTCgo wallet has been credited with Bitcoin purchased via ${params.sourceApp}.`,
          ``,
          `• BTC Credited: +${fmtBtc}`,
          `• Value: ${fmtUsd} (${fmtFiat})`,
          `• Market Rate: ${rateFmt}/BTC`,
          `• New BTCgo Balance: ${nextBtc.toFixed(8)} BTC`,
          `• Reference: ${refId}`,
          `• Date: ${timeStr}`,
          ``,
          `Open BTCgo anytime to view your live portfolio.`,
        ].join('\n'),
      },
    })
  );

  // OS Notification
  pushSystemNotification({
    title: 'BTCgo',
    messagePreview: `+${fmtBtc} credited from ${params.sourceApp} (${fmtFiat}).`,
    timestamp: emailTime,
  });
  window.dispatchEvent(
    new CustomEvent('app_trigger_custom_notification', {
      detail: {
        title: 'BTCgo',
        body: `+${fmtBtc} credited from ${params.sourceApp} (${fmtFiat}).`,
        alreadyPersisted: true,
      },
    })
  );

  return { refId, newBtcBalance: nextBtc };
}

export const BTCGO_CONSTANT_ADDRESS_KEY = 'btcgo_constant_receive_address_v1';

export function getConstantBtcgoAddress(): string {
  try {
    const existing = localStorage.getItem(BTCGO_CONSTANT_ADDRESS_KEY);
    if (existing && /^bc1q[a-z0-9]{38}$/.test(existing.trim())) {
      return existing.trim();
    }
    const charset = 'qpzry9x8gf2tvdw0s3jn54khce6mua7l';
    // Deterministic per-device/account seed mixed with random salt, saved permanently once created
    const seedSrc = `${localStorage.getItem('ios_email') || localStorage.getItem('mail_user_email') || 'user'}_${Date.now()}_${Math.random()}`;
    let hash = 2166136261;
    for (let i = 0; i < seedSrc.length; i++) {
      hash ^= seedSrc.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    let suffix = '';
    for (let i = 0; i < 38; i++) {
      hash ^= i * 2654435761;
      hash = Math.imul(hash, 16777619);
      const idx = Math.abs(hash + Math.floor(Math.random() * charset.length)) % charset.length;
      suffix += charset[idx];
    }
    const addr = `bc1q${suffix}`;
    localStorage.setItem(BTCGO_CONSTANT_ADDRESS_KEY, addr);
    return addr;
  } catch {
    return 'bc1q00000000000000000000000000000000000000';
  }
}

export function creditBtcgoDepositUsd(amountUsd: number, senderName: string): { btcAmount: number; newBalance: number } {
  const safeUsd = Math.max(0, Number(amountUsd) || 0);
  if (safeUsd <= 0) return { btcAmount: 0, newBalance: Number(localStorage.getItem('btcgo_btc_balance') || 0) };

  const rawPrice = Number(localStorage.getItem('btcgo_market_price'));
  const btcPriceUsd = Number.isFinite(rawPrice) && rawPrice >= 55000 && rawPrice <= 80000 ? rawPrice : 64476.34;
  const btcAmount = Math.round((safeUsd / btcPriceUsd) * 1e8) / 1e8;

  const prevBal = Math.max(0, Number(localStorage.getItem('btcgo_btc_balance') || 0) || 0);
  const nextBal = Math.round((prevBal + btcAmount) * 1e8) / 1e8;
  const addr = getConstantBtcgoAddress();
  const refId = `BTCIN${Date.now().toString(36).toUpperCase()}`;

  try {
    localStorage.setItem('btcgo_btc_balance', String(nextBal));
    const rawTxs = localStorage.getItem('btcgo_transactions');
    const list = rawTxs ? JSON.parse(rawTxs) : [];
    const entry = {
      id: refId,
      type: 'Receive',
      btcAmount,
      usdAmount: safeUsd,
      btcPriceAtTx: btcPriceUsd,
      addressOrDest: addr,
      source: `Inbound BTC · ${senderName}`,
      timestamp: new Date().toLocaleString([], {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }),
      status: 'Completed',
    };
    localStorage.setItem('btcgo_transactions', JSON.stringify([entry, ...(Array.isArray(list) ? list : [])].slice(0, 120)));
    window.dispatchEvent(new Event('btcgo_external_update'));
  } catch {
    // ignore storage errors
  }

  pushSystemNotification({
    title: 'BTCgo Deposit Received',
    messagePreview: `Received $${safeUsd.toLocaleString('en-US', { minimumFractionDigits: 2 })} (${btcAmount.toFixed(8)} BTC) from ${senderName}.`,
    timestamp: new Date().toISOString(),
  });
  return { btcAmount, newBalance: nextBal };
}
