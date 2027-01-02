import React, { useMemo } from 'react';
import { Flame, Share2, ShieldCheck, CalendarDays, Trophy } from 'lucide-react';
import {
  evaluateWeeklyStreakWithGrace,
} from '../utils/spiralEngine';
import { useI18n } from '../contexts/I18nContext';
import { shareStreakOnWhatsApp } from '../utils/whatsappShare';

export interface StreakCardProps {
  activeDateKeys: string[];
  todayDateKey: string;
  learnerName: string;
  stageTitle: string;
  isMinorProtected?: boolean;
  lowDataMode?: boolean;
}

function parseIsoToUtcDate(dateKey: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey.trim());
  if (!match) return null;
  const d = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
  return Number.isNaN(d.getTime()) ? null : d;
}

function formatUtcToIso(d: Date): string {
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function computeBestStreak(activeDateKeys: string[]): number {
  const uniqueDays = Array.from(
    new Set(
      activeDateKeys
        .map((k) => {
          const d = parseIsoToUtcDate(k);
          return d ? Math.floor(d.getTime() / 86400000) : NaN;
        })
        .filter((n) => !Number.isNaN(n))
    )
  ).sort((a, b) => a - b);

  if (uniqueDays.length === 0) return 0;
  let best = 1;
  let current = 1;
  for (let i = 1; i < uniqueDays.length; i++) {
    if (uniqueDays[i] === uniqueDays[i - 1] + 1) {
      current += 1;
      if (current > best) best = current;
    } else if (uniqueDays[i] > uniqueDays[i - 1] + 1) {
      current = 1;
    }
  }
  return best;
}

export const StreakCard: React.FC<StreakCardProps> = ({
  activeDateKeys,
  todayDateKey,
  learnerName,
  stageTitle,
  isMinorProtected = false,
  lowDataMode = false,
}) => {
  const { t, language } = useI18n();

  const streakEval = useMemo(
    () => evaluateWeeklyStreakWithGrace(activeDateKeys, todayDateKey),
    [activeDateKeys, todayDateKey]
  );
  const bestStreak = useMemo(() => computeBestStreak(activeDateKeys), [activeDateKeys]);

  const nextThreshold = useMemo(() => {
    const days = streakEval.streakDays;
    if (days < 7) return { target: 7, bonusLabel: 'Régularité' };
    if (days < 30) return { target: 30, bonusLabel: 'Constance' };
    if (days < 90) return { target: 90, bonusLabel: 'Discipline' };
    return { target: 90, bonusLabel: 'Discipline' };
  }, [streakEval.streakDays]);

  const progressPct = Math.min(
    100,
    Math.round((streakEval.streakDays / Math.max(1, nextThreshold.target)) * 100)
  );

  const last14Days = useMemo(() => {
    const baseDate = parseIsoToUtcDate(todayDateKey) ?? new Date();
    const activeSet = new Set(activeDateKeys);
    const items: Array<{ key: string; dayNum: number; shortLabel: string; active: boolean; isToday: boolean }> = [];
    const locale = language === 'en' ? 'en-US' : language === 'sw' ? 'sw-KE' : 'fr-FR';
    for (let offset = 13; offset >= 0; offset--) {
      const d = new Date(baseDate.getTime() - offset * 86400000);
      const iso = formatUtcToIso(d);
      const shortLabel = d.toLocaleDateString(locale, { weekday: 'narrow', timeZone: 'UTC' });
      items.push({
        key: iso,
        dayNum: d.getUTCDate(),
        shortLabel,
        active: activeSet.has(iso),
        isToday: offset === 0,
      });
    }
    return items;
  }, [activeDateKeys, todayDateKey, language]);

  const isBroken = streakEval.streakDays === 0;
  const activeFlame = streakEval.streakDays > 0;

  return (
    <section
      aria-labelledby="streak-card-heading"
      className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-xs"
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-center gap-4">
          <div
            className={`relative flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border ${
              activeFlame
                ? 'border-amber-300 dark:border-amber-700/60 bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400'
                : 'border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
            }`}
            aria-hidden="true"
          >
            <Flame
              className={`h-7 w-7 ${
                activeFlame && !lowDataMode ? 'motion-safe:animate-pulse' : ''
              }`}
            />
            {streakEval.streakDays >= 7 && (
              <span className="absolute -bottom-1.5 -right-1.5 rounded-full bg-slate-900 dark:bg-amber-400 px-1.5 py-0.5 text-[10px] font-bold text-white dark:text-slate-950 shadow-xs">
                {streakEval.streakDays >= 90 ? '90j+' : streakEval.streakDays >= 30 ? '30j+' : '7j+'}
              </span>
            )}
          </div>

          <div>
            <h2
              id="streak-card-heading"
              className="text-sm font-bold text-slate-900 dark:text-slate-100"
            >
              {t.streakCardTitle}
            </h2>
            <div className="mt-0.5 flex flex-wrap items-baseline gap-2" aria-live="polite">
              <span className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white tabular-nums">
                {streakEval.streakDays}
              </span>
              <span className="text-sm font-semibold text-slate-600 dark:text-slate-300">
                {t.streakDaysUnit}
              </span>
              <span className="rounded-full bg-sky-100 dark:bg-sky-900/40 px-2.5 py-0.5 text-xs font-bold text-sky-800 dark:text-sky-200">
                Coef. preuve : 1,0× (XP liés aux preuves)
              </span>
            </div>
            <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-400">
              <Trophy className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" aria-hidden="true" />
              <span>
                {t.streakBestLabel} : <strong>{bestStreak}</strong> {t.streakDaysUnit}
              </span>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span
            className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 px-3 py-1 text-[11px] font-semibold text-emerald-800 dark:text-emerald-200"
            title={t.streakZeroAcNotice}
          >
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            <span>0 AC · Régularité</span>
          </span>
          {!isMinorProtected && streakEval.streakDays > 0 && (
            <button
              type="button"
              onClick={() =>
                shareStreakOnWhatsApp({
                  learnerName,
                  streakDays: streakEval.streakDays,
                  stageTitle,
                })
              }
              aria-label={t.streakShareBtn}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors cursor-pointer"
            >
              <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t.streakShareBtn}</span>
            </button>
          )}
        </div>
      </div>

      {/* Regularity Milestone Progress (encouragement only, never multiplies mastery XP) */}
      <div className="mt-4">
        <div className="mb-1.5 flex items-center justify-between text-xs font-medium text-slate-600 dark:text-slate-300">
          <span>
            {streakEval.streakDays >= 90
              ? 'Palier maximal de régularité atteint : Discipline (90j+)'
              : `${t.streakNextThresholdLabel} : ${nextThreshold.target} ${t.streakDaysUnit} (${nextThreshold.bonusLabel})`}
          </span>
          <span className="font-bold text-slate-800 dark:text-slate-100 tabular-nums">{progressPct}%</span>
        </div>
        <div
          className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"
          role="progressbar"
          aria-valuenow={progressPct}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={t.streakNextThresholdLabel}
        >
          <div
            className="h-full rounded-full bg-amber-500 dark:bg-amber-400 transition-colors duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>
        <div className="mt-2 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
          <span>7j → Régularité</span>
          <span>30j → Constance</span>
          <span>90j → Discipline</span>
        </div>
      </div>

      {/* 14-day mini calendar */}
      <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800">
        <div className="mb-2.5 flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300">
          <CalendarDays className="h-3.5 w-3.5 text-sky-700 dark:text-sky-400" aria-hidden="true" />
          <span>{t.streakCalendar14Label}</span>
        </div>
        <div className="grid grid-cols-7 sm:grid-cols-14 gap-1.5" role="list" aria-label={t.streakCalendar14Label}>
          {last14Days.map((day) => (
            <div
              key={day.key}
              role="listitem"
              aria-label={`${day.key} : ${day.active ? 'actif' : 'repos'}`}
              title={`${day.key} — ${day.active ? 'Actif' : 'Repos'}`}
              className={`flex flex-col items-center justify-center rounded-xl py-1.5 text-[10px] font-semibold border transition-colors ${
                day.active
                  ? 'border-amber-400/70 bg-amber-500 text-white dark:bg-amber-400 dark:text-slate-950'
                  : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 text-slate-600 dark:text-slate-400'
              } ${day.isToday ? 'ring-2 ring-sky-500 ring-offset-1 dark:ring-offset-slate-900' : ''}`}
            >
              <span className="opacity-85 uppercase">{day.shortLabel}</span>
              <span className="text-[11px] font-bold">{day.dayNum}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Non-punitive break/recovery message + 0 AC policy note */}
      <div className="mt-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80 p-3 text-xs text-slate-700 dark:text-slate-300 space-y-1">
        <p className="font-medium">
          {isBroken
            ? t.streakRecoveryNote
            : streakEval.graceDaysUsedThisWeek > 0
            ? 'Un jour de répit hebdomadaire a été utilisé automatiquement pour préserver votre série.'
            : streakEval.activeToday
            ? 'Séance du jour enregistrée. Votre série encourage la régularité sans remplacer la preuve de maîtrise.'
            : 'Une courte séance aujourd’hui maintient votre série active (1 jour de répit inclus par semaine).'}
        </p>
        <p className="text-[11px] text-slate-600 dark:text-slate-400">
          {t.streakZeroAcNotice} · Les séries ne multiplient pas les XP de maîtrise vérifiée (coef. preuve = 1,0×).
        </p>
      </div>
    </section>
  );
};
