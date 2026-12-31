import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  Brain,
  Clock,
  Flame,
  Globe,
  Info,
  Medal,
  Newspaper,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  Timer,
  Trophy,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import type { VirtualLifeState } from '../types/virtualLife';
import { XP_PENALTY_RULES, type XpPenaltyRule } from '../engine/xpPenaltyEngine';
import { sanitizePhotoUrl } from '../firebase';

export type SocialPeriodId = '12h' | '24h' | 'week' | 'month' | 'year';

export type SocialRankingKey =
  | 'general'
  | 'xp'
  | 'studyTime'
  | 'iq'
  | 'referrals'
  | 'masteryApplied'
  | 'youngestTop'
  | 'oldestTop';

interface RankingEntry {
  id: string;
  displayName: string;
  username: string;
  photoUrl: string;
  stageOrder: number;
  stageTitle: string;
  registrationAgeYears: number | null;
  xpTotal: number;
  xpPeriod: number;
  studySecondsTotal: number;
  studySecondsPeriod: number;
  bestIqScore: number;
  referralCount: number;
  masteryScore: number;
  memoryScore: number;
  applyScore: number;
  perfectScore: number;
  quadAverage: number;
  compositeScore: number;
  metricValue: number;
  metricLabel: string;
  updatedAtIso: string;
}

interface SocialCompetition {
  id: string;
  title: string;
  frequency: string;
  category: string;
  specialty: string;
  periodLabel: string;
  minStageOrder: number;
  minMasteryPct: number;
  registeredCount: number;
  maxCapacity: number;
  xpTotalPool: number;
  startsAtIso: string | null;
  endsAtIso: string | null;
  status: string;
  rulesSummary: string;
  deadlinePolicy: {
    minQuorum: number;
    fillPct: number;
    remainingMs: number;
    expired: boolean;
    status: 'complete' | 'quorum_met' | 'waiting_quorum';
    whyStarts: string;
    whatHappensNext: string;
  };
}

interface SocialFeedItem {
  id: string;
  kind: 'record_unseen' | 'performance' | 'competition' | 'ranking_spotlight' | 'xp_rule';
  title: string;
  body: string;
  badge: string;
  actorName?: string;
  actorUsername?: string;
  actorStageTitle?: string;
  metaLine?: string;
  createdAtIso: string;
}

interface SocialOverviewResponse {
  success: boolean;
  period: SocialPeriodId;
  readOnlyForUsers: boolean;
  totalOptedInUsers: number;
  rankings: Record<SocialRankingKey, RankingEntry[]>;
  competitions: SocialCompetition[];
  feed: SocialFeedItem[];
  xpPenaltyRules: XpPenaltyRule[];
  generatedAtIso: string;
}

interface SocialMediaHubProps {
  isOpen: boolean;
  onClose: () => void;
  life: VirtualLifeState;
  currentStageTitle: string;
  onOpenChallenges?: () => void;
}

const PERIOD_OPTIONS: Array<{ id: SocialPeriodId; label: string }> = [
  { id: '12h', label: '12h' },
  { id: '24h', label: '24h' },
  { id: 'week', label: 'Semaine' },
  { id: 'month', label: 'Mois' },
  { id: 'year', label: 'Année' },
];

const RANKING_OPTIONS: Array<{
  key: SocialRankingKey;
  label: string;
  subtitle: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    key: 'general',
    label: 'Général',
    subtitle: 'Score global combinant XP, temps, QI, invitations & maîtrise',
    icon: Trophy,
  },
  {
    key: 'xp',
    label: 'Top XP',
    subtitle: 'Apprenants ayant cumulé le plus d’XP sur la période choisie',
    icon: Flame,
  },
  {
    key: 'studyTime',
    label: 'Temps d’étude',
    subtitle: 'Temps réel passé à apprendre dans l’application',
    icon: Clock,
  },
  {
    key: 'iq',
    label: 'Meilleurs QI',
    subtitle: 'Meilleurs scores cognitifs vérifiés',
    icon: Brain,
  },
  {
    key: 'referrals',
    label: 'Top Invitations',
    subtitle: 'Utilisateurs ayant invité le plus d’apprenants qualifiés',
    icon: UserPlus,
  },
  {
    key: 'masteryApplied',
    label: 'Maîtrise · Mémorise · Applique · Perfectionne',
    subtitle: 'Moyenne équilibrée des 4 piliers de maîtrise durable',
    icon: Award,
  },
  {
    key: 'youngestTop',
    label: 'Plus jeunes',
    subtitle: 'Meilleures performances des plus jeunes (âge d’inscription figé)',
    icon: Sparkles,
  },
  {
    key: 'oldestTop',
    label: 'Plus âgés',
    subtitle: 'Meilleures performances des doyens (âge d’inscription figé)',
    icon: Medal,
  },
];

function formatRemaining(ms: number, expired: boolean): string {
  if (expired || ms <= 0) return 'Échéance atteinte';
  const totalMins = Math.floor(ms / 60000);
  const days = Math.floor(totalMins / 1440);
  const hours = Math.floor((totalMins % 1440) / 60);
  const mins = totalMins % 60;
  if (days > 0) return `${days}j ${hours}h restantes`;
  if (hours > 0) return `${hours}h ${mins}min restantes`;
  return `${Math.max(1, mins)} min restantes`;
}

function formatRelative(iso: string): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - Date.parse(iso)) / 1000));
  if (diffSec < 60) return 'À l’instant';
  if (diffSec < 3600) return `Il y a ${Math.floor(diffSec / 60)} min`;
  if (diffSec < 86400) return `Il y a ${Math.floor(diffSec / 3600)} h`;
  return `Il y a ${Math.floor(diffSec / 86400)} j`;
}

const FEED_BADGE_STYLE: Record<SocialFeedItem['kind'], string> = {
  record_unseen:
    'bg-amber-100 text-amber-900 border-amber-300 dark:bg-amber-950/60 dark:text-amber-200 dark:border-amber-700',
  performance:
    'bg-emerald-100 text-emerald-900 border-emerald-300 dark:bg-emerald-950/60 dark:text-emerald-200 dark:border-emerald-700',
  competition:
    'bg-[#EBF3FA] text-[#0F4C81] border-[#BFD9F2] dark:bg-[#162B44] dark:text-[#38BDF8] dark:border-[#264366]',
  ranking_spotlight:
    'bg-indigo-100 text-indigo-900 border-indigo-300 dark:bg-indigo-950/60 dark:text-indigo-200 dark:border-indigo-700',
  xp_rule:
    'bg-rose-100 text-rose-900 border-rose-300 dark:bg-rose-950/60 dark:text-rose-200 dark:border-rose-700',
};

export const SocialMediaHub: React.FC<SocialMediaHubProps> = ({
  isOpen,
  onClose,
  life,
  currentStageTitle,
  onOpenChallenges,
}) => {
  const [activeTab, setActiveTab] = useState<'feed' | 'rankings' | 'competitions'>('feed');
  const [period, setPeriod] = useState<SocialPeriodId>('week');
  const [rankingKey, setRankingKey] = useState<SocialRankingKey>('general');
  const [data, setData] = useState<SocialOverviewResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadOverview = async (targetPeriod: SocialPeriodId) => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const resp = await fetch(`/api/social/overview?period=${encodeURIComponent(targetPeriod)}`);
      if (!resp.ok) throw new Error('Chargement impossible');
      const json = (await resp.json()) as SocialOverviewResponse;
      if (!json.success) throw new Error('Réponse invalide');
      setData(json);
    } catch {
      setErrorMsg(
        'Le flux en direct est momentanément indisponible. Réessayez dans quelques instants.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!isOpen) return;
    void loadOverview(period);
  }, [isOpen, period]);

  const activeRankingMeta = useMemo(
    () => RANKING_OPTIONS.find((o) => o.key === rankingKey) || RANKING_OPTIONS[0],
    [rankingKey]
  );

  const activeRankingRows = data?.rankings?.[rankingKey] || [];
  const penaltyRules = data?.xpPenaltyRules?.length ? data.xpPenaltyRules : XP_PENALTY_RULES;
  const userPenaltyLog = Array.isArray(life.xpPenaltyLog) ? life.xpPenaltyLog : [];

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-2 sm:p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Social Media AEHS"
        className="bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] rounded-2xl w-full max-w-4xl max-h-[92vh] overflow-hidden flex flex-col shadow-2xl"
      >
        {/* Top bar */}
        <div className="px-4 sm:px-6 py-4 border-b border-[#D9E1EC] dark:border-[#243146] flex items-center justify-between gap-3 bg-[#F8FAFC] dark:bg-[#0D1522]">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#0F4C81] dark:bg-[#38BDF8] text-white dark:text-[#0B111B] flex items-center justify-center shrink-0">
              <Globe className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-base sm:text-lg font-bold text-[#0F172A] dark:text-[#F1F5F9] truncate">
                Social Media AEHS
              </h2>
              <p className="text-[11px] text-[#475569] dark:text-[#94A3B8] truncate">
                Fil officiel géré par le système · Performances réelles & Concours · Lecture seule
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void loadOverview(period)}
              disabled={loading}
              className="p-2 rounded-lg bg-white dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146] text-[#0F4C81] dark:text-[#38BDF8] hover:bg-[#EFF3F8] dark:hover:bg-[#1F2C44] cursor-pointer disabled:opacity-50"
              aria-label="Actualiser le flux Social Media"
              title="Actualiser"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-lg text-[#475569] hover:text-[#0F172A] dark:text-[#94A3B8] dark:hover:text-[#F1F5F9] hover:bg-[#EFF3F8] dark:hover:bg-[#182235] cursor-pointer"
              aria-label="Fermer Social Media"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Read-only notice */}
        <div className="px-4 sm:px-6 py-2 bg-[#EBF3FA] dark:bg-[#162B44] border-b border-[#BFD9F2] dark:border-[#264366] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#0F4C81] dark:text-[#BAE6FD]">
          <span className="inline-flex items-center gap-1.5 font-medium">
            <Info className="w-3.5 h-3.5 shrink-0" />
            Les utilisateurs ne publient pas ici : seul le système AEHS publie automatiquement à partir des performances réelles.
          </span>
          <span className="font-mono font-semibold tabular-nums">
            {data ? `${data.totalOptedInUsers} inscrit${data.totalOptedInUsers > 1 ? 's' : ''} classé${data.totalOptedInUsers > 1 ? 's' : ''}` : 'Synchronisation…'}
          </span>
        </div>

        {/* Primary tabs */}
        <div className="px-4 sm:px-6 border-b border-[#D9E1EC] dark:border-[#243146] flex items-center gap-5 overflow-x-auto text-xs font-semibold">
          <button
            type="button"
            onClick={() => setActiveTab('feed')}
            className={`py-3 border-b-2 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'feed'
                ? 'border-[#0F4C81] dark:border-[#38BDF8] text-[#0F4C81] dark:text-[#38BDF8]'
                : 'border-transparent text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]'
            }`}
          >
            <Newspaper className="w-4 h-4" />
            <span>Fil d’actualité</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('rankings')}
            className={`py-3 border-b-2 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'rankings'
                ? 'border-[#0F4C81] dark:border-[#38BDF8] text-[#0F4C81] dark:text-[#38BDF8]'
                : 'border-transparent text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]'
            }`}
          >
            <Trophy className="w-4 h-4" />
            <span>Classements (8)</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('competitions')}
            className={`py-3 border-b-2 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'competitions'
                ? 'border-[#0F4C81] dark:border-[#38BDF8] text-[#0F4C81] dark:text-[#38BDF8]'
                : 'border-transparent text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]'
            }`}
          >
            <ShieldAlert className="w-4 h-4" />
            <span>Concours &amp; Règles XP</span>
          </button>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5 bg-[#F8FAFC] dark:bg-[#0B111B]">
          {errorMsg && (
            <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200">
              {errorMsg}
            </div>
          )}

          {/* FEED TAB */}
          {activeTab === 'feed' && (
            <div className="space-y-4">
              {/* Period quick switch */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs font-semibold text-[#475569] dark:text-[#94A3B8]">
                  Sélectionner la fenêtre de publication :
                </div>
                <div className="flex items-center gap-1 bg-white dark:bg-[#111927] p-1 rounded-xl border border-[#D9E1EC] dark:border-[#243146]">
                  {PERIOD_OPTIONS.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setPeriod(p.id)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer transition-colors ${
                        period === p.id
                          ? 'bg-[#0F4C81] text-white dark:bg-[#38BDF8] dark:text-[#0B111B]'
                          : 'text-[#475569] dark:text-[#94A3B8] hover:bg-[#EFF3F8] dark:hover:bg-[#182235]'
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>

              {loading && !data ? (
                <div className="p-8 text-center text-xs text-[#475569] dark:text-[#94A3B8]">
                  Chargement des publications officielles…
                </div>
              ) : (data?.feed || []).length === 0 ? (
                <div className="p-6 rounded-2xl bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] text-center space-y-2">
                  <div className="text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                    Aucune publication système pour le moment
                  </div>
                  <p className="text-xs text-[#475569] dark:text-[#94A3B8]">
                    Dès que des apprenants réels progressent et activent leur visibilité dans leur profil, leurs records s’affichent automatiquement ici.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {(data?.feed || []).map((item) => (
                    <article
                      key={item.id}
                      className="rounded-2xl bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] p-4 sm:p-5 space-y-2.5 shadow-xs"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md border text-[10px] font-bold uppercase tracking-wider ${FEED_BADGE_STYLE[item.kind]}`}
                        >
                          {item.kind === 'record_unseen' && <Sparkles className="w-3 h-3" />}
                          {item.badge}
                        </span>
                        <span className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                          Système AEHS · {formatRelative(item.createdAtIso)}
                        </span>
                      </div>

                      <h3 className="text-sm sm:text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                        {item.title}
                      </h3>

                      <p className="text-xs sm:text-[13px] text-[#334155] dark:text-[#CBD5E1] leading-relaxed">
                        {item.body}
                      </p>

                      {(item.actorName || item.metaLine) && (
                        <div className="pt-2 border-t border-[#EFF3F8] dark:border-[#1E293B] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#475569] dark:text-[#94A3B8]">
                          <span>
                            {item.actorName && (
                              <>
                                <strong className="text-[#0F172A] dark:text-[#F1F5F9]">
                                  {item.actorName}
                                </strong>
                                {item.actorUsername ? ` (@${item.actorUsername})` : ''}
                                {item.actorStageTitle ? ` · ${item.actorStageTitle}` : ''}
                              </>
                            )}
                          </span>
                          {item.metaLine && (
                            <span className="font-mono text-[10.5px]">{item.metaLine}</span>
                          )}
                        </div>
                      )}
                    </article>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* RANKINGS TAB */}
          {activeTab === 'rankings' && (
            <div className="space-y-4">
              {/* Period Selector */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 bg-white dark:bg-[#111927] p-1 rounded-xl border border-[#D9E1EC] dark:border-[#243146]">
                  {PERIOD_OPTIONS.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setPeriod(p.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                        period === p.id
                          ? 'bg-[#0F4C81] text-white dark:bg-[#38BDF8] dark:text-[#0B111B]'
                          : 'text-[#475569] dark:text-[#94A3B8] hover:bg-[#EFF3F8] dark:hover:bg-[#182235]'
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
                <div className="text-[11px] text-[#475569] dark:text-[#94A3B8]">
                  Votre position personnelle :{' '}
                  <strong className="text-[#0F172A] dark:text-[#F1F5F9]">
                    {Math.max(0, Math.round(life.xpPoints || 0)).toLocaleString('fr-FR')} XP · {currentStageTitle}
                  </strong>
                </div>
              </div>

              {/* 8 Ranking Category Buttons */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {RANKING_OPTIONS.map((opt) => {
                  const Icon = opt.icon;
                  const active = rankingKey === opt.key;
                  return (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => setRankingKey(opt.key)}
                      className={`p-2.5 rounded-xl border text-left transition-colors cursor-pointer flex items-center gap-2 ${
                        active
                          ? 'bg-[#0F4C81] text-white border-[#0F4C81] dark:bg-[#38BDF8] dark:text-[#0B111B] dark:border-[#38BDF8]'
                          : 'bg-white dark:bg-[#111927] text-[#0F172A] dark:text-[#F1F5F9] border-[#D9E1EC] dark:border-[#243146] hover:border-[#0F4C81]/50'
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span className="text-[11px] font-bold leading-tight line-clamp-2">
                        {opt.label}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Active Ranking Table */}
              <div className="rounded-2xl bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] overflow-hidden">
                <div className="px-4 sm:px-5 py-3.5 border-b border-[#D9E1EC] dark:border-[#243146] flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                      {activeRankingMeta.label}
                    </h3>
                    <p className="text-[11px] text-[#475569] dark:text-[#94A3B8]">
                      {activeRankingMeta.subtitle}
                    </p>
                  </div>
                  <span className="text-[11px] font-mono text-[#475569] dark:text-[#94A3B8]">
                    Utilisateurs réels uniquement
                  </span>
                </div>

                {activeRankingRows.length === 0 ? (
                  <div className="p-8 text-center space-y-2">
                    <Users className="w-8 h-8 mx-auto text-[#94A3B8]" />
                    <div className="text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                      Aucun apprenant réel classé dans cette catégorie pour l’instant
                    </div>
                    <p className="text-xs text-[#475569] dark:text-[#94A3B8] max-w-md mx-auto">
                      AEHS n’affiche jamais de faux utilisateurs. Activez « Progression Publique » dans votre profil pour apparaître dès votre prochaine synchronisation.
                    </p>
                  </div>
                ) : (
                  <div className="divide-y divide-[#EFF3F8] dark:divide-[#1E293B]">
                    {activeRankingRows.map((entry, idx) => {
                      const safePhoto = sanitizePhotoUrl(entry.photoUrl);
                      const isSelf =
                        Boolean(life.username) &&
                        Boolean(entry.username) &&
                        entry.username.toLowerCase() === life.username?.toLowerCase();
                      return (
                        <div
                          key={entry.id}
                          className={`px-4 sm:px-5 py-3 flex items-center justify-between gap-3 ${
                            isSelf ? 'bg-[#EBF3FA]/60 dark:bg-[#162B44]/60' : ''
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <span
                              className={`w-7 h-7 rounded-lg font-mono text-xs font-bold flex items-center justify-center shrink-0 tabular-nums ${
                                idx === 0
                                  ? 'bg-amber-400 text-[#0B111B]'
                                  : idx === 1
                                  ? 'bg-slate-300 text-[#0B111B]'
                                  : idx === 2
                                  ? 'bg-amber-700 text-white'
                                  : 'bg-[#EFF3F8] dark:bg-[#182235] text-[#475569] dark:text-[#94A3B8]'
                              }`}
                            >
                              {idx + 1}
                            </span>
                            {safePhoto ? (
                              <img
                                src={safePhoto}
                                alt={entry.displayName}
                                referrerPolicy="no-referrer"
                                className="w-9 h-9 rounded-full object-cover shrink-0 border border-[#D9E1EC] dark:border-[#243146]"
                              />
                            ) : (
                              <span className="w-9 h-9 rounded-full bg-[#0F4C81]/15 dark:bg-[#38BDF8]/20 text-[#0F4C81] dark:text-[#38BDF8] font-bold text-xs flex items-center justify-center shrink-0">
                                {entry.displayName.slice(0, 1).toUpperCase()}
                              </span>
                            )}
                            <div className="min-w-0">
                              <div className="text-xs sm:text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9] truncate">
                                {entry.displayName} {isSelf ? '(Vous)' : ''}
                              </div>
                              <div className="text-[11px] text-[#64748B] dark:text-[#94A3B8] truncate">
                                {entry.username ? `@${entry.username} · ` : ''}
                                {entry.stageTitle}
                                {entry.registrationAgeYears != null
                                  ? ` · ${entry.registrationAgeYears} ans à l’inscription`
                                  : ''}
                              </div>
                              {rankingKey === 'masteryApplied' && (
                                <div className="flex flex-wrap gap-2 mt-1 text-[10px] font-mono text-[#475569] dark:text-[#94A3B8]">
                                  <span>Maîtrise {entry.masteryScore}%</span>
                                  <span>Mémorise {entry.memoryScore}%</span>
                                  <span>Applique {entry.applyScore}%</span>
                                  <span>Perfectionne {entry.perfectScore}%</span>
                                </div>
                              )}
                            </div>
                          </div>
                          <div className="text-right shrink-0">
                            <div className="text-xs sm:text-sm font-mono font-bold text-[#0F4C81] dark:text-[#38BDF8] tabular-nums">
                              {entry.metricLabel}
                            </div>
                            <div className="text-[10px] font-mono text-[#64748B] dark:text-[#94A3B8] tabular-nums">
                              {entry.xpTotal.toLocaleString('fr-FR')} XP total
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* COMPETITIONS & XP LOSS RULES TAB */}
          {activeTab === 'competitions' && (
            <div className="space-y-6">
              {/* Active Competitions */}
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                    Concours &amp; Compétitions en cours ({data?.competitions.length || 0})
                  </h3>
                  {onOpenChallenges && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenChallenges();
                      }}
                      className="px-3 py-1.5 rounded-lg bg-[#0F4C81] hover:bg-[#0B3B66] dark:bg-[#38BDF8] dark:text-[#0B111B] text-white text-xs font-semibold cursor-pointer"
                    >
                      Participer dans Défis
                    </button>
                  )}
                </div>

                {(data?.competitions || []).map((comp) => (
                  <div
                    key={comp.id}
                    className="rounded-2xl bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] p-4 sm:p-5 space-y-3"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="text-xs font-bold text-[#0F4C81] dark:text-[#38BDF8]">
                          {comp.category} · {comp.periodLabel}
                        </div>
                        <h4 className="text-sm sm:text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                          {comp.title}
                        </h4>
                        <p className="text-xs text-[#475569] dark:text-[#94A3B8] mt-0.5">
                          {comp.specialty} · Palier min {comp.minStageOrder} · Maîtrise min {comp.minMasteryPct}%
                        </p>
                      </div>
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#EFF3F8] dark:bg-[#182235] text-[11px] font-mono font-semibold text-[#0F172A] dark:text-[#F1F5F9] tabular-nums">
                        <Timer className="w-3.5 h-3.5 text-[#B45309] dark:text-amber-400" />
                        {formatRemaining(comp.deadlinePolicy.remainingMs, comp.deadlinePolicy.expired)}
                      </span>
                    </div>

                    {/* Capacity bar */}
                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-[11px] font-mono text-[#475569] dark:text-[#94A3B8] tabular-nums">
                        <span>
                          Inscrits : {comp.registeredCount} / {comp.maxCapacity} ({comp.deadlinePolicy.fillPct}%)
                        </span>
                        <span>Quorum minimal : {comp.deadlinePolicy.minQuorum} · Cagnotte {comp.xpTotalPool.toLocaleString('fr-FR')} XP</span>
                      </div>
                      <div className="h-2 rounded-full bg-[#EFF3F8] dark:bg-[#182235] overflow-hidden">
                        <div
                          className="h-full bg-[#0F4C81] dark:bg-[#38BDF8] rounded-full transition-all"
                          style={{ width: `${Math.min(100, comp.deadlinePolicy.fillPct)}%` }}
                        />
                      </div>
                    </div>

                    {/* Explicit Non-100% Deadline Policy */}
                    <div className="p-3.5 rounded-xl bg-[#F8FAFC] dark:bg-[#0D1522] border border-[#E2E6EC] dark:border-[#1F2A3C] space-y-1.5 text-xs">
                      <div className="font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                        Règle si le délai expire sans atteindre 100 % :
                      </div>
                      <p className="text-[#334155] dark:text-[#CBD5E1]">
                        <strong>Pourquoi :</strong> {comp.deadlinePolicy.whyStarts}
                      </p>
                      <p className="text-[#334155] dark:text-[#CBD5E1]">
                        <strong>Ce qui se passe ensuite :</strong> {comp.deadlinePolicy.whatHappensNext}
                      </p>
                    </div>
                  </div>
                ))}
              </div>

              {/* XP Loss Rules */}
              <div className="rounded-2xl bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] p-4 sm:p-5 space-y-3">
                <div className="space-y-1">
                  <h3 className="text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9] flex items-center gap-2">
                    <ShieldAlert className="w-4 h-4 text-rose-600 dark:text-rose-400" />
                    <span>Règles transparentes de perte d’XP (tous les comptes)</span>
                  </h3>
                  <p className="text-xs text-[#475569] dark:text-[#94A3B8]">
                    L’XP ne descend jamais sous 0, aucun diplôme acquis n’est retiré, et une pause justifiée active suspend la déduction d’inactivité.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {penaltyRules.map((r) => (
                    <div
                      key={r.code}
                      className="p-3 rounded-xl bg-[#F8FAFC] dark:bg-[#0D1522] border border-[#E2E6EC] dark:border-[#1F2A3C] space-y-1 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                          {r.label}
                        </span>
                        <span className="font-mono font-bold text-rose-700 dark:text-rose-400 shrink-0">
                          −{r.amountXp} XP
                        </span>
                      </div>
                      <p className="text-[11px] text-[#475569] dark:text-[#94A3B8]">{r.trigger}</p>
                      <p className="text-[11px] text-emerald-700 dark:text-emerald-400">
                        Éviter : {r.howToAvoid}
                      </p>
                    </div>
                  ))}
                </div>

                {/* Personal XP deduction history */}
                <div className="pt-3 border-t border-[#E2E6EC] dark:border-[#1F2A3C] space-y-2">
                  <div className="text-xs font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                    Votre historique de déductions d’XP ({userPenaltyLog.length})
                  </div>
                  {userPenaltyLog.length === 0 ? (
                    <div className="text-xs text-emerald-700 dark:text-emerald-400">
                      Aucune déduction enregistrée sur votre compte. Continuez votre régularité !
                    </div>
                  ) : (
                    <div className="space-y-1.5 max-h-40 overflow-y-auto">
                      {userPenaltyLog.slice(0, 12).map((ev) => (
                        <div
                          key={ev.id}
                          className="p-2.5 rounded-lg bg-rose-50/70 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900 flex items-center justify-between gap-2 text-[11px]"
                        >
                          <div className="min-w-0">
                            <div className="font-bold text-[#0F172A] dark:text-[#F1F5F9] truncate">
                              {ev.label}
                            </div>
                            <div className="text-[#475569] dark:text-[#94A3B8] truncate">
                              {ev.detail}
                            </div>
                          </div>
                          <span className="font-mono font-bold text-rose-700 dark:text-rose-400 shrink-0">
                            −{ev.amountXp} XP
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
