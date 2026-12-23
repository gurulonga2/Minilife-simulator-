import React, { useEffect, useState } from 'react';
import { Clock } from 'lucide-react';
import { getSimulatedTime, SIMULATED_TIME_OFFSET_EVENT } from '../lib/time';

interface WidgetClockProps {
  onClick?: () => void;
}

interface ClockSnapshot {
  timeMain: string;
  seconds: string;
  period: string;
  weekday: string;
  dateLabel: string;
}

function readClockSnapshot(ms: number): ClockSnapshot {
  const d = new Date(ms);
  const hrs24 = d.getHours();
  const hrs12 = hrs24 % 12 || 12;
  const mins = d.getMinutes().toString().padStart(2, '0');
  const secs = d.getSeconds().toString().padStart(2, '0');
  const period = hrs24 >= 12 ? 'PM' : 'AM';
  const weekday = d.toLocaleDateString('en-US', { weekday: 'long' });
  const dateLabel = d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
  return {
    timeMain: `${hrs12}:${mins}`,
    seconds: secs,
    period,
    weekday,
    dateLabel,
  };
}

export const WidgetClock: React.FC<WidgetClockProps> = ({ onClick }) => {
  const [clock, setClock] = useState<ClockSnapshot>(() => readClockSnapshot(getSimulatedTime()));

  useEffect(() => {
    const sync = () => {
      const next = readClockSnapshot(getSimulatedTime());
      setClock((prev) =>
        prev.timeMain === next.timeMain &&
        prev.seconds === next.seconds &&
        prev.period === next.period &&
        prev.weekday === next.weekday &&
        prev.dateLabel === next.dateLabel
          ? prev
          : next
      );
    };
    sync();
    const timer = setInterval(sync, 1000);
    window.addEventListener(SIMULATED_TIME_OFFSET_EVENT, sync);
    return () => {
      clearInterval(timer);
      window.removeEventListener(SIMULATED_TIME_OFFSET_EVENT, sync);
    };
  }, []);

  return (
    <button
      id="clock_widget"
      type="button"
      onClick={onClick}
      className="bg-zinc-900 text-white rounded-[28px] p-4 flex flex-col justify-between aspect-square w-full shadow-md border border-white/10 text-left cursor-pointer active:scale-[0.98] transition-transform focus:outline-none"
    >
      <div className="flex items-center justify-between w-full">
        <div className="flex items-center gap-1.5">
          <Clock className="w-3.5 h-3.5 text-amber-400" />
          <span className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
            Time
          </span>
        </div>
        <span className="text-[10px] font-bold text-amber-400 tracking-wide tabular-nums">
          {clock.period}
        </span>
      </div>

      <div className="flex items-baseline gap-1 my-auto">
        <span className="text-[36px] font-light tracking-tight leading-none tabular-nums">
          {clock.timeMain}
        </span>
        <span className="text-xs font-medium text-zinc-400 tabular-nums">
          :{clock.seconds}
        </span>
      </div>

      <div className="flex flex-col">
        <span className="text-[11px] font-semibold text-zinc-200 leading-tight">
          {clock.weekday}
        </span>
        <span className="text-[9.5px] text-zinc-400 font-medium mt-0.5 tabular-nums">
          {clock.dateLabel}
        </span>
      </div>
    </button>
  );
};
