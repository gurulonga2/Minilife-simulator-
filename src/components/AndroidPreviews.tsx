import React from 'react';
import { AndroidCameraType, AndroidInterfaceType } from '../lib/hardware';

interface AndroidCameraModulePreviewProps {
  cameraType: AndroidCameraType;
  variant?: 'mini' | 'chassis';
  isFlashlightOn?: boolean;
  accentHex?: string;
}

const MiniLens: React.FC<{ size?: number; inner?: number }> = ({ size = 14, inner = 5 }) => (
  <div
    className="rounded-full bg-[#181b22] border border-white/15 flex items-center justify-center shrink-0 shadow-inner"
    style={{ width: size, height: size }}
  >
    <div
      className="rounded-full flex items-center justify-center"
      style={{
        width: Math.max(4, size - 5),
        height: Math.max(4, size - 5),
        background: 'radial-gradient(circle at 38% 35%, #23335a 0%, #090c14 68%, #020305 100%)',
      }}
    >
      <div
        className="rounded-full bg-sky-300/35"
        style={{ width: inner, height: inner }}
      />
    </div>
  </div>
);

const ChassisLens: React.FC<{ size?: number; aperture?: number; metallicRing?: boolean }> = ({
  size = 54,
  aperture = 18,
  metallicRing = false,
}) => (
  <div
    className="rounded-full flex items-center justify-center shrink-0"
    style={{
      width: size,
      height: size,
      padding: metallicRing ? 4 : 3,
      background: metallicRing
        ? 'linear-gradient(140deg, #e2e8f0 0%, #94a3b8 45%, #475569 100%)'
        : 'linear-gradient(140deg, #2b2f3a 0%, #14161c 60%, #08090c 100%)',
      boxShadow:
        '0 4px 10px rgba(0,0,0,0.45), inset 0 1px 1.5px rgba(255,255,255,0.22)',
    }}
  >
    <div
      className="w-full h-full rounded-full flex items-center justify-center"
      style={{
        background: 'radial-gradient(circle at 46% 42%, #171920 0%, #0b0c10 68%, #050608 100%)',
        boxShadow: 'inset 0 2px 5px rgba(0,0,0,0.9)',
      }}
    >
      <div
        className="rounded-full relative flex items-center justify-center overflow-hidden"
        style={{
          width: aperture,
          height: aperture,
          background: 'radial-gradient(circle at 45% 42%, #1b2848 0%, #070a12 65%, #020204 100%)',
          boxShadow: '0 0 0 1.5px rgba(255,255,255,0.06), inset 0 1.5px 4px rgba(0,0,0,0.95)',
        }}
      >
        <div
          className="rounded-full"
          style={{
            width: Math.max(4, Math.round(aperture * 0.36)),
            height: Math.max(4, Math.round(aperture * 0.36)),
            background: 'radial-gradient(circle at 35% 35%, rgba(147,197,253,0.55), #03050a 72%)',
          }}
        />
      </div>
    </div>
  </div>
);

const FlashDot: React.FC<{ size: number; isFlashlightOn?: boolean; pill?: boolean }> = ({
  size,
  isFlashlightOn = false,
  pill = false,
}) => (
  <div
    className={`shrink-0 transition-all duration-300 ${pill ? 'rounded-full' : 'rounded-full'}`}
    style={{
      width: pill ? size * 0.72 : size,
      height: pill ? size * 1.35 : size,
      background: isFlashlightOn
        ? 'radial-gradient(circle, #ffffff 0%, #fffbeb 55%, #fde68a 100%)'
        : 'radial-gradient(circle at 45% 45%, #fffef8 0%, #e5e7eb 55%, #9ca3af 100%)',
      boxShadow: isFlashlightOn
        ? '0 0 34px 12px rgba(255,248,214,0.92), 0 0 12px 3px #ffffff'
        : 'inset 0 1px 2px rgba(0,0,0,0.28), 0 0 0 1px rgba(255,255,255,0.18)',
    }}
  />
);

const FingerprintPad: React.FC<{ size: number }> = ({ size }) => (
  <div
    className="rounded-full shrink-0 flex items-center justify-center"
    style={{
      width: size,
      height: size,
      background: 'linear-gradient(145deg, rgba(255,255,255,0.14) 0%, rgba(0,0,0,0.32) 100%)',
      boxShadow: 'inset 0 2px 5px rgba(0,0,0,0.65), 0 0 0 1.2px rgba(255,255,255,0.14)',
    }}
  >
    <div
      className="rounded-full"
      style={{
        width: size * 0.76,
        height: size * 0.76,
        background: 'rgba(15, 23, 42, 0.35)',
        boxShadow: 'inset 0 1px 3px rgba(0,0,0,0.5)',
      }}
    />
  </div>
);

export const AndroidCameraModulePreview: React.FC<AndroidCameraModulePreviewProps> = ({
  cameraType,
  variant = 'mini',
  isFlashlightOn = false,
  accentHex = '#1e3a5f',
}) => {
  if (variant === 'mini') {
    return (
      <div
        className="relative w-14 h-16 rounded-xl border border-black/15 overflow-hidden shrink-0 shadow-xs"
        style={{ background: `linear-gradient(145deg, ${accentHex} 0%, #111827 100%)` }}
      >
        {cameraType === 'cam1' && (
          <div className="p-1.5 flex items-start gap-1.5">
            <div className="w-5 rounded-full bg-zinc-950/95 border border-white/15 py-0.5 flex flex-col items-center gap-0.5">
              <MiniLens size={12} inner={3} />
              <MiniLens size={12} inner={3} />
              <MiniLens size={12} inner={3} />
            </div>
            <FlashDot size={6} />
          </div>
        )}
        {cameraType === 'cam2' && (
          <div className="p-1.5 flex items-start gap-1.5">
            <div className="w-5 rounded-full bg-zinc-950/95 border border-white/15 py-0.5 flex flex-col items-center gap-1">
              <MiniLens size={13} inner={4} />
              <MiniLens size={13} inner={4} />
            </div>
            <FlashDot size={6} />
          </div>
        )}
        {cameraType === 'cam3' && (
          <div className="p-1.5">
            <div className="w-10 h-10 rounded-xl bg-white/18 border border-white/25 relative p-1 shadow-xs">
              <div className="absolute top-1 left-1">
                <MiniLens size={14} inner={4} />
              </div>
              <div className="absolute top-1.5 right-1.5">
                <FlashDot size={5} />
              </div>
              <div className="absolute bottom-1 right-1">
                <MiniLens size={14} inner={4} />
              </div>
            </div>
          </div>
        )}
        {cameraType === 'cam4' && (
          <div className="p-1.5 flex items-start gap-1">
            <div className="flex flex-col items-center gap-1">
              <MiniLens size={18} inner={5} />
              <div className="w-[18px] h-[18px] rounded-full bg-zinc-950 border border-white/15 flex items-center justify-center gap-0.5">
                <span className="w-1.5 h-1.5 rounded-full bg-sky-300/40" />
                <span className="w-1.5 h-1.5 rounded-full bg-sky-300/40" />
              </div>
            </div>
            <div className="mt-4">
              <FlashDot size={6} />
            </div>
          </div>
        )}
        {cameraType === 'cam5' && (
          <div className="p-1.5">
            <div className="w-10 h-10 rounded-xl bg-black/35 border border-white/20 relative p-1">
              <div className="flex flex-col gap-1">
                <MiniLens size={13} inner={3} />
                <MiniLens size={13} inner={3} />
              </div>
              <div className="absolute top-1.5 right-1.5">
                <FlashDot size={5} />
              </div>
              <div className="absolute bottom-1.5 right-1.5">
                <FingerprintPad size={10} />
              </div>
            </div>
          </div>
        )}
        {cameraType === 'cam6' && (
          <div className="p-1.5 flex items-start gap-1.5">
            <div className="w-4.5 rounded-full bg-zinc-950/95 border border-white/15 py-0.5 flex flex-col items-center gap-0.5">
              <MiniLens size={10} inner={3} />
              <MiniLens size={10} inner={3} />
              <MiniLens size={10} inner={3} />
              <FlashDot size={4} />
            </div>
            <div className="mt-3">
              <FingerprintPad size={11} />
            </div>
          </div>
        )}
        {cameraType === 'cam7' && (
          <div className="p-1.5 flex items-start gap-1.5">
            <div className="w-5.5 rounded-2xl bg-zinc-950/90 border border-white/20 py-1 flex flex-col items-center gap-1">
              <div className="w-3.5 h-3.5 rounded-[4px] bg-zinc-800 border border-white/20 flex items-center justify-center">
                <span className="w-1.5 h-1.5 rounded-full bg-sky-300/45" />
              </div>
              <div className="w-3.5 h-3.5 rounded-[4px] bg-zinc-800 border border-white/20 flex items-center justify-center">
                <span className="w-1.5 h-1.5 rounded-full bg-sky-300/45" />
              </div>
            </div>
            <div className="mt-1">
              <FlashDot size={5} />
            </div>
          </div>
        )}
        {cameraType === 'cam8' && (
          <div className="w-full h-full flex items-center justify-center relative">
            <div className="absolute top-2 left-2 w-1.5 h-1.5 rounded-full bg-rose-500" />
            <div className="w-10 h-10 rounded-full bg-zinc-900 border-2 border-zinc-400/70 flex flex-wrap items-center justify-center gap-0.5 p-1.5">
              <MiniLens size={9} inner={2} />
              <MiniLens size={9} inner={2} />
              <MiniLens size={9} inner={2} />
              <span className="w-2 h-2 rounded-full bg-zinc-700" />
            </div>
          </div>
        )}
        {cameraType === 'cam9' && (
          <div className="p-1.5">
            <div className="w-10 h-10 rounded-xl bg-black/30 border border-white/20 relative p-1">
              <div className="flex flex-col gap-1">
                <MiniLens size={13} inner={4} />
                <MiniLens size={13} inner={4} />
              </div>
              <div className="absolute top-2.5 right-1.5 w-3.5 h-3.5 rounded-full bg-zinc-950 border border-white/20 flex items-center justify-center">
                <FlashDot size={5} />
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // Full Rear Chassis Camera Assembly
  if (cameraType === 'cam8') {
    return (
      <div className="absolute top-[28px] inset-x-0 flex justify-center pointer-events-none">
        <div className="relative flex items-center justify-center">
          {/* Small red accent dot top-left */}
          <div className="absolute -left-[22px] top-[20px] w-[10px] h-[10px] rounded-full bg-rose-600 shadow-sm" />
          {/* Small pill flash below-left */}
          <div className="absolute -left-[24px] bottom-[22px]">
            <FlashDot size={14} pill isFlashlightOn={isFlashlightOn} />
          </div>
          {/* Centered circular halo ring */}
          <div
            className="w-[168px] h-[168px] rounded-full p-[6px] flex items-center justify-center shadow-[0_12px_28px_rgba(0,0,0,0.48)]"
            style={{
              background: 'linear-gradient(145deg, #d1d5db 0%, #6b7280 52%, #374151 100%)',
            }}
          >
            <div className="w-full h-full rounded-full bg-[#111318] border border-white/10 p-4 grid grid-cols-2 gap-2.5 place-items-center">
              <ChassisLens size={52} aperture={16} />
              <ChassisLens size={52} aperture={16} />
              <ChassisLens size={52} aperture={16} />
              <div className="w-[46px] h-[46px] rounded-full bg-[#181b22] border border-white/10 flex items-center justify-center">
                <div className="w-[18px] h-[18px] rounded-full bg-[#090a0d] border border-white/10" />
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="absolute left-[22px] top-[24px] pointer-events-none">
      {cameraType === 'cam1' && (
        <div className="flex items-start gap-3.5">
          <div className="w-[74px] py-[9px] rounded-full bg-[#0e1015] border border-white/15 shadow-[0_10px_22px_rgba(0,0,0,0.45)] flex flex-col items-center gap-[9px]">
            <ChassisLens size={56} aperture={17} />
            <ChassisLens size={56} aperture={18} />
            <ChassisLens size={56} aperture={17} />
          </div>
          <div className="mt-[46px]">
            <FlashDot size={20} isFlashlightOn={isFlashlightOn} />
          </div>
        </div>
      )}

      {cameraType === 'cam2' && (
        <div className="flex items-start gap-3.5">
          <div className="w-[76px] py-[10px] rounded-full bg-[#0e1015] border border-white/15 shadow-[0_10px_22px_rgba(0,0,0,0.45)] flex flex-col items-center gap-[12px]">
            <ChassisLens size={58} aperture={19} />
            <ChassisLens size={58} aperture={19} />
          </div>
          <div className="mt-[42px]">
            <FlashDot size={20} isFlashlightOn={isFlashlightOn} />
          </div>
        </div>
      )}

      {cameraType === 'cam3' && (
        <div
          className="relative w-[176px] h-[176px] rounded-[42px] border border-white/25 shadow-[0_12px_26px_rgba(0,0,0,0.3)]"
          style={{
            background: 'linear-gradient(145deg, rgba(255,255,255,0.28) 0%, rgba(255,255,255,0.08) 100%)',
          }}
        >
          <div className="absolute left-[14px] top-[14px]">
            <ChassisLens size={72} aperture={22} metallicRing />
          </div>
          <div className="absolute right-[24px] top-[24px]">
            <FlashDot size={22} isFlashlightOn={isFlashlightOn} />
          </div>
          <div className="absolute right-[14px] bottom-[14px]">
            <ChassisLens size={72} aperture={24} metallicRing />
          </div>
        </div>
      )}

      {cameraType === 'cam4' && (
        <div className="flex items-start gap-3.5">
          <div className="flex flex-col items-center gap-[14px]">
            <ChassisLens size={82} aperture={24} />
            <div
              className="w-[82px] h-[82px] rounded-full bg-[#111318] border border-white/15 shadow-[0_8px_18px_rgba(0,0,0,0.48)] flex items-center justify-center gap-2"
            >
              <div className="w-[22px] h-[22px] rounded-full bg-[#06070a] border border-white/15 flex items-center justify-center">
                <div className="w-2 h-2 rounded-full bg-sky-300/35" />
              </div>
              <div className="w-[22px] h-[22px] rounded-full bg-[#06070a] border border-white/15 flex items-center justify-center">
                <div className="w-2 h-2 rounded-full bg-sky-300/35" />
              </div>
            </div>
          </div>
          <div className="mt-[76px]">
            <FlashDot size={21} isFlashlightOn={isFlashlightOn} />
          </div>
        </div>
      )}

      {cameraType === 'cam5' && (
        <div
          className="relative w-[172px] h-[178px] rounded-[34px] border border-white/18 shadow-[0_12px_26px_rgba(0,0,0,0.36)]"
          style={{
            background: 'linear-gradient(145deg, rgba(255,255,255,0.12) 0%, rgba(0,0,0,0.28) 100%)',
          }}
        >
          <div className="absolute left-[14px] top-[14px]">
            <ChassisLens size={68} aperture={20} />
          </div>
          <div className="absolute left-[14px] bottom-[14px]">
            <ChassisLens size={68} aperture={20} />
          </div>
          <div className="absolute right-[24px] top-[26px]">
            <FlashDot size={24} isFlashlightOn={isFlashlightOn} />
          </div>
          <div className="absolute right-[18px] bottom-[22px]">
            <FingerprintPad size={46} />
          </div>
        </div>
      )}

      {cameraType === 'cam6' && (
        /* Image 7 — Tecno Pop 10 Base Camera: Narrow pill w/ 3 lenses + bottom flash inside strip, circular fingerprint right */
        <div className="flex items-start gap-5">
          <div className="w-[62px] py-[9px] rounded-full bg-[#0b0d12] border border-white/15 shadow-[0_10px_22px_rgba(0,0,0,0.48)] flex flex-col items-center gap-[8px]">
            <ChassisLens size={44} aperture={14} />
            <ChassisLens size={44} aperture={14} />
            <ChassisLens size={44} aperture={14} />
            <div className="pt-0.5 pb-0.5">
              <FlashDot size={15} isFlashlightOn={isFlashlightOn} />
            </div>
          </div>
          <div className="mt-[62px]">
            <FingerprintPad size={50} />
          </div>
        </div>
      )}

      {cameraType === 'cam7' && (
        <div className="flex items-start gap-3.5">
          <div
            className="w-[82px] py-[10px] rounded-[28px] border border-white/20 shadow-[0_10px_22px_rgba(0,0,0,0.42)] flex flex-col items-center gap-[12px]"
            style={{ background: 'linear-gradient(155deg, #1b1d24 0%, #0b0c10 100%)' }}
          >
            {[0, 1].map((idx) => (
              <div
                key={idx}
                className="w-[62px] h-[62px] rounded-[18px] bg-[#0e1015] border border-white/20 flex items-center justify-center shadow-inner"
              >
                <ChassisLens size={48} aperture={17} />
              </div>
            ))}
          </div>
          <div className="mt-[22px]">
            <FlashDot size={18} isFlashlightOn={isFlashlightOn} />
          </div>
        </div>
      )}

      {cameraType === 'cam9' && (
        <div
          className="relative w-[176px] h-[176px] rounded-[38px] border border-white/20 shadow-[0_12px_26px_rgba(0,0,0,0.34)]"
          style={{
            background: 'linear-gradient(145deg, rgba(255,255,255,0.16) 0%, rgba(0,0,0,0.22) 100%)',
          }}
        >
          <div className="absolute left-[14px] top-[14px]">
            <ChassisLens size={68} aperture={21} metallicRing />
          </div>
          <div className="absolute left-[14px] bottom-[14px]">
            <ChassisLens size={68} aperture={21} metallicRing />
          </div>
          {/* Small sensor dot top-right */}
          <div className="absolute right-[32px] top-[18px] w-[10px] h-[10px] rounded-full bg-[#111318] border border-white/15" />
          {/* Large black flash ring */}
          <div className="absolute right-[18px] top-[44px] w-[46px] h-[46px] rounded-full bg-[#0c0d12] border border-white/15 flex items-center justify-center shadow-md">
            <FlashDot size={20} isFlashlightOn={isFlashlightOn} />
          </div>
        </div>
      )}
    </div>
  );
};

export const AndroidInterfacePreview: React.FC<{ interfaceType: AndroidInterfaceType }> = ({
  interfaceType,
}) => {
  return (
    <div className="w-12 h-20 rounded-[11px] bg-zinc-950 p-[4px] pt-[5px] pb-[7px] border border-zinc-700/70 shadow-sm shrink-0 flex flex-col">
      <div className="relative w-full h-full rounded-[7px] bg-gradient-to-br from-sky-500 via-indigo-600 to-purple-700 overflow-hidden flex flex-col items-center">
        {interfaceType === 'waterdrop' ? (
          <div className="w-4 h-2.5 bg-zinc-950 rounded-b-full flex items-center justify-center">
            <span className="w-1.5 h-1.5 rounded-full bg-sky-300/40" />
          </div>
        ) : (
          <div className="mt-1 w-2 h-2 rounded-full bg-zinc-950 border border-white/20" />
        )}
        <div className="mt-auto mb-1.5 grid grid-cols-3 gap-0.5 px-1 w-full">
          <span className="h-1.5 rounded-[2px] bg-white/40" />
          <span className="h-1.5 rounded-[2px] bg-white/40" />
          <span className="h-1.5 rounded-[2px] bg-white/40" />
        </div>
      </div>
    </div>
  );
};
