import React, { useEffect, useState } from 'react';
import { CalendarEvent } from '../types';
import { getSimulatedTime, SIMULATED_TIME_OFFSET_EVENT } from '../lib/time';

interface WidgetCalendarProps {
  events?: CalendarEvent[];
  onClick?: () => void;
}

interface CalendarDateSnapshot {
  weekday: string;
  dayNumber: number;
}

function readCalendarSnapshot(ms: number): CalendarDateSnapshot {
  const d = new Date(ms);
  return {
    weekday: d.toLocaleDateString('en-US', { weekday: 'long' }),
    dayNumber: d.getDate(),
  };
}

export const WidgetCalendar: React.FC<WidgetCalendarProps> = ({ events = [], onClick }) => {
  const [dateInfo, setDateInfo] = useState<CalendarDateSnapshot>(() =>
    readCalendarSnapshot(getSimulatedTime())
  );

  useEffect(() => {
    const sync = () => {
      const next = readCalendarSnapshot(getSimulatedTime());
      setDateInfo((prev) =>
        prev.weekday === next.weekday && prev.dayNumber === next.dayNumber ? prev : next
      );
    };
    sync();
    const timer = setInterval(sync, 5000);
    window.addEventListener(SIMULATED_TIME_OFFSET_EVENT, sync);
    return () => {
      clearInterval(timer);
      window.removeEventListener(SIMULATED_TIME_OFFSET_EVENT, sync);
    };
  }, []);

  const todaysEvents = events.filter((e) => e.day === dateInfo.dayNumber);
  const firstEvent = todaysEvents[0];

  return (
    <button
      id="calendar_widget"
      type="button"
      onClick={onClick}
      className="bg-orange-50 text-zinc-900 rounded-[28px] p-4 flex flex-col aspect-square w-full shadow-md text-left cursor-pointer active:scale-[0.98] transition-transform focus:outline-none"
    >
      <div className="flex flex-col">
        <p className="text-[9px] font-bold text-red-500 tracking-wider uppercase">
          {dateInfo.weekday}
        </p>
        <span className="text-5xl font-light text-zinc-900 -mt-1 tabular-nums">
          {dateInfo.dayNumber}
        </span>
      </div>

      {firstEvent ? (
        <div className="mt-auto w-full">
          <div className="border-l-2 border-red-500 pl-1.5">
            <p className="text-[10px] font-semibold text-zinc-800 leading-tight truncate">
              {firstEvent.title}
            </p>
            <p className="text-[9px] text-zinc-500 font-medium leading-tight truncate">
              {todaysEvents.length > 1 ? `+${todaysEvents.length - 1} more today` : firstEvent.time}
            </p>
          </div>
        </div>
      ) : (
        <p className="mt-auto text-[10px] text-zinc-500 font-medium leading-tight text-left">
          No events<br />today
        </p>
      )}
    </button>
  );
};
