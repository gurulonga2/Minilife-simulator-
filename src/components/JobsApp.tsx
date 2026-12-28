import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BadgeCheck,
  Briefcase,
  CheckCircle2,
  ChevronRight,
  Clock,
  DollarSign,
  ExternalLink,
  Flame,
  Globe,
  Lock,
  LogOut,
  Play,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Timer,
  Wallet,
  X,
} from 'lucide-react';
import {
  JOBS_STATE_EVENT,
  JOB_CATALOG,
  MAX_WORK_STRIKES,
  PREMIUM_REGIONS_LABEL,
  type JobDefinition,
  type JobTier,
  type JobsStore,
  applyForJob,
  checkJobEligibility,
  clockInShift,
  formatCountdownMs,
  formatNaira,
  getActiveMonipayAccountNumber,
  getJobById,
  isMonipayLinked,
  processJobsLifecycleTick,
  quitCurrentJob,
  readJobsStore,
  setShiftTaskAnswer,
  submitJobInterview,
  submitShiftMiniTask,
  verifyAndSaveMonipayAccount,
} from '../lib/jobs';
import { getLiveVpnSnapshot } from '../lib/blueSurvey';
import { VPN_SUBSCRIPTION_EVENT } from '../lib/vpnSubscription';
import { SIMULATED_TIME_OFFSET_EVENT, getSimulatedTime } from '../lib/time';

interface JobsAppProps {
  systemTime?: Date;
  onTriggerNotification?: (title: string, body: string) => void;
  setActiveApp?: (appId: string | null) => void;
}

type JobsTab = 'my_job' | 'browse' | 'payouts' | 'settings';

const TIER_META: Record<
  JobTier,
  { title: string; subtitle: string; badge: string; badgeCls: string; accent: string }
> = {
  entry: {
    title: 'Entry-Level & Local Gigs',
    subtitle: 'No VPN required • 0 prior shifts',
    badge: 'LOCAL',
    badgeCls: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
    accent: 'text-emerald-400',
  },
  remote: {
    title: 'Remote & Digital Jobs',
    subtitle: 'Unlocks after 3 shifts • VPN turned ON',
    badge: 'REMOTE',
    badgeCls: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
    accent: 'text-sky-400',
  },
  skilled: {
    title: 'High-Paying & Skilled Roles',
    subtitle: `8+ shifts • 0 strikes • Premium VPN (${PREMIUM_REGIONS_LABEL}) • Interview`,
    badge: 'SKILLED',
    badgeCls: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
    accent: 'text-amber-400',
  },
};

export const JobsApp: React.FC<JobsAppProps> = ({ setActiveApp }) => {
  const [store, setStore] = useState<JobsStore>(() => readJobsStore());
  const [nowSim, setNowSim] = useState<number>(() => getSimulatedTime());
  const [vpn, setVpn] = useState(() => getLiveVpnSnapshot());
  const [activeTab, setActiveTab] = useState<JobsTab>(() =>
    isMonipayLinked(readJobsStore()) ? 'my_job' : 'settings'
  );

  // Settings form state
  const [acctInput, setAcctInput] = useState<string>(
    () => readJobsStore().monipayAccountNumber || ''
  );
  const [acctError, setAcctError] = useState<string | null>(null);
  const [acctSuccess, setAcctSuccess] = useState<string | null>(null);

  // In-app toast/feedback
  const [feedback, setFeedback] = useState<{ tone: 'ok' | 'warn' | 'err'; text: string } | null>(
    null
  );

  // Quit job confirmation dialog
  const [quitModalOpen, setQuitModalOpen] = useState(false);

  // Screening interview modal
  const [interviewJob, setInterviewJob] = useState<JobDefinition | null>(null);
  const [interviewAnswers, setInterviewAnswers] = useState<Record<string, number>>({});
  const [interviewResult, setInterviewResult] = useState<{
    passed: boolean;
    score: number;
    total: number;
  } | null>(null);

  const linked = useMemo(() => isMonipayLinked(store), [store]);

  const showToast = (text: string, tone: 'ok' | 'warn' | 'err' = 'ok') => {
    setFeedback({ tone, text });
    window.setTimeout(() => {
      setFeedback((prev) => (prev?.text === text ? null : prev));
    }, 4500);
  };

  // Sync live state, VPN status, simulated clock & run background lifecycle checks every second
  useEffect(() => {
    const syncAll = () => {
      const t = getSimulatedTime();
      setNowSim(t);
      setVpn(getLiveVpnSnapshot());
      const updated = processJobsLifecycleTick(t);
      setStore(updated);
    };
    syncAll();
    const timer = window.setInterval(syncAll, 1000);
    const onStoreEvent = () => setStore(readJobsStore());
    window.addEventListener(JOBS_STATE_EVENT, onStoreEvent);
    window.addEventListener(VPN_SUBSCRIPTION_EVENT, syncAll);
    window.addEventListener(SIMULATED_TIME_OFFSET_EVENT, syncAll);
    window.addEventListener('storage', syncAll);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener(JOBS_STATE_EVENT, onStoreEvent);
      window.removeEventListener(VPN_SUBSCRIPTION_EVENT, syncAll);
      window.removeEventListener(SIMULATED_TIME_OFFSET_EVENT, syncAll);
      window.removeEventListener('storage', syncAll);
    };
  }, []);

  const activeJobDef = useMemo(
    () => (store.activeJob ? getJobById(store.activeJob.jobId) : undefined),
    [store.activeJob]
  );

  const pendingPayouts = useMemo(
    () => store.payouts.filter((p) => p.status === 'pending'),
    [store.payouts]
  );
  const clearedPayouts = useMemo(
    () => store.payouts.filter((p) => p.status === 'cleared'),
    [store.payouts]
  );
  const totalPendingNGN = useMemo(
    () => pendingPayouts.reduce((s, p) => s + p.totalPayNGN, 0),
    [pendingPayouts]
  );
  const totalClearedNGN = useMemo(
    () => clearedPayouts.reduce((s, p) => s + p.totalPayNGN, 0),
    [clearedPayouts]
  );

  const cooldownRemainingMs =
    store.reapplyCooldownUntil && nowSim < store.reapplyCooldownUntil
      ? store.reapplyCooldownUntil - nowSim
      : 0;

  // Enforce MoniPay account onboarding gate before allowing other actions
  const guardLinked = (): boolean => {
    if (!linked) {
      setActiveTab('settings');
      showToast(
        'Enter your exact MoniPay account number in Settings before continuing.',
        'warn'
      );
      return false;
    }
    return true;
  };

  const handleSaveMonipayAccount = (e: React.FormEvent) => {
    e.preventDefault();
    setAcctError(null);
    setAcctSuccess(null);
    const res = verifyAndSaveMonipayAccount(acctInput);
    if (!res.ok) {
      setAcctError(res.error || 'Account number mismatch.');
      return;
    }
    setStore(res.store);
    setAcctSuccess(
      `Verified! All 24-hour payouts will deposit into MoniPay account ${res.store.monipayAccountNumber}.`
    );
    showToast('MoniPay payout account saved & verified!', 'ok');
  };

  const handleApply = (job: JobDefinition) => {
    if (!guardLinked()) return;
    if (store.activeJob) {
      showToast(
        `You already have an active job (${store.activeJob.jobTitle}). Quit your current job before applying for another.`,
        'warn'
      );
      return;
    }
    const elig = checkJobEligibility(job, store, vpn, nowSim);
    if (!elig.eligible) {
      showToast(elig.reasons[0] || 'Requirements not met.', 'warn');
      return;
    }
    if (elig.needsInterview) {
      setInterviewJob(job);
      setInterviewAnswers({});
      setInterviewResult(null);
      return;
    }
    const res = applyForJob(job.id);
    if (!res.ok) {
      showToast(res.error || 'Unable to apply.', 'err');
      return;
    }
    setStore(res.store);
    setActiveTab('my_job');
    showToast(`Hired as ${job.title}! Tap Clock In to start your shift.`, 'ok');
  };

  const handleSubmitInterview = () => {
    if (!interviewJob || !interviewJob.interviewPool) return;
    const allAnswered = interviewJob.interviewPool.every(
      (q) => interviewAnswers[q.id] !== undefined
    );
    if (!allAnswered) {
      showToast('Answer all screening questions first.', 'warn');
      return;
    }
    const res = submitJobInterview(interviewJob.id, interviewAnswers);
    setStore(res.store);
    setInterviewResult({ passed: res.passed, score: res.score, total: res.total });
    if (res.passed) {
      showToast(`Interview passed (${res.score}/${res.total})! You can now apply.`, 'ok');
    } else {
      showToast(`Interview failed (${res.score}/${res.total}). Try again!`, 'warn');
    }
  };

  const handleClockIn = () => {
    if (!guardLinked() || !store.activeJob) return;
    const res = clockInShift(store.activeJob.jobId);
    if (!res.ok) {
      showToast(res.error || 'Could not clock in.', 'err');
      return;
    }
    setStore(res.store);
    showToast('Shift started! Complete your task check-in before time expires.', 'ok');
  };

  const handleSubmitTasks = () => {
    const res = submitShiftMiniTask();
    if (!res.ok) {
      showToast(res.error || 'Answer all task items.', 'warn');
      return;
    }
    setStore(res.store);
    if (res.outcome === 'bonus' && res.payout) {
      showToast(
        `Perfect! ${formatNaira(res.payout.totalPayNGN)} (incl. ${formatNaira(res.payout.bonusPayNGN)} bonus) pending 24h.`,
        'ok'
      );
    } else if (res.outcome === 'base' && res.payout) {
      showToast(
        `Submitted. Base pay ${formatNaira(res.payout.totalPayNGN)} pending 24h clearing.`,
        'warn'
      );
    } else {
      showToast('Shift failed (₦0 pay). Work strike recorded.', 'err');
    }
  };

  const handleConfirmQuit = () => {
    const res = quitCurrentJob();
    setStore(res.store);
    setQuitModalOpen(false);
    if (res.ok) {
      showToast('You quit your job. Prior pending payouts still clear normally.', 'warn');
      setActiveTab('browse');
    }
  };

  const actualMonipayAcct = getActiveMonipayAccountNumber();

  // Compute active shift progress
  const activeShift = store.activeShift;
  const shiftRemainingMs = activeShift ? Math.max(0, activeShift.endsAt - nowSim) : 0;
  const shiftProgressPct = activeShift
    ? Math.min(
        100,
        Math.max(
          0,
          ((nowSim - activeShift.startedAt) / Math.max(1, activeShift.endsAt - activeShift.startedAt)) * 100
        )
      )
    : 0;
  const allTasksAnswered = activeShift
    ? activeShift.tasks.every((t) => activeShift.taskAnswers[t.id] !== undefined)
    : false;

  return (
    <div className="flex flex-col h-full bg-[#090d11] text-zinc-100 font-sans select-none relative overflow-hidden">
      {/* Header */}
      <div className="px-4 pt-11 pb-3 bg-[#0e141b] border-b border-zinc-800/80 shrink-0">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-700 flex items-center justify-center shadow-lg shadow-emerald-950/50 shrink-0">
              <Briefcase className="w-4 h-4 text-white" strokeWidth={2.4} />
            </div>
            <div className="min-w-0">
              <h1 className="text-[14px] font-black tracking-tight text-white leading-tight truncate">
                Jobs Portal
              </h1>
              <p className="text-[10px] text-zinc-400 leading-tight truncate">
                {linked
                  ? `MoniPay: ${store.monipayAccountNumber}`
                  : 'Link MoniPay account to get started'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setActiveApp?.('vpn')}
              className={`px-2 py-1 rounded-lg border text-[9px] font-bold flex items-center gap-1 cursor-pointer transition ${
                vpn.connected
                  ? vpn.isSupportedPremiumRegion
                    ? 'bg-amber-500/15 text-amber-300 border-amber-500/40'
                    : 'bg-sky-500/15 text-sky-300 border-sky-500/40'
                  : 'bg-zinc-900 text-zinc-400 border-zinc-700'
              }`}
              title="Open VPN App"
            >
              <Globe className="w-3 h-3" />
              <span>{vpn.connected ? vpn.regionCode : 'OFF'}</span>
            </button>
          </div>
        </div>

        {/* Toast / Event Feedback */}
        {(feedback || (store.lastEventMessage && !feedback)) && (
          <div
            className={`mt-2 px-2.5 py-1.5 rounded-lg border text-[10.5px] font-medium flex items-center justify-between gap-2 ${
              (feedback?.tone || store.lastEventTone) === 'err'
                ? 'bg-rose-500/15 border-rose-500/40 text-rose-200'
                : (feedback?.tone || store.lastEventTone) === 'warn'
                  ? 'bg-amber-500/15 border-amber-500/40 text-amber-200'
                  : 'bg-emerald-500/15 border-emerald-500/40 text-emerald-200'
            }`}
          >
            <span className="leading-snug truncate">
              {feedback?.text || store.lastEventMessage}
            </span>
            {feedback && (
              <button
                type="button"
                onClick={() => setFeedback(null)}
                className="shrink-0 opacity-70 hover:opacity-100 cursor-pointer"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>
        )}
      </div>

      {/* Main Scrollable Content */}
      <div className="flex-1 overflow-y-auto px-3.5 py-3 space-y-3 min-h-0">
        {/* Mandatory MoniPay Account Gate Banner when user is outside Settings */}
        {!linked && activeTab !== 'settings' && (
          <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/40 text-center space-y-3">
            <div className="w-11 h-11 rounded-2xl bg-amber-500/20 border border-amber-400/30 flex items-center justify-center mx-auto">
              <Wallet className="w-5 h-5 text-amber-300" />
            </div>
            <div className="space-y-1">
              <h2 className="text-[13px] font-black text-amber-200">
                Link Your MoniPay Account First
              </h2>
              <p className="text-[11px] text-amber-100/80 leading-relaxed">
                Before you can browse, apply, or clock in for shifts, go to{' '}
                <strong className="text-white">Settings</strong> and enter your exact MoniPay
                account number so your earnings deposit automatically after 24 hours.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveTab('settings')}
              className="w-full py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 font-black text-[12px] cursor-pointer transition active:scale-[0.98]"
            >
              Go to Settings & Link MoniPay
            </button>
          </div>
        )}

        {/* ==================== TAB: MY JOB ==================== */}
        {linked && activeTab === 'my_job' && (
          <div className="space-y-3">
            {/* Career Stats Bar */}
            <div className="grid grid-cols-3 gap-2">
              <div className="p-2.5 rounded-xl bg-[#111820] border border-zinc-800">
                <p className="text-[9px] text-zinc-500 font-semibold uppercase">Shifts</p>
                <p className="text-[15px] font-black text-white tabular-nums mt-0.5">
                  {store.totalCompletedShifts}
                </p>
              </div>
              <div className="p-2.5 rounded-xl bg-[#111820] border border-zinc-800">
                <p className="text-[9px] text-zinc-500 font-semibold uppercase">Streak</p>
                <p className="text-[15px] font-black text-emerald-400 tabular-nums mt-0.5 flex items-center gap-1">
                  <Flame className="w-3.5 h-3.5 text-amber-400" />
                  {store.activeJob?.streak || 0}
                </p>
              </div>
              <div className="p-2.5 rounded-xl bg-[#111820] border border-zinc-800">
                <p className="text-[9px] text-zinc-500 font-semibold uppercase">Strikes</p>
                <p
                  className={`text-[15px] font-black tabular-nums mt-0.5 ${
                    store.workStrikes >= 2
                      ? 'text-rose-400'
                      : store.workStrikes === 1
                        ? 'text-amber-400'
                        : 'text-zinc-200'
                  }`}
                >
                  {store.workStrikes}/{MAX_WORK_STRIKES}
                </p>
              </div>
            </div>

            {cooldownRemainingMs > 0 && (
              <div className="p-3 rounded-xl bg-rose-950/60 border border-rose-500/40 flex items-start gap-2.5">
                <ShieldAlert className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                <div className="text-[11px] leading-snug">
                  <p className="font-bold text-rose-200">Reapply Cooldown Active</p>
                  <p className="text-rose-300/80 mt-0.5">
                    You were fired after 3 work strikes. You can apply again in{' '}
                    <span className="font-mono font-bold text-white">
                      {formatCountdownMs(cooldownRemainingMs)}
                    </span>
                    .
                  </p>
                </div>
              </div>
            )}

            {/* Active Job View */}
            {store.activeJob && activeJobDef ? (
              <div className="rounded-2xl bg-[#111820] border border-zinc-800 p-3.5 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <span
                      className={`inline-flex px-1.5 py-0.5 rounded border text-[8.5px] font-black uppercase ${TIER_META[activeJobDef.tier].badgeCls}`}
                    >
                      {TIER_META[activeJobDef.tier].badge}
                    </span>
                    <h2 className="text-[15px] font-black text-white leading-tight mt-1">
                      {activeJobDef.title}
                    </h2>
                    <p className="text-[11px] text-zinc-400">{activeJobDef.company}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-[9px] text-zinc-500 uppercase font-bold">Per Shift</p>
                    <p className="text-[11.5px] font-black text-emerald-400 tabular-nums">
                      {formatNaira(activeJobDef.payMinNGN)}–{formatNaira(activeJobDef.payMaxNGN)}
                    </p>
                  </div>
                </div>

                {/* Live Requirements Check */}
                <div className="px-2.5 py-2 rounded-xl bg-zinc-950/70 border border-zinc-800/80 flex items-center justify-between text-[10px]">
                  <span className="text-zinc-400 flex items-center gap-1.5">
                    <Globe className="w-3.5 h-3.5 text-zinc-500" />
                    {activeJobDef.requiresPremiumRegion
                      ? `Needs Premium VPN (${PREMIUM_REGIONS_LABEL})`
                      : activeJobDef.requiresVpn
                        ? 'Needs VPN turned ON'
                        : 'No VPN required'}
                  </span>
                  <span
                    className={`font-bold ${
                      (!activeJobDef.requiresVpn || vpn.connected) &&
                      (!activeJobDef.requiresPremiumRegion || vpn.isSupportedPremiumRegion)
                        ? 'text-emerald-400'
                        : 'text-rose-400'
                    }`}
                  >
                    {(!activeJobDef.requiresVpn || vpn.connected) &&
                    (!activeJobDef.requiresPremiumRegion || vpn.isSupportedPremiumRegion)
                      ? 'Ready'
                      : 'Check VPN'}
                  </span>
                </div>

                {/* ACTIVE SHIFT + MINI-TASK CHECK-IN */}
                {activeShift ? (
                  <div className="rounded-xl bg-emerald-950/30 border border-emerald-500/35 p-3 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                        <span className="text-[11px] font-black text-emerald-300 uppercase">
                          Shift In Progress
                        </span>
                      </div>
                      <span className="font-mono text-[13px] font-black text-white tabular-nums flex items-center gap-1">
                        <Timer className="w-3.5 h-3.5 text-emerald-400" />
                        {formatCountdownMs(shiftRemainingMs)}
                      </span>
                    </div>

                    <div className="w-full h-2 rounded-full bg-zinc-900 overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-emerald-500 to-teal-400 transition-all duration-500"
                        style={{ width: `${shiftProgressPct}%` }}
                      />
                    </div>

                    <div className="flex items-center justify-between text-[10px] text-zinc-400">
                      <span>Base Pay: <strong className="text-emerald-300">{formatNaira(activeShift.basePayNGN)}</strong></span>
                      <span>All correct: <strong className="text-amber-300">+15–25% Bonus</strong></span>
                    </div>

                    {activeJobDef.requiresVpn && (
                      <div className="px-2 py-1.5 rounded-lg bg-amber-500/10 border border-amber-500/30 text-[9.5px] text-amber-200 flex items-center gap-1.5">
                        <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                        <span>Do not switch or disconnect VPN mid-shift ({activeShift.vpnLabel}).</span>
                      </div>
                    )}

                    {/* Mini-Task Questions */}
                    <div className="space-y-2.5 pt-1 border-t border-emerald-500/20">
                      <div className="flex items-center justify-between">
                        <p className="text-[11px] font-black text-white">
                          {activeJobDef.taskLabel}
                        </p>
                        <span className="text-[9.5px] font-mono text-zinc-400">
                          {Object.keys(activeShift.taskAnswers).length}/{activeShift.tasks.length} answered
                        </span>
                      </div>

                      {activeShift.tasks.map((task, tIdx) => (
                        <div
                          key={task.id}
                          className="p-2.5 rounded-xl bg-zinc-950/90 border border-zinc-800 space-y-2"
                        >
                          <div className="space-y-0.5">
                            <p className="text-[10px] font-bold text-emerald-400">
                              {tIdx + 1}. {task.label}
                            </p>
                            <p className="text-[11px] text-zinc-200 font-medium leading-snug">
                              {task.context}
                            </p>
                          </div>
                          <div className="grid grid-cols-1 gap-1.5">
                            {task.options.map((opt, optIdx) => {
                              const picked = activeShift.taskAnswers[task.id] === optIdx;
                              return (
                                <button
                                  key={optIdx}
                                  type="button"
                                  onClick={() => setStore(setShiftTaskAnswer(task.id, optIdx))}
                                  className={`px-2.5 py-2 rounded-lg border text-left text-[10.5px] font-medium transition cursor-pointer ${
                                    picked
                                      ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200 font-bold'
                                      : 'bg-zinc-900 border-zinc-800 text-zinc-300 hover:border-zinc-600'
                                  }`}
                                >
                                  {opt}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      ))}

                      <button
                        type="button"
                        disabled={!allTasksAnswered}
                        onClick={handleSubmitTasks}
                        className="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:bg-zinc-800 disabled:text-zinc-500 text-zinc-950 font-black text-[12px] cursor-pointer transition active:scale-[0.98]"
                      >
                        Submit Check-In & Complete Shift
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={handleClockIn}
                    className="w-full py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-black text-[12.5px] flex items-center justify-center gap-2 cursor-pointer transition shadow-lg shadow-emerald-950/50 active:scale-[0.98]"
                  >
                    <Play className="w-4 h-4 fill-zinc-950" />
                    <span>Clock In ({activeJobDef.shiftDurationSec}s shift)</span>
                  </button>
                )}

                <div className="pt-2 border-t border-zinc-800/80 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setActiveTab('payouts')}
                    className="text-[10.5px] text-zinc-400 hover:text-white flex items-center gap-1 cursor-pointer"
                  >
                    <Clock className="w-3.5 h-3.5 text-amber-400" />
                    <span>{pendingPayouts.length} pending ({formatNaira(totalPendingNGN)})</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setQuitModalOpen(true)}
                    className="px-3 py-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/35 text-rose-300 text-[10.5px] font-bold flex items-center gap-1 cursor-pointer transition"
                  >
                    <LogOut className="w-3 h-3" />
                    <span>Quit Job</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="rounded-2xl bg-[#111820] border border-zinc-800 p-5 text-center space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-zinc-900 border border-zinc-800 flex items-center justify-center mx-auto">
                  <Briefcase className="w-6 h-6 text-emerald-400" />
                </div>
                <div className="space-y-1">
                  <h2 className="text-[14px] font-black text-white">No Active Job</h2>
                  <p className="text-[11px] text-zinc-400 leading-relaxed">
                    Browse local gigs, remote roles, or high-paying skilled jobs. You can hold one
                    active job at a time.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('browse')}
                  className="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-black text-[12px] cursor-pointer transition"
                >
                  Browse Open Jobs
                </button>
              </div>
            )}
          </div>
        )}

        {/* ==================== TAB: BROWSE JOBS ==================== */}
        {linked && activeTab === 'browse' && (
          <div className="space-y-4">
            {store.activeJob && (
              <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/35 flex items-start gap-2 text-[10.5px] text-amber-200 leading-snug">
                <Lock className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <span>
                  You already have an active job (<strong>{store.activeJob.jobTitle}</strong>).
                  Quit your current job before applying for another.
                </span>
              </div>
            )}

            {(['entry', 'remote', 'skilled'] as JobTier[]).map((tier) => {
              const meta = TIER_META[tier];
              const jobs = JOB_CATALOG.filter((j) => j.tier === tier);
              return (
                <div key={tier} className="space-y-2">
                  <div className="flex items-center justify-between gap-2 px-0.5">
                    <div>
                      <h3 className={`text-[12px] font-black ${meta.accent}`}>{meta.title}</h3>
                      <p className="text-[9.5px] text-zinc-500">{meta.subtitle}</p>
                    </div>
                    <span
                      className={`px-1.5 py-0.5 rounded border text-[8.5px] font-black shrink-0 ${meta.badgeCls}`}
                    >
                      {jobs.length} ROLES
                    </span>
                  </div>

                  <div className="space-y-2">
                    {jobs.map((job) => {
                      const isCurrent = store.activeJob?.jobId === job.id;
                      const elig = checkJobEligibility(job, store, vpn, nowSim);
                      const interviewPassed = store.passedInterviews.includes(job.id);
                      const nonActiveLockReasons = elig.reasons.filter(
                        (r) => !r.startsWith('You already have an active job')
                      );

                      return (
                        <div
                          key={job.id}
                          className={`rounded-xl border p-3 space-y-2 transition ${
                            isCurrent
                              ? 'bg-emerald-950/25 border-emerald-500/50'
                              : elig.lockedByActiveJob || nonActiveLockReasons.length > 0
                                ? 'bg-[#0e141b] border-zinc-800/80 opacity-85'
                                : 'bg-[#111820] border-zinc-800'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <p className="text-[12.5px] font-black text-white leading-tight">
                                {job.title}
                              </p>
                              <p className="text-[10px] text-zinc-400">{job.company}</p>
                            </div>
                            <span className="text-[11px] font-black text-emerald-400 tabular-nums shrink-0">
                              {formatNaira(job.payMinNGN)}–{formatNaira(job.payMaxNGN)}
                            </span>
                          </div>

                          <p className="text-[10.5px] text-zinc-400 leading-snug">{job.summary}</p>

                          {/* Requirement / Lock Badges */}
                          <div className="flex flex-wrap gap-1">
                            {job.requiresVpn && (
                              <span
                                className={`px-1.5 py-0.5 rounded text-[8.5px] font-bold border ${
                                  vpn.connected
                                    ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30'
                                    : 'bg-zinc-900 text-zinc-400 border-zinc-700'
                                }`}
                              >
                                VPN {vpn.connected ? 'ON' : 'Required'}
                              </span>
                            )}
                            {job.requiresPremiumRegion && (
                              <span
                                className={`px-1.5 py-0.5 rounded text-[8.5px] font-bold border ${
                                  vpn.isSupportedPremiumRegion
                                    ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30'
                                    : 'bg-amber-500/10 text-amber-300 border-amber-500/30'
                                }`}
                              >
                                Premium {PREMIUM_REGIONS_LABEL}
                              </span>
                            )}
                            {job.requiredShifts > 0 && (
                              <span
                                className={`px-1.5 py-0.5 rounded text-[8.5px] font-bold border ${
                                  store.totalCompletedShifts >= job.requiredShifts
                                    ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30'
                                    : 'bg-zinc-900 text-zinc-400 border-zinc-700'
                                }`}
                              >
                                {store.totalCompletedShifts}/{job.requiredShifts} Shifts
                              </span>
                            )}
                            {job.requiresZeroStrikes && (
                              <span
                                className={`px-1.5 py-0.5 rounded text-[8.5px] font-bold border ${
                                  store.workStrikes === 0
                                    ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30'
                                    : 'bg-rose-500/10 text-rose-300 border-rose-500/30'
                                }`}
                              >
                                0 Strikes
                              </span>
                            )}
                            {job.requiresInterview && (
                              <span
                                className={`px-1.5 py-0.5 rounded text-[8.5px] font-bold border ${
                                  interviewPassed
                                    ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30'
                                    : 'bg-violet-500/10 text-violet-300 border-violet-500/30'
                                }`}
                              >
                                {interviewPassed ? 'Interview Passed' : 'Screening Interview'}
                              </span>
                            )}
                          </div>

                          {/* Single active job lock message */}
                          {elig.lockedByActiveJob && store.activeJob && (
                            <p className="text-[9.5px] text-amber-300/90 leading-snug">
                              You already have an active job ({store.activeJob.jobTitle}). Quit your
                              current job before applying for another.
                            </p>
                          )}

                          {/* Action Button */}
                          {isCurrent ? (
                            <button
                              type="button"
                              onClick={() => setActiveTab('my_job')}
                              className="w-full py-2 rounded-lg bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-[11px] font-black cursor-pointer flex items-center justify-center gap-1"
                            >
                              <BadgeCheck className="w-3.5 h-3.5" />
                              <span>Active Job — Go to My Job</span>
                            </button>
                          ) : elig.lockedByActiveJob ? (
                            <button
                              type="button"
                              disabled
                              className="w-full py-2 rounded-lg bg-zinc-900 border border-zinc-800 text-zinc-500 text-[10.5px] font-bold cursor-not-allowed flex items-center justify-center gap-1.5"
                            >
                              <Lock className="w-3 h-3" />
                              <span>Unavailable While Employed</span>
                            </button>
                          ) : nonActiveLockReasons.length > 0 ? (
                            <button
                              type="button"
                              disabled
                              className="w-full py-2 rounded-lg bg-zinc-900 border border-zinc-800 text-zinc-500 text-[10px] font-bold cursor-not-allowed flex items-center justify-center gap-1.5 px-2 text-center"
                            >
                              <Lock className="w-3 h-3 shrink-0" />
                              <span className="truncate">{nonActiveLockReasons[0]}</span>
                            </button>
                          ) : elig.needsInterview ? (
                            <button
                              type="button"
                              onClick={() => handleApply(job)}
                              className="w-full py-2 rounded-lg bg-violet-500/20 hover:bg-violet-500/30 border border-violet-400/40 text-violet-200 text-[11px] font-black cursor-pointer transition"
                            >
                              Take Screening Interview
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleApply(job)}
                              className="w-full py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-zinc-950 text-[11px] font-black cursor-pointer transition active:scale-[0.98]"
                            >
                              Apply Now
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* ==================== TAB: PAYOUTS ==================== */}
        {linked && activeTab === 'payouts' && (
          <div className="space-y-3.5">
            <div className="grid grid-cols-2 gap-2">
              <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30">
                <p className="text-[9px] text-amber-300 font-bold uppercase">Pending (24h)</p>
                <p className="text-[16px] font-black text-white tabular-nums mt-0.5">
                  {formatNaira(totalPendingNGN)}
                </p>
              </div>
              <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30">
                <p className="text-[9px] text-emerald-300 font-bold uppercase">Cleared to MoniPay</p>
                <p className="text-[16px] font-black text-emerald-300 tabular-nums mt-0.5">
                  {formatNaira(totalClearedNGN)}
                </p>
              </div>
            </div>

            <div className="space-y-2">
              <h3 className="text-[11px] font-black text-amber-300 uppercase tracking-wide flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5" />
                <span>Pending Clearing ({pendingPayouts.length})</span>
              </h3>

              {pendingPayouts.length === 0 ? (
                <div className="p-4 rounded-xl bg-[#111820] border border-zinc-800 text-center text-[11px] text-zinc-500">
                  No pending payouts. Complete a shift to queue a 24-hour payout to MoniPay.
                </div>
              ) : (
                pendingPayouts.map((p) => {
                  const leftMs = Math.max(0, p.payoutAt - nowSim);
                  return (
                    <div
                      key={p.id}
                      className="p-3 rounded-xl bg-[#111820] border border-amber-500/25 space-y-1.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-[12px] font-bold text-white truncate">{p.jobTitle}</p>
                          <p className="text-[9.5px] text-zinc-400">
                            {p.company} • Acc: {p.destinationAccount || store.monipayAccountNumber}
                          </p>
                        </div>
                        <span className="text-[12.5px] font-black text-amber-300 tabular-nums shrink-0">
                          {formatNaira(p.totalPayNGN)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-[9.5px] pt-1 border-t border-zinc-800/80">
                        <span className="text-zinc-500">
                          Base {formatNaira(p.basePayNGN)}
                          {p.bonusPayNGN > 0 ? ` + Bonus ${formatNaira(p.bonusPayNGN)}` : ''} •{' '}
                          {p.accuracyPct}% acc
                        </span>
                        <span className="font-mono font-bold text-amber-300 tabular-nums">
                          {formatCountdownMs(leftMs)} left
                        </span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            <div className="space-y-2">
              <h3 className="text-[11px] font-black text-emerald-400 uppercase tracking-wide flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Cleared History ({clearedPayouts.length})</span>
              </h3>

              {clearedPayouts.length === 0 ? (
                <div className="p-4 rounded-xl bg-[#111820] border border-zinc-800 text-center text-[11px] text-zinc-500">
                  Cleared deposits into MoniPay will appear here.
                </div>
              ) : (
                clearedPayouts.map((p) => (
                  <div
                    key={p.id}
                    className="p-3 rounded-xl bg-[#111820] border border-zinc-800 space-y-1.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-[12px] font-bold text-white truncate">{p.jobTitle}</p>
                        <p className="text-[9.5px] text-zinc-400 font-mono">
                          {p.monipayRefId || 'SETTLED'} → MoniPay {p.destinationAccount}
                        </p>
                      </div>
                      <span className="text-[12.5px] font-black text-emerald-400 tabular-nums shrink-0">
                        +{formatNaira(p.totalPayNGN)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-[9.5px] text-zinc-500">
                      <span>
                        Base {formatNaira(p.basePayNGN)}
                        {p.bonusPayNGN > 0 ? ` + Bonus ${formatNaira(p.bonusPayNGN)}` : ''}
                      </span>
                      <span className="text-emerald-400 font-bold">Cleared</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* ==================== TAB: SETTINGS ==================== */}
        {activeTab === 'settings' && (
          <div className="space-y-3">
            <div className="rounded-2xl bg-[#111820] border border-zinc-800 p-3.5 space-y-3">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center shrink-0">
                  <Wallet className="w-4 h-4 text-emerald-400" />
                </div>
                <div>
                  <h2 className="text-[13px] font-black text-white">MoniPay Payout Account</h2>
                  <p className="text-[10px] text-zinc-400">
                    All cleared 24-hour payouts deposit directly here.
                  </p>
                </div>
              </div>

              {linked ? (
                <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/35 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                    <div className="min-w-0">
                      <p className="text-[10px] font-bold text-emerald-300">Verified & Active</p>
                      <p className="text-[12px] font-mono font-black text-white truncate">
                        {store.monipayAccountNumber}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('browse')}
                    className="px-2.5 py-1 rounded-lg bg-emerald-500 text-zinc-950 text-[10px] font-black cursor-pointer shrink-0"
                  >
                    Browse Jobs
                  </button>
                </div>
              ) : (
                <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/35 text-[10.5px] text-amber-200 leading-snug">
                  Enter your <strong>exact</strong> MoniPay account number below before applying or
                  clocking in. Your earnings clear into this account 24 hours after each shift.
                </div>
              )}

              <form onSubmit={handleSaveMonipayAccount} className="space-y-2">
                <label className="block text-[10px] font-bold text-zinc-400 uppercase">
                  Exact MoniPay Account Number
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={acctInput}
                  onChange={(e) => {
                    setAcctInput(e.target.value);
                    setAcctError(null);
                    setAcctSuccess(null);
                  }}
                  placeholder="Enter exact MoniPay account number"
                  className="w-full px-3 py-2.5 rounded-xl bg-zinc-950 border border-zinc-700 focus:border-emerald-400 focus:outline-none text-[13px] font-mono text-white placeholder:text-zinc-600"
                />

                {acctError && (
                  <p className="text-[10.5px] text-rose-400 font-semibold leading-snug">
                    {acctError}
                  </p>
                )}
                {acctSuccess && (
                  <p className="text-[10.5px] text-emerald-400 font-semibold leading-snug">
                    {acctSuccess}
                  </p>
                )}

                <button
                  type="submit"
                  className="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-black text-[12px] cursor-pointer transition active:scale-[0.98]"
                >
                  Verify & Save MoniPay Account
                </button>
              </form>

              <button
                type="button"
                onClick={() => setActiveApp?.('monipay')}
                className="w-full py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 text-[11px] font-bold flex items-center justify-center gap-1.5 cursor-pointer transition"
              >
                <ExternalLink className="w-3.5 h-3.5 text-emerald-400" />
                <span>Open MoniPay to View Account Number</span>
              </button>

              {!actualMonipayAcct && (
                <p className="text-[10px] text-rose-300 leading-snug">
                  No MoniPay account detected yet. Open MoniPay first to initialize your account.
                </p>
              )}
            </div>

            {/* VPN Status Card */}
            <div className="rounded-2xl bg-[#111820] border border-zinc-800 p-3.5 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-[10px] text-zinc-500 uppercase font-bold">Active Network / VPN</p>
                <p className="text-[12px] font-bold text-white truncate mt-0.5">
                  {vpn.connected ? `${vpn.subTierName} · ${vpn.countryName}` : 'Local IP (VPN Off)'}
                </p>
                <p className="text-[9.5px] text-zinc-400 font-mono">
                  {vpn.isSupportedPremiumRegion
                    ? `Eligible for Skilled Roles (${vpn.regionCode})`
                    : vpn.connected
                      ? 'Eligible for Remote Jobs'
                      : 'Eligible for Local Gigs only'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveApp?.('vpn')}
                className="px-2.5 py-1.5 rounded-lg bg-zinc-900 border border-zinc-700 text-[10px] font-bold text-sky-300 flex items-center gap-1 cursor-pointer shrink-0"
              >
                <span>VPN</span>
                <ChevronRight className="w-3 h-3" />
              </button>
            </div>

            {/* Career Summary */}
            <div className="rounded-2xl bg-[#111820] border border-zinc-800 p-3.5 space-y-2">
              <p className="text-[10px] text-zinc-500 uppercase font-bold">Career Stats</p>
              <div className="grid grid-cols-2 gap-2 text-[11px]">
                <div className="p-2 rounded-lg bg-zinc-950 border border-zinc-800">
                  <span className="text-zinc-500 text-[9.5px] block">Completed Shifts</span>
                  <span className="font-black text-white">{store.totalCompletedShifts}</span>
                </div>
                <div className="p-2 rounded-lg bg-zinc-950 border border-zinc-800">
                  <span className="text-zinc-500 text-[9.5px] block">Work Strikes</span>
                  <span className="font-black text-white">
                    {store.workStrikes}/{MAX_WORK_STRIKES}
                  </span>
                </div>
                <div className="p-2 rounded-lg bg-zinc-950 border border-zinc-800">
                  <span className="text-zinc-500 text-[9.5px] block">Pending Payouts</span>
                  <span className="font-black text-amber-300">{formatNaira(totalPendingNGN)}</span>
                </div>
                <div className="p-2 rounded-lg bg-zinc-950 border border-zinc-800">
                  <span className="text-zinc-500 text-[9.5px] block">Lifetime Cleared</span>
                  <span className="font-black text-emerald-400">{formatNaira(totalClearedNGN)}</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Tab Bar */}
      <div className="grid grid-cols-4 bg-[#0e141b] border-t border-zinc-800/90 px-1 py-1.5 shrink-0">
        {(
          [
            { id: 'my_job', label: 'My Job', icon: Briefcase, badge: Boolean(store.activeShift) },
            { id: 'browse', label: 'Browse', icon: DollarSign, badge: false },
            {
              id: 'payouts',
              label: 'Payouts',
              icon: Clock,
              count: pendingPayouts.length,
            },
            { id: 'settings', label: 'Settings', icon: Settings, warn: !linked },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                if (tab.id !== 'settings' && !linked) {
                  showToast('Link your exact MoniPay account in Settings first.', 'warn');
                  setActiveTab('settings');
                  return;
                }
                setActiveTab(tab.id);
              }}
              className={`relative flex flex-col items-center justify-center gap-0.5 py-1 rounded-xl transition cursor-pointer ${
                active ? 'text-emerald-400' : 'text-zinc-500 hover:text-zinc-300'
              }`}
            >
              <div className="relative">
                <Icon className="w-4.5 h-4.5" strokeWidth={active ? 2.4 : 2} />
                {'badge' in tab && tab.badge && (
                  <span className="absolute -top-0.5 -right-1 w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                )}
                {'warn' in tab && tab.warn && (
                  <span className="absolute -top-0.5 -right-1 w-2 h-2 rounded-full bg-amber-400" />
                )}
                {'count' in tab && tab.count > 0 && (
                  <span className="absolute -top-1 -right-2.5 min-w-[14px] h-[14px] px-1 rounded-full bg-amber-500 text-zinc-950 text-[8.5px] font-black flex items-center justify-center">
                    {tab.count}
                  </span>
                )}
              </div>
              <span className="text-[9.5px] font-bold leading-none mt-0.5">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Quit Job Confirmation Modal */}
      {quitModalOpen && store.activeJob && (
        <div className="absolute inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-[310px] rounded-2xl bg-[#121922] border border-zinc-700 p-4 space-y-3 shadow-2xl">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0" />
              <h3 className="text-[14px] font-black text-white">Quit {store.activeJob.jobTitle}?</h3>
            </div>
            <p className="text-[11px] text-zinc-300 leading-relaxed">
              Quitting clears your active job immediately, cancels any shift in progress (₦0 pay),
              and resets your current streak. Shifts you already completed remain in{' '}
              <strong>Pending</strong> and finish their 24-hour payout timer normally.
            </p>
            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                onClick={() => setQuitModalOpen(false)}
                className="py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-[11.5px] font-bold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmQuit}
                className="py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-[11.5px] font-black cursor-pointer"
              >
                Quit Job
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Screening Interview Modal (Skilled Roles) */}
      {interviewJob && interviewJob.interviewPool && (
        <div className="absolute inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-3">
          <div className="w-full max-w-[340px] max-h-[88%] overflow-y-auto rounded-2xl bg-[#121922] border border-violet-500/40 p-4 space-y-3 shadow-2xl">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-[9.5px] font-black uppercase text-violet-300">
                  Screening Interview
                </p>
                <h3 className="text-[14px] font-black text-white leading-tight">
                  {interviewJob.title}
                </h3>
                <p className="text-[10px] text-zinc-400">Pass at least 2/3 questions to unlock.</p>
              </div>
              <button
                type="button"
                onClick={() => setInterviewJob(null)}
                className="p-1 rounded-lg hover:bg-zinc-800 text-zinc-400 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {interviewResult ? (
              <div className="space-y-3 text-center py-2">
                <div
                  className={`w-12 h-12 rounded-2xl mx-auto flex items-center justify-center ${
                    interviewResult.passed
                      ? 'bg-emerald-500/20 text-emerald-400'
                      : 'bg-rose-500/20 text-rose-400'
                  }`}
                >
                  {interviewResult.passed ? (
                    <CheckCircle2 className="w-6 h-6" />
                  ) : (
                    <AlertTriangle className="w-6 h-6" />
                  )}
                </div>
                <div>
                  <p className="text-[14px] font-black text-white">
                    {interviewResult.passed ? 'Interview Passed!' : 'Interview Not Passed'}
                  </p>
                  <p className="text-[11px] text-zinc-400 mt-0.5">
                    Score: {interviewResult.score}/{interviewResult.total}
                  </p>
                </div>
                {interviewResult.passed ? (
                  <button
                    type="button"
                    onClick={() => {
                      const targetId = interviewJob.id;
                      setInterviewJob(null);
                      const res = applyForJob(targetId);
                      setStore(res.store);
                      if (res.ok) {
                        setActiveTab('my_job');
                        showToast(`Hired as ${interviewJob.title}!`, 'ok');
                      }
                    }}
                    className="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-black text-[12px] cursor-pointer"
                  >
                    Accept Job Offer
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setInterviewAnswers({});
                      setInterviewResult(null);
                    }}
                    className="w-full py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white font-black text-[12px] cursor-pointer"
                  >
                    Retry Interview
                  </button>
                )}
              </div>
            ) : (
              <div className="space-y-3">
                {interviewJob.interviewPool.map((q, idx) => (
                  <div key={q.id} className="space-y-1.5 p-2.5 rounded-xl bg-zinc-950 border border-zinc-800">
                    <p className="text-[11px] font-bold text-white leading-snug">
                      {idx + 1}. {q.question}
                    </p>
                    <div className="space-y-1">
                      {q.options.map((opt, optIdx) => {
                        const selected = interviewAnswers[q.id] === optIdx;
                        return (
                          <button
                            key={optIdx}
                            type="button"
                            onClick={() =>
                              setInterviewAnswers((prev) => ({ ...prev, [q.id]: optIdx }))
                            }
                            className={`w-full px-2.5 py-1.5 rounded-lg border text-left text-[10.5px] cursor-pointer transition ${
                              selected
                                ? 'bg-violet-500/20 border-violet-400 text-violet-200 font-bold'
                                : 'bg-zinc-900 border-zinc-800 text-zinc-300 hover:border-zinc-600'
                            }`}
                          >
                            {opt}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
                <button
                  type="button"
                  onClick={handleSubmitInterview}
                  className="w-full py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white font-black text-[12px] cursor-pointer"
                >
                  Submit Interview Answers
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
