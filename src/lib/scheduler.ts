import { readBatteryState, tickBatteryLifecycle } from './battery';
import { evaluateNetflixSubscriptionStatus, NETFLIX_STATE_EVENT } from './netflix';
import { pushSystemNotification } from './notifications';
import { getSimulatedTime, SIMULATED_TIME_OFFSET_EVENT } from './time';
import { ensureForYouFeed, processActiveXAdsTick, processPendingWaHandoffs } from './x';
import { ensureLogsInventory } from './logsMarketplace';
import {
  checkAndCompletePendingVpnCheckout,
  evaluateVpnSubscriptionStatus,
} from './vpnSubscription';
import { evaluateFacebookLifecycle } from './facebook';
import { checkAndCompletePendingEverythingFbPayment } from './everythingFb';
import {
  checkAndCompletePendingMetaTransfer,
  processMetaBusinessSuiteAdsTick,
} from './metaBusinessSuite';
import {
  checkAndCompletePendingToolsCheckout,
  checkToolsScheduledDeliveries,
} from './toolsCom';
import { processShopitDeliveriesTick } from './shopitDb';
import { processMonipayLoanTick } from './monipayLoan';
import { checkAndCompletePendingFoodoraCheckout } from './foodora';
import { tickUserHealthLifecycle } from './lifeProfile';
import { processMaturedKashSavings } from './kash';
import { processJobsLifecycleTick } from './jobs';

/**
 * Throttled / change-only localStorage setter:
 * Skips redundant disk serialization when the target value is already stored.
 */
export function safeSetLocalStorageIfChanged(key: string, nextValue: string): boolean {
  try {
    if (localStorage.getItem(key) === nextValue) {
      return false;
    }
    localStorage.setItem(key, nextValue);
    return true;
  } catch {
    return false;
  }
}

export interface OsBackgroundSchedulerCallbacks {
  onEvictionCheck?: () => void | Promise<void>;
}

/**
 * Single consolidated lightweight background scheduler for the entire OS Simulator.
 * Replaces 6+ independent root/app intervals with ONE 3-second heartbeat + instant
 * wake on simulated time skip (`SIMULATED_TIME_OFFSET_EVENT`):
 *  - Battery drain / charge lifecycle
 *  - Netflix subscription expiry & warning evaluation
 *  - VPN subscription expiry evaluation + automatic downgrade & Gmail notice
 *  - Facebook account/page ban policy evaluation & timed friend request acceptances
 *  - X "For You" 10-min feed regeneration, X Ads organic growth, & X-to-WhatsApp handoffs
 *  - Presidential term eviction check (every 60s)
 */
export function startOsBackgroundScheduler(
  callbacks: OsBackgroundSchedulerCallbacks = {}
): () => void {
  readBatteryState();

  let lastXCheckWallMs = 0;
  let lastEvictionWallMs = 0;
  let lastNetflixActive: boolean | null = null;
  let isDisposed = false;

  const runTick = (forceImmediate: boolean) => {
    if (isDisposed) return;

    const nowWall = Date.now();
    const nowSim = getSimulatedTime();

    // 1. Battery drain / charge check (only writes localStorage when % actually changes)
    tickBatteryLifecycle(nowWall);

    // 2. Netflix expiry & warning check (only dispatches state event on transitions)
    const nfStatus = evaluateNetflixSubscriptionStatus();
    if (lastNetflixActive !== null && lastNetflixActive !== nfStatus.isActive) {
      window.dispatchEvent(new Event(NETFLIX_STATE_EVENT));
    } else if (nfStatus.warningDispatchedNow) {
      window.dispatchEvent(new Event(NETFLIX_STATE_EVENT));
    }
    lastNetflixActive = nfStatus.isActive;

    // 3. X For You 10-min regen + X Ads growth + X-to-WhatsApp handoffs + VPN & Facebook lifecycle (every 6s or on time skip)
    if (forceImmediate || nowWall - lastXCheckWallMs >= 6000) {
      lastXCheckWallMs = nowWall;

      // 3a. Paid VPN expiry & downgrade check + background MoniPay transfer verification
      evaluateVpnSubscriptionStatus(nowSim);
      const completedVpn = checkAndCompletePendingVpnCheckout();
      if (completedVpn) {
        const nowFormatted = new Date(nowSim).toLocaleTimeString([], {
          hour: 'numeric',
          minute: '2-digit',
        });
        const vpnBody = `${completedVpn.tier.toUpperCase()} VPN activated after MoniPay payment verification.`;
        pushSystemNotification({
          title: 'VPN Activated',
          messagePreview: vpnBody,
          timestamp: nowFormatted,
        });
        window.dispatchEvent(
          new CustomEvent('app_trigger_custom_notification', {
            detail: { title: 'VPN Activated', body: vpnBody, alreadyPersisted: true },
          })
        );
      }

      // 3a-ii. Background Everythingfb.com MoniPay transfer verification
      const completedEfb = checkAndCompletePendingEverythingFbPayment();
      if (completedEfb) {
        const nowFormatted = new Date(nowSim).toLocaleTimeString([], {
          hour: 'numeric',
          minute: '2-digit',
        });
        const title =
          completedEfb.kind === 'add_balance'
            ? 'Everythingfb.com · Balance Added'
            : 'Everythingfb.com · Order Ready';
        const body =
          completedEfb.kind === 'add_balance'
            ? `₦${completedEfb.creditedNGN.toLocaleString()} added to your Everythingfb.com wallet.`
            : `Order ${completedEfb.order.orderId} ready! Credentials saved to Inbox & sent to Gmail.`;
        pushSystemNotification({
          title,
          messagePreview: body,
          timestamp: nowFormatted,
        });
        window.dispatchEvent(
          new CustomEvent('app_trigger_custom_notification', {
            detail: { title, body, alreadyPersisted: true },
          })
        );
      }

      // 3a-iii. Meta Business Suite Facebookads bank transfer verification & boosted ad delivery
      const completedMeta = checkAndCompletePendingMetaTransfer();
      if (completedMeta) {
        const nowFormatted = new Date(nowSim).toLocaleTimeString([], {
          hour: 'numeric',
          minute: '2-digit',
        });
        const metaBody = `₦${completedMeta.creditedNGN.toLocaleString()} added to your Meta Business Suite ad balance.`;
        pushSystemNotification({
          title: 'Meta Business Suite',
          messagePreview: metaBody,
          timestamp: nowFormatted,
        });
        window.dispatchEvent(
          new CustomEvent('app_trigger_custom_notification', {
            detail: { title: 'Meta Business Suite', body: metaBody, alreadyPersisted: true },
          })
        );
      }

      // 3a-iv. tools.com MoniPay checkout verification & scheduled website delivery
      checkAndCompletePendingToolsCheckout();
      checkToolsScheduledDeliveries(nowSim);

      // 3a-v. Shopit USD arrival in Nigeria & working-day local delivery lifecycle
      processShopitDeliveriesTick(nowSim);

      // 3a-vi. MoniPay loan overdue collateral seizure & grace deadline auto-forfeiture
      processMonipayLoanTick(nowSim);

      // 3a-vii. Foodora Health MoniPay payment verification & delivery to Refrigerator
      checkAndCompletePendingFoodoraCheckout();

      // 3a-viii. User hunger bar decay, 4h sickness trigger, occasional malaria & medicine cure timer
      tickUserHealthLifecycle(nowSim);

      // 3a-ix. Jobs App background shift timer, mid-shift VPN check & 24h MoniPay payout clearing
      processJobsLifecycleTick(nowSim);

      const metaTick = processMetaBusinessSuiteAdsTick(nowSim);
      if (metaTick.newMessages.length > 0) {
        const nowFormatted = new Date(nowSim).toLocaleTimeString([], {
          hour: 'numeric',
          minute: '2-digit',
        });
        metaTick.newMessages.slice(0, 2).forEach((m) => {
          const msgBody = `${m.leadName} replied to your boosted post: "${m.text}"`;
          pushSystemNotification({
            title: 'Meta Business Suite',
            messagePreview: msgBody,
            timestamp: nowFormatted,
          });
          window.dispatchEvent(
            new CustomEvent('app_trigger_custom_notification', {
              detail: { title: 'Meta Business Suite', body: msgBody, alreadyPersisted: true },
            })
          );
        });
      }

      // 3b. Facebook account/page ban checks & timed friend request acceptances
      const fbSummary = evaluateFacebookLifecycle(nowSim);
      if (fbSummary.acceptedFriends.length > 0) {
        const nowFormatted = new Date(nowSim).toLocaleTimeString([], {
          hour: 'numeric',
          minute: '2-digit',
        });
        fbSummary.acceptedFriends.forEach((af) => {
          const body = `${af.friendName} accepted your friend request.`;
          pushSystemNotification({
            title: 'Facebook',
            messagePreview: body,
            timestamp: nowFormatted,
          });
          window.dispatchEvent(
            new CustomEvent('app_trigger_custom_notification', {
              detail: {
                title: 'Facebook',
                body,
                alreadyPersisted: true,
              },
            })
          );
        });
      }

      ensureForYouFeed(nowSim);
      ensureLogsInventory(nowSim);
      void processMaturedKashSavings(nowSim);

      const summary = processActiveXAdsTick(nowSim);
      if (summary.changed && summary.alertTitle && summary.alertBody) {
        const nowFormatted = new Date(nowSim).toLocaleTimeString([], {
          hour: 'numeric',
          minute: '2-digit',
        });
        pushSystemNotification({
          title: summary.alertTitle,
          messagePreview: summary.alertBody,
          timestamp: nowFormatted,
        });
        window.dispatchEvent(
          new CustomEvent('app_trigger_custom_notification', {
            detail: {
              title: summary.alertTitle,
              body: summary.alertBody,
              alreadyPersisted: true,
            },
          })
        );
      }

      const convertedLeads = processPendingWaHandoffs(nowSim);
      if (convertedLeads.length > 0) {
        convertedLeads.forEach((lead) => {
          const tsFormatted = new Date(lead.timestamp).toLocaleTimeString([], {
            hour: 'numeric',
            minute: '2-digit',
          });
          const waBody = `${lead.peerName}: ${lead.waOpeningMessage}`;
          pushSystemNotification({
            title: 'WhatsApp',
            messagePreview: waBody,
            timestamp: tsFormatted,
          });
          window.dispatchEvent(
            new CustomEvent('app_trigger_custom_notification', {
              detail: {
                title: 'WhatsApp',
                body: waBody,
                alreadyPersisted: true,
              },
            })
          );
        });
      }
    }

    // 4. Presidential term eviction check (every 60s or on time skip)
    if (callbacks.onEvictionCheck && (forceImmediate || nowWall - lastEvictionWallMs >= 60_000)) {
      lastEvictionWallMs = nowWall;
      void callbacks.onEvictionCheck();
    }
  };

  // Run initial evaluation immediately
  runTick(true);

  const handleTimeSkip = () => {
    runTick(true);
  };

  const intervalId = setInterval(() => {
    runTick(false);
  }, 3000);

  window.addEventListener(SIMULATED_TIME_OFFSET_EVENT, handleTimeSkip);

  return () => {
    isDisposed = true;
    clearInterval(intervalId);
    window.removeEventListener(SIMULATED_TIME_OFFSET_EVENT, handleTimeSkip);
  };
}
