import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Award,
  Brain,
  ChevronDown,
  ChevronUp,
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
  mode?: 'page' | 'modal';
  isOpen?: boolean;
  onClose?: () => void;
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

const FEED_FILTERS: Array<{ id: 'all' | SocialFeedItem['kind']; label: string }> = [
  { id: 'all', label: 'Tout' },
  { id: 'record_unseen', label: 'Records inédits' },
  { id: 'performance', label: 'Performances' },
  { id: 'ranking_spotlight', label: 'Classements' },
  { id: 'competition', label: 'Concours' },
  { id: 'xp_rule', label: 'Règles XP' },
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
    subtitle: 'Score global combinant XP, temps d’étude, QI, invitations et maîtrise',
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

const FEED_ACCENT_TEXT: Record<SocialFeedItem['kind'], string> = {
  record_unseen: 'text-[#B45309] dark:text-[#F59E0B]',
  performance: 'text-[#047857] dark:text-[#10B981]',
  competition: 'text-[#0F4C81] dark:text-[#38BDF8]',
  ranking_spotlight: 'text-indigo-700 dark:text-indigo-300',
  xp_rule: 'text-rose-700 dark:text-rose-400',
};

export const SocialMediaHub: React.FC<SocialMediaHubProps> = ({
  mode = 'modal',
  isOpen = true,
  onClose,
  life,
  currentStageTitle,
  onOpenChallenges,
}) => {
  const [activeTab, setActiveTab] = useState<'feed' | 'rankings' | 'competitions'>('feed');
  const [period, setPeriod] = useState<SocialPeriodId>('week');
  const [feedFilter, setFeedFilter] = useState<'all' | SocialFeedItem['kind']>('all');
  const [rankingKey, setRankingKey] = useState<SocialRankingKey>('general');
  const [expandedCompPolicies, setExpandedCompPolicies] = useState<Record<string, boolean>>({});
  const [data, setData] = useState<SocialOverviewResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const visible = mode === 'page' || isOpen;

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
    if (!visible) return;
    void loadOverview(period);
  }, [visible, period]);

  const activeRankingMeta = useMemo(
    () => RANKING_OPTIONS.find((o) => o.key === rankingKey) || RANKING_OPTIONS[0],
    [rankingKey]
  );

  const activeRankingRows = data?.rankings?.[rankingKey] || [];
  const penaltyRules = data?.xpPenaltyRules?.length ? data.xpPenaltyRules : XP_PENALTY_RULES;
  const userPenaltyLog = Array.isArray(life.xpPenaltyLog) ? life.xpPenaltyLog : [];

  const filteredFeed = useMemo(() => {
    const items = data?.feed || [];
    if (feedFilter === 'all') return items;
    return items.filter((item) => item.kind === feedFilter);
  }, [data?.feed, feedFilter]);

  const selfRankIndex = useMemo(() => {
    if (!life.username) return -1;
    const uname = life.username.toLowerCase();
    return activeRankingRows.findIndex((r) => r.username && r.username.toLowerCase() === uname);
  }, [activeRankingRows, life.username]);

  const topThreeRows = activeRankingRows.slice(0, 3);

  if (!visible) return null;

  const content = (
    <div
      className={
        mode === 'page'
          ? 'w-full space-y-5'
          : 'bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] rounded-2xl w-full max-w-5xl max-h-[92vh] overflow-hidden flex flex-col shadow-2xl'
      }
    >
      {/* Header Banner */}
      <div
        className={
          mode === 'page'
            ? 'rounded-2xl bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] p-5 sm:p-6 space-y-4 shadow-xs'
            : 'px-4 sm:px-6 py-4 border-b border-[#D9E1EC] dark:border-[#243146] space-y-3 bg-white dark:bg-[#111927]'
        }
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-11 h-11 rounded-xl bg-[#0F4C81] dark:bg-[#38BDF8] text-white dark:text-[#0B111B] flex items-center justify-center shrink-0">
              <Globe className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="text-[11px] font-mono uppercase tracking-wider text-[#0F4C81] dark:text-[#38BDF8]">
                Chronique officielle AEHS · Lecture seule vérifiée
              </div>
              <h1 className="font-display text-lg sm:text-xl font-bold text-[#0F172A] dark:text-[#F1F5F9] truncate">
                Social Media AEHS
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void loadOverview(period)}
              disabled={loading}
              className="h-9 px-3 rounded-lg bg-[#F7F8FA] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146] text-[#0F4C81] dark:text-[#38BDF8] hover:border-[#0F4C81]/40 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              aria-label="Actualiser le flux Social Media"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Actualiser</span>
            </button>
            {mode === 'modal' && onClose && (
              <button
                type="button"
                onClick={onClose}
                className="w-9 h-9 rounded-lg text-[#475467] hover:text-[#0F172A] dark:text-[#94A3B8] dark:hover:text-[#F1F5F9] hover:bg-[#EFF3F8] dark:hover:bg-[#182235] flex items-center justify-center cursor-pointer"
                aria-label="Fermer Social Media"
              >
                <X className="w-5 h-5" />
              </button>
            )}
          </div>
        </div>

        {/* Unboxed institutional metadata bar */}
        <div className="pt-3 border-t border-[#E2E6EC] dark:border-[#1F2A3C] flex flex-wrap items-center justify-between gap-2 text-xs text-[#475467] dark:text-[#94A3B8]">
          <span className="inline-flex items-center gap-1.5">
            <Info className="w-3.5 h-3.5 text-[#0F4C81] dark:text-[#38BDF8] shrink-0" />
            <span>
              Seul le système AEHS publie ici à partir des performances réelles, records et concours.
            </span>
          </span>
          <span className="font-mono text-[11px] font-semibold text-[#0F172A] dark:text-[#F1F5F9] tabular-nums">
            {data
              ? `${data.totalOptedInUsers} inscrit${data.totalOptedInUsers > 1 ? 's' : ''} classé${data.totalOptedInUsers > 1 ? 's' : ''}`
              : 'Synchronisation…'}{' '}
            · Votre solde : {Math.max(0, Math.round(life.xpPoints || 0)).toLocaleString('fr-FR')} XP
          </span>
        </div>

        {/* Sub-Navigation + Period Switcher */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex items-center gap-5 border-b border-transparent overflow-x-auto text-xs font-semibold">
            <button
              type="button"
              onClick={() => setActiveTab('feed')}
              className={`py-2 border-b-2 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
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
              className={`py-2 border-b-2 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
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
              className={`py-2 border-b-2 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                activeTab === 'competitions'
                  ? 'border-[#0F4C81] dark:border-[#38BDF8] text-[#0F4C81] dark:text-[#38BDF8]'
                  : 'border-transparent text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]'
              }`}
            >
              <ShieldAlert className="w-4 h-4" />
              <span>Concours &amp; Règles XP</span>
            </button>
          </div>

          <div
            className="flex items-center gap-1 bg-[#F7F8FA] dark:bg-[#182235] p-1 rounded-lg border border-[#E2E6EC] dark:border-[#1F2A3C]"
            role="group"
            aria-label="Fenêtre temporelle"
          >
            {PERIOD_OPTIONS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setPeriod(p.id)}
                className={`px-2.5 py-1 rounded-md text-[11px] font-semibold cursor-pointer transition-colors ${
                  period === p.id
                    ? 'bg-[#0F4C81] text-white dark:bg-[#38BDF8] dark:text-[#0B111B]'
                    : 'text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <div
        className={
          mode === 'page'
            ? 'space-y-5'
            : 'flex-1 overflow-y-auto p-4 sm:p-6 space-y-5 bg-[#F8FAFC] dark:bg-[#0B111B]'
        }
      >
        {errorMsg && (
          <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200">
            {errorMsg}
          </div>
        )}

        {/* FEED TAB */}
        {activeTab === 'feed' && (
          <div className="space-y-4">
            {/* Interactive Feed Category Filter */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                {FEED_FILTERS.map((f) => {
                  const active = feedFilter === f.id;
                  return (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setFeedFilter(f.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#0F4C81] border-[#0F4C81] text-white dark:bg-[#38BDF8] dark:border-[#38BDF8] dark:text-[#0B111B]'
                          : 'bg-white dark:bg-[#111927] border-[#D9E1EC] dark:border-[#243146] text-[#475467] dark:text-[#94A3B8] hover:border-[#0F4C81]/50'
                      }`}
                    >
                      {f.label}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => setActiveTab('rankings')}
                className="text-xs font-semibold text-[#0F4C81] dark:text-[#38BDF8] inline-flex items-center gap-1 hover:underline cursor-pointer"
              >
                <span>Explorer les 8 classements</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {loading && !data ? (
              <div className="p-10 rounded-2xl bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] text-center text-xs text-[#475569] dark:text-[#94A3B8]">
                Chargement des publications officielles…
              </div>
            ) : filteredFeed.length === 0 ? (
              <div className="p-8 rounded-2xl bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] text-center space-y-2">
                <div className="text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                  Aucune publication dans cette catégorie pour le moment
                </div>
                <p className="text-xs text-[#475467] dark:text-[#94A3B8] max-w-md mx-auto">
                  Dès que des apprenants réels progressent et activent leur visibilité dans leur profil, leurs records s’affichent automatiquement ici.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
                {filteredFeed.map((item) => (
                  <article
                    key={item.id}
                    className="rounded-2xl bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] hover:border-[#0F4C81]/35 dark:hover:border-[#38BDF8]/35 transition-colors p-4 sm:p-5 flex flex-col justify-between gap-3 shadow-xs"
                  >
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                        <span
                          className={`font-mono font-bold uppercase tracking-wider inline-flex items-center gap-1 ${FEED_ACCENT_TEXT[item.kind]}`}
                        >
                          {item.kind === 'record_unseen' && <Sparkles className="w-3 h-3" />}
                          {item.badge}
                        </span>
                        <span className="font-mono text-[#64748B] dark:text-[#94A3B8]">
                          Système AEHS · {formatRelative(item.createdAtIso)}
                        </span>
                      </div>

                      <h2 className="text-sm sm:text-[15px] font-bold text-[#0F172A] dark:text-[#F1F5F9] leading-snug">
                        {item.title}
                      </h2>

                      <p className="text-xs text-[#334155] dark:text-[#CBD5E1] leading-relaxed">
                        {item.body}
                      </p>
                    </div>

                    <div className="pt-2.5 border-t border-[#EFF3F8] dark:border-[#1E293B] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#475569] dark:text-[#94A3B8]">
                      <span className="truncate">
                        {item.actorName ? (
                          <>
                            <strong className="text-[#0F172A] dark:text-[#F1F5F9]">
                              {item.actorName}
                            </strong>
                            {item.actorUsername ? ` (@${item.actorUsername})` : ''}
                            {item.actorStageTitle ? ` · ${item.actorStageTitle}` : ''}
                          </>
                        ) : (
                          item.metaLine || 'Publication officielle AEHS'
                        )}
                      </span>

                      <button
                        type="button"
                        onClick={() =>
                          setActiveTab(item.kind === 'competition' ? 'competitions' : 'rankings')
                        }
                        className="font-semibold text-[#0F4C81] dark:text-[#38BDF8] hover:underline inline-flex items-center gap-1 cursor-pointer shrink-0"
                      >
                        <span>{item.kind === 'competition' ? 'Voir concours' : 'Voir classement'}</span>
                        <ArrowUpRight className="w-3 h-3" />
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        )}

        {/* RANKINGS TAB */}
        {activeTab === 'rankings' && (
          <div className="space-y-4">
            {/* Personal Rank Summary Strip */}
            <div className="rounded-xl bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="text-[#475467] dark:text-[#94A3B8]">
                Votre position personnelle ({activeRankingMeta.label}) :{' '}
                <strong className="text-[#0F172A] dark:text-[#F1F5F9]">
                  {selfRankIndex >= 0 ? `#${selfRankIndex + 1}` : 'Non classé publiquement'}
                </strong>
              </div>
              <div className="font-mono text-[#0F4C81] dark:text-[#38BDF8] font-bold tabular-nums">
                {Math.max(0, Math.round(life.xpPoints || 0)).toLocaleString('fr-FR')} XP · {currentStageTitle}
              </div>
            </div>

            {/* 8 Ranking Category Buttons */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
              {RANKING_OPTIONS.map((opt) => {
                const Icon = opt.icon;
                const active = rankingKey === opt.key;
                return (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => setRankingKey(opt.key)}
                    className={`p-3 rounded-xl border text-left transition-colors cursor-pointer flex items-center gap-2.5 ${
                      active
                        ? 'bg-[#0F4C81] text-white border-[#0F4C81] dark:bg-[#38BDF8] dark:text-[#0B111B] dark:border-[#38BDF8]'
                        : 'bg-white dark:bg-[#111927] text-[#0F172A] dark:text-[#F1F5F9] border-[#D9E1EC] dark:border-[#243146] hover:border-[#0F4C81]/50'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="text-xs font-bold leading-tight line-clamp-2">{opt.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Clean 2D Top-3 Summary Cards */}
            {topThreeRows.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {topThreeRows.map((top, idx) => {
                  const safePhoto = sanitizePhotoUrl(top.photoUrl);
                  return (
                    <div
                      key={top.id}
                      className="rounded-xl bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] p-4 flex items-center gap-3 shadow-xs"
                    >
                      <span
                        className={`w-8 h-8 rounded-lg font-mono text-xs font-bold flex items-center justify-center shrink-0 tabular-nums ${
                          idx === 0
                            ? 'bg-amber-400 text-[#0B111B]'
                            : idx === 1
                            ? 'bg-slate-300 text-[#0B111B]'
                            : 'bg-amber-700 text-white'
                        }`}
                      >
                        #{idx + 1}
                      </span>
                      {safePhoto ? (
                        <img
                          src={safePhoto}
                          alt={top.displayName}
                          referrerPolicy="no-referrer"
                          className="w-10 h-10 rounded-full object-cover shrink-0 border border-[#D9E1EC] dark:border-[#243146]"
                        />
                      ) : (
                        <span className="w-10 h-10 rounded-full bg-[#0F4C81]/15 dark:bg-[#38BDF8]/20 text-[#0F4C81] dark:text-[#38BDF8] font-bold text-sm flex items-center justify-center shrink-0">
                          {top.displayName.slice(0, 1).toUpperCase()}
                        </span>
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-bold text-[#0F172A] dark:text-[#F1F5F9] truncate">
                          {top.displayName}
                        </div>
                        <div className="text-[11px] text-[#64748B] dark:text-[#94A3B8] truncate">
                          {top.stageTitle}
                        </div>
                        <div className="text-xs font-mono font-bold text-[#0F4C81] dark:text-[#38BDF8] tabular-nums mt-0.5">
                          {top.metricLabel}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Full Leaderboard Table */}
            <div className="rounded-2xl bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] overflow-hidden">
              <div className="px-4 sm:px-5 py-3.5 border-b border-[#D9E1EC] dark:border-[#243146] flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                    {activeRankingMeta.label}
                  </h2>
                  <p className="text-[11px] text-[#475569] dark:text-[#94A3B8]">
                    {activeRankingMeta.subtitle}
                  </p>
                </div>
                <span className="text-[11px] font-mono text-[#475569] dark:text-[#94A3B8]">
                  Apprenants réels uniquement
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
                          isSelf ? 'bg-[#EBF3FA]/65 dark:bg-[#162B44]/65' : ''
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
                                : 'bg-[#EFF3F8] dark:bg-[#182235] text-[#475467] dark:text-[#94A3B8]'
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
                              <div className="flex flex-wrap gap-3 mt-1 text-[10px] font-mono text-[#475569] dark:text-[#94A3B8]">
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
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                  Concours &amp; Compétitions en cours ({data?.competitions.length || 0})
                </h2>
                {onOpenChallenges && (
                  <button
                    type="button"
                    onClick={() => {
                      if (mode === 'modal' && onClose) onClose();
                      onOpenChallenges();
                    }}
                    className="px-3.5 py-2 rounded-lg bg-[#0F4C81] hover:bg-[#0B3B66] dark:bg-[#38BDF8] dark:text-[#0B111B] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <span>Participer dans Défis</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {(data?.competitions || []).map((comp) => {
                const policyExpanded = Boolean(expandedCompPolicies[comp.id]);
                return (
                  <div
                    key={comp.id}
                    className="rounded-2xl bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] p-4 sm:p-5 space-y-3"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="text-xs font-mono font-bold text-[#0F4C81] dark:text-[#38BDF8]">
                          {comp.category} · {comp.periodLabel}
                        </div>
                        <h3 className="text-sm sm:text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                          {comp.title}
                        </h3>
                        <p className="text-xs text-[#475569] dark:text-[#94A3B8] mt-0.5">
                          {comp.specialty} · Palier min {comp.minStageOrder} · Maîtrise min{' '}
                          {comp.minMasteryPct}%
                        </p>
                      </div>
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#EFF3F8] dark:bg-[#182235] text-[11px] font-mono font-semibold text-[#0F172A] dark:text-[#F1F5F9] tabular-nums">
                        <Timer className="w-3.5 h-3.5 text-[#B45309] dark:text-amber-400" />
                        {formatRemaining(comp.deadlinePolicy.remainingMs, comp.deadlinePolicy.expired)}
                      </span>
                    </div>

                    {/* Capacity bar */}
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-[#475569] dark:text-[#94A3B8] tabular-nums">
                        <span>
                          Inscrits : {comp.registeredCount} / {comp.maxCapacity} ({comp.deadlinePolicy.fillPct}%)
                        </span>
                        <span>
                          Quorum minimal : {comp.deadlinePolicy.minQuorum} · Cagnotte{' '}
                          {comp.xpTotalPool.toLocaleString('fr-FR')} XP
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-[#EFF3F8] dark:bg-[#182235] overflow-hidden">
                        <div
                          className="h-full bg-[#0F4C81] dark:bg-[#38BDF8] rounded-full transition-all"
                          style={{ width: `${Math.min(100, comp.deadlinePolicy.fillPct)}%` }}
                        />
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedCompPolicies((prev) => ({
                            ...prev,
                            [comp.id]: !prev[comp.id],
                          }))
                        }
                        className="text-xs font-semibold text-[#0F4C81] dark:text-[#38BDF8] inline-flex items-center gap-1 hover:underline cursor-pointer"
                      >
                        {policyExpanded ? (
                          <ChevronUp className="w-3.5 h-3.5" />
                        ) : (
                          <ChevronDown className="w-3.5 h-3.5" />
                        )}
                        <span>Règle si le délai expire sans 100 %</span>
                      </button>

                      {onOpenChallenges && (
                        <button
                          type="button"
                          onClick={() => {
                            if (mode === 'modal' && onClose) onClose();
                            onOpenChallenges();
                          }}
                          className="px-3 py-1.5 rounded-lg border border-[#D9E1EC] dark:border-[#243146] bg-[#F7F8FA] dark:bg-[#182235] hover:border-[#0F4C81] text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] cursor-pointer"
                        >
                          S’inscrire dans Défis
                        </button>
                      )}
                    </div>

                    {policyExpanded && (
                      <div className="p-3.5 rounded-xl bg-[#F8FAFC] dark:bg-[#0D1522] border border-[#E2E6EC] dark:border-[#1F2A3C] space-y-1.5 text-xs">
                        <p className="text-[#334155] dark:text-[#CBD5E1]">
                          <strong>Pourquoi :</strong> {comp.deadlinePolicy.whyStarts}
                        </p>
                        <p className="text-[#334155] dark:text-[#CBD5E1]">
                          <strong>Ce qui se passe ensuite :</strong> {comp.deadlinePolicy.whatHappensNext}
                        </p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* XP Loss Rules */}
            <div className="rounded-2xl bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] p-4 sm:p-5 space-y-3">
              <div className="space-y-1">
                <h2 className="text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9] flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 text-rose-600 dark:text-rose-400" />
                  <span>Règles transparentes de perte d’XP (tous les comptes)</span>
                </h2>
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
                      <span className="font-bold text-[#0F172A] dark:text-[#F1F5F9]">{r.label}</span>
                      <span className="font-mono font-bold text-rose-700 dark:text-rose-400 shrink-0">
                        −{r.amountXp} XP
                      </span>
                    </div>
                    <p className="text-[11px] text-[#475469] dark:text-[#94A3B8]">{r.trigger}</p>
                    <p className="text-[11px] text-emerald-700 dark:text-emerald-400">
                      Éviter : {r.howToAvoid}
                    </p>
                  </div>
                ))}
              </div>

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
                          <div className="text-[#475469] dark:text-[#94A3B8] truncate">{ev.detail}</div>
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
  );

  if (mode === 'page') {
    return content;
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-2 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Social Media AEHS"
      onClick={onClose}
    >
      <div onClick={(e) => e.stopPropagation()} className="w-full max-w-5xl flex justify-center">
        {content}
      </div>
    </div>
  );
};
