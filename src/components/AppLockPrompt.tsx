import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Lock, Delete, Calculator, Settings, X } from 'lucide-react';
import { useHardwareState } from '../lib/hardware';

interface AppLockPromptProps {
  appId: 'settings' | 'calculator' | null;
  onSuccess: (appId: 'settings' | 'calculator') => void;
  onCancel: () => void;
}

type PasscodeFormat = '4-digit' | '6-digit' | 'custom-numeric' | 'custom-alphanumeric';

function readAppLockPasscode(): {
  enabled: boolean;
  type: PasscodeFormat;
  expectedPin: string;
  isDefault: boolean;
} {
  const enabled = localStorage.getItem('ios_passcode_enabled') === 'true';
  const rawType = localStorage.getItem('ios_passcode_type');
  const type: PasscodeFormat =
    rawType === '6-digit' || rawType === 'custom-numeric' || rawType === 'custom-alphanumeric'
      ? rawType
      : '4-digit';
  const savedPin = (localStorage.getItem('ios_passcode_pin') || '').trim();
  const hasCustom = enabled && savedPin.length > 0;
  return {
    enabled,
    type: hasCustom ? type : '4-digit',
    expectedPin: hasCustom ? savedPin : '0000',
    isDefault: !hasCustom,
  };
}

export const AppLockPrompt: React.FC<AppLockPromptProps> = ({ appId, onSuccess, onCancel }) => {
  const { isSamsungZFold8, isGenericAndroid } = useHardwareState();
  const [config, setConfig] = useState(readAppLockPasscode);
  const [entered, setEntered] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [shakeKey, setShakeKey] = useState(0);

  useEffect(() => {
    if (appId) {
      setConfig(readAppLockPasscode());
      setEntered('');
      setErrorMsg('');
    }
  }, [appId]);

  const verify = (value: string) => {
    if (value === config.expectedPin) {
      if (appId) onSuccess(appId);
    } else {
      setErrorMsg('Incorrect passcode. Try again.');
      setShakeKey((k) => k + 1);
      setEntered('');
    }
  };

  const handleDigit = (digit: string) => {
    setErrorMsg('');
    if (config.type === '4-digit') {
      if (entered.length >= 4) return;
      const next = entered + digit;
      setEntered(next);
      if (next.length === 4) {
        setTimeout(() => verify(next), 90);
      }
      return;
    }
    if (config.type === '6-digit') {
      if (entered.length >= 6) return;
      const next = entered + digit;
      setEntered(next);
      if (next.length === 6) {
        setTimeout(() => verify(next), 90);
      }
      return;
    }
    setEntered((prev) => (prev.length < 16 ? prev + digit : prev));
  };

  const isAlphanumeric = config.type === 'custom-alphanumeric';
  const dotCount = config.type === '6-digit' ? 6 : 4;
  const appLabel = appId === 'settings' ? 'Settings' : 'Calculator';

  const bgClass = isSamsungZFold8
    ? 'bg-[#0b1019]/92 backdrop-blur-3xl'
    : isGenericAndroid
      ? 'bg-[#12161d]/94 backdrop-blur-2xl'
      : 'bg-zinc-950/78 backdrop-blur-3xl';

  const accentBtnClass = isSamsungZFold8
    ? 'bg-[#387aff] hover:bg-[#2b6be6] text-white'
    : isGenericAndroid
      ? 'bg-[#a8c7fa] hover:bg-[#91b7f7] text-[#062e6f]'
      : 'bg-white text-zinc-900 hover:bg-zinc-200';

  const keypadBtnClass = isSamsungZFold8
    ? 'bg-white/10 hover:bg-white/20 active:bg-white/30 text-white'
    : isGenericAndroid
      ? 'bg-[#252c38] hover:bg-[#313b4b] active:bg-[#3d4a5e] text-[#e3e7ee] rounded-[22px]'
      : 'bg-white/15 hover:bg-white/25 active:bg-white/40 text-white rounded-full';

  return (
    <AnimatePresence>
      {appId && (
        <motion.div
          id="app_lock_prompt_overlay"
          key={`app-lock-${appId}`}
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.98 }}
          transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
          className={`absolute inset-0 z-[105] flex flex-col justify-between pt-14 pb-6 px-6 text-white font-sans select-none ${bgClass}`}
        >
          {/* Top Cancel Row */}
          <div className="flex items-center justify-between">
            <span className="text-[10.5px] font-semibold uppercase tracking-wider text-white/55">
              Lock Screen
            </span>
            <button
              id="app_lock_cancel_btn"
              type="button"
              onClick={onCancel}
              aria-label="Cancel and return to Lock Screen"
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-white/10 hover:bg-white/20 text-[11px] font-semibold text-white/90 cursor-pointer transition active:scale-95"
            >
              <X className="w-3.5 h-3.5" />
              <span>Cancel</span>
            </button>
          </div>

          {/* Header + Dots */}
          <motion.div
            key={shakeKey}
            initial={shakeKey > 0 ? { x: -8 } : false}
            animate={{ x: 0 }}
            transition={{ type: 'spring', stiffness: 700, damping: 16 }}
            className="flex flex-col items-center text-center gap-2.5 my-2"
          >
            <div className="w-14 h-14 rounded-2xl bg-white/12 border border-white/15 flex items-center justify-center shadow-lg relative">
              {appId === 'settings' ? (
                <Settings className="w-7 h-7 text-white" />
              ) : (
                <Calculator className="w-7 h-7 text-white" />
              )}
              <span className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-amber-400 text-zinc-900 flex items-center justify-center shadow">
                <Lock className="w-3 h-3" />
              </span>
            </div>

            <div>
              <h3 className="text-base font-bold tracking-tight text-white">
                Unlock {appLabel}
              </h3>
              <p className="text-[11px] text-white/65 mt-0.5">
                Enter your passcode to open {appLabel}
              </p>
              {config.isDefault && !errorMsg && (
                <p className="text-[10px] text-white/50 mt-1">
                  Default passcode: 0000
                </p>
              )}
              {errorMsg && (
                <p id="app_lock_error_msg" className="text-[11px] font-semibold text-rose-300 mt-1">
                  {errorMsg}
                </p>
              )}
            </div>

            {!isAlphanumeric && (
              config.type === 'custom-numeric' ? (
                <div className="mt-1 px-4 py-2 rounded-2xl bg-white/10 border border-white/15 min-w-[140px] min-h-[38px] flex items-center justify-center gap-1.5">
                  {entered.length === 0 ? (
                    <span className="text-[11px] text-white/45">Enter PIN</span>
                  ) : (
                    Array.from({ length: entered.length }).map((_, i) => (
                      <span key={i} className="w-2.5 h-2.5 rounded-full bg-white" />
                    ))
                  )}
                </div>
              ) : (
                <div className="flex items-center justify-center gap-3.5 mt-2">
                  {Array.from({ length: dotCount }).map((_, idx) => {
                    const filled = idx < entered.length;
                    return (
                      <span
                        key={idx}
                        className={`w-3.5 h-3.5 rounded-full border transition-all duration-100 ${
                          filled
                            ? 'bg-white border-white scale-110'
                            : 'bg-transparent border-white/60'
                        }`}
                      />
                    );
                  })}
                </div>
              )
            )}
          </motion.div>

          {/* Keypad or Alphanumeric Form */}
          {isAlphanumeric ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                verify(entered);
              }}
              className="w-full max-w-[260px] mx-auto space-y-3 mb-4"
            >
              <input
                id="app_lock_alpha_input"
                type="password"
                autoFocus
                value={entered}
                onChange={(e) => {
                  setErrorMsg('');
                  setEntered(e.target.value);
                }}
                placeholder="Enter password"
                className="w-full rounded-2xl bg-white/12 border border-white/25 px-4 py-3 text-center text-sm text-white placeholder-white/45 focus:outline-none focus:border-white"
              />
              <button
                id="app_lock_alpha_submit_btn"
                type="submit"
                disabled={!entered}
                className={`w-full py-2.5 rounded-2xl text-xs font-bold transition cursor-pointer disabled:opacity-40 ${accentBtnClass}`}
              >
                Unlock {appLabel}
              </button>
            </form>
          ) : (
            <div className="w-full max-w-[244px] mx-auto">
              <div className="grid grid-cols-3 gap-x-4 gap-y-3 place-items-center">
                {[
                  { d: '1', sub: '' },
                  { d: '2', sub: 'ABC' },
                  { d: '3', sub: 'DEF' },
                  { d: '4', sub: 'GHI' },
                  { d: '5', sub: 'JKL' },
                  { d: '6', sub: 'MNO' },
                  { d: '7', sub: 'PQRS' },
                  { d: '8', sub: 'TUV' },
                  { d: '9', sub: 'WXYZ' },
                ].map((k) => (
                  <button
                    key={k.d}
                    id={`app_lock_digit_${k.d}`}
                    type="button"
                    onClick={() => handleDigit(k.d)}
                    className={`w-[64px] h-[64px] flex flex-col items-center justify-center transition active:scale-95 cursor-pointer ${
                      isGenericAndroid ? '' : 'rounded-full'
                    } ${keypadBtnClass}`}
                  >
                    <span className="text-2xl font-normal leading-none tabular-nums">{k.d}</span>
                    {k.sub && (
                      <span className="text-[7.5px] font-bold tracking-[0.16em] text-white/60 mt-0.5">
                        {k.sub}
                      </span>
                    )}
                  </button>
                ))}

                {config.type === 'custom-numeric' ? (
                  <button
                    id="app_lock_ok_btn"
                    type="button"
                    onClick={() => verify(entered)}
                    disabled={!entered}
                    className={`w-[64px] h-[64px] rounded-full font-bold text-xs flex items-center justify-center transition cursor-pointer disabled:opacity-40 ${accentBtnClass}`}
                  >
                    OK
                  </button>
                ) : (
                  <div className="w-[64px] h-[64px]" />
                )}

                <button
                  id="app_lock_digit_0"
                  type="button"
                  onClick={() => handleDigit('0')}
                  className={`w-[64px] h-[64px] flex items-center justify-center transition active:scale-95 cursor-pointer ${
                    isGenericAndroid ? '' : 'rounded-full'
                  } ${keypadBtnClass}`}
                >
                  <span className="text-2xl font-normal leading-none tabular-nums">0</span>
                </button>

                <button
                  id="app_lock_delete_btn"
                  type="button"
                  onClick={() => setEntered((prev) => prev.slice(0, -1))}
                  aria-label="Delete digit"
                  className="w-[64px] h-[64px] rounded-full hover:bg-white/15 active:bg-white/25 flex items-center justify-center text-white transition cursor-pointer"
                >
                  <Delete className="w-6 h-6" />
                </button>
              </div>
            </div>
          )}

          {/* Footer helper */}
          <div className="flex justify-center pt-1">
            <button
              id="app_lock_back_to_lockscreen_btn"
              type="button"
              onClick={onCancel}
              className="text-[11px] font-semibold text-white/70 hover:text-white py-1 px-4 cursor-pointer"
            >
              Back to Lock Screen
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
