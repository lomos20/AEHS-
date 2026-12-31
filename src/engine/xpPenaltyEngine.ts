import type { VirtualLifeState } from '../types/virtualLife';

export type XpPenaltyReasonCode =
  | 'inactivity_streak'
  | 'exam_failure_severe'
  | 'exam_failure_moderate'
  | 'timed_exam_abandon'
  | 'overdue_memory_decay'
  | 'rushed_guess_pattern'
  | 'integrity_violation';

export interface XpPenaltyRule {
  code: XpPenaltyReasonCode;
  label: string;
  amountXp: number;
  trigger: string;
  howToAvoid: string;
}

export interface XpPenaltyEvent {
  id: string;
  reasonCode: XpPenaltyReasonCode;
  label: string;
  amountXp: number;
  detail: string;
  createdAtIso: string;
}

/**
 * Règles transparentes de perte d'XP applicables à TOUS les comptes (aucune exception).
 * Objectif : empêcher l'accumulation passive infinie et encourager la régularité réelle.
 * Garde-fous : l'XP ne descend jamais sous 0, aucun diplôme acquis n'est retiré,
 * et une pause justifiée active suspend la pénalité d'inactivité.
 */
export const XP_PENALTY_RULES: XpPenaltyRule[] = [
  {
    code: 'inactivity_streak',
    label: 'Inactivité prolongée (3+ jours)',
    amountXp: 15,
    trigger: '−15 XP par jour d’absence après 2 jours consécutifs sans séance (plafond −150 XP/cycle).',
    howToAvoid: 'Compléter au moins 1 séance courte ou activer une pause justifiée dans le Profil.',
  },
  {
    code: 'overdue_memory_decay',
    label: 'Révisions espacées ignorées',
    amountXp: 10,
    trigger: '−10 XP par tranche de 3 fiches en retard depuis plus de 7 jours virtuels.',
    howToAvoid: 'Réviser ses fiches dues dans Défis → Mémoire & Répétition Espacée.',
  },
  {
    code: 'exam_failure_severe',
    label: 'Échec sévère à un examen (< 50 %)',
    amountXp: 25,
    trigger: '−25 XP lors d’un examen de passage ou examen blanc terminé sous 50 %.',
    howToAvoid: 'Revoir les notions du cours et réussir les exercices pratiques avant l’épreuve.',
  },
  {
    code: 'exam_failure_moderate',
    label: 'Échec modéré à un examen (50–64 %)',
    amountXp: 10,
    trigger: '−10 XP lorsqu’une épreuve officielle est clôturée entre 50 % et 64 %.',
    howToAvoid: 'Consolider les chapitres faibles signalés dans la correction détaillée.',
  },
  {
    code: 'timed_exam_abandon',
    label: 'Abandon d’épreuve chronométrée',
    amountXp: 20,
    trigger: '−20 XP si un examen chronométré démarré est fermé sans soumission.',
    howToAvoid: 'Démarrer un examen uniquement lorsqu’on dispose du temps nécessaire.',
  },
  {
    code: 'rushed_guess_pattern',
    label: 'Réponses précipitées (< 2 s/question)',
    amountXp: 15,
    trigger: '−15 XP en cas de validation au hasard trop rapide sur un quiz noté.',
    howToAvoid: 'Prendre le temps de lire l’énoncé et justifier son raisonnement.',
  },
  {
    code: 'integrity_violation',
    label: 'Anomalie d’intégrité vérifiée',
    amountXp: 100,
    trigger: '−100 XP en cas de tentative de manipulation de score ou de fraude confirmée.',
    howToAvoid: 'Respecter la charte d’intégrité académique AEHS.',
  },
];

function parseIsoDayUtc(dateKey?: string): number {
  if (!dateKey) return NaN;
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey.trim());
  if (!m) return NaN;
  return Math.floor(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])) / 86400000);
}

export function applyXpPenalty(
  life: VirtualLifeState,
  code: XpPenaltyReasonCode,
  detail: string,
  overrideAmount?: number,
  nowIso: string = new Date().toISOString()
): { nextLife: VirtualLifeState; event: XpPenaltyEvent | null } {
  const rule = XP_PENALTY_RULES.find((r) => r.code === code);
  if (!rule) return { nextLife: life, event: null };
  const currentXp = Math.max(0, Math.round(life.xpPoints ?? 0));
  const rawDeduction = Math.max(0, Math.round(overrideAmount ?? rule.amountXp));
  const actualDeduction = Math.min(currentXp, rawDeduction);
  if (actualDeduction <= 0) return { nextLife: life, event: null };

  const event: XpPenaltyEvent = {
    id: `xpp_${Date.now()}_${code}`,
    reasonCode: code,
    label: rule.label,
    amountXp: actualDeduction,
    detail,
    createdAtIso: nowIso,
  };

  const prevLog = Array.isArray(life.xpPenaltyLog) ? life.xpPenaltyLog : [];
  return {
    event,
    nextLife: {
      ...life,
      xpPoints: Math.max(0, currentXp - actualDeduction),
      xpPenaltyLog: [event, ...prevLog].slice(0, 50),
      journal: [
        {
          id: event.id,
          age: life.age,
          day: life.virtualDay,
          stageTitle: rule.label,
          text: `Déduction de −${actualDeduction} XP : ${detail}`,
        },
        ...(life.journal || []),
      ].slice(0, 200),
    },
  };
}

export function evaluateDailyXpDecay(
  life: VirtualLifeState,
  todayIso: string = new Date().toISOString().slice(0, 10)
): { nextLife: VirtualLifeState; events: XpPenaltyEvent[] } {
  if (life.lastXpPenaltyDayKey === todayIso) {
    return { nextLife: life, events: [] };
  }
  const currentXp = Math.max(0, Math.round(life.xpPoints ?? 0));
  if (currentXp <= 0) {
    return {
      nextLife: { ...life, lastXpPenaltyDayKey: todayIso },
      events: [],
    };
  }

  let updated: VirtualLifeState = { ...life, lastXpPenaltyDayKey: todayIso };
  const events: XpPenaltyEvent[] = [];

  // 1) Inactivité prolongée (suspendue si pause justifiée active)
  const pauseActive = Boolean(
    life.justifiedPause?.active &&
      (!life.justifiedPause.untilIso || Date.parse(life.justifiedPause.untilIso) >= Date.now())
  );
  if (!pauseActive) {
    const activeDates = (life.activeDateKeys || []).slice().sort();
    const lastActiveKey = activeDates[activeDates.length - 1] || life.lastRealDateKey;
    const todayNum = parseIsoDayUtc(todayIso);
    const lastNum = parseIsoDayUtc(lastActiveKey);
    const daysInactive =
      Number.isFinite(todayNum) && Number.isFinite(lastNum)
        ? Math.max(0, todayNum - lastNum)
        : 0;
    if (daysInactive >= 3) {
      const penaltyDays = Math.min(10, daysInactive - 2);
      const deduction = penaltyDays * 15;
      const res = applyXpPenalty(
        updated,
        'inactivity_streak',
        `${daysInactive} jours sans activité (${penaltyDays} j pénalisés, plafond 150 XP).`,
        deduction
      );
      updated = res.nextLife;
      if (res.event) events.push(res.event);
    }
  }

  // 2) Révisions espacées fortement en retard (> 7 jours virtuels)
  const overdueCount = (life.memoryReviews || []).filter(
    (r) => life.virtualDay - r.nextReviewDay >= 7
  ).length;
  const tranches = Math.floor(overdueCount / 3);
  if (tranches >= 1) {
    const deduction = Math.min(40, tranches * 10);
    const res = applyXpPenalty(
      updated,
      'overdue_memory_decay',
      `${overdueCount} fiches de révision espacée en retard depuis plus de 7 jours.`,
      deduction
    );
    updated = res.nextLife;
    if (res.event) events.push(res.event);
  }

  return { nextLife: updated, events };
}

export function computeExamFailurePenalty(scorePct: number): {
  code: XpPenaltyReasonCode;
  amountXp: number;
} | null {
  if (scorePct < 50) return { code: 'exam_failure_severe', amountXp: 25 };
  if (scorePct < 65) return { code: 'exam_failure_moderate', amountXp: 10 };
  return null;
}
