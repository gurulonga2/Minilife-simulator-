import React, { useEffect, useRef, useState } from 'react';
import { Forward, Link2, Mic, Pause, Play, Video } from 'lucide-react';
import { getCachedVaultMedia, getVaultMedia } from '../lib/permanentPhotoVault';
import {
  MatchedToolsWebsiteResult,
  formatDurationClock,
  formatVideoCallDuration,
} from '../lib/toolsCom';

export const DefaultWhatsAppEmptyAvatar: React.FC<{ className?: string }> = ({
  className = 'w-10 h-10',
}) => (
  <svg viewBox="0 0 64 64" className={`${className} rounded-full shrink-0`} aria-hidden="true">
    <circle cx="32" cy="32" r="32" fill="#62737D" />
    <circle cx="32" cy="24" r="11.5" fill="#CFD8DC" />
    <path
      d="M11.5 54.5C15.5 44.5 23.1 40 32 40C40.9 40 48.5 44.5 52.5 54.5C47.1 60.3 39.9 64 32 64C24.1 64 16.9 60.3 11.5 54.5Z"
      fill="#CFD8DC"
    />
  </svg>
);

export const ToolsWebsiteLinkPreviewBubble: React.FC<{
  matched: MatchedToolsWebsiteResult;
  timeLabel: string;
  statusSlot?: React.ReactNode;
  isOwn?: boolean;
  darkText?: boolean;
  variant?: 'whatsapp' | 'messenger' | 'inbox';
}> = ({
  matched,
  timeLabel,
  statusSlot,
  isOwn = true,
  darkText = false,
  variant = 'whatsapp',
}) => {
  const { website, normalizedDisplayUrl, remainingText } = matched;
  const [photoSrc, setPhotoSrc] = useState<string | null>(() =>
    (website.photoVaultKey ? getCachedVaultMedia(website.photoVaultKey) : null) ||
    website.photoFallbackUrl ||
    null
  );
  const [logoSrc, setLogoSrc] = useState<string | null>(() =>
    (website.logoVaultKey ? getCachedVaultMedia(website.logoVaultKey) : null) ||
    website.logoFallbackUrl ||
    null
  );

  useEffect(() => {
    let active = true;
    let retryTimer: number | null = null;

    const loadKey = (
      key: string | undefined,
      fallback: string | undefined,
      setter: React.Dispatch<React.SetStateAction<string | null>>,
      attempt = 0
    ) => {
      if (!key) {
        setter(fallback || null);
        return;
      }
      const cached = getCachedVaultMedia(key);
      if (cached) {
        setter(cached);
        return;
      }
      void getVaultMedia(key).then((val) => {
        if (!active) return;
        if (val) {
          setter(val);
        } else if (fallback) {
          setter(fallback);
        } else if (attempt < 2) {
          retryTimer = window.setTimeout(() => {
            if (active) loadKey(key, fallback, setter, attempt + 1);
          }, 350 * (attempt + 1));
        }
      });
    };

    loadKey(website.photoVaultKey, website.photoFallbackUrl, setPhotoSrc);
    loadKey(website.logoVaultKey, website.logoFallbackUrl, setLogoSrc);

    return () => {
      active = false;
      if (retryTimer !== null) window.clearTimeout(retryTimer);
    };
  }, [website.photoVaultKey, website.logoVaultKey, website.photoFallbackUrl, website.logoFallbackUrl]);

  const isExpert = website.tier === 'expert';
  const useLightCardColors =
    variant === 'inbox' ? !isOwn : variant === 'messenger' ? !isOwn : darkText;

  const innerCardBg = useLightCardColors
    ? 'bg-black/6 text-zinc-900'
    : 'bg-black/20 text-white';
  const mutedText = useLightCardColors ? 'text-zinc-600' : 'text-white/75';
  const domainText = useLightCardColors ? 'text-zinc-700' : 'text-white/90';

  if (isExpert) {
    return (
      <div className="w-[245px] max-w-full overflow-hidden">
        {photoSrc && (
          <img
            src={photoSrc}
            alt={website.websiteName}
            className="w-full h-32 object-cover rounded-t-xl block"
          />
        )}
        <div
          className={`p-2.5 ${photoSrc ? 'rounded-b-xl' : 'rounded-xl'} ${innerCardBg}`}
        >
          <p className="text-[13px] font-bold leading-snug break-words">
            {website.websiteBio}
          </p>
          <p className={`text-[11.5px] leading-snug mt-0.5 break-words ${mutedText}`}>
            {website.websiteDescription}
          </p>
          <div className="flex items-center justify-between gap-2 mt-2">
            <div className={`flex items-center gap-1.5 min-w-0 text-[11.5px] font-medium ${domainText}`}>
              <Link2 className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{website.domainFull}</span>
            </div>
            {logoSrc && (
              <img
                src={logoSrc}
                alt="Logo"
                className="w-5 h-5 rounded-sm object-contain shrink-0"
              />
            )}
          </div>
        </div>
        {remainingText && (
          <p className="text-[13px] leading-snug mt-1.5 whitespace-pre-wrap break-words">
            {remainingText}
          </p>
        )}
        <div className="flex items-center justify-end gap-1 mt-1">
          <span className={`text-[9.5px] leading-none ${mutedText}`}>{timeLabel}</span>
          {statusSlot}
        </div>
      </div>
    );
  }

  // Common Website Link (Image 1: inner shaded card + underlined https://www.<domain>/ below)
  return (
    <div className="w-[245px] max-w-full">
      <div className={`rounded-xl p-2.5 ${innerCardBg}`}>
        <p className="text-[13px] font-bold leading-snug break-words">
          {website.websiteBio}
        </p>
        <p className={`text-[11.5px] leading-snug mt-0.5 break-words ${mutedText}`}>
          {website.websiteDescription}
        </p>
        <div className="flex items-center justify-between gap-2 mt-2">
          <div className={`flex items-center gap-1.5 min-w-0 text-[11.5px] font-medium ${domainText}`}>
            <Link2 className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">{website.domainFull}</span>
          </div>
          {logoSrc && (
            <img
              src={logoSrc}
              alt="Logo"
              className="w-4 h-4 rounded-sm object-contain shrink-0"
            />
          )}
        </div>
      </div>

      {remainingText && (
        <p className="text-[13px] leading-snug mt-1.5 whitespace-pre-wrap break-words">
          {remainingText}
        </p>
      )}

      <div className="flex items-end justify-between gap-2 mt-1.5">
        <span className="text-[13px] underline break-all leading-snug">
          {normalizedDisplayUrl}
        </span>
        <div className="flex items-center gap-1 shrink-0 pb-0.5">
          <span className={`text-[9.5px] leading-none ${mutedText}`}>{timeLabel}</span>
          {statusSlot}
        </div>
      </div>
    </div>
  );
};

function useSimulatedPlaybackTimer(durationSec: number) {
  const safeDur = Math.max(1, Math.round(durationSec));
  const [isPlaying, setIsPlaying] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    if (!isPlaying) {
      if (timerRef.current) window.clearInterval(timerRef.current);
      timerRef.current = null;
      return;
    }
    timerRef.current = window.setInterval(() => {
      setElapsed((prev) => {
        if (prev + 0.2 >= safeDur) {
          setIsPlaying(false);
          return 0;
        }
        return prev + 0.2;
      });
    }, 200);
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
    };
  }, [isPlaying, safeDur]);

  return {
    isPlaying,
    elapsed,
    progressPct: Math.min(100, (elapsed / safeDur) * 100),
    toggle: (e: React.MouseEvent) => {
      e.stopPropagation();
      setIsPlaying((p) => !p);
    },
  };
}

const WA_WAVE_BARS = [
  24, 52, 42, 76, 58, 92, 68, 46, 84, 96, 62, 78, 44, 32, 18, 18, 18, 48, 72, 60, 88, 50, 68, 40, 74, 48,
];

export const ToolsWhatsAppAudioBubble: React.FC<{
  durationSec: number;
  avatarUrl?: string | null;
  darkText: boolean;
  timeLabel: string;
  statusSlot?: React.ReactNode;
}> = ({ durationSec, avatarUrl, darkText, timeLabel, statusSlot }) => {
  const { isPlaying, elapsed, progressPct, toggle } = useSimulatedPlaybackTimer(durationSec);
  const [imgFailed, setImgFailed] = useState(false);
  const muted = darkText ? 'text-zinc-600' : 'text-white/65';

  return (
    <div className="flex items-center gap-2.5 min-w-[238px] pt-0.5">
      {/* Left Avatar + Mic badge (Image 5 + Image 6 fallback) */}
      <div className="relative shrink-0">
        {avatarUrl && !imgFailed ? (
          <img
            src={avatarUrl}
            alt="Profile"
            onError={() => setImgFailed(true)}
            className="w-11 h-11 rounded-full object-cover"
          />
        ) : (
          <DefaultWhatsAppEmptyAvatar className="w-11 h-11" />
        )}
        <span
          className={`absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full flex items-center justify-center ${
            darkText ? 'bg-white text-emerald-600' : 'bg-[#7A1E0C] text-white'
          }`}
        >
          <Mic className="w-2.5 h-2.5" />
        </span>
      </div>

      {/* Play button */}
      <button
        type="button"
        onClick={toggle}
        className={`w-7 h-7 flex items-center justify-center shrink-0 cursor-pointer transition-transform active:scale-90 ${
          darkText ? 'text-zinc-700' : 'text-white'
        }`}
        aria-label={isPlaying ? 'Pause audio' : 'Play audio'}
      >
        {isPlaying ? (
          <Pause className="w-5 h-5 fill-current" />
        ) : (
          <Play className="w-5 h-5 fill-current ml-0.5" />
        )}
      </button>

      {/* Scrubber dot + waveform + duration/time footer */}
      <div className="flex-1 min-w-0">
        <div className="relative flex items-center h-6">
          <div
            className={`absolute w-3 h-3 rounded-full z-10 shadow-xs ${
              darkText ? 'bg-emerald-600' : 'bg-white'
            }`}
            style={{ left: `calc(${Math.min(92, progressPct)}% - 2px)` }}
          />
          <div className="flex items-center gap-[2.5px] w-full h-5 pl-1">
            {WA_WAVE_BARS.map((h, i) => {
              const filled = (i / WA_WAVE_BARS.length) * 100 <= progressPct;
              return (
                <div
                  key={i}
                  style={{ height: `${h}%` }}
                  className={`w-[2.5px] rounded-full transition-colors ${
                    filled
                      ? darkText
                        ? 'bg-emerald-600'
                        : 'bg-white'
                      : darkText
                      ? 'bg-zinc-400/60'
                      : 'bg-white/35'
                  }`}
                />
              );
            })}
          </div>
        </div>

        <div className="flex items-center justify-between mt-0.5">
          <span className={`text-[10.5px] tabular-nums ${muted}`}>
            {formatDurationClock(isPlaying ? Math.ceil(elapsed) : durationSec)}
          </span>
          <div className="flex items-center gap-1">
            <span className={`text-[10px] tabular-nums ${muted}`}>{timeLabel}</span>
            {statusSlot}
          </div>
        </div>
      </div>
    </div>
  );
};

const MSG_WAVE_BARS = [42, 56, 40, 74, 48, 86, 54, 82, 46, 70, 52, 68, 44, 80, 66];

export const ToolsMessengerAudioBubble: React.FC<{
  durationSec: number;
  statusLabel?: string;
}> = ({ durationSec, statusLabel = 'Sent' }) => {
  const { isPlaying, elapsed, progressPct, toggle } = useSimulatedPlaybackTimer(durationSec);

  return (
    <div className="flex flex-col items-end">
      <div className="flex items-center gap-2">
        <span className="w-7 h-7 rounded-full bg-zinc-800/80 text-white flex items-center justify-center shrink-0">
          <Forward className="w-3.5 h-3.5" />
        </span>
        <div className="bg-[#3B66FF] text-white rounded-full px-2.5 py-2 flex items-center gap-2.5 shadow-sm">
          <button
            type="button"
            onClick={toggle}
            className="w-8 h-8 rounded-full bg-[#192B68] text-white flex items-center justify-center shrink-0 cursor-pointer active:scale-95"
            aria-label={isPlaying ? 'Pause Messenger audio' : 'Play Messenger audio'}
          >
            {isPlaying ? (
              <Pause className="w-4 h-4 fill-current" />
            ) : (
              <Play className="w-4 h-4 fill-current ml-0.5" />
            )}
          </button>

          <div className="flex items-center gap-[2.5px] h-6">
            {MSG_WAVE_BARS.map((h, i) => {
              const filled = (i / MSG_WAVE_BARS.length) * 100 <= progressPct;
              return (
                <div
                  key={i}
                  style={{ height: `${h}%` }}
                  className={`w-[2.5px] rounded-full transition-colors ${
                    filled ? 'bg-white' : isPlaying ? 'bg-white/50' : 'bg-white'
                  }`}
                />
              );
            })}
          </div>

          <span className="text-[12px] font-medium tabular-nums pr-1.5 shrink-0">
            {formatDurationClock(isPlaying ? Math.ceil(elapsed) : durationSec)}
          </span>
        </div>
      </div>
      <span className="text-[10px] text-zinc-400 mt-0.5 pr-1">{statusLabel}</span>
    </div>
  );
};

export const ToolsWhatsAppVideoCallBubble: React.FC<{
  durationSec: number;
  timeLabel: string;
  darkText?: boolean;
  statusSlot?: React.ReactNode;
}> = ({ durationSec, timeLabel, darkText = false, statusSlot }) => {
  const muted = darkText ? 'text-zinc-600' : 'text-white/70';

  return (
    <div className="flex items-center gap-3 min-w-[200px] py-0.5">
      {/* Dark circle with white video camera + diagonal outgoing arrow (Image 7) */}
      <div
        className={`w-11 h-11 rounded-full flex items-center justify-center shrink-0 ${
          darkText ? 'bg-black/15 text-zinc-800' : 'bg-black/30 text-white'
        }`}
      >
        <svg viewBox="0 0 28 24" className="w-6 h-5" fill="none">
          <rect x="2" y="5" width="17" height="14" rx="3" fill="currentColor" />
          <path d="M20 9.5L26 6V18L20 14.5V9.5Z" fill="currentColor" />
          <path
            d="M7.5 15L13.5 9M13.5 9H9M13.5 9V13.5"
            stroke={darkText ? '#D9FDD3' : '#7A1E0C'}
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>

      <div className="flex-1 min-w-0">
        <p className="text-[14px] font-bold leading-tight">Video call</p>
        <div className="flex items-center justify-between gap-3 mt-1">
          <span className={`text-[12px] leading-none tabular-nums ${muted}`}>
            {formatVideoCallDuration(durationSec)}
          </span>
          <div className="flex items-center gap-1 shrink-0">
            <span className={`text-[10px] leading-none tabular-nums ${muted}`}>{timeLabel}</span>
            {statusSlot}
          </div>
        </div>
      </div>
    </div>
  );
};

export const ToolsVideoEditBubble: React.FC<{
  pictureVaultKey: string;
  durationSec: number;
  timeLabel: string;
  statusSlot?: React.ReactNode;
}> = ({ pictureVaultKey, durationSec, timeLabel, statusSlot }) => {
  const [imgSrc, setImgSrc] = useState<string | null>(null);
  const { isPlaying, elapsed, toggle } = useSimulatedPlaybackTimer(durationSec);

  useEffect(() => {
    let active = true;
    if (!pictureVaultKey) return;
    void getVaultMedia(pictureVaultKey).then((val) => {
      if (active) setImgSrc(val);
    });
    return () => {
      active = false;
    };
  }, [pictureVaultKey]);

  return (
    <div className="flex items-center gap-2">
      <span className="w-8 h-8 rounded-full bg-black/50 text-white flex items-center justify-center shrink-0">
        <Forward className="w-4 h-4" />
      </span>

      <div className="relative w-44 h-60 rounded-2xl overflow-hidden bg-zinc-900 shadow-md border border-white/10">
        {imgSrc ? (
          <img src={imgSrc} alt="Video thumbnail" className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full bg-zinc-800 flex items-center justify-center text-zinc-500 text-xs">
            Loading...
          </div>
        )}

        {/* Center Play Circle */}
        <button
          type="button"
          onClick={toggle}
          className="absolute inset-0 flex items-center justify-center cursor-pointer"
          aria-label={isPlaying ? 'Pause video' : 'Play video'}
        >
          <span className="w-12 h-12 rounded-full bg-black/50 backdrop-blur-xs text-white flex items-center justify-center transition-transform active:scale-95">
            {isPlaying ? (
              <Pause className="w-6 h-6 fill-current" />
            ) : (
              <Play className="w-6 h-6 fill-current ml-0.5" />
            )}
          </span>
        </button>

        {/* Bottom overlay bar matching Image 8 */}
        <div className="absolute inset-x-0 bottom-0 px-2.5 py-2 bg-gradient-to-t from-black/80 via-black/35 to-transparent flex items-center justify-between text-white">
          <div className="flex items-center gap-1 text-[11px] font-bold tabular-nums">
            <Video className="w-3.5 h-3.5 fill-current" />
            <span>{formatDurationClock(isPlaying ? Math.ceil(elapsed) : durationSec)}</span>
          </div>
          <div className="flex items-center gap-1 text-[10px] text-white/90 tabular-nums">
            <span>{timeLabel}</span>
            {statusSlot}
          </div>
        </div>
      </div>
    </div>
  );
};
