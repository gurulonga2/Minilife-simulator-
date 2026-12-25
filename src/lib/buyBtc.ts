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
