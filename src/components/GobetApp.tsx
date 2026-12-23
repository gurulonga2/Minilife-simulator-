import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Menu,
  X,
  Copy,
  Check,
  ArrowDownLeft,
  ArrowUpRight,
  Settings as SettingsIcon,
  ShieldCheck,
  Volume2,
  VolumeX,
  Plane,
  RefreshCw,
  Minus,
  Plus,
  History,
  User,
} from 'lucide-react';
import {
  GOBET_ACCOUNT_NAME,
  GOBET_BANK_NAME,
  GOBET_EXTERNAL_UPDATE_EVENT,
  GOBET_MAX_BET,
  GOBET_MIN_BET,
  GobetBetRecord,
  GobetPendingPayment,
  GobetProfile,
  GobetSimulatedBetRow,
  appendGobetBetRecord,
  clearGobetPendingPayment,
  createGobetPendingDeposit,
  formatGobetAmount,
  generateSimulatedRoundBets,
  generateTopWins,
  getMultiplierPillClass,
  getMultiplierTextColor,
  pushGobetHistory,
  readGobetBalance,
  readGobetBetHistory,
  readGobetHistory,
  readGobetPendingPayment,
  readGobetProfile,
  rollGobetCrashPoint,
  verifyGobetDepositInMoniPay,
  withdrawGobetToMoniPay,
  writeGobetBalance,
  writeGobetProfile,
} from '../lib/gobet';
import { getSimulatedTime } from '../lib/time';
import { useComputerSystemState } from '../lib/computerSystem';

interface GobetAppProps {
  systemTime?: Date;
  onTriggerNotification?: (title: string, body: string) => void;
  addLog?: (msg: string) => void;
}

type BootStage = 'splash' | 'connecting' | 'game';
type RoundPhase = 'waiting' | 'flying' | 'crashed';
type PanelTab = 'bet' | 'auto';
type BetsTableTab = 'all' | 'previous' | 'top';

interface BetSlotState {
  tab: PanelTab;
  amount: number;
  amountText: string;
  autoBet: boolean;
  autoCashOut: boolean;
  autoCashOutText: string;
  status: 'idle' | 'queued' | 'active' | 'cashed' | 'lost';
  activeStake: number;
  cashedAt: number | null;
  winAmount: number;
}

const DEFAULT_SLOT: BetSlotState = {
  tab: 'bet',
  amount: 1000,
  amountText: '1000.00',
  autoBet: false,
  autoCashOut: false,
  autoCashOutText: '3.00',
  status: 'idle',
  activeStake: 0,
  cashedAt: null,
  winAmount: 0,
};

const PRESET_AMOUNTS = [100, 200, 500, 10000];
const TOP_WINS = generateTopWins();

function formatCompactMoney(val: number): string {
  return val.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export const GobetApp: React.FC<GobetAppProps> = ({
  onTriggerNotification,
  addLog,
}) => {
  const { isSystemActive } = useComputerSystemState();

  // Boot sequence: Powered by Spribe -> Connection (3 invisible seconds) -> Live Game
  const [bootStage, setBootStage] = useState<BootStage>('splash');

  // Persistent wallet & profile
  const [balance, setBalance] = useState<number>(() => readGobetBalance());
  const [profile, setProfile] = useState<GobetProfile>(() => readGobetProfile());
  const [history, setHistory] = useState<number[]>(() => readGobetHistory());
  const [myBetHistory, setMyBetHistory] = useState<GobetBetRecord[]>(() => readGobetBetHistory());
  const [historyExpanded, setHistoryExpanded] = useState(false);

  // Persistent modals & menu
  const [menuOpen, setMenuOpen] = useState(false);
  const [depositModalOpen, setDepositModalOpen] = useState<boolean>(() => Boolean(readGobetPendingPayment()));
  const [withdrawModalOpen, setWithdrawModalOpen] = useState(false);
  const [settingsModalOpen, setSettingsModalOpen] = useState(false);
  const [pendingPayment, setPendingPayment] = useState<GobetPendingPayment | null>(() =>
    readGobetPendingPayment()
  );

  // Deposit form state
  const [depositAmountText, setDepositAmountText] = useState('5000');
  const [depositFeedback, setDepositFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [copiedField, setCopiedField] = useState<string | null>(null);

  // Withdraw form state
  const [withdrawAmountText, setWithdrawAmountText] = useState('');
  const [withdrawAccountText, setWithdrawAccountText] = useState(() => readGobetProfile().payoutAccount);
  const [withdrawNameText, setWithdrawNameText] = useState(() => readGobetProfile().displayName);
  const [withdrawFeedback, setWithdrawFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  // Settings form state
  const [profileNameDraft, setProfileNameDraft] = useState(() => readGobetProfile().displayName);
  const [profileUserDraft, setProfileUserDraft] = useState(() => readGobetProfile().username);
  const [profileAcctDraft, setProfileAcctDraft] = useState(() => readGobetProfile().payoutAccount);

  // Toast feedback
  const [toast, setToast] = useState<{ text: string; tone: 'win' | 'info' | 'err' } | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((text: string, tone: 'win' | 'info' | 'err' = 'info') => {
    setToast({ text, tone });
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 2600);
  }, []);

  // Round engine state
  const [roundId, setRoundId] = useState<number>(1);
  const [phase, setPhase] = useState<RoundPhase>('waiting');
  const [multiplier, setMultiplier] = useState<number>(1.0);
  const [crashPoint, setCrashPoint] = useState<number>(2.5);
  const [waitProgress, setWaitProgress] = useState<number>(100);
  const [livePlayers, setLivePlayers] = useState<number>(240);
  const [simBets, setSimBets] = useState<GobetSimulatedBetRow[]>(() => generateSimulatedRoundBets(14));
  const [betsTab, setBetsTab] = useState<BetsTableTab>('all');

  // Two independent betting panels
  const [slots, setSlots] = useState<[BetSlotState, BetSlotState]>([
    { ...DEFAULT_SLOT },
    { ...DEFAULT_SLOT },
  ]);

  // Refs for fresh state inside animation loop
  const balanceRef = useRef(balance);
  const slotsRef = useRef(slots);
  const roundIdRef = useRef(roundId);
  const profileRef = useRef(profile);
  const crashPointRef = useRef(crashPoint);
  const phaseRef = useRef<RoundPhase>(phase);
  const simBetsRef = useRef<GobetSimulatedBetRow[]>(simBets);
  const basePlayersRef = useRef<number>(240);
  const rafRef = useRef<number | null>(null);
  const phaseTimerRef = useRef<number | null>(null);
  const phaseStartRef = useRef<number>(0);
  const cashOutSlotRef = useRef<(slotIdx: 0 | 1, atMult: number) => void>(() => {});

  balanceRef.current = balance;
  slotsRef.current = slots;
  roundIdRef.current = roundId;
  profileRef.current = profile;
  crashPointRef.current = crashPoint;
  phaseRef.current = phase;
  simBetsRef.current = simBets;

  // Sync external updates (e.g., deposit confirmation across tabs/windows)
  useEffect(() => {
    const sync = () => {
      setBalance(readGobetBalance());
      setProfile(readGobetProfile());
      setPendingPayment(readGobetPendingPayment());
    };
    window.addEventListener(GOBET_EXTERNAL_UPDATE_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(GOBET_EXTERNAL_UPDATE_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  // Boot sequence: Spribe splash (1.9s) -> Connecting (3 invisible seconds) -> Game
  useEffect(() => {
    const t1 = window.setTimeout(() => {
      setBootStage('connecting');
    }, 1900);
    const t2 = window.setTimeout(() => {
      setBootStage('game');
    }, 1900 + 3000);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, []);

  // Settle a win (manual or auto cashout)
  const cashOutSlot = useCallback(
    (slotIdx: 0 | 1, atMult: number) => {
      const currentSlot = slotsRef.current[slotIdx];
      if (!currentSlot || currentSlot.status !== 'active') return;
      const cleanMult = Number(Math.max(1.0, atMult).toFixed(2));
      const winAmt = Number((currentSlot.activeStake * cleanMult).toFixed(2));
      const nextBal = Number((balanceRef.current + winAmt).toFixed(2));
      writeGobetBalance(nextBal);
      balanceRef.current = nextBal;
      setBalance(nextBal);

      const nextProfile: GobetProfile = {
        ...profileRef.current,
        totalWon: Number((profileRef.current.totalWon + winAmt).toFixed(2)),
        biggestMultiplier: Math.max(profileRef.current.biggestMultiplier, cleanMult),
      };
      writeGobetProfile(nextProfile);
      profileRef.current = nextProfile;
      setProfile(nextProfile);

      const rec: GobetBetRecord = {
        id: `gb_win_${Date.now()}_${slotIdx}`,
        roundId: roundIdRef.current,
        player: nextProfile.username,
        bet: currentSlot.activeStake,
        cashoutMultiplier: cleanMult,
        win: winAmt,
        crashPoint: crashPointRef.current,
        createdAtMs: getSimulatedTime(),
        isUser: true,
      };
      setMyBetHistory(appendGobetBetRecord(rec));

      setSlots((prev) => {
        const next: [BetSlotState, BetSlotState] = [{ ...prev[0] }, { ...prev[1] }];
        next[slotIdx] = {
          ...next[slotIdx],
          status: 'cashed',
          cashedAt: cleanMult,
          winAmount: winAmt,
        };
        return next;
      });

      showToast(`Cashed out at ${cleanMult.toFixed(2)}x · +₦${formatGobetAmount(winAmt)}`, 'win');
      onTriggerNotification?.(
        'Gobet Aviator',
        `Cashed out ${cleanMult.toFixed(2)}x and won ₦${formatGobetAmount(winAmt)}!`
      );
      addLog?.(`[Gobet] Won ₦${formatGobetAmount(winAmt)} at ${cleanMult.toFixed(2)}x`);
    },
    [addLog, onTriggerNotification, showToast]
  );
  cashOutSlotRef.current = cashOutSlot;

  // Place / Cancel bet action
  const handleSlotAction = useCallback(
    (slotIdx: 0 | 1) => {
      const slot = slotsRef.current[slotIdx];
      if (!slot) return;

      if (slot.status === 'active' && phaseRef.current === 'flying') {
        cashOutSlot(slotIdx, multiplier);
        return;
      }

      if (slot.status === 'queued') {
        const refund = slot.activeStake;
        const nextBal = Number((balanceRef.current + refund).toFixed(2));
        writeGobetBalance(nextBal);
        balanceRef.current = nextBal;
        setBalance(nextBal);
        setSlots((prev) => {
          const next: [BetSlotState, BetSlotState] = [{ ...prev[0] }, { ...prev[1] }];
          next[slotIdx] = { ...next[slotIdx], status: 'idle', activeStake: 0 };
          return next;
        });
        showToast('Bet cancelled & refunded', 'info');
        return;
      }

      // Place bet (for current waiting round or queued for next round)
      const amt = Number(Math.max(0, parseFloat(slot.amountText) || 0).toFixed(2));
      if (amt < GOBET_MIN_BET || amt > GOBET_MAX_BET) {
        showToast(`Bet must be between ${GOBET_MIN_BET} and ${GOBET_MAX_BET.toLocaleString()} NGN`, 'err');
        return;
      }
      if (amt > balanceRef.current) {
        showToast('Insufficient Gobet balance. Tap ≡ → Deposit.', 'err');
        return;
      }

      const nextBal = Number((balanceRef.current - amt).toFixed(2));
      writeGobetBalance(nextBal);
      balanceRef.current = nextBal;
      setBalance(nextBal);

      const nextProfile: GobetProfile = {
        ...profileRef.current,
        totalBets: profileRef.current.totalBets + 1,
      };
      writeGobetProfile(nextProfile);
      profileRef.current = nextProfile;
      setProfile(nextProfile);

      setSlots((prev) => {
        const next: [BetSlotState, BetSlotState] = [{ ...prev[0] }, { ...prev[1] }];
        next[slotIdx] = {
          ...next[slotIdx],
          amount: amt,
          amountText: amt.toFixed(2),
          status: 'queued',
          activeStake: amt,
          cashedAt: null,
          winAmount: 0,
        };
        return next;
      });
    },
    [cashOutSlot, multiplier, showToast]
  );

  // Continuous live Aviator round loop (runs even when user doesn't bet)
  useEffect(() => {
    if (bootStage !== 'game') return;

    let cancelled = false;

    const clearLoops = () => {
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      if (phaseTimerRef.current) {
        window.clearTimeout(phaseTimerRef.current);
        phaseTimerRef.current = null;
      }
    };

    const startWaitingPhase = (nextRound: number) => {
      if (cancelled) return;
      clearLoops();

      const nextCrash = rollGobetCrashPoint();
      crashPointRef.current = nextCrash;
      setCrashPoint(nextCrash);
      setRoundId(nextRound);
      roundIdRef.current = nextRound;
      setPhase('waiting');
      phaseRef.current = 'waiting';
      setMultiplier(1.0);
      setWaitProgress(100);

      const startCount = 135 + Math.floor(Math.random() * 190);
      basePlayersRef.current = startCount;
      setLivePlayers(Math.floor(startCount * 0.55));
      const roundSimBets = generateSimulatedRoundBets(14);
      simBetsRef.current = roundSimBets;
      setSimBets(roundSimBets);

      // Reset settled slots; trigger Auto Bet automatically if enabled and funded
      setSlots((prev) => {
        let bal = balanceRef.current;
        const next: [BetSlotState, BetSlotState] = [{ ...prev[0] }, { ...prev[1] }];
        for (const idx of [0, 1] as const) {
          const s = next[idx];
          if (s.status === 'cashed' || s.status === 'lost') {
            next[idx] = { ...s, status: 'idle', activeStake: 0, cashedAt: null, winAmount: 0 };
          }
          if (next[idx].status === 'idle' && next[idx].autoBet) {
            const stake = Number((parseFloat(next[idx].amountText) || next[idx].amount).toFixed(2));
            if (stake >= GOBET_MIN_BET && stake <= GOBET_MAX_BET && bal >= stake) {
              bal = Number((bal - stake).toFixed(2));
              next[idx] = {
                ...next[idx],
                amount: stake,
                amountText: stake.toFixed(2),
                status: 'queued',
                activeStake: stake,
                cashedAt: null,
                winAmount: 0,
              };
            }
          }
        }
        if (bal !== balanceRef.current) {
          writeGobetBalance(bal);
          balanceRef.current = bal;
          setBalance(bal);
        }
        return next;
      });

      // Exact 6 invisible seconds waiting window (smooth bar, NO countdown text shown)
      const waitDurationMs = 6000;
      phaseStartRef.current = performance.now();

      const waitTick = (now: number) => {
        if (cancelled) return;
        const elapsed = now - phaseStartRef.current;
        const pct = Math.max(0, 100 - (elapsed / waitDurationMs) * 100);
        setWaitProgress(pct);
        // Players join during waiting phase
        const joinRatio = 0.55 + Math.min(1, elapsed / waitDurationMs) * 0.45;
        setLivePlayers(Math.round(basePlayersRef.current * joinRatio));
        if (elapsed < waitDurationMs) {
          rafRef.current = requestAnimationFrame(waitTick);
        } else {
          startFlyingPhase(nextCrash);
        }
      };
      rafRef.current = requestAnimationFrame(waitTick);
    };

    const startFlyingPhase = (targetCrash: number) => {
      if (cancelled) return;
      clearLoops();

      // Promote queued bets -> active
      setSlots((prev) => {
        const next: [BetSlotState, BetSlotState] = [{ ...prev[0] }, { ...prev[1] }];
        for (const idx of [0, 1] as const) {
          if (next[idx].status === 'queued') {
            next[idx] = { ...next[idx], status: 'active' };
          }
        }
        return next;
      });

      setPhase('flying');
      phaseRef.current = 'flying';
      setMultiplier(1.0);
      setLivePlayers(basePlayersRef.current);

      // Handle instant crash at 1.00x (before takeoff)
      if (targetCrash <= 1.0) {
        triggerCrashPhase(1.0);
        return;
      }

      phaseStartRef.current = performance.now();

      const flyTick = (now: number) => {
        if (cancelled) return;
        const elapsedSec = (now - phaseStartRef.current) / 1000;
        // Exponential Aviator climb curve
        const currentMult = Number(Math.max(1.0, Math.exp(elapsedSec * 0.145) * (1 + elapsedSec * 0.02)).toFixed(2));

        if (currentMult >= targetCrash) {
          setMultiplier(targetCrash);
          triggerCrashPhase(targetCrash);
          return;
        }

        setMultiplier(currentMult);

        // Live player count reduces steadily as players cash out during flight
        const exitFactor = Math.min(0.84, Math.log10(currentMult + 0.05) * 0.52);
        const remaining = Math.max(8, Math.round(basePlayersRef.current * (1 - exitFactor)));
        setLivePlayers(remaining);

        // Mark simulated bets green when they hit their target multiplier
        let simChanged = false;
        const nextSim = simBetsRef.current.map((row) => {
          if (!row.cashedOut && currentMult >= row.targetMultiplier) {
            simChanged = true;
            return {
              ...row,
              cashedOut: true,
              cashoutAt: row.targetMultiplier,
              win: Number((row.bet * row.targetMultiplier).toFixed(2)),
            };
          }
          return row;
        });
        if (simChanged) {
          simBetsRef.current = nextSim;
          setSimBets(nextSim);
        }

        // Check Auto Cash Out for both independent slots
        for (const idx of [0, 1] as const) {
          const s = slotsRef.current[idx];
          if (s.status === 'active' && s.autoCashOut) {
            const target = parseFloat(s.autoCashOutText);
            if (Number.isFinite(target) && target >= 1.01 && currentMult >= target) {
              cashOutSlotRef.current(idx, target);
            }
          }
        }

        rafRef.current = requestAnimationFrame(flyTick);
      };

      rafRef.current = requestAnimationFrame(flyTick);
    };

    const triggerCrashPhase = (finalMult: number) => {
      if (cancelled) return;
      clearLoops();

      setPhase('crashed');
      phaseRef.current = 'crashed';
      setMultiplier(finalMult);
      setHistory(pushGobetHistory(finalMult));

      // Settle any uncashed active bets as lost
      setSlots((prev) => {
        const next: [BetSlotState, BetSlotState] = [{ ...prev[0] }, { ...prev[1] }];
        for (const idx of [0, 1] as const) {
          if (next[idx].status === 'active') {
            const lostStake = next[idx].activeStake;
            next[idx] = { ...next[idx], status: 'lost', cashedAt: null, winAmount: 0 };
            const rec: GobetBetRecord = {
              id: `gb_loss_${Date.now()}_${idx}`,
              roundId: roundIdRef.current,
              player: profileRef.current.username,
              bet: lostStake,
              cashoutMultiplier: null,
              win: 0,
              crashPoint: finalMult,
              createdAtMs: getSimulatedTime(),
              isUser: true,
            };
            setMyBetHistory(appendGobetBetRecord(rec));
          }
        }
        return next;
      });

      // Pause briefly on "FLEW AWAY!" then start next 6s waiting round
      phaseTimerRef.current = window.setTimeout(() => {
        startWaitingPhase(roundIdRef.current + 1);
      }, 2600);
    };

    startWaitingPhase(roundIdRef.current);

    return () => {
      cancelled = true;
      clearLoops();
    };
  }, [bootStage]);

  // Adjust slot bet amount helper
  const updateSlotAmount = (slotIdx: 0 | 1, rawNext: number) => {
    const clamped = Math.min(GOBET_MAX_BET, Math.max(GOBET_MIN_BET, Number(rawNext.toFixed(2))));
    setSlots((prev) => {
      const next: [BetSlotState, BetSlotState] = [{ ...prev[0] }, { ...prev[1] }];
      next[slotIdx] = { ...next[slotIdx], amount: clamped, amountText: clamped.toFixed(2) };
      return next;
    });
  };

  const handleCopy = (label: string, value: string) => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(value).catch(() => {});
    }
    setCopiedField(label);
    window.setTimeout(() => setCopiedField(null), 1600);
  };

  const handleGenerateDeposit = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = parseFloat(depositAmountText);
    if (!Number.isFinite(amt) || amt < 100) {
      setDepositFeedback({ ok: false, text: 'Minimum deposit is ₦100.00.' });
      return;
    }
    const created = createGobetPendingDeposit(amt);
    setPendingPayment(created);
    setDepositFeedback(null);
  };

  const handleVerifyDeposit = () => {
    if (!pendingPayment) return;
    const res = verifyGobetDepositInMoniPay(pendingPayment);
    setDepositFeedback({ ok: res.ok, text: res.message });
    if (res.ok && typeof res.newBalance === 'number') {
      setBalance(res.newBalance);
      balanceRef.current = res.newBalance;
      setPendingPayment(null);
      onTriggerNotification?.('Gobet Deposit', res.message);
      addLog?.(`[Gobet] ${res.message}`);
    }
  };

  const handleCancelDeposit = () => {
    clearGobetPendingPayment();
    setPendingPayment(null);
    setDepositFeedback(null);
  };

  const handleWithdrawSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = parseFloat(withdrawAmountText);
    const res = withdrawGobetToMoniPay(amt, withdrawAccountText, withdrawNameText);
    setWithdrawFeedback({ ok: res.ok, text: res.message });
    if (res.ok && typeof res.newBalance === 'number') {
      setBalance(res.newBalance);
      balanceRef.current = res.newBalance;
      setWithdrawAmountText('');
      onTriggerNotification?.('Gobet Withdraw', res.message);
      addLog?.(`[Gobet] ${res.message}`);
    }
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    const next: GobetProfile = {
      ...profile,
      displayName: profileNameDraft.trim() || 'Player',
      username: profileUserDraft.trim() || profile.username,
      payoutAccount: profileAcctDraft.replace(/\D/g, '').slice(0, 10) || profile.payoutAccount,
    };
    writeGobetProfile(next);
    setProfile(next);
    setWithdrawAccountText(next.payoutAccount);
    setWithdrawNameText(next.displayName);
    showToast('Account profile saved', 'win');
    setSettingsModalOpen(false);
  };

  // Compute plane & glowing curve coordinates inside SVG (0..320 x 0..170)
  const curveRatio =
    phase === 'flying'
      ? Math.min(1, Math.log10(Math.max(1, multiplier)) / 1.15)
      : phase === 'crashed'
        ? 1.12
        : 0;
  const startX = 18;
  const startY = 148;
  const planeX = phase === 'crashed' ? 355 : startX + curveRatio * 248;
  const planeY = phase === 'crashed' ? 12 : startY - Math.pow(curveRatio, 1.32) * 108;
  const ctrlX = startX + (planeX - startX) * 0.62;
  const ctrlY = startY;

  // Screen 1: Powered by Spribe Splash
  if (bootStage === 'splash') {
    return (
      <div className="w-full h-full bg-black text-white flex flex-col items-center justify-center select-none relative overflow-hidden">
        <div className="flex flex-col items-center gap-2">
          <div className="text-[11px] font-bold tracking-[0.22em] text-zinc-500 uppercase">
            Powered By
          </div>
          <div className="flex items-center gap-3">
            {/* Dotted S emblem */}
            <svg viewBox="0 0 64 64" className="w-12 h-12 shrink-0">
              <defs>
                <pattern id="spribeDots" width="5" height="5" patternUnits="userSpaceOnUse">
                  <circle cx="2.5" cy="2.5" r="1.4" fill="#ffffff" opacity="0.88" />
                </pattern>
              </defs>
              <circle cx="32" cy="32" r="28" fill="url(#spribeDots)" opacity="0.45" />
              <text
                x="32"
                y="45"
                textAnchor="middle"
                fontFamily="sans-serif"
                fontWeight="900"
                fontSize="42"
                fill="#ffffff"
              >
                S
              </text>
            </svg>
            <div className="leading-none">
              <div className="text-3xl font-black tracking-tight text-white">SPRIBE</div>
              <div className="text-[7px] font-semibold tracking-[0.18em] text-zinc-400 uppercase mt-1">
                Insightful Entertainment
              </div>
            </div>
          </div>
          {/* Pulsing red loader dots */}
          <div className="flex items-center gap-2.5 mt-6">
            <span className="w-2 h-2 rounded-full bg-red-600/70 animate-pulse" />
            <span className="w-3.5 h-3.5 rounded-full bg-red-600 shadow-[0_0_12px_rgba(220,38,38,0.85)] animate-ping" />
            <span className="w-2 h-2 rounded-full bg-red-600/70 animate-pulse" />
          </div>
        </div>
      </div>
    );
  }

  // Screen 2: Connection (3 invisible seconds — no countdown shown)
  if (bootStage === 'connecting') {
    return (
      <div className="w-full h-full bg-[#0e0e10] text-white flex flex-col items-center justify-center select-none relative overflow-hidden">
        <div className="relative flex flex-col items-center gap-4">
          <div className="w-16 h-16 rounded-full border-2 border-red-600/30 border-t-red-500 animate-spin flex items-center justify-center">
            <Plane className="w-7 h-7 text-red-500 -rotate-12" />
          </div>
          <div className="text-center">
            <div className="text-base font-black italic tracking-tight text-red-500">Gobet</div>
            <div className="text-xs font-semibold text-zinc-400 mt-1">Connection...</div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full h-full bg-[#0d0e11] text-white flex flex-col overflow-hidden relative select-none font-sans">
      {/* Top Toast */}
      {toast && (
        <div
          className={`fixed ${
            isSystemActive ? 'top-12' : 'top-24'
          } left-1/2 -translate-x-1/2 z-[60] px-3.5 py-2 rounded-xl border text-[11px] font-bold shadow-2xl max-w-[90%] text-center ${
            toast.tone === 'win'
              ? 'bg-emerald-950/95 border-emerald-400/60 text-emerald-200'
              : toast.tone === 'err'
                ? 'bg-rose-950/95 border-rose-400/60 text-rose-200'
                : 'bg-zinc-900/95 border-white/20 text-white'
          }`}
        >
          {toast.text}
        </div>
      )}

      {/* Header Bar (NO FUN MODE banner; sits cleanly below Dynamic Island & status bar on phones) */}
      <header
        className={`${
          isSystemActive ? 'pt-2 pb-2 h-11' : 'pt-12 pb-2.5'
        } px-3 bg-[#1b1c1f] border-b border-white/10 flex items-center justify-between shrink-0 z-20`}
      >
        <div className="flex items-center gap-1.5 min-w-0">
          <span className="text-[#e50539] text-xl font-black italic tracking-tight leading-none">
            Gobet
          </span>
          <span className="text-[9px] font-bold uppercase tracking-wider text-zinc-500 mt-0.5">
            Aviator
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className="flex items-baseline gap-1">
            <span className="text-[13.5px] font-extrabold text-[#28a909] tabular-nums">
              {formatGobetAmount(balance)}
            </span>
            <span className="text-[9.5px] font-bold text-zinc-400">NGN</span>
          </div>
          <button
            type="button"
            id="gobet_menu_btn"
            onClick={() => setMenuOpen((v) => !v)}
            className="w-8 h-8 rounded-lg bg-zinc-800/80 hover:bg-zinc-700 border border-white/10 flex items-center justify-center text-zinc-200 cursor-pointer"
            title="Menu"
          >
            <Menu className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Dropdown Hamburger Menu */}
      {menuOpen && (
        <div
          className="fixed inset-0 z-40"
          onClick={() => setMenuOpen(false)}
        >
          <div
            className={`absolute ${
              isSystemActive ? 'top-12' : 'top-[94px]'
            } right-3 w-52 bg-[#1c1d21] border border-white/15 rounded-2xl shadow-2xl overflow-hidden py-1.5`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-3.5 py-2 border-b border-white/10 flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-full bg-red-600/25 border border-red-500/40 flex items-center justify-center text-red-400 font-black text-xs">
                {(profile.displayName || 'P')[0].toUpperCase()}
              </div>
              <div className="min-w-0">
                <div className="text-xs font-bold text-white truncate">{profile.displayName}</div>
                <div className="text-[10px] text-zinc-400 truncate">₦{formatGobetAmount(balance)}</div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                setDepositFeedback(null);
                setDepositModalOpen(true);
              }}
              className="w-full px-3.5 py-2.5 flex items-center gap-2.5 text-xs font-bold text-emerald-300 hover:bg-white/5 cursor-pointer"
            >
              <ArrowDownLeft className="w-4 h-4" /> Deposit
            </button>
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                setWithdrawFeedback(null);
                setWithdrawAccountText(profile.payoutAccount);
                setWithdrawNameText(profile.displayName);
                setWithdrawModalOpen(true);
              }}
              className="w-full px-3.5 py-2.5 flex items-center gap-2.5 text-xs font-bold text-amber-300 hover:bg-white/5 cursor-pointer"
            >
              <ArrowUpRight className="w-4 h-4" /> Withdraw
            </button>
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                setProfileNameDraft(profile.displayName);
                setProfileUserDraft(profile.username);
                setProfileAcctDraft(profile.payoutAccount);
                setSettingsModalOpen(true);
              }}
              className="w-full px-3.5 py-2.5 flex items-center gap-2.5 text-xs font-bold text-zinc-200 hover:bg-white/5 cursor-pointer"
            >
              <SettingsIcon className="w-4 h-4" /> Settings (Profile)
            </button>
          </div>
        </div>
      )}

      {/* Main Scrollable Content */}
      <div className="flex-1 min-h-0 overflow-y-auto px-2 pb-4 pt-2 space-y-2.5">
        {/* Recent Multipliers History Bar */}
        <div className="flex items-center gap-1.5 relative">
          <div
            className={`flex-1 flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5 ${
              historyExpanded ? 'flex-wrap overflow-x-visible' : ''
            }`}
          >
            {(historyExpanded ? history.slice(0, 24) : history.slice(0, 10)).map((m, idx) => (
              <span
                key={`hist_${idx}_${m}`}
                className={`px-2 py-0.5 rounded-full text-[11px] font-bold border shrink-0 tabular-nums ${getMultiplierPillClass(
                  m
                )}`}
              >
                {m.toFixed(2)}x
              </span>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setHistoryExpanded((v) => !v)}
            className="w-7 h-6 rounded-full bg-[#24252a] border border-white/10 text-zinc-300 flex items-center justify-center shrink-0 cursor-pointer"
            title="Round History"
          >
            <History className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Live Aviator Stage Canvas */}
        <div className="relative w-full aspect-[16/10] max-h-[245px] rounded-2xl border border-white/10 bg-[#070709] overflow-hidden shadow-inner">
          {/* Dark Sunburst Rays */}
          <div
            className={`absolute inset-[-60%] opacity-25 pointer-events-none ${
              phase === 'flying' ? 'animate-[spin_28s_linear_infinite]' : ''
            }`}
            style={{
              background:
                'repeating-conic-gradient(from 0deg, rgba(255,255,255,0.08) 0deg 8deg, transparent 8deg 18deg)',
            }}
          />

          {/* Ambient glow behind plane */}
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                phase === 'crashed'
                  ? 'radial-gradient(circle at 50% 50%, rgba(229,5,57,0.22), transparent 65%)'
                  : 'radial-gradient(circle at 30% 80%, rgba(229,5,57,0.18), transparent 62%)',
            }}
          />

          {/* Flight SVG Curve & Red Plane */}
          {phase !== 'waiting' && (
            <svg viewBox="0 0 320 170" className="w-full h-full absolute inset-0 pointer-events-none">
              <defs>
                <linearGradient id="gobetAreaGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#e50539" stopOpacity="0.48" />
                  <stop offset="100%" stopColor="#e50539" stopOpacity="0.03" />
                </linearGradient>
              </defs>
              {phase === 'flying' && (
                <>
                  <path
                    d={`M ${startX} ${startY} Q ${ctrlX} ${ctrlY} ${planeX} ${planeY} L ${planeX} ${startY} Z`}
                    fill="url(#gobetAreaGrad)"
                  />
                  <path
                    d={`M ${startX} ${startY} Q ${ctrlX} ${ctrlY} ${planeX} ${planeY}`}
                    fill="none"
                    stroke="#e50539"
                    strokeWidth="3.5"
                    strokeLinecap="round"
                  />
                </>
              )}
              {/* Red Biplane Silhouette */}
              <g
                transform={`translate(${planeX}, ${planeY}) rotate(${phase === 'crashed' ? -28 : -16})`}
              >
                <path
                  d="M -22 2 L 6 -2 L 16 -5 L 18 -2 L 9 2 L 22 4 L 22 7 L -6 7 L -18 11 L -22 8 Z"
                  fill="#e50539"
                  stroke="#ff758f"
                  strokeWidth="0.6"
                />
                <path d="M -8 -6 L 7 -6 L 5 -2 L -7 -2 Z" fill="#ff1e56" />
                <line x1="23" y1="-2" x2="23" y2="12" stroke="#ffffff" strokeWidth="1.5" opacity="0.85" />
              </g>
            </svg>
          )}

          {/* Stage Center State Display */}
          <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none z-10 px-4">
            {phase === 'waiting' && (
              <div className="flex flex-col items-center gap-2.5 text-center w-full max-w-[240px]">
                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-red-600/20 border border-red-500/40">
                  <Plane className="w-3.5 h-3.5 text-red-500" />
                  <span className="text-[9px] font-black uppercase tracking-widest text-red-300">
                    Official Partners
                  </span>
                </div>
                <div className="text-[11px] font-black tracking-wide text-white uppercase">
                  SPRIBE · Official Game · Since 2019
                </div>
                <div className="w-40 h-1.5 rounded-full bg-zinc-800 overflow-hidden border border-white/10">
                  <div
                    className="h-full bg-[#e50539] transition-[width] duration-75"
                    style={{ width: `${waitProgress}%` }}
                  />
                </div>
                <div className="text-[10px] font-bold uppercase tracking-[0.18em] text-zinc-400">
                  Waiting for next round
                </div>
              </div>
            )}

            {phase === 'flying' && (
              <div className="text-center">
                <div className="text-[48px] sm:text-[54px] font-black leading-none tracking-tight text-white tabular-nums drop-shadow-[0_4px_20px_rgba(0,0,0,0.85)]">
                  {multiplier.toFixed(2)}x
                </div>
              </div>
            )}

            {phase === 'crashed' && (
              <div className="text-center space-y-1">
                <div className="text-lg sm:text-xl font-black tracking-wide text-white uppercase drop-shadow-md">
                  FLEW AWAY!
                </div>
                <div className="text-[48px] sm:text-[54px] font-black leading-none tracking-tight text-[#e50539] tabular-nums drop-shadow-[0_4px_22px_rgba(229,5,57,0.45)]">
                  {multiplier.toFixed(2)}x
                </div>
              </div>
            )}
          </div>

          {/* Floating Live Players Badge (reduces when plane flies) */}
          <div className="absolute bottom-2.5 right-2.5 z-10 flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/75 border border-white/15 backdrop-blur-sm">
            <div className="flex -space-x-1.5">
              <span className="w-4 h-4 rounded-full bg-rose-500 border border-black" />
              <span className="w-4 h-4 rounded-full bg-amber-400 border border-black" />
              <span className="w-4 h-4 rounded-full bg-emerald-500 border border-black" />
            </div>
            <span className="text-[11px] font-extrabold text-white tabular-nums">{livePlayers}</span>
          </div>
        </div>

        {/* Two Independent Bet Panels */}
        <div className="space-y-2">
          {([0, 1] as const).map((slotIdx) => {
            const slot = slots[slotIdx];
            const parsedAmt = parseFloat(slot.amountText) || 0;
            const invalidAmt = parsedAmt < GOBET_MIN_BET || parsedAmt > GOBET_MAX_BET;
            const insufficient = parsedAmt > balance;
            const canPlace = slot.status === 'idle' && !invalidAmt && !insufficient;
            const canCashOut = slot.status === 'active' && phase === 'flying';
            const isQueued = slot.status === 'queued';
            const liveWin = slot.activeStake * multiplier;

            return (
              <div
                key={`bet_slot_${slotIdx}`}
                className="bg-[#1b1c1f] border border-white/10 rounded-2xl p-2.5 space-y-2"
              >
                {/* Bet | Auto Tabs */}
                <div className="flex items-center justify-center">
                  <div className="w-44 h-7 p-0.5 rounded-full bg-[#111214] border border-white/5 grid grid-cols-2">
                    <button
                      type="button"
                      onClick={() =>
                        setSlots((prev) => {
                          const next: [BetSlotState, BetSlotState] = [{ ...prev[0] }, { ...prev[1] }];
                          next[slotIdx].tab = 'bet';
                          return next;
                        })
                      }
                      className={`rounded-full text-[11px] font-bold transition cursor-pointer ${
                        slot.tab === 'bet' ? 'bg-[#2c2d32] text-white' : 'text-zinc-400'
                      }`}
                    >
                      Bet
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setSlots((prev) => {
                          const next: [BetSlotState, BetSlotState] = [{ ...prev[0] }, { ...prev[1] }];
                          next[slotIdx].tab = 'auto';
                          return next;
                        })
                      }
                      className={`rounded-full text-[11px] font-bold transition cursor-pointer ${
                        slot.tab === 'auto' ? 'bg-[#2c2d32] text-white' : 'text-zinc-400'
                      }`}
                    >
                      Auto
                    </button>
                  </div>
                </div>

                {/* Amount Stepper + Big Action Button */}
                <div className="grid grid-cols-12 gap-2 items-stretch">
                  <div className="col-span-5 space-y-1.5">
                    <div className="h-8 px-1.5 rounded-full bg-[#0e0f11] border border-white/10 flex items-center justify-between gap-1">
                      <button
                        type="button"
                        disabled={slot.status === 'active' || isQueued}
                        onClick={() => updateSlotAmount(slotIdx, parsedAmt - (parsedAmt >= 500 ? 100 : 10))}
                        className="w-5 h-5 rounded-full bg-[#24252a] text-zinc-200 flex items-center justify-center cursor-pointer disabled:opacity-40"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <input
                        type="number"
                        inputMode="decimal"
                        min={GOBET_MIN_BET}
                        max={GOBET_MAX_BET}
                        disabled={slot.status === 'active' || isQueued}
                        value={slot.amountText}
                        onChange={(e) => {
                          const val = e.target.value;
                          setSlots((prev) => {
                            const next: [BetSlotState, BetSlotState] = [{ ...prev[0] }, { ...prev[1] }];
                            next[slotIdx].amountText = val;
                            return next;
                          });
                        }}
                        className="w-full min-w-0 bg-transparent text-center text-[12px] font-black text-white outline-none tabular-nums"
                      />
                      <button
                        type="button"
                        disabled={slot.status === 'active' || isQueued}
                        onClick={() => updateSlotAmount(slotIdx, parsedAmt + (parsedAmt >= 500 ? 100 : 10))}
                        className="w-5 h-5 rounded-full bg-[#24252a] text-zinc-200 flex items-center justify-center cursor-pointer disabled:opacity-40"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                    <div className="grid grid-cols-2 gap-1">
                      {PRESET_AMOUNTS.map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          disabled={slot.status === 'active' || isQueued}
                          onClick={() => updateSlotAmount(slotIdx, preset)}
                          className="h-6 rounded-full bg-[#111214] hover:bg-[#24252a] border border-white/10 text-[10px] font-bold text-zinc-300 cursor-pointer disabled:opacity-40"
                        >
                          {preset.toLocaleString()}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="col-span-7">
                    <button
                      type="button"
                      disabled={slot.status === 'idle' && !canPlace}
                      onClick={() => handleSlotAction(slotIdx)}
                      className={`w-full h-full min-h-[82px] rounded-2xl border-2 flex flex-col items-center justify-center text-center transition cursor-pointer shadow-lg ${
                        canCashOut
                          ? 'bg-[#d07206] hover:bg-[#e5810d] border-[#ffbe55]/70 text-white'
                          : isQueued
                            ? 'bg-[#cb011a] hover:bg-[#e01b34] border-[#ff6b7d]/70 text-white'
                            : slot.status === 'cashed'
                              ? 'bg-[#1c6b12] border-[#52e042]/50 text-white'
                              : canPlace
                                ? 'bg-[#28a909] hover:bg-[#30c20d] border-[#79f059]/65 text-white'
                                : 'bg-[#2c2e33] border-white/10 text-zinc-400 cursor-not-allowed'
                      }`}
                    >
                      {canCashOut ? (
                        <>
                          <span className="text-[15px] font-black uppercase tracking-wide">
                            Cash Out
                          </span>
                          <span className="text-[16px] font-black tabular-nums">
                            {formatCompactMoney(liveWin)} NGN
                          </span>
                        </>
                      ) : isQueued ? (
                        <>
                          <span className="text-[15px] font-black uppercase tracking-wide">Cancel</span>
                          <span className="text-[10px] font-bold text-rose-100">
                            Waiting for next round
                          </span>
                        </>
                      ) : slot.status === 'cashed' ? (
                        <>
                          <span className="text-[12px] font-black uppercase">
                            Won {slot.cashedAt?.toFixed(2)}x
                          </span>
                          <span className="text-[15px] font-black tabular-nums">
                            +{formatCompactMoney(slot.winAmount)} NGN
                          </span>
                        </>
                      ) : (
                        <>
                          <span className="text-[17px] font-black">Bet</span>
                          <span className="text-[13px] font-bold tabular-nums">
                            {formatCompactMoney(parsedAmt)} NGN
                          </span>
                          {insufficient && slot.status === 'idle' && (
                            <span className="text-[9px] font-bold text-rose-300 mt-0.5">
                              Insufficient balance
                            </span>
                          )}
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {/* Auto bet & Auto Cash Out Controls */}
                <div className="pt-1.5 border-t border-white/10 flex items-center justify-between gap-1.5 flex-wrap">
                  <button
                    type="button"
                    onClick={() =>
                      setSlots((prev) => {
                        const next: [BetSlotState, BetSlotState] = [{ ...prev[0] }, { ...prev[1] }];
                        next[slotIdx].autoBet = !next[slotIdx].autoBet;
                        return next;
                      })
                    }
                    className="flex items-center gap-1 cursor-pointer shrink-0"
                  >
                    <span className="text-[10px] font-bold text-zinc-400 whitespace-nowrap">Auto bet</span>
                    <span
                      className={`w-7 h-3.5 rounded-full p-0.5 transition flex items-center ${
                        slot.autoBet ? 'bg-[#28a909] justify-end' : 'bg-zinc-700 justify-start'
                      }`}
                    >
                      <span className="w-2.5 h-2.5 rounded-full bg-white shadow-sm" />
                    </span>
                  </button>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        setSlots((prev) => {
                          const next: [BetSlotState, BetSlotState] = [{ ...prev[0] }, { ...prev[1] }];
                          next[slotIdx].autoCashOut = !next[slotIdx].autoCashOut;
                          return next;
                        })
                      }
                      className="flex items-center gap-1 cursor-pointer"
                    >
                      <span className="text-[10px] font-bold text-zinc-400 whitespace-nowrap">Auto Cash Out</span>
                      <span
                        className={`w-7 h-3.5 rounded-full p-0.5 transition flex items-center ${
                          slot.autoCashOut ? 'bg-[#28a909] justify-end' : 'bg-zinc-700 justify-start'
                        }`}
                      >
                        <span className="w-2.5 h-2.5 rounded-full bg-white shadow-sm" />
                      </span>
                    </button>
                    <div className="h-6 px-1.5 rounded-full bg-[#0e0f11] border border-white/10 flex items-center gap-0.5">
                      <input
                        type="number"
                        step="0.1"
                        min="1.01"
                        max="500"
                        value={slot.autoCashOutText}
                        onChange={(e) => {
                          const val = e.target.value;
                          setSlots((prev) => {
                            const next: [BetSlotState, BetSlotState] = [{ ...prev[0] }, { ...prev[1] }];
                            next[slotIdx].autoCashOutText = val;
                            return next;
                          });
                        }}
                        className="w-9 bg-transparent text-[10.5px] font-bold text-white outline-none text-right tabular-nums"
                      />
                      <span className="text-[9.5px] font-bold text-zinc-500">×</span>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Bottom Bets Table (All Bets | Previous | Top) */}
        <div className="bg-[#1b1c1f] border border-white/10 rounded-2xl overflow-hidden">
          <div className="p-2 flex items-center justify-center">
            <div className="w-full max-w-[280px] h-8 p-0.5 rounded-full bg-[#0e0f11] grid grid-cols-3">
              {([
                { id: 'all', label: 'All Bets' },
                { id: 'previous', label: 'Previous' },
                { id: 'top', label: 'Top' },
              ] as const).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setBetsTab(tab.id)}
                  className={`rounded-full text-[11px] font-bold transition cursor-pointer ${
                    betsTab === tab.id ? 'bg-[#2c2d32] text-white' : 'text-zinc-400'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="px-3 pb-2 flex items-center justify-between text-[10px] text-zinc-400 border-b border-white/10">
            <span>
              {betsTab === 'all'
                ? `${livePlayers} Players`
                : betsTab === 'previous'
                  ? `Your Bets (${myBetHistory.length})`
                  : 'Top Multipliers'}
            </span>
            <span className="tabular-nums font-bold text-zinc-200">
              {betsTab === 'all'
                ? `Round #${roundId}`
                : `${formatGobetAmount(balance)} NGN`}
            </span>
          </div>

          <div className="divide-y divide-white/5 text-[11px] max-h-56 overflow-y-auto">
            {betsTab === 'all' &&
              simBets.map((row) => (
                <div
                  key={row.id}
                  className={`px-3 py-1.5 flex items-center justify-between transition ${
                    row.cashedOut ? 'bg-[#123015]/55' : ''
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0 w-24">
                    <span
                      className="w-5 h-5 rounded-full flex items-center justify-center text-[9px] font-black text-white shrink-0"
                      style={{ backgroundColor: row.color }}
                    >
                      {row.name[0].toUpperCase()}
                    </span>
                    <span className="text-zinc-300 font-semibold truncate">{row.name}</span>
                  </div>
                  <span className="text-zinc-300 tabular-nums font-bold">
                    {formatCompactMoney(row.bet)}
                  </span>
                  <span
                    className={`w-14 text-center font-black tabular-nums ${
                      row.cashedOut && row.cashoutAt
                        ? getMultiplierTextColor(row.cashoutAt)
                        : 'text-zinc-600'
                    }`}
                  >
                    {row.cashedOut && row.cashoutAt ? `${row.cashoutAt.toFixed(2)}x` : '-'}
                  </span>
                  <span
                    className={`w-20 text-right tabular-nums font-extrabold ${
                      row.cashedOut ? 'text-[#52e042]' : 'text-zinc-600'
                    }`}
                  >
                    {row.cashedOut ? formatCompactMoney(row.win) : '-'}
                  </span>
                </div>
              ))}

            {betsTab === 'previous' &&
              (myBetHistory.length === 0 ? (
                <div className="py-6 text-center text-zinc-500 text-[11px]">
                  No personal bets placed yet.
                </div>
              ) : (
                myBetHistory.map((rec) => (
                  <div
                    key={rec.id}
                    className={`px-3 py-1.5 flex items-center justify-between ${
                      rec.win > 0 ? 'bg-[#123015]/55' : ''
                    }`}
                  >
                    <span className="text-zinc-300 font-bold">#{rec.roundId}</span>
                    <span className="text-zinc-300 tabular-nums">{formatCompactMoney(rec.bet)}</span>
                    <span
                      className={`font-black tabular-nums ${
                        rec.cashoutMultiplier
                          ? getMultiplierTextColor(rec.cashoutMultiplier)
                          : 'text-rose-400'
                      }`}
                    >
                      {rec.cashoutMultiplier
                        ? `${rec.cashoutMultiplier.toFixed(2)}x`
                        : `${rec.crashPoint.toFixed(2)}x`}
                    </span>
                    <span
                      className={`w-20 text-right tabular-nums font-extrabold ${
                        rec.win > 0 ? 'text-[#52e042]' : 'text-rose-400'
                      }`}
                    >
                      {rec.win > 0 ? `+${formatCompactMoney(rec.win)}` : '0.00'}
                    </span>
                  </div>
                ))
              ))}

            {betsTab === 'top' &&
              TOP_WINS.map((tw) => (
                <div key={tw.id} className="px-3 py-2 flex items-center justify-between bg-[#123015]/30">
                  <div className="flex items-center gap-2 w-24">
                    <span
                      className="w-5 h-5 rounded-full flex items-center justify-center text-[9px] font-black text-white"
                      style={{ backgroundColor: tw.color }}
                    >
                      {tw.player[0].toUpperCase()}
                    </span>
                    <span className="text-zinc-200 font-bold">{tw.player}</span>
                  </div>
                  <span className="text-zinc-300 tabular-nums">{formatCompactMoney(tw.bet)}</span>
                  <span className={`font-black tabular-nums ${getMultiplierTextColor(tw.mult)}`}>
                    {tw.mult.toFixed(2)}x
                  </span>
                  <span className="w-24 text-right tabular-nums font-extrabold text-[#52e042]">
                    {formatCompactMoney(tw.win)}
                  </span>
                </div>
              ))}
          </div>
        </div>
      </div>

      {/* PERSISTENT DEPOSIT MODAL (fixed inset-0 z-50 stays trapped inside laptop window & Fold split pane) */}
      {depositModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3">
          <div className="w-full max-w-sm bg-[#16171b] border border-white/15 rounded-2xl shadow-2xl overflow-hidden max-h-[92%] flex flex-col">
            <div className="px-4 py-3 bg-[#1e1f24] border-b border-white/10 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2">
                <ArrowDownLeft className="w-4 h-4 text-emerald-400" />
                <span className="text-sm font-black text-white">Deposit · Bank Transfer</span>
              </div>
              <button
                type="button"
                onClick={() => setDepositModalOpen(false)}
                className="w-7 h-7 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-zinc-300 cursor-pointer"
                title="Minimize"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 space-y-3 overflow-y-auto">
              {!pendingPayment ? (
                <form onSubmit={handleGenerateDeposit} className="space-y-3">
                  <div className="text-[11px] text-zinc-400">
                    Enter the amount to fund your <strong className="text-white">Gobet</strong> wallet via MoniPay bank transfer.
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold uppercase text-zinc-400">
                      Amount (NGN)
                    </label>
                    <input
                      type="number"
                      min="100"
                      step="any"
                      value={depositAmountText}
                      onChange={(e) => setDepositAmountText(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl bg-black/50 border border-white/15 text-base font-black text-white outline-none focus:border-emerald-400 tabular-nums"
                    />
                  </div>
                  <div className="grid grid-cols-4 gap-1.5">
                    {[1000, 5000, 10000, 50000].map((val) => (
                      <button
                        key={val}
                        type="button"
                        onClick={() => setDepositAmountText(String(val))}
                        className="py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-[10px] font-bold text-zinc-200 cursor-pointer"
                      >
                        ₦{val.toLocaleString()}
                      </button>
                    ))}
                  </div>
                  {depositFeedback && (
                    <div
                      className={`p-2.5 rounded-xl text-[11px] font-semibold ${
                        depositFeedback.ok
                          ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                          : 'bg-rose-500/15 text-rose-300 border border-rose-500/30'
                      }`}
                    >
                      {depositFeedback.text}
                    </div>
                  )}
                  <button
                    type="submit"
                    className="w-full py-2.5 rounded-xl bg-[#28a909] hover:bg-[#30c20d] text-white text-xs font-black uppercase tracking-wide cursor-pointer"
                  >
                    Generate Transfer Account
                  </button>
                </form>
              ) : (
                <div className="space-y-3">
                  <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-[11px] text-emerald-200 flex items-start gap-2">
                    <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5 text-emerald-400" />
                    <span>
                      Transfer the exact amount below from <strong>MoniPay</strong>. This modal stays active if you switch apps to pay.
                    </span>
                  </div>

                  <div className="bg-black/45 border border-white/10 rounded-xl divide-y divide-white/10 text-xs">
                    <div className="px-3 py-2.5 flex items-center justify-between gap-2">
                      <span className="text-zinc-400">Bank Name</span>
                      <span className="font-bold text-white text-right">{GOBET_BANK_NAME}</span>
                    </div>
                    <div className="px-3 py-2.5 flex items-center justify-between gap-2">
                      <span className="text-zinc-400">Account Name</span>
                      <span className="font-black text-emerald-300 text-right">{GOBET_ACCOUNT_NAME}</span>
                    </div>
                    <div className="px-3 py-2.5 flex items-center justify-between gap-2">
                      <span className="text-zinc-400">Account Number</span>
                      <div className="flex items-center gap-1.5">
                        <span className="font-black text-white tracking-wider tabular-nums">
                          {pendingPayment.accountNumber}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleCopy('acct', pendingPayment.accountNumber)}
                          className="p-1 rounded bg-white/10 hover:bg-white/20 text-zinc-200 cursor-pointer"
                        >
                          {copiedField === 'acct' ? (
                            <Check className="w-3 h-3 text-emerald-400" />
                          ) : (
                            <Copy className="w-3 h-3" />
                          )}
                        </button>
                      </div>
                    </div>
                    <div className="px-3 py-2.5 flex items-center justify-between gap-2">
                      <span className="text-zinc-400">Exact Amount</span>
                      <div className="flex items-center gap-1.5">
                        <span className="font-black text-amber-300 tabular-nums">
                          ₦{formatGobetAmount(pendingPayment.amount)}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleCopy('amt', String(pendingPayment.amount))}
                          className="p-1 rounded bg-white/10 hover:bg-white/20 text-zinc-200 cursor-pointer"
                        >
                          {copiedField === 'amt' ? (
                            <Check className="w-3 h-3 text-emerald-400" />
                          ) : (
                            <Copy className="w-3 h-3" />
                          )}
                        </button>
                      </div>
                    </div>
                  </div>

                  {depositFeedback && (
                    <div
                      className={`p-2.5 rounded-xl text-[11px] font-semibold ${
                        depositFeedback.ok
                          ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                          : 'bg-rose-500/15 text-rose-300 border border-rose-500/30'
                      }`}
                    >
                      {depositFeedback.text}
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={handleVerifyDeposit}
                    className="w-full py-2.5 rounded-xl bg-[#28a909] hover:bg-[#30c20d] text-white text-xs font-black uppercase flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" /> I&apos;ve Paid — Verify Transfer
                  </button>
                  <button
                    type="button"
                    onClick={handleCancelDeposit}
                    className="w-full py-2 rounded-xl bg-zinc-800 hover:bg-rose-600/80 text-zinc-300 hover:text-white text-[11px] font-bold cursor-pointer"
                  >
                    Cancel Payment Request
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* WITHDRAW MODAL */}
      {withdrawModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3">
          <div className="w-full max-w-sm bg-[#16171b] border border-white/15 rounded-2xl shadow-2xl overflow-hidden max-h-[92%] flex flex-col">
            <div className="px-4 py-3 bg-[#1e1f24] border-b border-white/10 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2">
                <ArrowUpRight className="w-4 h-4 text-amber-400" />
                <span className="text-sm font-black text-white">Withdraw to MoniPay</span>
              </div>
              <button
                type="button"
                onClick={() => setWithdrawModalOpen(false)}
                className="w-7 h-7 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-zinc-300 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleWithdrawSubmit} className="p-4 space-y-3 overflow-y-auto">
              <div className="flex items-center justify-between text-xs bg-black/40 border border-white/10 rounded-xl px-3 py-2">
                <span className="text-zinc-400">Available Wallet</span>
                <span className="font-black text-[#28a909] tabular-nums">
                  ₦{formatGobetAmount(balance)}
                </span>
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase text-zinc-400">
                  Withdraw Amount (NGN)
                </label>
                <input
                  type="number"
                  min="100"
                  step="any"
                  value={withdrawAmountText}
                  onChange={(e) => setWithdrawAmountText(e.target.value)}
                  placeholder="Min 100.00"
                  className="w-full px-3 py-2.5 rounded-xl bg-black/50 border border-white/15 text-sm font-black text-white outline-none focus:border-amber-400 tabular-nums"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase text-zinc-400">
                  MoniPay Account Number
                </label>
                <input
                  type="text"
                  maxLength={10}
                  value={withdrawAccountText}
                  onChange={(e) => setWithdrawAccountText(e.target.value.replace(/\D/g, '').slice(0, 10))}
                  className="w-full px-3 py-2 rounded-xl bg-black/50 border border-white/15 text-xs font-bold text-white outline-none focus:border-amber-400 tabular-nums"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase text-zinc-400">Account Name</label>
                <input
                  type="text"
                  value={withdrawNameText}
                  onChange={(e) => setWithdrawNameText(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-black/50 border border-white/15 text-xs font-bold text-white outline-none focus:border-amber-400"
                />
              </div>
              {withdrawFeedback && (
                <div
                  className={`p-2.5 rounded-xl text-[11px] font-semibold ${
                    withdrawFeedback.ok
                      ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                      : 'bg-rose-500/15 text-rose-300 border border-rose-500/30'
                  }`}
                >
                  {withdrawFeedback.text}
                </div>
              )}
              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-black text-xs font-black uppercase cursor-pointer"
              >
                Withdraw Now
              </button>
            </form>
          </div>
        </div>
      )}

      {/* SETTINGS / ACCOUNT PROFILE MODAL */}
      {settingsModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3">
          <div className="w-full max-w-sm bg-[#16171b] border border-white/15 rounded-2xl shadow-2xl overflow-hidden max-h-[92%] flex flex-col">
            <div className="px-4 py-3 bg-[#1e1f24] border-b border-white/10 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2">
                <User className="w-4 h-4 text-sky-400" />
                <span className="text-sm font-black text-white">Account Profile</span>
              </div>
              <button
                type="button"
                onClick={() => setSettingsModalOpen(false)}
                className="w-7 h-7 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-zinc-300 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveProfile} className="p-4 space-y-3 overflow-y-auto">
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="p-2 rounded-xl bg-black/40 border border-white/10">
                  <div className="text-[9px] text-zinc-400 uppercase font-bold">Bets</div>
                  <div className="text-xs font-black text-white tabular-nums">{profile.totalBets}</div>
                </div>
                <div className="p-2 rounded-xl bg-black/40 border border-white/10">
                  <div className="text-[9px] text-zinc-400 uppercase font-bold">Top Mult</div>
                  <div className="text-xs font-black text-[#e040fb] tabular-nums">
                    {profile.biggestMultiplier.toFixed(2)}x
                  </div>
                </div>
                <div className="p-2 rounded-xl bg-black/40 border border-white/10">
                  <div className="text-[9px] text-zinc-400 uppercase font-bold">Won</div>
                  <div className="text-xs font-black text-[#52e042] tabular-nums truncate">
                    ₦{Math.round(profile.totalWon).toLocaleString()}
                  </div>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase text-zinc-400">Display Name</label>
                <input
                  type="text"
                  value={profileNameDraft}
                  onChange={(e) => setProfileNameDraft(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-black/50 border border-white/15 text-xs font-bold text-white outline-none focus:border-sky-400"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase text-zinc-400">Player Tag</label>
                <input
                  type="text"
                  value={profileUserDraft}
                  onChange={(e) => setProfileUserDraft(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-black/50 border border-white/15 text-xs font-bold text-white outline-none focus:border-sky-400"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase text-zinc-400">
                  Default MoniPay Payout Account
                </label>
                <input
                  type="text"
                  maxLength={10}
                  value={profileAcctDraft}
                  onChange={(e) => setProfileAcctDraft(e.target.value.replace(/\D/g, '').slice(0, 10))}
                  className="w-full px-3 py-2 rounded-xl bg-black/50 border border-white/15 text-xs font-bold text-white outline-none focus:border-sky-400 tabular-nums"
                />
              </div>

              <button
                type="button"
                onClick={() => {
                  const next = { ...profile, soundEnabled: !profile.soundEnabled };
                  writeGobetProfile(next);
                  setProfile(next);
                }}
                className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/10 flex items-center justify-between text-xs font-bold text-zinc-200 cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  {profile.soundEnabled ? (
                    <Volume2 className="w-4 h-4 text-emerald-400" />
                  ) : (
                    <VolumeX className="w-4 h-4 text-zinc-500" />
                  )}
                  Game Sound
                </span>
                <span className="text-[10px] uppercase text-zinc-400">
                  {profile.soundEnabled ? 'On' : 'Off'}
                </span>
              </button>

              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-black uppercase cursor-pointer"
              >
                Save Profile
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
