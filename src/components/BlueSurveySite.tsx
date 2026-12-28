import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  DollarSign,
  Globe,
  History,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Wallet,
  X,
  XCircle,
} from 'lucide-react';
import {
  BLUESURVEY_EVENT,
  DeviceSurveySession,
  LiveVpnSnapshot,
  SurveyListing,
  flushPendingBluesurveyWithdrawals,
  formatCooldownRemaining,
  getLiveVpnSnapshot,
  loadOrRefreshSurveyBatch,
  recordSurveyOutcome,
  requestBluesurveyWithdrawal,
  surveyConfig,
} from '../lib/blueSurvey';
import { getActiveDeviceSlotKey } from '../lib/lifeProfile';

interface BlueSurveySiteProps {
  onTriggerNotification?: (title: string, body: string) => void;
  addLog?: (msg: string) => void;
  setActiveApp?: (id: string | null) => void;
}

type SurveyResultBanner = {
  kind: 'completed' | 'screened_out' | 'rejected';
  title: string;
  message: string;
  payout: number;
};

export const BlueSurveySite: React.FC<BlueSurveySiteProps> = ({
  onTriggerNotification,
  addLog,
  setActiveApp,
}) => {
  const deviceKeyRef = useRef<string>(getActiveDeviceSlotKey());
  const [vpn, setVpn] = useState<LiveVpnSnapshot>(() => getLiveVpnSnapshot(deviceKeyRef.current));
  const [session, setSession] = useState<DeviceSurveySession>(() => {
    const initialVpn = getLiveVpnSnapshot(deviceKeyRef.current);
    return loadOrRefreshSurveyBatch(initialVpn, false, deviceKeyRef.current).session;
  });
  const [surveys, setSurveys] = useState<SurveyListing[]>(() => {
    const initialVpn = getLiveVpnSnapshot(deviceKeyRef.current);
    return loadOrRefreshSurveyBatch(initialVpn, false, deviceKeyRef.current).surveys;
  });
  const [cooldownUntil, setCooldownUntil] = useState<number | null>(null);
  const [ipFlagBanner, setIpFlagBanner] = useState(false);
  const [tab, setTab] = useState<'surveys' | 'history'>('surveys');

  // Active survey runner state
  const [activeSurvey, setActiveSurvey] = useState<SurveyListing | null>(null);
  const [startVpnSnap, setStartVpnSnap] = useState<LiveVpnSnapshot | null>(null);
  const [qIndex, setQIndex] = useState(0);
  const [qShownAt, setQShownAt] = useState<number>(Date.now());
  const [ageQ1Pick, setAgeQ1Pick] = useState<string | null>(null);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [resultBanner, setResultBanner] = useState<SurveyResultBanner | null>(null);

  // Withdrawal modal state
  const [withdrawOpen, setWithdrawOpen] = useState(false);
  const [swiftInput, setSwiftInput] = useState('');
  const [amountInput, setAmountInput] = useState('');
  const [withdrawErr, setWithdrawErr] = useState<string | null>(null);
  const [withdrawOk, setWithdrawOk] = useState<string | null>(null);

  // Cooldown ticker
  const [, setTick] = useState(0);
  useEffect(() => {
    const interval = window.setInterval(() => {
      flushPendingBluesurveyWithdrawals();
      setTick((t) => t + 1);
    }, 3000);
    return () => window.clearInterval(interval);
  }, []);

  const terminateForLocationMismatch = useCallback(
    (surveyToFail: SurveyListing, currentVpn: LiveVpnSnapshot) => {
      const nextSession = recordSurveyOutcome({
        deviceKey: deviceKeyRef.current,
        vpn: startVpnSnap || currentVpn,
        survey: surveyToFail,
        status: 'rejected',
        payoutUsd: 0,
        reason: 'Location mismatch detected',
      });
      setSession(nextSession);
      setActiveSurvey(null);
      setStartVpnSnap(null);
      setResultBanner({
        kind: 'rejected',
        title: 'Survey Terminated',
        message: 'Location mismatch detected. Switching VPN locations mid-survey forfeits payout ($0.00).',
        payout: 0,
      });
      addLog?.('Bluesurvey: Survey terminated — Location mismatch detected ($0.00)');
    },
    [addLog, startVpnSnap]
  );

  const syncWithLiveVpn = useCallback(
    (forceRefresh = false) => {
      const liveKey = getActiveDeviceSlotKey();
      deviceKeyRef.current = liveKey;
      const liveVpn = getLiveVpnSnapshot(liveKey);
      setVpn(liveVpn);

      // Anti-spam: detect mid-survey VPN tier or region change immediately!
      if (activeSurvey && startVpnSnap) {
        if (
          liveVpn.tier !== startVpnSnap.tier ||
          liveVpn.regionCode !== startVpnSnap.regionCode ||
          liveVpn.connected !== startVpnSnap.connected
        ) {
          terminateForLocationMismatch(activeSurvey, liveVpn);
        }
      }

      const loaded = loadOrRefreshSurveyBatch(liveVpn, forceRefresh, liveKey);
      setSession(loaded.session);
      setSurveys(loaded.surveys);
      setCooldownUntil(loaded.cooldownUntil);
      setIpFlagBanner(loaded.ipFlagged || loaded.session.activeIpFlag);
    },
    [activeSurvey, startVpnSnap, terminateForLocationMismatch]
  );

  useEffect(() => {
    flushPendingBluesurveyWithdrawals();
    syncWithLiveVpn(false);

    const onVpnChanged = () => syncWithLiveVpn(false);
    const onStateChanged = () => {
      const liveKey = getActiveDeviceSlotKey();
      const liveVpn = getLiveVpnSnapshot(liveKey);
      setVpn(liveVpn);
      const loaded = loadOrRefreshSurveyBatch(liveVpn, false, liveKey);
      setSession(loaded.session);
      setSurveys(loaded.surveys);
      setCooldownUntil(loaded.cooldownUntil);
    };

    window.addEventListener('vpn_status_changed', onVpnChanged);
    window.addEventListener('vpn_subscription_updated', onVpnChanged);
    window.addEventListener('storage', onVpnChanged);
    window.addEventListener(BLUESURVEY_EVENT, onStateChanged);
    return () => {
      window.removeEventListener('vpn_status_changed', onVpnChanged);
      window.removeEventListener('vpn_subscription_updated', onVpnChanged);
      window.removeEventListener('storage', onVpnChanged);
      window.removeEventListener(BLUESURVEY_EVENT, onStateChanged);
    };
  }, [syncWithLiveVpn]);

  const handleStartSurvey = (s: SurveyListing) => {
    if (s.status !== 'available') return;
    const live = getLiveVpnSnapshot(deviceKeyRef.current);
    setVpn(live);
    setResultBanner(null);
    setStartVpnSnap(live);
    setActiveSurvey(s);
    setQIndex(0);
    setAgeQ1Pick(null);
    setSelectedOption(null);
    setQShownAt(Date.now());
  };

  const handleSubmitAnswer = () => {
    if (!activeSurvey || !selectedOption) return;

    // 1. Mid-survey VPN check
    const liveNow = getLiveVpnSnapshot(deviceKeyRef.current);
    if (
      startVpnSnap &&
      (liveNow.tier !== startVpnSnap.tier ||
        liveNow.regionCode !== startVpnSnap.regionCode ||
        liveNow.connected !== startVpnSnap.connected)
    ) {
      terminateForLocationMismatch(activeSurvey, liveNow);
      return;
    }

    // 2. Speed-click anti-bot check (< 2 seconds per question)
    const elapsedSec = (Date.now() - qShownAt) / 1000;
    if (elapsedSec < surveyConfig.minSecondsPerQuestion) {
      const next = recordSurveyOutcome({
        deviceKey: deviceKeyRef.current,
        vpn: startVpnSnap || liveNow,
        survey: activeSurvey,
        status: 'rejected',
        payoutUsd: 0,
        reason: 'Completed too quickly — response rejected',
      });
      setSession(next);
      setActiveSurvey(null);
      setStartVpnSnap(null);
      setResultBanner({
        kind: 'rejected',
        title: 'Response Rejected',
        message: 'Completed too quickly — response rejected ($0.00 payout). Please take at least 2 seconds per question.',
        payout: 0,
      });
      addLog?.(`Bluesurvey: Rejected "${activeSurvey.topic}" — answered too fast (${elapsedSec.toFixed(1)}s)`);
      return;
    }

    const q = activeSurvey.questions[qIndex];

    // 3. Qualifier check (for $2.00-$3.00 high-tier surveys)
    if (q.kind === 'qualifier') {
      const allowed = (q.correctOptionId || '').split(',').filter(Boolean);
      const passedQual = allowed.includes(selectedOption);
      if (!passedQual) {
        const consolation = Math.random() < 0.5 ? 0.05 : 0.1;
        const next = recordSurveyOutcome({
          deviceKey: deviceKeyRef.current,
          vpn: startVpnSnap || liveNow,
          survey: activeSurvey,
          status: 'screened_out',
          payoutUsd: consolation,
          reason: 'Did not qualify for target audience',
        });
        setSession(next);
        setActiveSurvey(null);
        setStartVpnSnap(null);
        setResultBanner({
          kind: 'screened_out',
          title: 'Screened Out',
          message: `You didn’t match this survey’s target profile, so we credited a $${consolation.toFixed(2)} consolation reward.`,
          payout: consolation,
        });
        addLog?.(`Bluesurvey: Screened out on qualifier (+$${consolation.toFixed(2)})`);
        return;
      }
    }

    // 4. Attention-check question
    if (q.kind === 'attention' && q.correctOptionId && selectedOption !== q.correctOptionId) {
      const next = recordSurveyOutcome({
        deviceKey: deviceKeyRef.current,
        vpn: startVpnSnap || liveNow,
        survey: activeSurvey,
        status: 'rejected',
        payoutUsd: 0,
        reason: 'Failed attention-check question',
      });
      setSession(next);
      setActiveSurvey(null);
      setStartVpnSnap(null);
      setResultBanner({
        kind: 'rejected',
        title: 'Disqualified',
        message: 'Failed quality attention check ($0.00 payout). Read prompts carefully.',
        payout: 0,
      });
      addLog?.(`Bluesurvey: Failed attention check on "${activeSurvey.topic}"`);
      return;
    }

    // 5. Consistency check (Q1 age vs Q5 age)
    if (q.kind === 'age_q1') {
      setAgeQ1Pick(selectedOption);
    } else if (q.kind === 'age_q5' && ageQ1Pick && selectedOption !== ageQ1Pick) {
      const next = recordSurveyOutcome({
        deviceKey: deviceKeyRef.current,
        vpn: startVpnSnap || liveNow,
        survey: activeSurvey,
        status: 'rejected',
        payoutUsd: 0,
        reason: 'Inconsistent age answer (Q1 vs Q5)',
      });
      setSession(next);
      setActiveSurvey(null);
      setStartVpnSnap(null);
      setResultBanner({
        kind: 'rejected',
        title: 'Disqualified',
        message: 'Inconsistent profile answers detected between Q1 and Q5 ($0.00 payout).',
        payout: 0,
      });
      addLog?.(`Bluesurvey: Failed age consistency check on "${activeSurvey.topic}"`);
      return;
    }

    // Next question or completion
    if (qIndex + 1 < activeSurvey.questions.length) {
      setQIndex((idx) => idx + 1);
      setSelectedOption(null);
      setQShownAt(Date.now());
      return;
    }

    // Final screen-out probability roll based on VPN tier
    if (Math.random() < activeSurvey.screenOutRate) {
      const consolation = Math.random() < 0.5 ? 0.05 : 0.1;
      const next = recordSurveyOutcome({
        deviceKey: deviceKeyRef.current,
        vpn: startVpnSnap || liveNow,
        survey: activeSurvey,
        status: 'screened_out',
        payoutUsd: consolation,
        reason: 'Quota filled / screened out',
      });
      setSession(next);
      setActiveSurvey(null);
      setStartVpnSnap(null);
      setResultBanner({
        kind: 'screened_out',
        title: 'Quota Full — Screened Out',
        message: `This study filled its quota just before completion. You earned a $${consolation.toFixed(2)} consolation credit.`,
        payout: consolation,
      });
      addLog?.(`Bluesurvey: Screened out (+$${consolation.toFixed(2)})`);
      return;
    }

    // Completed! Instant payout to Bluesurvey balance
    const next = recordSurveyOutcome({
      deviceKey: deviceKeyRef.current,
      vpn: startVpnSnap || liveNow,
      survey: activeSurvey,
      status: 'completed',
      payoutUsd: activeSurvey.payout,
      reason: 'Completed successfully',
    });
    setSession(next);
    setActiveSurvey(null);
    setStartVpnSnap(null);
    setResultBanner({
      kind: 'completed',
      title: 'Survey Completed!',
      message: `$${activeSurvey.payout.toFixed(2)} has been credited to your Bluesurvey balance.`,
      payout: activeSurvey.payout,
    });
    onTriggerNotification?.(
      'Bluesurvey',
      `+$${activeSurvey.payout.toFixed(2)} credited for "${activeSurvey.topic}".`
    );
    addLog?.(`Bluesurvey: Earned +$${activeSurvey.payout.toFixed(2)} from "${activeSurvey.topic}"`);
  };

  const handleWithdrawSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setWithdrawErr(null);
    setWithdrawOk(null);
    const res = requestBluesurveyWithdrawal({
      swiftTerminal: swiftInput,
      amount: parseFloat(amountInput),
      deviceKey: deviceKeyRef.current,
    });
    if (!res.ok) {
      setWithdrawErr(res.error || 'Withdrawal failed.');
      return;
    }
    if (res.session) setSession(res.session);
    const amt = parseFloat(amountInput);
    setWithdrawOk(
      `Withdrawal of $${amt.toFixed(2)} submitted to ${swiftInput.trim().toUpperCase()}.`
    );
    setSwiftInput('');
    setAmountInput('');
    addLog?.(`Bluesurvey: Requested $${amt.toFixed(2)} USD withdrawal to Polynational`);
  };

  const tierCfg = surveyConfig.vpnTiers[vpn.tier];
  const cooldownLabel = formatCooldownRemaining(cooldownUntil);
  const availableCount = surveys.filter((s) => s.status === 'available').length;

  const tierBadgeStyle =
    vpn.tier === 'premium'
      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
      : vpn.tier === 'free'
        ? 'bg-amber-50 text-amber-700 border-amber-200'
        : 'bg-slate-100 text-slate-600 border-slate-200';

  const riskBadgeStyle = (risk: 'Low' | 'Medium' | 'High') =>
    risk === 'Low'
      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
      : risk === 'Medium'
        ? 'bg-amber-50 text-amber-700 border-amber-200'
        : 'bg-rose-50 text-rose-700 border-rose-200';

  return (
    <div className="-m-3 min-h-[calc(100%+1.5rem)] bg-slate-50 text-slate-900 flex flex-col font-sans">
      {/* Top Header */}
      <div className="bg-gradient-to-r from-sky-600 via-blue-600 to-indigo-600 text-white px-4 py-3.5 shadow-sm">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-white/20 backdrop-blur flex items-center justify-center shrink-0">
              <DollarSign className="w-4 h-4 text-white" />
            </div>
            <div className="min-w-0">
              <h1 className="text-[15px] font-black tracking-tight leading-none">Bluesurvey</h1>
              <p className="text-[10px] text-sky-100 mt-0.5 truncate">Paid Market Research Portal</p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setWithdrawErr(null);
              setWithdrawOk(null);
              setWithdrawOpen(true);
            }}
            className="flex items-center gap-1.5 bg-white text-sky-700 px-3 py-1.5 rounded-xl font-bold text-xs shadow-sm active:scale-95 transition cursor-pointer shrink-0"
          >
            <Wallet className="w-3.5 h-3.5" />
            <span>${session.balanceUsd.toFixed(2)}</span>
          </button>
        </div>

        {/* Live VPN Status Bar */}
        <div className="mt-3 bg-white/12 backdrop-blur-sm rounded-xl px-3 py-2 flex items-center justify-between gap-2 text-[11px]">
          <div className="flex items-center gap-2 min-w-0">
            <Globe className="w-3.5 h-3.5 text-sky-200 shrink-0" />
            <div className="min-w-0">
              <div className="font-bold truncate flex items-center gap-1.5">
                <span>{vpn.subTierName}</span>
                <span className="px-1.5 py-0.5 rounded bg-white/20 text-[9px] font-mono">
                  {vpn.regionCode}
                </span>
              </div>
              <div className="text-[10px] text-sky-100 truncate">
                Up to {tierCfg.maxSurveys} surveys · ${tierCfg.minPay.toFixed(2)}–${tierCfg.maxPay.toFixed(2)} · {Math.round(tierCfg.screenOutRate * 100)}% risk
              </div>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {setActiveApp && (
              <button
                type="button"
                onClick={() => setActiveApp('vpn')}
                className="px-2 py-1 rounded-lg bg-white/20 hover:bg-white/30 text-[10px] font-semibold cursor-pointer"
              >
                VPN
              </button>
            )}
            <button
              type="button"
              onClick={() => syncWithLiveVpn(true)}
              className="p-1.5 rounded-lg bg-white/20 hover:bg-white/30 cursor-pointer"
              title="Refresh surveys"
            >
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Warnings */}
      <div className="px-3 pt-3 space-y-2">
        {vpn.duplicateNetworkDevice && (
          <div className="flex items-start gap-2 rounded-xl bg-rose-50 border border-rose-200 p-2.5 text-[11px] text-rose-800">
            <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
            <div>
              <p className="font-bold">Duplicate network detected</p>
              <p className="text-rose-700">
                Another device is connected to this exact VPN IP ({vpn.ip}). Availability reduced and screen-out risk raised.
              </p>
            </div>
          </div>
        )}

        {ipFlagBanner && vpn.tier === 'free' && (
          <div className="flex items-start gap-2 rounded-xl bg-amber-50 border border-amber-200 p-2.5 text-[11px] text-amber-800">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
            <div>
              <p className="font-bold">Shared Free VPN IP Flagged</p>
              <p className="text-amber-700">
                Upgrade to a Premium VPN (US, UK, CA, AU, DE) for higher payouts and fewer screen-outs.
              </p>
            </div>
          </div>
        )}

        {vpn.tier === 'premium' && !vpn.isSupportedPremiumRegion && (
          <div className="flex items-start gap-2 rounded-xl bg-sky-50 border border-sky-200 p-2.5 text-[11px] text-sky-800">
            <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5 text-sky-600" />
            <div>
              <p className="font-bold">Region Switching Bonus Available</p>
              <p className="text-sky-700">
                Switch your Premium VPN to {surveyConfig.premiumRegions.join(', ')} to unlock bonus high-tier polls and fresh batches.
              </p>
            </div>
          </div>
        )}

        {resultBanner && !activeSurvey && (
          <div
            className={`rounded-xl border p-3 text-xs flex items-start gap-2.5 ${
              resultBanner.kind === 'completed'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                : resultBanner.kind === 'screened_out'
                  ? 'bg-amber-50 border-amber-200 text-amber-900'
                  : 'bg-rose-50 border-rose-200 text-rose-900'
            }`}
          >
            {resultBanner.kind === 'completed' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            ) : resultBanner.kind === 'screened_out' ? (
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            ) : (
              <XCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            )}
            <div className="flex-1 min-w-0">
              <p className="font-bold">{resultBanner.title}</p>
              <p className="text-[11px] mt-0.5 opacity-90">{resultBanner.message}</p>
            </div>
            <button
              type="button"
              onClick={() => setResultBanner(null)}
              className="opacity-60 hover:opacity-100 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* Active Survey Runner */}
      {activeSurvey ? (
        <div className="flex-1 p-3 flex flex-col">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 flex-1 flex flex-col">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
              <button
                type="button"
                onClick={() => {
                  setActiveSurvey(null);
                  setStartVpnSnap(null);
                }}
                className="flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-slate-800 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Exit
              </button>
              <span className="text-[11px] font-bold text-sky-700 bg-sky-50 border border-sky-200 px-2 py-0.5 rounded-full">
                ${activeSurvey.payout.toFixed(2)} Reward
              </span>
            </div>

            <div className="mt-3">
              <div className="flex items-center justify-between text-[10px] font-bold text-slate-500 uppercase tracking-wide">
                <span>
                  Question {qIndex + 1} of {activeSurvey.questions.length}
                </span>
                <span>{activeSurvey.regionCode}</span>
              </div>
              <div className="w-full h-1.5 rounded-full bg-slate-100 mt-1.5 overflow-hidden">
                <div
                  className="h-full bg-sky-600 rounded-full transition-all duration-300"
                  style={{ width: `${((qIndex + 1) / activeSurvey.questions.length) * 100}%` }}
                />
              </div>
            </div>

            {(() => {
              const q = activeSurvey.questions[qIndex];
              return (
                <div className="mt-5 flex-1 flex flex-col">
                  {q.kind === 'qualifier' && (
                    <span className="inline-flex self-start px-2 py-0.5 rounded-md bg-indigo-50 border border-indigo-200 text-indigo-700 text-[10px] font-bold mb-2">
                      Qualifier Question
                    </span>
                  )}
                  <h2 className="text-[15px] font-bold text-slate-900 leading-snug">{q.text}</h2>

                  <div className="mt-4 space-y-2">
                    {q.options.map((opt) => {
                      const active = selectedOption === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setSelectedOption(opt.id)}
                          className={`w-full text-left px-3.5 py-3 rounded-xl border text-xs font-semibold transition cursor-pointer flex items-center justify-between gap-2 ${
                            active
                              ? 'border-sky-500 bg-sky-50 text-sky-900 ring-1 ring-sky-500/30'
                              : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          <span>{opt.label}</span>
                          <span
                            className={`w-4 h-4 rounded-full border-2 shrink-0 flex items-center justify-center ${
                              active ? 'border-sky-600 bg-sky-600' : 'border-slate-300'
                            }`}
                          >
                            {active && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  <p className="mt-3 text-[10px] text-slate-400">
                    Do not switch VPN locations mid-survey or answer faster than {surveyConfig.minSecondsPerQuestion}s per question.
                  </p>

                  <div className="mt-auto pt-4">
                    <button
                      type="button"
                      disabled={!selectedOption}
                      onClick={handleSubmitAnswer}
                      className="w-full py-3 rounded-xl bg-sky-600 hover:bg-sky-700 disabled:bg-slate-200 disabled:text-slate-400 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition cursor-pointer"
                    >
                      <span>{qIndex + 1 < activeSurvey.questions.length ? 'Next Question' : 'Submit Survey'}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })()}
          </div>
        </div>
      ) : (
        /* Main Portal View */
        <div className="flex-1 p-3 space-y-3">
          {/* Tabs */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setTab('surveys')}
              className={`flex-1 py-2 rounded-xl text-xs font-bold border transition cursor-pointer ${
                tab === 'surveys'
                  ? 'bg-sky-600 text-white border-sky-600 shadow-xs'
                  : 'bg-white text-slate-600 border-slate-200'
              }`}
            >
              Surveys ({availableCount})
            </button>
            <button
              type="button"
              onClick={() => setTab('history')}
              className={`flex-1 py-2 rounded-xl text-xs font-bold border transition cursor-pointer flex items-center justify-center gap-1.5 ${
                tab === 'history'
                  ? 'bg-sky-600 text-white border-sky-600 shadow-xs'
                  : 'bg-white text-slate-600 border-slate-200'
              }`}
            >
              <History className="w-3.5 h-3.5" /> History ({session.history.length})
            </button>
          </div>

          {tab === 'surveys' ? (
            <div className="space-y-2.5">
              {/* Cooldown + Region strip */}
              <div className="flex items-center justify-between gap-2 text-[10px] px-1">
                <span className={`px-2 py-0.5 rounded-full border font-bold ${tierBadgeStyle}`}>
                  {vpn.tier.toUpperCase()} · {vpn.regionCode}
                </span>
                {cooldownLabel ? (
                  <span className="flex items-center gap-1 text-slate-500 font-medium">
                    <Clock className="w-3 h-3" /> Refresh in {cooldownLabel}
                  </span>
                ) : (
                  <span className="text-emerald-600 font-semibold">Fresh batch ready</span>
                )}
              </div>

              {surveys.length === 0 ? (
                <div className="bg-white rounded-2xl border border-slate-200 p-6 text-center space-y-2">
                  <p className="text-xs font-bold text-slate-700">No surveys available right now</p>
                  <p className="text-[11px] text-slate-500">
                    Connect a Premium VPN or switch to another supported region (US, UK, CA, AU, DE).
                  </p>
                </div>
              ) : (
                surveys.map((s) => {
                  const done = s.status !== 'available';
                  return (
                    <div
                      key={s.id}
                      className={`bg-white rounded-2xl border p-3.5 shadow-2xs transition ${
                        done ? 'border-slate-200 opacity-60' : 'border-slate-200 hover:border-sky-300'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5 flex-wrap mb-1">
                            <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 text-[9px] font-bold uppercase">
                              {s.category}
                            </span>
                            {s.isBonusTier && (
                              <span className="px-1.5 py-0.5 rounded bg-indigo-50 border border-indigo-200 text-indigo-700 text-[9px] font-bold">
                                Bonus Poll
                              </span>
                            )}
                            <span
                              className={`px-1.5 py-0.5 rounded border text-[9px] font-bold ${riskBadgeStyle(s.riskLabel)}`}
                            >
                              {s.riskLabel} Risk
                            </span>
                          </div>
                          <h3 className="text-[13px] font-bold text-slate-900 leading-snug">{s.topic}</h3>
                          <p className="text-[10.5px] text-slate-500 mt-1">
                            {s.questionCount} questions
                            {s.hasQualifiers ? ' · Qualifier first' : ''}
                          </p>
                        </div>

                        <div className="text-right shrink-0 flex flex-col items-end gap-2">
                          <span className="text-[15px] font-black text-emerald-600 tabular-nums">
                            ${s.payout.toFixed(2)}
                          </span>
                          {done ? (
                            <span className="text-[10px] font-bold uppercase px-2 py-1 rounded-lg bg-slate-100 text-slate-500">
                              {s.status.replace('_', ' ')}
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleStartSurvey(s)}
                              className="px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-[11px] font-bold cursor-pointer active:scale-95 transition"
                            >
                              Start
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}

              {/* Bottom Cashout Card */}
              <div className="bg-white rounded-2xl border border-slate-200 p-3.5 flex items-center justify-between gap-3">
                <div>
                  <p className="text-[11px] font-bold text-slate-800">Withdraw to Polynational</p>
                  <p className="text-[10px] text-slate-500">
                    Min cashout: ${surveyConfig.minCashout.toFixed(2)} · Earned ${session.totalEarnedUsd.toFixed(2)} total
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setWithdrawErr(null);
                    setWithdrawOk(null);
                    setWithdrawOpen(true);
                  }}
                  className="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold cursor-pointer shrink-0"
                >
                  Withdraw
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              {session.history.length === 0 ? (
                <div className="bg-white rounded-2xl border border-slate-200 p-6 text-center text-xs text-slate-500">
                  No completed surveys or withdrawals yet.
                </div>
              ) : (
                session.history.map((h) => (
                  <div
                    key={h.id}
                    className="bg-white rounded-xl border border-slate-200 p-3 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-800 truncate">{h.topic}</p>
                      <p className="text-[10px] text-slate-500 mt-0.5">
                        {h.status.replace('_', ' ')}
                        {h.reason ? ` · ${h.reason}` : ''}
                      </p>
                    </div>
                    <span
                      className={`text-xs font-black tabular-nums shrink-0 ${
                        h.payout > 0
                          ? 'text-emerald-600'
                          : h.payout < 0
                            ? 'text-sky-700'
                            : 'text-slate-400'
                      }`}
                    >
                      {h.payout > 0 ? '+' : ''}
                      {h.payout < 0 ? '-' : ''}${Math.abs(h.payout).toFixed(2)}
                    </span>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      )}

      {/* Withdraw Modal */}
      {withdrawOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-[330px] p-4 space-y-3.5 text-slate-900">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-black text-slate-900">Withdraw USD</h3>
                <p className="text-[10.5px] text-slate-500">
                  Available: <span className="font-bold text-emerald-700">${session.balanceUsd.toFixed(2)}</span> · Min ${surveyConfig.minCashout.toFixed(2)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setWithdrawOpen(false)}
                className="p-1 rounded-lg hover:bg-slate-100 text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleWithdrawSubmit} className="space-y-3">
              <div>
                <label className="block text-[10.5px] font-bold text-slate-700 mb-1">
                  Polynational SWIFT Routing Terminal
                </label>
                <input
                  type="text"
                  value={swiftInput}
                  onChange={(e) => setSwiftInput(e.target.value)}
                  placeholder="Enter exact terminal code"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-mono uppercase focus:outline-none focus:border-sky-500"
                />
              </div>

              <div>
                <label className="block text-[10.5px] font-bold text-slate-700 mb-1">
                  Amount (USD)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min={surveyConfig.minCashout}
                  value={amountInput}
                  onChange={(e) => setAmountInput(e.target.value)}
                  placeholder="5.00"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs tabular-nums focus:outline-none focus:border-sky-500"
                />
              </div>

              {withdrawErr && (
                <p className="text-[11px] font-medium text-rose-600 bg-rose-50 border border-rose-200 rounded-lg p-2">
                  {withdrawErr}
                </p>
              )}
              {withdrawOk && (
                <p className="text-[11px] font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg p-2">
                  {withdrawOk}
                </p>
              )}

              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setWithdrawOpen(false)}
                  className="flex-1 py-2.5 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold cursor-pointer"
                >
                  Close
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold cursor-pointer"
                >
                  Withdraw
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
