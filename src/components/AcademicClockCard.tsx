import React, { useEffect, useState } from 'react';
import { Clock } from 'lucide-react';
import { getRealTimeClockSummary } from '../utils/realTimeCalendar';
import { isPresenceOnline } from '../utils/presence';
import type { UserPresenceRecord } from '../types/virtualLife';

interface AcademicClockCardProps {
  timeZone?: string;
}

/**
 * Isolated leaf clock card so periodic Africa/Kinshasa clock updates
 * never trigger re-renders of HomeDashboard, App, or open modals.
 */
export const AcademicClockCard: React.FC<AcademicClockCardProps> = React.memo(({ timeZone }) => {
  const [clock, setClock] = useState(() => getRealTimeClockSummary(timeZone));

  useEffect(() => {
    setClock(getRealTimeClockSummary(timeZone));
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        setClock(getRealTimeClockSummary(timeZone));
      }
    }, 30000);
    return () => window.clearInterval(timer);
  }, [timeZone]);

  return (
    <div className="rounded-xl bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] p-4 shadow-xs space-y-2">
      <div className="flex items-center gap-2 text-xs font-bold text-[#0F172A] dark:text-[#F1F5F9]">
        <Clock className="w-4 h-4 text-[#0F4C81] dark:text-[#38BDF8] shrink-0" />
        <span>Horloge académique temps réel</span>
      </div>
      <div className="text-xs text-[#475569] dark:text-[#94A3B8] font-mono tabular-nums leading-relaxed">
        {clock.timeZone} · {clock.formattedDate} · {clock.formattedTime}
      </div>
      <div className="text-[11px] font-semibold text-[#0F4C81] dark:text-[#38BDF8] font-mono tabular-nums">
        Jour suivant auto dans {clock.countdownLabel}
      </div>
    </div>
  );
});

AcademicClockCard.displayName = 'AcademicClockCard';

interface OnlineMembersCountProps {
  members: UserPresenceRecord[];
}

/**
 * Isolated leaf online-count badge so presence staleness ticks
 * never re-render the surrounding dashboard.
 */
export const OnlineMembersCount: React.FC<OnlineMembersCountProps> = React.memo(({ members }) => {
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        setNowMs(Date.now());
      }
    }, 60000);
    return () => window.clearInterval(timer);
  }, []);

  const count = members.filter((m) => isPresenceOnline(m, nowMs)).length;

  return (
    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#047857] dark:text-emerald-400 tabular-nums">
      <span className="w-2 h-2 rounded-full bg-[#047857] dark:bg-emerald-400" />
      {count}
    </span>
  );
});

OnlineMembersCount.displayName = 'OnlineMembersCount';
