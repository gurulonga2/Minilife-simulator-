import React, { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Mail,
  Lock,
  User,
  Calendar,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  ShieldCheck,
  X,
  UserPlus,
} from 'lucide-react';
import { useHardwareState } from '../lib/hardware';
import {
  LifeProfileData,
  computeAgeFromDob,
  getMaxDobForAge17,
  listSavedLocalAccounts,
  loginLifeAccount,
  registerLifeAccount,
} from '../lib/lifeProfile';

interface LifeAuthGateProps {
  initialMode?: 'login' | 'register';
  allowCancel?: boolean;
  onCancel?: () => void;
  onAuthenticated: (profile: LifeProfileData, isNewAccount: boolean) => void;
}

export const LifeAuthGate: React.FC<LifeAuthGateProps> = ({
  initialMode = 'register',
  allowCancel = false,
  onCancel,
  onAuthenticated,
}) => {
  const { isAndroid } = useHardwareState();
  const platform: 'android' | 'ios' = isAndroid ? 'android' : 'ios';
  const emailDomain = platform === 'android' ? '@gmail.com' : '@icloud.com';
  const accountLabel = platform === 'android' ? 'Gmail' : 'iCloud';

  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [dob, setDob] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const savedAccounts = useMemo(() => listSavedLocalAccounts(), [mode]);
  const calculatedAge = useMemo(() => (dob ? computeAgeFromDob(dob) : null), [dob]);
  const maxDob = useMemo(() => getMaxDobForAge17(), []);

  const handleEmailChange = (value: string) => {
    setEmail(value);
    if (error) setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      let normalizedEmail = email.trim().toLowerCase();
      if (normalizedEmail && !normalizedEmail.includes('@')) {
        normalizedEmail = `${normalizedEmail}${emailDomain}`;
        setEmail(normalizedEmail);
      }

      if (mode === 'register') {
        const res = await registerLifeAccount({
          firstName,
          lastName,
          dob,
          email: normalizedEmail,
          password,
          confirmPassword,
          platform,
        });
        if (!res.ok || !res.profile) {
          setError(res.error || 'Could not create account.');
          setSubmitting(false);
          return;
        }
        onAuthenticated(res.profile, true);
      } else {
        const res = await loginLifeAccount({
          email: normalizedEmail,
          password,
          platform,
        });
        if (!res.ok || !res.profile) {
          setError(res.error || 'Sign in failed.');
          setSubmitting(false);
          return;
        }
        onAuthenticated(res.profile, false);
      }
    } catch {
      setError('Something went wrong. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const accentGradient = isAndroid
    ? 'from-emerald-600 via-teal-600 to-cyan-700'
    : 'from-blue-600 via-indigo-600 to-slate-800';

  return (
    <div
      id="life_auth_gate_overlay"
      className="absolute inset-0 z-[120] bg-zinc-950 text-white flex flex-col overflow-hidden rounded-[inherit]"
    >
      {/* Top gradient header */}
      <div className={`relative px-5 pt-11 pb-5 bg-gradient-to-br ${accentGradient} shrink-0`}>
        {allowCancel && onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="absolute top-10 right-4 w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center transition cursor-pointer"
            aria-label="Close"
          >
            <X className="w-4 h-4 text-white" />
          </button>
        )}
        <div className="flex items-center gap-2.5 mb-2">
          <div className="w-10 h-10 rounded-2xl bg-white/20 backdrop-blur-md flex items-center justify-center shadow-inner">
            {mode === 'register' ? (
              <UserPlus className="w-5 h-5 text-white" />
            ) : (
              <ShieldCheck className="w-5 h-5 text-white" />
            )}
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-white/75">
              {isAndroid ? 'Android Profile Setup' : 'iCloud Profile Setup'}
            </p>
            <h1 className="text-lg font-extrabold tracking-tight leading-tight">
              {mode === 'register' ? 'Create Your Account' : `Sign in with ${accountLabel}`}
            </h1>
          </div>
        </div>
        <p className="text-[11px] text-white/85 leading-relaxed">
          {mode === 'register'
            ? `Register once with your ${accountLabel} (${emailDomain}). All balances start at ₦0 and your profile syncs across sessions.`
            : `Enter your existing ${accountLabel} email and password to restore your profile, balances, and items.`}
        </p>

        {/* Mode toggle */}
        <div className="mt-4 p-1 bg-black/25 rounded-xl flex gap-1">
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setError(null);
            }}
            className={`flex-1 py-2 text-[11px] font-bold rounded-lg transition cursor-pointer ${
              mode === 'register' ? 'bg-white text-zinc-900 shadow-sm' : 'text-white/80 hover:text-white'
            }`}
          >
            Create Account
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError(null);
            }}
            className={`flex-1 py-2 text-[11px] font-bold rounded-lg transition cursor-pointer ${
              mode === 'login' ? 'bg-white text-zinc-900 shadow-sm' : 'text-white/80 hover:text-white'
            }`}
          >
            Sign In
          </button>
        </div>
      </div>

      {/* Scrollable form body */}
      <form
        onSubmit={handleSubmit}
        className="flex-1 overflow-y-auto px-5 py-4 space-y-3 bg-zinc-950"
      >
        <AnimatePresence mode="wait">
          {error && (
            <motion.div
              key="auth_error"
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              className="flex items-start gap-2 rounded-xl bg-rose-500/15 border border-rose-500/40 px-3 py-2.5 text-[11px] text-rose-200"
            >
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              <span className="leading-snug">{error}</span>
            </motion.div>
          )}
        </AnimatePresence>

        {mode === 'register' && (
          <>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-zinc-400 mb-1">
                  First Name
                </label>
                <div className="relative">
                  <User className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    placeholder="First name"
                    className="w-full pl-8 pr-2.5 py-2.5 rounded-xl bg-zinc-900 border border-zinc-800 focus:border-emerald-500 text-xs text-white placeholder-zinc-500 outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-zinc-400 mb-1">
                  Surname
                </label>
                <input
                  type="text"
                  required
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  placeholder="Surname"
                  className="w-full px-3 py-2.5 rounded-xl bg-zinc-900 border border-zinc-800 focus:border-emerald-500 text-xs text-white placeholder-zinc-500 outline-none"
                />
              </div>
            </div>

            {firstName.trim() || lastName.trim() ? (
              <div className="px-3 py-2 rounded-xl bg-zinc-900/70 border border-zinc-800/80 flex items-center justify-between text-[11px]">
                <span className="text-zinc-400">Full Name</span>
                <span className="font-bold text-white truncate max-w-[65%]">
                  {`${firstName.trim()} ${lastName.trim()}`.trim()}
                </span>
              </div>
            ) : null}

            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-zinc-400 mb-1">
                Date of Birth (Min. age 17)
              </label>
              <div className="relative">
                <Calendar className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="date"
                  required
                  max={maxDob}
                  value={dob}
                  onChange={(e) => {
                    setDob(e.target.value);
                    if (error) setError(null);
                  }}
                  className="w-full pl-8 pr-3 py-2.5 rounded-xl bg-zinc-900 border border-zinc-800 focus:border-emerald-500 text-xs text-white outline-none [color-scheme:dark]"
                />
              </div>
              {calculatedAge !== null && (
                <div className="mt-1.5 flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-zinc-900 border border-zinc-800/80">
                  <span className="text-[10px] text-zinc-400 font-medium">Automatic Age</span>
                  <span
                    className={`text-[11px] font-extrabold flex items-center gap-1 ${
                      calculatedAge >= 17 ? 'text-emerald-400' : 'text-rose-400'
                    }`}
                  >
                    {calculatedAge >= 17 ? (
                      <CheckCircle2 className="w-3 h-3" />
                    ) : (
                      <AlertCircle className="w-3 h-3" />
                    )}
                    {calculatedAge} years old
                    {calculatedAge < 17 ? ' (Min 17)' : ''}
                  </span>
                </div>
              )}
            </div>
          </>
        )}

        <div>
          <label className="block text-[10px] font-bold uppercase tracking-wider text-zinc-400 mb-1">
            {accountLabel} Account ({emailDomain})
          </label>
          <div className="relative">
            <Mail className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              required
              autoCapitalize="none"
              autoCorrect="off"
              value={email}
              onChange={(e) => handleEmailChange(e.target.value)}
              placeholder={`yourname${emailDomain}`}
              className="w-full pl-8 pr-3 py-2.5 rounded-xl bg-zinc-900 border border-zinc-800 focus:border-emerald-500 text-xs text-white placeholder-zinc-500 outline-none"
            />
          </div>
          <p className="text-[9.5px] text-zinc-500 mt-1">
            {mode === 'register'
              ? `Must end in ${emailDomain}. You can also type just your username.`
              : `Enter your ${accountLabel} email to load your saved profile.`}
          </p>
        </div>

        <div>
          <label className="block text-[10px] font-bold uppercase tracking-wider text-zinc-400 mb-1">
            Password
          </label>
          <div className="relative">
            <Lock className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type={showPassword ? 'text' : 'password'}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={mode === 'register' ? 'Min. 6 characters' : 'Enter password'}
              className="w-full pl-8 pr-9 py-2.5 rounded-xl bg-zinc-900 border border-zinc-800 focus:border-emerald-500 text-xs text-white placeholder-zinc-500 outline-none"
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white cursor-pointer"
              aria-label="Toggle password visibility"
            >
              {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>

        {mode === 'register' && (
          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider text-zinc-400 mb-1">
              Confirm Password
            </label>
            <div className="relative">
              <Lock className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type={showPassword ? 'text' : 'password'}
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter password"
                className="w-full pl-8 pr-3 py-2.5 rounded-xl bg-zinc-900 border border-zinc-800 focus:border-emerald-500 text-xs text-white placeholder-zinc-500 outline-none"
              />
            </div>
          </div>
        )}

        <button
          type="submit"
          disabled={submitting}
          className={`w-full py-3 mt-1 rounded-xl bg-gradient-to-r ${accentGradient} text-white font-extrabold text-xs tracking-wide shadow-lg flex items-center justify-center gap-2 transition active:scale-[0.98] disabled:opacity-60 cursor-pointer`}
        >
          <span>
            {submitting
              ? mode === 'register'
                ? 'Creating Account...'
                : 'Signing In...'
              : mode === 'register'
              ? 'Create Account & Enter'
              : `Sign In to ${accountLabel}`}
          </span>
          {!submitting && <ArrowRight className="w-4 h-4" />}
        </button>

        {mode === 'login' && savedAccounts.length > 0 && (
          <div className="pt-3 border-t border-zinc-800/80">
            <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 mb-2">
              Saved Accounts on This Device
            </p>
            <div className="space-y-1.5">
              {savedAccounts.map((acc) => (
                <button
                  key={acc.email}
                  type="button"
                  onClick={() => {
                    setEmail(acc.email);
                    setError(null);
                  }}
                  className="w-full px-3 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 flex items-center justify-between text-left transition cursor-pointer"
                >
                  <div className="min-w-0">
                    <p className="text-[11px] font-bold text-white truncate">{acc.fullName}</p>
                    <p className="text-[10px] text-zinc-400 truncate">{acc.email}</p>
                  </div>
                  <span className="text-[9.5px] font-bold text-emerald-400 uppercase shrink-0">
                    {acc.platform === 'android' ? 'Gmail' : 'iCloud'}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="pb-6 pt-1 text-center text-[10px] text-zinc-500">
          {mode === 'register' ? 'Already have an account? ' : "Don't have an account yet? "}
          <button
            type="button"
            onClick={() => {
              setMode(mode === 'register' ? 'login' : 'register');
              setError(null);
            }}
            className="text-emerald-400 font-bold hover:underline cursor-pointer"
          >
            {mode === 'register' ? 'Sign In' : 'Create Account'}
          </button>
        </div>
      </form>
    </div>
  );
};
