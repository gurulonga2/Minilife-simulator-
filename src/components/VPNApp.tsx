import React, { useState, useEffect, useCallback } from 'react';
import {
  Shield,
  Globe,
  Power,
  CheckCircle,
  RefreshCw,
  Server,
  Search,
  Crown,
  Sparkles,
  AlertTriangle,
  Wallet,
  Check,
  Clock,
  Copy,
  ShieldCheck,
  X,
} from 'lucide-react';
import { WORLD_COUNTRIES } from '../data/countries';
import {
  VPN_TIERS,
  VPN_TIER_ORDER,
  VPN_SUBSCRIPTION_EVENT,
  VpnTierId,
  VpnSubscriptionState,
  VpnCheckoutSession,
  evaluateVpnSubscriptionStatus,
  getDaysRemainingLabel,
  readMoniPayBalanceNGN,
  subscribeToVpnTier,
  readVpnCheckoutSession,
  createVpnCheckoutSession,
  clearVpnCheckoutSession,
  findMatchingVpnMoniPayTransfer,
  activateVpnFromVerifiedTransfer,
} from '../lib/vpnSubscription';
import { getSimulatedTime } from '../lib/time';

interface VPNAppProps {
  systemTime: Date;
  onTriggerNotification: (title: string, body: string) => void;
  addLog: (msg: string) => void;
}

type VpnTab = 'tunnel' | 'plans';

export const VPNApp: React.FC<VPNAppProps> = ({
  systemTime,
  onTriggerNotification,
  addLog,
}) => {
  const [activeTab, setActiveTab] = useState<VpnTab>('tunnel');
  const [vpnConnected, setVpnConnected] = useState(() => localStorage.getItem('vpn_connected') === 'true');
  const [selectedServer, setSelectedServer] = useState(() => localStorage.getItem('vpn_server') || 'Switzerland (Zurich)');
  const [ipAddress, setIpAddress] = useState(() => localStorage.getItem('vpn_ip') || '185.220.101.5');
  const [isConnecting, setIsConnecting] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  // Subscription state
  const [subState, setSubState] = useState<VpnSubscriptionState>(() => evaluateVpnSubscriptionStatus().state);
  const [moniPayBal, setMoniPayBal] = useState<number>(() => readMoniPayBalanceNGN());
  const [planFeedback, setPlanFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [confirmTierId, setConfirmTierId] = useState<VpnTierId | null>(null);
  const [checkoutSession, setCheckoutSession] = useState<VpnCheckoutSession | null>(() =>
    readVpnCheckoutSession()
  );
  const [checkoutStatusMsg, setCheckoutStatusMsg] = useState<string | null>(null);
  const [copiedField, setCopiedField] = useState<string | null>(null);

  const copyToClipboard = (key: string, text: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedField(key);
    setTimeout(() => {
      setCopiedField((prev) => (prev === key ? null : prev));
    }, 1800);
  };

  const syncSubscription = useCallback(() => {
    const { state } = evaluateVpnSubscriptionStatus(getSimulatedTime());
    setSubState(state);
    setMoniPayBal(readMoniPayBalanceNGN());
    setCheckoutSession(readVpnCheckoutSession());
  }, []);

  useEffect(() => {
    syncSubscription();
  }, [systemTime, syncSubscription]);

  useEffect(() => {
    const handleSubEvent = () => syncSubscription();
    window.addEventListener(VPN_SUBSCRIPTION_EVENT, handleSubEvent);
    window.addEventListener('monipay_external_update', handleSubEvent);
    return () => {
      window.removeEventListener(VPN_SUBSCRIPTION_EVENT, handleSubEvent);
      window.removeEventListener('monipay_external_update', handleSubEvent);
    };
  }, [syncSubscription]);

  // Live MoniPay bank transfer detection for persistent VPN payment modal
  useEffect(() => {
    if (!checkoutSession) return;

    const verifyTransfer = () => {
      const matchedTxId = findMatchingVpnMoniPayTransfer(checkoutSession);
      if (!matchedTxId) return;

      const nextState = activateVpnFromVerifiedTransfer(checkoutSession, matchedTxId);
      setSubState(nextState);
      setMoniPayBal(readMoniPayBalanceNGN());
      setCheckoutSession(null);
      setCheckoutStatusMsg(null);
      setConfirmTierId(null);
      setPlanFeedback({
        type: 'ok',
        text: `${checkoutSession.planName} payment verified and activated! Confirmation sent to Gmail.`,
      });
      onTriggerNotification(
        'Secure Tunnel VPN Activated',
        `${checkoutSession.planName} is now active after verified MoniPay transfer.`
      );
      addLog(`VPN: Verified ₦${checkoutSession.priceNGN.toLocaleString()} MoniPay transfer for ${checkoutSession.planName}`);
    };

    verifyTransfer();
    const poll = setInterval(verifyTransfer, 1200);
    window.addEventListener('monipay_external_update', verifyTransfer);
    window.addEventListener('storage', verifyTransfer);
    return () => {
      clearInterval(poll);
      window.removeEventListener('monipay_external_update', verifyTransfer);
      window.removeEventListener('storage', verifyTransfer);
    };
  }, [checkoutSession, onTriggerNotification, addLog]);

  const currentTier = VPN_TIERS[subState.tier] || VPN_TIERS.free;

  const servers = WORLD_COUNTRIES.map((c) => ({
    name: `${c.name} (${c.city})`,
    ip: c.ip,
    latency: c.latency,
    flag: c.flag,
    code: c.code,
  }));

  const filteredServers = servers.filter(
    (s) =>
      s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.ip.includes(searchQuery) ||
      s.code.toLowerCase().includes(searchQuery.toLowerCase())
  );

  useEffect(() => {
    localStorage.setItem('vpn_connected', String(vpnConnected));
    if (vpnConnected) {
      const countryName = selectedServer.split(' (')[0].trim() || selectedServer;
      localStorage.setItem(
        'activeVPN',
        JSON.stringify({
          country: countryName,
          server: selectedServer,
          ip: ipAddress,
          tier: subState.tier,
        })
      );
    } else {
      localStorage.removeItem('activeVPN');
    }
    window.dispatchEvent(new CustomEvent('vpn_status_changed'));
  }, [vpnConnected, selectedServer, ipAddress, subState.tier]);

  useEffect(() => {
    localStorage.setItem('vpn_server', selectedServer);
  }, [selectedServer]);

  useEffect(() => {
    localStorage.setItem('vpn_ip', ipAddress);
  }, [ipAddress]);

  const handleToggleConnect = () => {
    if (isConnecting) return;

    if (vpnConnected) {
      setVpnConnected(false);
      onTriggerNotification('VPN Disconnected', 'Your internet traffic is no longer encrypted.');
      addLog('VPN: Connection terminated');
    } else {
      setIsConnecting(true);
      addLog(`VPN (${currentTier.name}): Establishing encrypted tunnel to ${selectedServer}...`);

      setTimeout(() => {
        setIsConnecting(false);
        setVpnConnected(true);
        onTriggerNotification(
          `${currentTier.name} Connected`,
          `Secured via ${selectedServer} (${ipAddress})`
        );
        addLog(`VPN (${currentTier.name}): Tunnel established to ${selectedServer}`);
      }, 1500);
    }
  };

  const handleServerSelect = (srv: (typeof servers)[0]) => {
    setSelectedServer(srv.name);
    setIpAddress(srv.ip);
    if (vpnConnected) {
      setIsConnecting(true);
      setTimeout(() => {
        setIsConnecting(false);
        onTriggerNotification('VPN Server Switched', `Tunnel re-routed via ${srv.name}`);
        addLog(`VPN: Re-routed via ${srv.name}`);
      }, 1200);
    }
  };

  const handlePurchaseTier = (tierId: VpnTierId) => {
    setPlanFeedback(null);
    if (tierId === 'free') {
      const res = subscribeToVpnTier('free');
      if (res.ok) {
        setSubState(res.state);
        setMoniPayBal(res.newMoniPayBalance);
        setConfirmTierId(null);
        setPlanFeedback({ type: 'ok', text: 'Switched to Free VPN tier.' });
      }
      return;
    }

    // Paid tier: open persistent MoniPay bank transfer payment modal
    const session = createVpnCheckoutSession(tierId);
    setConfirmTierId(null);
    setCheckoutStatusMsg(null);
    setCheckoutSession(session);
    addLog(`VPN: Opened MoniPay payment modal for ${session.planName} (Acc: ${session.accountNumber})`);
  };

  const handleManualVerifyVpnPayment = () => {
    if (!checkoutSession) return;
    const matchedTxId = findMatchingVpnMoniPayTransfer(checkoutSession);
    if (!matchedTxId) {
      setCheckoutStatusMsg(
        `No matching ₦${checkoutSession.priceNGN.toLocaleString()} transfer to ${checkoutSession.accountNumber} found in MoniPay yet. Complete the transfer in MoniPay and tap Verify.`
      );
      return;
    }
    const nextState = activateVpnFromVerifiedTransfer(checkoutSession, matchedTxId);
    setSubState(nextState);
    setMoniPayBal(readMoniPayBalanceNGN());
    setCheckoutSession(null);
    setCheckoutStatusMsg(null);
    setPlanFeedback({
      type: 'ok',
      text: `${checkoutSession.planName} payment verified and activated! Confirmation sent to Gmail.`,
    });
    onTriggerNotification(
      'Secure Tunnel VPN Activated',
      `${checkoutSession.planName} is now active after verified MoniPay transfer.`
    );
    addLog(`VPN: Verified ₦${checkoutSession.priceNGN.toLocaleString()} MoniPay transfer for ${checkoutSession.planName}`);
  };

  const tierAccentClass =
    subState.tier === 'elite'
      ? 'bg-amber-500/20 text-amber-300 border-amber-400/40'
      : subState.tier === 'pro'
        ? 'bg-purple-500/20 text-purple-300 border-purple-400/40'
        : subState.tier === 'standard'
          ? 'bg-sky-500/20 text-sky-300 border-sky-400/40'
          : 'bg-zinc-800 text-zinc-300 border-zinc-700';

  return (
    <div
      id="vpn_app_container"
      className="relative flex flex-col h-full bg-slate-950 text-white font-sans select-none p-4 pt-12 overflow-hidden"
    >
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-800/80 pb-2.5 shrink-0">
        <div className="flex items-center gap-2">
          <Shield className="w-5 h-5 text-indigo-400" />
          <div>
            <h1 className="text-[13px] font-black text-white uppercase tracking-wider font-mono leading-none">
              Secure Tunnel VPN
            </h1>
            <p className="text-[9px] text-slate-400 font-mono mt-0.5">
              {currentTier.name} · {currentTier.encryptionBadge}
            </p>
          </div>
        </div>
        <span
          className={`px-2 py-0.5 rounded text-[8.5px] font-mono font-black border ${
            vpnConnected
              ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30'
              : 'bg-zinc-800 text-zinc-400 border-zinc-700'
          }`}
        >
          {vpnConnected ? 'ENCRYPTED' : 'UNPROTECTED'}
        </span>
      </div>

      {/* Mode Switcher: Tunnel vs Stronger VPN Plans */}
      <div className="grid grid-cols-2 gap-1.5 bg-slate-900 border border-slate-800 rounded-2xl p-1 mt-2.5 shrink-0">
        <button
          type="button"
          onClick={() => setActiveTab('tunnel')}
          className={`min-h-[34px] rounded-xl text-[11px] font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
            activeTab === 'tunnel'
              ? 'bg-indigo-600 text-white shadow'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <Power className="w-3.5 h-3.5" />
          Connection
        </button>
        <button
          type="button"
          onClick={() => {
            setPlanFeedback(null);
            setActiveTab('plans');
          }}
          className={`min-h-[34px] rounded-xl text-[11px] font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
            activeTab === 'plans'
              ? 'bg-indigo-600 text-white shadow'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <Crown className="w-3.5 h-3.5 text-amber-300" />
          Plans ({currentTier.planLabel})
        </button>
      </div>

      {/* Expired warning banner */}
      {subState.status === 'expired' && subState.lastPaidTier && (
        <button
          type="button"
          onClick={() => setActiveTab('plans')}
          className="mt-2 px-3 py-2 rounded-xl bg-amber-500/15 border border-amber-500/40 text-amber-200 text-[10.5px] flex items-center justify-between gap-2 text-left shrink-0 cursor-pointer"
        >
          <span className="flex items-center gap-1.5 font-medium">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            Your {VPN_TIERS[subState.lastPaidTier].name} expired. Tap to renew.
          </span>
          <span className="font-bold text-amber-300 shrink-0">Renew</span>
        </button>
      )}

      {activeTab === 'tunnel' ? (
        <div className="flex-1 flex flex-col justify-between min-h-0 mt-2">
          {/* Active Plan Pill Bar */}
          <div className="flex items-center justify-between px-3 py-2 rounded-2xl bg-slate-900/90 border border-slate-800 shrink-0">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className={`px-1.5 py-0.5 rounded text-[8.5px] font-black uppercase border ${tierAccentClass}`}>
                  {currentTier.planLabel}
                </span>
                {subState.expiresAt && (
                  <span className="text-[9.5px] text-slate-400 font-mono flex items-center gap-0.5">
                    <Clock className="w-2.5 h-2.5" />
                    {getDaysRemainingLabel(subState.expiresAt, systemTime.getTime())}
                  </span>
                )}
              </div>
              <p className="text-[10px] text-slate-300 mt-1 truncate">
                Stability: <span className="text-indigo-300 font-semibold">{currentTier.stabilityLabel}</span>
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveTab('plans')}
              className="px-2.5 py-1.5 rounded-xl bg-indigo-500/20 hover:bg-indigo-500/30 border border-indigo-400/30 text-indigo-300 text-[10px] font-bold shrink-0 cursor-pointer"
            >
              {subState.tier === 'elite' ? 'Manage' : 'Upgrade'}
            </button>
          </div>

          {/* Main Connect Power Button Circle */}
          <div className="flex flex-col items-center justify-center py-3 shrink-0">
            <div className="relative flex items-center justify-center">
              {(vpnConnected || isConnecting) && (
                <div
                  className={`absolute w-36 h-36 rounded-full animate-ping opacity-20 ${
                    isConnecting ? 'bg-amber-500' : 'bg-indigo-500'
                  }`}
                />
              )}

              <button
                id="vpn_connect_power_btn"
                onClick={handleToggleConnect}
                disabled={isConnecting}
                className={`w-28 h-28 rounded-full border-4 flex flex-col items-center justify-center shadow-2xl transition-all duration-300 cursor-pointer active:scale-95 relative z-10 ${
                  isConnecting
                    ? 'bg-amber-950/80 border-amber-500 text-amber-400 animate-pulse'
                    : vpnConnected
                      ? 'bg-gradient-to-tr from-indigo-900 via-indigo-700 to-purple-800 border-indigo-400 text-white shadow-indigo-500/30'
                      : 'bg-slate-900 border-slate-800 text-slate-500 hover:border-slate-700 hover:text-slate-300'
                }`}
              >
                {isConnecting ? (
                  <RefreshCw className="w-8 h-8 animate-spin text-amber-400" />
                ) : (
                  <Power className={`w-9 h-9 ${vpnConnected ? 'text-emerald-400' : 'text-slate-500'}`} />
                )}
                <span className="text-[9px] font-black uppercase tracking-widest mt-1.5 font-mono">
                  {isConnecting ? 'CONNECTING...' : vpnConnected ? 'CONNECTED' : 'TAP TO CONNECT'}
                </span>
              </button>
            </div>

            <div className="mt-3 text-center space-y-0.5">
              <div className="flex items-center justify-center gap-1.5 text-[11px] font-mono font-bold text-indigo-300">
                <Globe className="w-3.5 h-3.5" />
                <span>Virtual IP: {vpnConnected ? ipAddress : '104.28.19.42 (Real IP)'}</span>
              </div>
              <p className="text-[9.5px] text-slate-400 font-mono">
                {vpnConnected ? `Protected Node: ${selectedServer}` : 'Unprotected connection • Location visible'}
              </p>
            </div>
          </div>

          {/* Server Selection List */}
          <div className="bg-slate-900/80 border border-slate-800/80 rounded-3xl p-3 space-y-2 flex-1 flex flex-col min-h-0">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2 shrink-0">
              <span className="text-[9px] font-black uppercase tracking-widest text-slate-400 font-mono flex items-center gap-1">
                <Server className="w-3 h-3 text-indigo-400" /> Global Servers ({servers.length})
              </span>
              <span className="text-[8px] text-indigo-400 font-mono">AES-256-GCM</span>
            </div>

            <div className="bg-slate-950/80 px-2.5 py-1.5 rounded-xl flex items-center gap-2 border border-slate-800 shrink-0">
              <Search className="w-3.5 h-3.5 text-slate-500 shrink-0" />
              <input
                id="vpn_search_input"
                type="text"
                placeholder="Search country, city or IP..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="flex-1 bg-transparent border-none focus:outline-none text-xs text-white placeholder:text-slate-600 font-mono"
              />
            </div>

            <div className="space-y-1.5 overflow-y-auto pr-1 flex-1 scrollbar-none">
              {filteredServers.length === 0 ? (
                <p className="text-[10px] text-slate-500 font-mono text-center py-4">
                  No countries matched search query
                </p>
              ) : (
                filteredServers.map((srv) => {
                  const isSel = selectedServer === srv.name;
                  return (
                    <div
                      key={srv.name}
                      id={`vpn_server_item_${srv.code}`}
                      onClick={() => handleServerSelect(srv)}
                      className={`p-2 rounded-2xl border flex items-center justify-between cursor-pointer transition text-xs font-sans ${
                        isSel
                          ? 'bg-indigo-950/80 border-indigo-500/60 text-white shadow-sm'
                          : 'bg-slate-950/50 border-slate-800 text-slate-400 hover:bg-slate-900'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="text-base select-none shrink-0">{srv.flag}</span>
                        <div className="min-w-0">
                          <p className="font-bold leading-tight text-[11px] truncate">{srv.name}</p>
                          <p className="text-[8px] font-mono text-slate-500">{srv.ip}</p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-[8.5px] font-mono text-emerald-400">{srv.latency}</span>
                        {isSel && <CheckCircle className="w-4 h-4 text-indigo-400" />}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      ) : (
        /* SUBSCRIPTION PLANS TAB */
        <div className="flex-1 overflow-y-auto pr-0.5 mt-2.5 space-y-2.5 pb-4 scrollbar-none">
          {/* MoniPay Balance Summary */}
          <div className="px-3.5 py-2.5 rounded-2xl bg-slate-900 border border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center">
                <Wallet className="w-4 h-4 text-emerald-400" />
              </div>
              <div>
                <p className="text-[9.5px] text-slate-400 font-medium">MoniPay Wallet Balance</p>
                <p className="text-[14px] font-black text-white font-mono">
                  ₦{Math.floor(moniPayBal).toLocaleString()}
                </p>
              </div>
            </div>
            <span className="text-[9.5px] font-semibold text-indigo-300 bg-indigo-500/10 border border-indigo-400/25 px-2 py-1 rounded-lg">
              30-Day Billing
            </span>
          </div>

          {planFeedback && (
            <div
              className={`px-3 py-2.5 rounded-xl text-[11px] font-medium border ${
                planFeedback.type === 'ok'
                  ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                  : 'bg-rose-500/15 border-rose-500/40 text-rose-300'
              }`}
            >
              {planFeedback.text}
            </div>
          )}

          {/* Plan Cards */}
          {VPN_TIER_ORDER.map((tierId) => {
            const tier = VPN_TIERS[tierId];
            const isCurrent = subState.tier === tierId && subState.status === 'active';
            const isElite = tierId === 'elite';
            const isPro = tierId === 'pro';

            return (
              <div
                key={tierId}
                id={`vpn_plan_card_${tierId}`}
                className={`rounded-2xl p-3.5 border transition ${
                  isCurrent
                    ? 'bg-indigo-950/60 border-indigo-400 shadow-lg shadow-indigo-950/50'
                    : isElite
                      ? 'bg-gradient-to-br from-slate-900 via-amber-950/20 to-slate-900 border-amber-500/40'
                      : isPro
                        ? 'bg-gradient-to-br from-slate-900 via-purple-950/20 to-slate-900 border-purple-500/30'
                        : 'bg-slate-900/90 border-slate-800'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-1.5">
                      <h3 className="text-[14px] font-extrabold text-white">{tier.name}</h3>
                      {isElite && <Sparkles className="w-3.5 h-3.5 text-amber-400" />}
                      {isCurrent && (
                        <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 text-[8.5px] font-black uppercase">
                          Active
                        </span>
                      )}
                    </div>
                    <p className="text-[10.5px] text-slate-400 mt-0.5">{tier.tagline}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-[14px] font-black text-white font-mono">
                      {tier.priceNGN === 0 ? 'Free' : `₦${tier.priceNGN.toLocaleString()}`}
                    </p>
                    {tier.priceNGN > 0 && (
                      <p className="text-[9px] text-slate-400 font-mono">per month</p>
                    )}
                  </div>
                </div>

                {/* Stability Box */}
                <div className="mt-2.5 px-2.5 py-1.5 rounded-xl bg-slate-950/80 border border-slate-800/80 flex items-center justify-between">
                  <span className="text-[9.5px] text-slate-400">Account Stability</span>
                  <span className="text-[10.5px] font-bold text-indigo-300">{tier.stabilityLabel}</span>
                </div>

                <ul className="mt-2.5 space-y-1">
                  {tier.perks.map((perk) => (
                    <li key={perk} className="text-[10.5px] text-slate-300 flex items-start gap-1.5">
                      <Check className="w-3 h-3 text-emerald-400 shrink-0 mt-0.5" />
                      <span>{perk}</span>
                    </li>
                  ))}
                </ul>

                <div className="mt-3">
                  {isCurrent ? (
                    <div className="flex items-center justify-between text-[10.5px] text-emerald-300 font-semibold px-2.5 py-2 rounded-xl bg-emerald-500/10 border border-emerald-500/30">
                      <span>Current Active Plan</span>
                      <span>
                        {subState.expiresAt
                          ? getDaysRemainingLabel(subState.expiresAt, systemTime.getTime())
                          : 'Free Tier'}
                      </span>
                    </div>
                  ) : confirmTierId === tierId ? (
                    <div className="space-y-2 bg-slate-950/90 border border-indigo-500/40 rounded-xl p-2.5">
                      <p className="text-[10.5px] text-slate-200">
                        {tier.priceNGN > 0
                          ? `Pay ₦${tier.priceNGN.toLocaleString()} from MoniPay for 30 days of ${tier.name}?`
                          : 'Switch back to Free VPN?'}
                      </p>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => setConfirmTierId(null)}
                          className="min-h-[34px] rounded-lg bg-slate-800 text-slate-300 text-[11px] font-semibold cursor-pointer"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={() => handlePurchaseTier(tierId)}
                          className="min-h-[34px] rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-[11px] font-bold cursor-pointer"
                        >
                          {tier.priceNGN > 0 ? 'Show Payment Details' : 'Switch to Free'}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setPlanFeedback(null);
                        if (tier.priceNGN > 0) {
                          handlePurchaseTier(tierId);
                        } else {
                          setConfirmTierId(tierId);
                        }
                      }}
                      className={`w-full min-h-[38px] rounded-xl font-bold text-[11.5px] transition active:scale-[0.99] cursor-pointer ${
                        isElite
                          ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950'
                          : isPro
                            ? 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white'
                            : tier.priceNGN > 0
                              ? 'bg-indigo-600 hover:bg-indigo-500 text-white'
                              : 'bg-slate-800 hover:bg-slate-700 text-slate-200'
                      }`}
                    >
                      {tier.priceNGN === 0
                        ? 'Use Free Tier'
                        : `Subscribe · ₦${tier.priceNGN.toLocaleString()}/mo`}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* PERSISTENT MONIPAY BANK TRANSFER PAYMENT MODAL */}
      {checkoutSession && (
        <div
          id="vpn_monipay_payment_modal"
          className="absolute inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3"
        >
          <div className="w-full max-w-[336px] rounded-2xl bg-slate-900 border border-indigo-500/40 p-4 space-y-3 shadow-2xl">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-indigo-400">
                  MoniPay Bank Transfer
                </p>
                <h3 className="text-sm font-extrabold text-white mt-0.5">
                  Pay to Activate {checkoutSession.planName}
                </h3>
              </div>
              <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0" />
            </div>

            {/* Plan Summary */}
            <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-xs font-bold text-white truncate">{checkoutSession.planName}</p>
                <p className="text-[10px] text-slate-400 truncate">
                  30-Day Billing · {checkoutSession.stabilityLabel}
                </p>
              </div>
              <span className="text-xs font-mono font-extrabold text-emerald-400 shrink-0">
                ₦{checkoutSession.priceNGN.toLocaleString()}
              </span>
            </div>

            {/* Bank Details */}
            <div className="space-y-2 text-xs">
              <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[10px] text-slate-500">Bank Name</p>
                  <p className="font-bold text-white truncate">{checkoutSession.bankName}</p>
                </div>
                <button
                  type="button"
                  onClick={() => copyToClipboard('bank', checkoutSession.bankName)}
                  className="min-h-[30px] px-2 rounded-lg bg-slate-900 border border-slate-700 text-[10px] font-semibold text-slate-200 flex items-center gap-1 shrink-0 cursor-pointer"
                >
                  {copiedField === 'bank' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                  {copiedField === 'bank' ? 'Copied' : 'Copy'}
                </button>
              </div>

              <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[10px] text-slate-500">Account Name</p>
                  <p className="font-bold text-white truncate">{checkoutSession.beneficiaryName}</p>
                </div>
                <button
                  type="button"
                  onClick={() => copyToClipboard('name', checkoutSession.beneficiaryName)}
                  className="min-h-[30px] px-2 rounded-lg bg-slate-900 border border-slate-700 text-[10px] font-semibold text-slate-200 flex items-center gap-1 shrink-0 cursor-pointer"
                >
                  {copiedField === 'name' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                  {copiedField === 'name' ? 'Copied' : 'Copy'}
                </button>
              </div>

              <div className="p-2.5 rounded-xl bg-slate-950 border border-indigo-500/45 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[10px] text-slate-500">10-Digit Account Number</p>
                  <p className="font-mono text-sm font-extrabold text-indigo-300 tracking-wider tabular-nums">
                    {checkoutSession.accountNumber}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => copyToClipboard('acct', checkoutSession.accountNumber)}
                  className="min-h-[30px] px-2.5 rounded-lg bg-indigo-500/20 border border-indigo-400/40 text-[10px] font-semibold text-indigo-200 flex items-center gap-1 shrink-0 cursor-pointer"
                >
                  {copiedField === 'acct' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                  {copiedField === 'acct' ? 'Copied' : 'Copy'}
                </button>
              </div>

              <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between gap-2 tabular-nums">
                <div>
                  <p className="text-[10px] text-slate-500">Exact Amount to Transfer</p>
                  <p className="text-base font-extrabold text-emerald-400">
                    ₦{checkoutSession.priceNGN.toLocaleString()}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => copyToClipboard('amt', String(checkoutSession.priceNGN))}
                  className="min-h-[30px] px-2 rounded-lg bg-slate-900 border border-slate-700 text-[10px] font-semibold text-slate-200 flex items-center gap-1 shrink-0 cursor-pointer"
                >
                  {copiedField === 'amt' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                  {copiedField === 'amt' ? 'Copied' : 'Copy'}
                </button>
              </div>
            </div>

            <p className="text-[10.5px] text-slate-400 leading-relaxed">
              Open <span className="text-white font-semibold">MoniPay</span> and transfer the exact amount to the VPN bank account above. Your VPN activates automatically once payment is verified.
            </p>

            {checkoutStatusMsg && (
              <div className="px-3 py-2 rounded-xl bg-amber-500/15 border border-amber-500/35 text-amber-300 text-[10.5px] leading-snug">
                {checkoutStatusMsg}
              </div>
            )}

            <div className="space-y-2 pt-0.5">
              <button
                type="button"
                onClick={handleManualVerifyVpnPayment}
                className="w-full min-h-[42px] rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition cursor-pointer"
              >
                I Have Paid — Verify Payment
              </button>
              <button
                type="button"
                onClick={() => {
                  clearVpnCheckoutSession();
                  setCheckoutSession(null);
                  setCheckoutStatusMsg(null);
                }}
                className="w-full min-h-[36px] rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold flex items-center justify-center gap-1 transition cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                <span>Cancel Order</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
