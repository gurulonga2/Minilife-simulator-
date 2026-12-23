import React, { useRef } from 'react';

interface DurationWheelPickerProps {
  totalSeconds: number;
  onChange: (nextTotalSeconds: number) => void;
}

function wrapValue(val: number, maxExclusive: number): number {
  return ((val % maxExclusive) + maxExclusive) % maxExclusive;
}

interface WheelColumnProps {
  value: number;
  maxExclusive: number;
  unitLabel: string;
  onStep: (delta: number) => void;
}

const WheelColumn: React.FC<WheelColumnProps> = ({
  value,
  maxExclusive,
  unitLabel,
  onStep,
}) => {
  const touchStartYRef = useRef<number | null>(null);
  const accumDeltaRef = useRef(0);

  const prevVal = wrapValue(value - 1, maxExclusive);
  const nextVal = wrapValue(value + 1, maxExclusive);

  const pad = (n: number) => n.toString().padStart(2, '0');

  return (
    <div
      className="flex items-center select-none touch-none"
      onWheel={(e) => {
        e.preventDefault();
        if (Math.abs(e.deltaY) < 4) return;
        onStep(e.deltaY > 0 ? 1 : -1);
      }}
      onTouchStart={(e) => {
        touchStartYRef.current = e.touches[0]?.clientY ?? null;
        accumDeltaRef.current = 0;
      }}
      onTouchMove={(e) => {
        if (touchStartYRef.current === null) return;
        const currentY = e.touches[0]?.clientY ?? touchStartYRef.current;
        const dy = touchStartYRef.current - currentY;
        accumDeltaRef.current += dy;
        touchStartYRef.current = currentY;
        if (Math.abs(accumDeltaRef.current) >= 18) {
          const steps = Math.trunc(accumDeltaRef.current / 18);
          accumDeltaRef.current -= steps * 18;
          onStep(steps);
        }
      }}
      onTouchEnd={() => {
        touchStartYRef.current = null;
        accumDeltaRef.current = 0;
      }}
    >
      <div className="flex flex-col items-center w-12">
        <button
          type="button"
          onClick={() => onStep(-1)}
          className="h-8 w-full flex items-center justify-center text-[22px] font-normal text-zinc-600 hover:text-zinc-400 transition tabular-nums cursor-pointer leading-none"
          aria-label={`Decrease ${unitLabel}`}
        >
          {pad(prevVal)}
        </button>
        <div className="h-10 w-full flex items-center justify-center text-[28px] font-medium text-zinc-200 tabular-nums leading-none">
          {pad(value)}
        </div>
        <button
          type="button"
          onClick={() => onStep(1)}
          className="h-8 w-full flex items-center justify-center text-[22px] font-normal text-zinc-600 hover:text-zinc-400 transition tabular-nums cursor-pointer leading-none"
          aria-label={`Increase ${unitLabel}`}
        >
          {pad(nextVal)}
        </button>
      </div>
      <span className="text-[12px] font-medium text-zinc-400 ml-0.5 mr-2 mt-1">
        {unitLabel}
      </span>
    </div>
  );
};

export const DurationWheelPicker: React.FC<DurationWheelPickerProps> = ({
  totalSeconds,
  onChange,
}) => {
  const safe = Math.max(0, Math.min(86399, Math.round(totalSeconds)));
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = safe % 60;

  const updateParts = (nextH: number, nextM: number, nextS: number) => {
    const clampedH = wrapValue(nextH, 24);
    const clampedM = wrapValue(nextM, 60);
    const clampedS = wrapValue(nextS, 60);
    onChange(clampedH * 3600 + clampedM * 60 + clampedS);
  };

  return (
    <div className="bg-[#111111] border border-zinc-800 rounded-2xl py-3 px-2 flex flex-col items-center">
      <div className="flex items-center justify-center">
        <WheelColumn
          value={hours}
          maxExclusive={24}
          unitLabel="h"
          onStep={(delta) => updateParts(hours + delta, minutes, seconds)}
        />
        <WheelColumn
          value={minutes}
          maxExclusive={60}
          unitLabel="m"
          onStep={(delta) => updateParts(hours, minutes + delta, seconds)}
        />
        <WheelColumn
          value={seconds}
          maxExclusive={60}
          unitLabel="s"
          onStep={(delta) => updateParts(hours, minutes, seconds + delta)}
        />
      </div>
      <p className="text-[10px] text-zinc-500 mt-1">
        Tap top/bottom numbers or scroll to set duration
      </p>
    </div>
  );
};
