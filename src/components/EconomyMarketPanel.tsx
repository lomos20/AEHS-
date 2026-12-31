import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  BadgeCheck,
  CheckCircle2,
  Coins,
  Crown,
  Globe,
  Lock,
  RefreshCw,
  ShieldCheck,
  SlidersHorizontal,
  TrendingDown,
  TrendingUp,
  Wallet,
  XCircle,
} from 'lucide-react';
import {
  AEHS_CAPITAL_MODEL,
  AEHS_COUNTRY_COMPLIANCE_RULES,
  AEHS_MONETIZATION_PLANS,
  computeForecastProjection,
  getCountryComplianceRule,
  type ForecastParams,
  type MarketSnapshot,
  type ServerEntitlements,
  type WithdrawalCheckResult,
} from '../config/aehsEconomy';

interface EconomyMarketPanelProps {
  entitlements: ServerEntitlements;
  isMinorProtected: boolean;
  onRequestIdToken?: () => Promise<string | null>;
}

type TimeframeId = '7J' | '30J' | '90J';
type ScenarioId = 'prudent' | 'base' | 'croissance';

const SCENARIO_LABELS: Record<ScenarioId, { title: string; subtitle: string }> = {
  prudent: { title: 'Prudent', subtitle: '4 abonnés/mois' },
  base: { title: 'Base', subtitle: '15 abonnés/mois' },
  croissance: { title: 'Croissance', subtitle: '45 abonnés/mois' },
};

function fmtUsd(value: number, digits: number = 2): string {
  return `${value.toFixed(digits).replace('.', ',')} $`;
}

export const EconomyMarketPanel: React.FC<EconomyMarketPanelProps> = ({
  entitlements,
  isMinorProtected,
  onRequestIdToken,
}) => {
  const [market, setMarket] = useState<MarketSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [timeframe, setTimeframe] = useState<TimeframeId>('30J');
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const [scenario, setScenario] = useState<ScenarioId>('base');
  const [forecastParams, setForecastParams] = useState<ForecastParams>({
    monthlyNewSubscribers: 15,
    avgSubscriptionUsd: 3.0,
    reserveSharePct: 25,
    monthlyEligibleCoinGrowth: 220,
    monthlyPayoutsUsd: 4.0,
    monthlyBudgetTargetUsd: 5,
  });

  // Withdrawal simulator / live server eligibility check
  const [simAccountAgeDays, setSimAccountAgeDays] = useState(0);
  const [simEligibleAc, setSimEligibleAc] = useState(0);
  const [simFrozenDays, setSimFrozenDays] = useState(0);
  const [simPastSub, setSimPastSub] = useState(false);
  const [simBlueBadge, setSimBlueBadge] = useState(false);
  const [simTier, setSimTier] = useState<'gratuit' | 'premium'>('gratuit');
  const [simWithdrawalsUsed, setSimWithdrawalsUsed] = useState(0);
  const [countryCode, setCountryCode] = useState('CD');
  const [checkResult, setCheckResult] = useState<WithdrawalCheckResult | null>(null);
  const [checking, setChecking] = useState(false);
  const activeCountryRule = useMemo(() => getCountryComplianceRule(countryCode), [countryCode]);

  const isInternalEconomyViewer = Boolean(
    entitlements.isSuperAdmin || entitlements.canAccessAdminDashboard
  );
  const canEncashUnlimited = Boolean(entitlements.coinRestrictionsBypassed);
  const [internalOpen, setInternalOpen] = useState(false);

  const [encashAsset, setEncashAsset] = useState<'xp' | 'coins'>('xp');
  const [encashAmount, setEncashAmount] = useState<string>('100');
  const [encashDestination, setEncashDestination] = useState<string>('Compte principal AEHS');
  const [encashNote, setEncashNote] = useState<string>('');
  const [encashLoading, setEncashLoading] = useState(false);
  const [encashError, setEncashError] = useState('');
  const [encashNotice, setEncashNotice] = useState('');
  const [encashHistory, setEncashHistory] = useState<
    Array<{
      id: string;
      label: string;
      amountAc: number;
      xpConverted?: number;
      createdAtIso: string;
      note?: string;
    }>
  >([]);
  const [totalEncashedXp, setTotalEncashedXp] = useState(0);
  const [totalEncashedCoins, setTotalEncashedCoins] = useState(0);

  const loadEncashHistory = async () => {
    if (!canEncashUnlimited || !onRequestIdToken) return;
    try {
      const token = await onRequestIdToken();
      if (!token) return;
      const resp = await fetch('/api/economy/encash/history', {
        headers: { Authorization: `Bearer ${token}` },
        cache: 'no-store',
      });
      if (!resp.ok) return;
      const data = await resp.json();
      if (data?.success && Array.isArray(data.entries)) {
        setEncashHistory(data.entries);
        setTotalEncashedXp(Number(data.totalEncashedXp) || 0);
        setTotalEncashedCoins(Number(data.totalEncashedCoins) || 0);
      }
    } catch {}
  };

  useEffect(() => {
    if (canEncashUnlimited) {
      void loadEncashHistory();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [canEncashUnlimited]);

  const handleUnlimitedEncash = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEncashUnlimited || !onRequestIdToken) return;
    const numericAmount = Number(encashAmount);
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setEncashError('Saisissez un montant valide supérieur à 0.');
      return;
    }
    setEncashLoading(true);
    setEncashError('');
    setEncashNotice('');
    try {
      const token = await onRequestIdToken();
      if (!token) {
        setEncashError('Session authentifiée requise pour encaisser.');
        return;
      }
      const resp = await fetch('/api/economy/encash', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          asset: encashAsset,
          amount: numericAmount,
          destination: encashDestination.trim() || 'Compte principal AEHS',
          note: encashNote.trim(),
        }),
      });
      const data = await resp.json();
      if (!resp.ok || !data?.success) {
        setEncashError(data?.error || 'Impossible d’enregistrer cet encaissement.');
        return;
      }
      setEncashHistory(Array.isArray(data.entries) ? data.entries : []);
      setTotalEncashedXp(Number(data.totalEncashedXp) || 0);
      setTotalEncashedCoins(Number(data.totalEncashedCoins) || 0);
      setEncashNote('');
      setEncashNotice(
        `Encaissement sans plafond confirmé : ${numericAmount} ${encashAsset === 'coins' ? 'AC' : 'XP'} enregistrés.`
      );
    } catch {
      setEncashError('Erreur réseau lors de l’encaissement.');
    } finally {
      setEncashLoading(false);
    }
  };

  const loadMarket = async () => {
    setLoading(true);
    setError('');
    try {
      const resp = await fetch('/api/economy/market', { cache: 'no-store' });
      if (!resp.ok) throw new Error('HTTP_' + resp.status);
      const data = (await resp.json()) as MarketSnapshot & { success?: boolean };
      if (!data.history || !Array.isArray(data.history)) {
        throw new Error('INVALID_MARKET_PAYLOAD');
      }
      setMarket(data);
      if (data.scenarios?.base) {
        setForecastParams(data.scenarios.base);
      }
    } catch {
      setError('Impossible de charger les données de marché AEHS Coins pour le moment.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!isInternalEconomyViewer || !internalOpen) return;
    void loadMarket();
  }, [isInternalEconomyViewer, internalOpen]);

  const visibleHistory = useMemo(() => {
    if (!market) return [];
    const count = timeframe === '7J' ? 7 : timeframe === '30J' ? 30 : 90;
    return market.history.slice(-count);
  }, [market, timeframe]);

  const forecastPoints = useMemo(() => {
    if (!market) return [];
    return computeForecastProjection(
      market.reserveUsd,
      Math.max(market.circulatingEligibleCoinsAc, 400),
      forecastParams,
      6
    );
  }, [market, forecastParams]);

  const runWithdrawalCheck = async () => {
    setChecking(true);
    try {
      const token = onRequestIdToken ? await onRequestIdToken() : null;
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (token) headers.Authorization = `Bearer ${token}`;
      const resp = await fetch('/api/economy/withdrawal/check', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          requestedUsd: 1,
          accountAgeDays: simAccountAgeDays,
          verifiedEligibleCoinsAc: simEligibleAc,
          frozenDaysCompleted: simFrozenDays,
          hasEverSubscribed: simPastSub,
          blueBadgeActive: simBlueBadge,
          subscriptionTier: simTier,
          withdrawalsThisMonth: simWithdrawalsUsed,
          antiFraudAuditPassed: true,
          kycVerified: simBlueBadge,
          isMinor: isMinorProtected,
          parentalConsentOk: !isMinorProtected,
          countryCode,
        }),
      });
      if (!resp.ok) throw new Error('CHECK_FAILED');
      const data = (await resp.json()) as WithdrawalCheckResult;
      setCheckResult(data);
    } catch {
      setCheckResult(null);
    } finally {
      setChecking(false);
    }
  };

  const applyScenario = (id: ScenarioId) => {
    setScenario(id);
    if (market?.scenarios?.[id]) {
      setForecastParams(market.scenarios[id]);
    }
  };

  // SVG Chart Geometry (Historical AC/USD)
  const chartW = 720;
  const chartH = 220;
  const padL = 56;
  const padR = 16;
  const padT = 18;
  const padB = 34;
  const innerW = chartW - padL - padR;
  const innerH = chartH - padT - padB;

  const chartStats = useMemo(() => {
    if (visibleHistory.length === 0) {
      return { minRate: 0, maxRate: 0.02, linePath: '', areaPath: '', pts: [] as Array<{ x: number; y: number }> };
    }
    const rates = visibleHistory.map((p) => p.rateUsd);
    const minRaw = Math.min(...rates);
    const maxRaw = Math.max(...rates);
    const span = Math.max(0.0005, maxRaw - minRaw);
    const minRate = Math.max(0, minRaw - span * 0.18);
    const maxRate = maxRaw + span * 0.18;
    const range = Math.max(0.0005, maxRate - minRate);

    const pts = visibleHistory.map((p, idx) => {
      const x =
        padL +
        (visibleHistory.length === 1 ? innerW / 2 : (idx / (visibleHistory.length - 1)) * innerW);
      const y = padT + (1 - (p.rateUsd - minRate) / range) * innerH;
      return { x, y };
    });

    const linePath = pts
      .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
      .join(' ');
    const baseY = padT + innerH;
    const areaPath =
      pts.length > 0
        ? `${linePath} L ${pts[pts.length - 1].x.toFixed(1)} ${baseY.toFixed(1)} L ${pts[0].x.toFixed(1)} ${baseY.toFixed(1)} Z`
        : '';

    return { minRate, maxRate, linePath, areaPath, pts };
  }, [visibleHistory, innerW, innerH]);

  const activePoint =
    hoverIdx !== null && visibleHistory[hoverIdx]
      ? visibleHistory[hoverIdx]
      : visibleHistory[visibleHistory.length - 1] || null;
  const activePtCoords =
    hoverIdx !== null && chartStats.pts[hoverIdx]
      ? chartStats.pts[hoverIdx]
      : chartStats.pts[chartStats.pts.length - 1] || null;

  // Forecast mini SVG geometry
  const fcW = 540;
  const fcH = 140;
  const fcPadL = 52;
  const fcPadR = 16;
  const fcPadT = 16;
  const fcPadB = 26;
  const fcInnerW = fcW - fcPadL - fcPadR;
  const fcInnerH = fcH - fcPadT - fcPadB;

  const fcChart = useMemo(() => {
    if (forecastPoints.length === 0) return { path: '', minR: 0, maxR: 0.02, pts: [] as Array<{ x: number; y: number }> };
    const vals = forecastPoints.map((p) => p.rateUsd);
    const minRaw = Math.min(...vals);
    const maxRaw = Math.max(...vals);
    const span = Math.max(0.0005, maxRaw - minRaw);
    const minR = Math.max(0, minRaw - span * 0.2);
    const maxR = maxRaw + span * 0.2;
    const range = Math.max(0.0005, maxR - minR);
    const pts = forecastPoints.map((p, idx) => ({
      x: fcPadL + (forecastPoints.length === 1 ? fcInnerW / 2 : (idx / (forecastPoints.length - 1)) * fcInnerW),
      y: fcPadT + (1 - (p.rateUsd - minR) / range) * fcInnerH,
    }));
    const path = pts.map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`).join(' ');
    return { path, minR, maxR, pts };
  }, [forecastPoints, fcInnerW, fcInnerH]);

  const maxFlow = useMemo(() => {
    if (visibleHistory.length === 0) return 1;
    return Math.max(1, ...visibleHistory.map((p) => Math.max(p.inflowsUsd, p.outflowsUsd)));
  }, [visibleHistory]);

  const unlimitedEncashCard = canEncashUnlimited ? (
    <div className="rounded-xl bg-[#EBF3FA] dark:bg-[#132238] border border-[#0F4C81]/30 dark:border-[#38BDF8]/30 p-4 space-y-3 text-xs">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex items-start gap-2.5 min-w-0">
          <span className="w-8 h-8 rounded-lg bg-[#0F4C81] dark:bg-[#38BDF8] text-white dark:text-[#0B111B] flex items-center justify-center shrink-0">
            <Wallet className="w-4 h-4" />
          </span>
          <div className="space-y-0.5">
            <div className="font-bold text-[#0F172A] dark:text-[#F1F5F9]">
              Encaissement sans plafond XP / Coins (Compte autorisé)
            </div>
            <p className="text-[#475569] dark:text-[#94A3B8] leading-snug">
              Toutes les règles d’apprentissage, paliers, examens, jurys et déductions d’XP sont identiques à tous les utilisateurs. Seule votre capacité d’encaissement XP / Coins ne comporte aucune limite de montant ni de fréquence.
            </p>
          </div>
        </div>
        <div className="text-right font-mono tabular-nums shrink-0">
          <div className="font-bold text-[#0F4C81] dark:text-[#38BDF8]">
            {totalEncashedXp.toLocaleString('fr-FR')} XP · {totalEncashedCoins.toLocaleString('fr-FR')} AC
          </div>
          <div className="text-[10px] text-[#475569] dark:text-[#94A3B8]">Total encaissé</div>
        </div>
      </div>

      <form onSubmit={handleUnlimitedEncash} className="grid grid-cols-1 sm:grid-cols-4 gap-2 items-end">
        <label className="space-y-1">
          <span className="text-[11px] font-semibold text-[#475569] dark:text-[#94A3B8] block">Actif</span>
          <select
            value={encashAsset}
            onChange={(e) => setEncashAsset(e.target.value === 'coins' ? 'coins' : 'xp')}
            className="w-full px-2.5 py-2 rounded-lg bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] text-[#0F172A] dark:text-[#F1F5F9]"
          >
            <option value="xp">XP (sans plafond)</option>
            <option value="coins">AEHS Coins (sans plafond)</option>
          </select>
        </label>
        <label className="space-y-1">
          <span className="text-[11px] font-semibold text-[#475569] dark:text-[#94A3B8] block">Montant</span>
          <input
            type="number"
            min="1"
            step="any"
            value={encashAmount}
            onChange={(e) => setEncashAmount(e.target.value)}
            className="w-full px-2.5 py-2 rounded-lg bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] font-mono text-[#0F172A] dark:text-[#F1F5F9]"
            placeholder="Montant libre"
          />
        </label>
        <label className="space-y-1">
          <span className="text-[11px] font-semibold text-[#475569] dark:text-[#94A3B8] block">Destination / Réf.</span>
          <input
            type="text"
            value={encashDestination}
            onChange={(e) => setEncashDestination(e.target.value)}
            className="w-full px-2.5 py-2 rounded-lg bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] text-[#0F172A] dark:text-[#F1F5F9]"
            placeholder="Ex. Mobile Money / Banque"
          />
        </label>
        <button
          type="submit"
          disabled={encashLoading}
          className="px-4 py-2 rounded-lg bg-[#0F4C81] hover:bg-[#0B3B66] dark:bg-[#38BDF8] dark:text-[#0B111B] disabled:opacity-50 text-white font-bold cursor-pointer h-[38px]"
        >
          {encashLoading ? 'Validation...' : 'Encaisser maintenant'}
        </button>
      </form>

      {encashError && (
        <div className="p-2.5 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 text-[11px]">
          {encashError}
        </div>
      )}
      {encashNotice && (
        <div className="p-2.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 text-[11px] font-semibold">
          {encashNotice}
        </div>
      )}

      {encashHistory.length > 0 && (
        <div className="space-y-1.5 pt-2 border-t border-[#D9E1EC] dark:border-[#243146]">
          <div className="text-[11px] font-bold text-[#0F172A] dark:text-[#F1F5F9]">
            Derniers encaissements enregistrés
          </div>
          <div className="space-y-1 max-h-32 overflow-y-auto">
            {encashHistory.slice(0, 6).map((item) => (
              <div
                key={item.id}
                className="px-2.5 py-1.5 rounded-lg bg-white/80 dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] flex items-center justify-between gap-2 text-[11px] tabular-nums"
              >
                <span className="truncate font-medium text-[#0F172A] dark:text-[#F1F5F9]">{item.label}</span>
                <span className="font-mono text-[#475569] dark:text-[#94A3B8] shrink-0">
                  {new Date(item.createdAtIso).toLocaleDateString('fr-FR')}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  ) : null;

  if (!isInternalEconomyViewer) {
    return (
      <div className="space-y-3">
        {unlimitedEncashCard}
        <div className="rounded-xl bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146] p-4 flex items-start gap-3 text-xs">
          <span className="w-8 h-8 rounded-lg bg-[#EBF3FA] dark:bg-[#162B44] text-[#0F4C81] dark:text-[#38BDF8] flex items-center justify-center shrink-0">
            <ShieldCheck className="w-4 h-4" />
          </span>
          <div className="space-y-1">
            <div className="font-bold text-[#0F172A] dark:text-[#F1F5F9]">
              Phase de préparation — aucune transaction financière grand public active
            </div>
            <p className="text-[#475569] dark:text-[#94A3B8] leading-relaxed">
              L’accès aux cours, exercices, simulateurs pratiques et examens reste <strong>100 % gratuit</strong>.
              Les AEHS Coins restent gelés à <strong>0 AC</strong> jusqu’à l’ouverture officielle et juridique du programme.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {unlimitedEncashCard}
      <div className="rounded-xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-300/70 dark:border-indigo-700/60 p-3.5 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-start gap-2.5 min-w-0">
          <Lock className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <div className="font-bold text-indigo-900 dark:text-indigo-200">
              Espace interne Fondateur / Admin (masqué aux élèves)
            </div>
            <p className="text-indigo-800/90 dark:text-indigo-300/90 leading-snug">
              Le capital de lancement, la réserve (Rm), les projections 6 mois et le simulateur de retrait ne sont jamais visibles par les apprenants.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setInternalOpen((v) => !v)}
          className="px-3 py-1.5 rounded-lg bg-indigo-700 hover:bg-indigo-800 text-white font-bold text-[11px] cursor-pointer shrink-0"
        >
          {internalOpen ? 'Masquer les outils internes' : 'Ouvrir trésorerie & simulation'}
        </button>
      </div>

      {!internalOpen ? null : (
      <div className="space-y-4">
      {/* Founder Server-Verified Banner (only if verified by server) */}
      {entitlements.isFounder && (
        <div className="rounded-xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-300 dark:border-indigo-700 p-3.5 flex flex-wrap items-start justify-between gap-2 text-xs">
          <div className="flex items-start gap-2.5 min-w-0">
            <Crown className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0 mt-0.5" />
            <div className="space-y-0.5">
              <div className="font-bold text-indigo-900 dark:text-indigo-200">
                Statut Fondateur vérifié côté serveur · Outils de simulation uniquement
              </div>
              <p className="text-indigo-800/90 dark:text-indigo-300/90 leading-relaxed">
                En phase pré-monétisation, les AEHS Coins restent strictement gelés à <strong>0 AC</strong> sans exception.
                Toutes les données financières ci-dessous sont réservées au pilotage interne.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Capital & Solvency Formula Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
        <div className="rounded-xl bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146] p-3">
          <div className="text-[11px] font-semibold text-[#475569] dark:text-[#94A3B8]">
            Capital de lancement
          </div>
          <div className="text-lg font-mono font-bold text-[#0F172A] dark:text-[#F1F5F9] tabular-nums mt-0.5">
            {fmtUsd(market?.launchCapitalUsd ?? AEHS_CAPITAL_MODEL.launchCapitalUsd)}
          </div>
          <div className="text-[10px] text-[#475569] dark:text-[#94A3B8]">
            {fmtUsd(market?.operationsCapitalUsd ?? AEHS_CAPITAL_MODEL.operationsCapitalUsd, 0)} projet ·{' '}
            {fmtUsd(market?.reserveUsd ?? AEHS_CAPITAL_MODEL.experimentalReserveUsd, 0)} réserve
          </div>
        </div>

        <div className="rounded-xl bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146] p-3">
          <div className="text-[11px] font-semibold text-[#475569] dark:text-[#94A3B8]">
            Réserve expérimentale (Rm)
          </div>
          <div className="text-lg font-mono font-bold text-emerald-700 dark:text-emerald-400 tabular-nums mt-0.5">
            {fmtUsd(market?.reserveUsd ?? AEHS_CAPITAL_MODEL.experimentalReserveUsd)}
          </div>
          <div className="text-[10px] text-[#475569] dark:text-[#94A3B8]">
            Séparée des fonds opérationnels
          </div>
        </div>

        <div className="rounded-xl bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146] p-3">
          <div className="text-[11px] font-semibold text-[#475569] dark:text-[#94A3B8]">
            Cagnotte mensuelle (Pm)
          </div>
          <div className="text-lg font-mono font-bold text-[#0F4C81] dark:text-[#38BDF8] tabular-nums mt-0.5">
            {fmtUsd(market?.monthlyPoolUsd ?? 4)} / mois
          </div>
          <div className="text-[10px] text-[#475569] dark:text-[#94A3B8] font-mono">
            min(Bm {fmtUsd(market?.monthlyBudgetTargetUsd ?? 5, 0)}, 20%×Rm)
          </div>
        </div>

        <div className="rounded-xl bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146] p-3">
          <div className="text-[11px] font-semibold text-[#475569] dark:text-[#94A3B8]">
            Taux dynamique AC / USD
          </div>
          <div className="text-lg font-mono font-bold text-amber-700 dark:text-amber-400 tabular-nums mt-0.5">
            {market ? `${market.spotRateUsd.toFixed(4)} $` : '—'}
          </div>
          <div className="text-[10px] text-[#475569] dark:text-[#94A3B8]">
            Flottant · jamais fixé à 1 $
          </div>
        </div>
      </div>

      {/* Trading-Style Dynamic AC/USD Chart */}
      <div className="rounded-xl bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="space-y-0.5">
            <div className="flex items-center gap-2 text-xs font-bold text-[#0F172A] dark:text-[#F1F5F9]">
              <Activity className="w-4 h-4 text-[#0F4C81] dark:text-[#38BDF8]" />
              <span>Marché indicatif AEHS Coins · Taux flottant AC / USD</span>
            </div>
            <div className="text-[11px] text-[#475569] dark:text-[#94A3B8]">
              Évolue selon les entrées réelles (abonnements), retraits (Pm) et offre éligible en circulation.
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {(['7J', '30J', '90J'] as TimeframeId[]).map((tf) => (
              <button
                key={tf}
                type="button"
                onClick={() => {
                  setTimeframe(tf);
                  setHoverIdx(null);
                }}
                className={`px-2.5 py-1 rounded-md text-[11px] font-bold cursor-pointer transition-colors ${
                  timeframe === tf
                    ? 'bg-[#0F4C81] dark:bg-[#38BDF8] text-white dark:text-[#0B111B]'
                    : 'bg-[#EFF3F8] dark:bg-[#182235] text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-white'
                }`}
              >
                {tf}
              </button>
            ))}
            <button
              type="button"
              onClick={() => void loadMarket()}
              title="Actualiser"
              className="p-1.5 rounded-md bg-[#EFF3F8] dark:bg-[#182235] text-[#475569] dark:text-[#94A3B8] hover:text-[#0F4C81] dark:hover:text-[#38BDF8] cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {/* Active Ticker Readout */}
        {activePoint && market && (
          <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[#EFF3F8] dark:bg-[#182235] text-[11px]">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono tabular-nums">
              <span className="font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                {activePoint.dateLabel}
              </span>
              <span className="text-amber-700 dark:text-amber-400 font-bold">
                1 AC = {activePoint.rateUsd.toFixed(4)} $
              </span>
              <span className="text-[#475569] dark:text-[#94A3B8]">
                Rm {fmtUsd(activePoint.reserveUsd)}
              </span>
              <span className="text-[#0F4C81] dark:text-[#38BDF8]">
                Pm {fmtUsd(activePoint.poolUsd)}
              </span>
              <span className="text-[#475569] dark:text-[#94A3B8]">
                Offre {activePoint.eligibleSupplyAc} AC
              </span>
            </div>
            <div
              className={`flex items-center gap-1 font-mono font-bold tabular-nums ${
                market.delta30dPct >= 0
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : 'text-rose-600 dark:text-rose-400'
              }`}
            >
              {market.delta30dPct >= 0 ? (
                <TrendingUp className="w-3.5 h-3.5" />
              ) : (
                <TrendingDown className="w-3.5 h-3.5" />
              )}
              <span>
                {market.delta30dPct >= 0 ? '+' : ''}
                {market.delta30dPct}% (30j)
              </span>
            </div>
          </div>
        )}

        {error && (
          <div className="text-xs text-rose-600 dark:text-rose-400 py-3">{error}</div>
        )}

        {!error && visibleHistory.length > 0 && (
          <div className="w-full overflow-x-auto">
            <svg
              viewBox={`0 0 ${chartW} ${chartH}`}
              className="w-full min-w-[300px] h-auto select-none"
              role="img"
              aria-label="Graphique de l'évolution du taux dynamique AEHS Coins en USD"
              onMouseLeave={() => setHoverIdx(null)}
            >
              <defs>
                <linearGradient id="aehsRateGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#0F4C81" stopOpacity="0.28" />
                  <stop offset="100%" stopColor="#0F4C81" stopOpacity="0.02" />
                </linearGradient>
              </defs>

              {/* Horizontal grid lines */}
              {[0, 0.25, 0.5, 0.75, 1].map((t) => {
                const y = padT + t * innerH;
                const val = chartStats.maxRate - t * (chartStats.maxRate - chartStats.minRate);
                return (
                  <g key={t}>
                    <line
                      x1={padL}
                      y1={y}
                      x2={chartW - padR}
                      y2={y}
                      stroke="currentColor"
                      className="text-[#D9E1EC] dark:text-[#243146]"
                      strokeDasharray={t === 1 ? undefined : '3 3'}
                      strokeWidth="0.8"
                    />
                    <text
                      x={padL - 6}
                      y={y + 3.5}
                      textAnchor="end"
                      className="fill-[#475569] dark:fill-[#94A3B8] text-[9px] font-mono"
                    >
                      {val.toFixed(4)}
                    </text>
                  </g>
                );
              })}

              {/* Inflow/Outflow mini bars along bottom */}
              {visibleHistory.map((p, idx) => {
                const pt = chartStats.pts[idx];
                if (!pt) return null;
                const barW = Math.max(2, Math.min(10, innerW / Math.max(10, visibleHistory.length) * 0.55));
                const inH = (p.inflowsUsd / maxFlow) * 26;
                const outH = (p.outflowsUsd / maxFlow) * 26;
                const baseY = padT + innerH;
                return (
                  <g key={p.isoDate}>
                    {inH > 0 && (
                      <rect
                        x={pt.x - barW / 2}
                        y={baseY - inH}
                        width={barW}
                        height={inH}
                        rx="1"
                        className="fill-emerald-500/45"
                      />
                    )}
                    {outH > 0 && (
                      <rect
                        x={pt.x - barW / 2}
                        y={baseY - outH}
                        width={barW}
                        height={outH}
                        rx="1"
                        className="fill-rose-500/50"
                      />
                    )}
                  </g>
                );
              })}

              {/* Area & Line */}
              <path d={chartStats.areaPath} fill="url(#aehsRateGrad)" />
              <path
                d={chartStats.linePath}
                fill="none"
                stroke="#0F4C81"
                strokeWidth="2.2"
                strokeLinejoin="round"
                strokeLinecap="round"
              />

              {/* Crosshair */}
              {activePtCoords && (
                <g>
                  <line
                    x1={activePtCoords.x}
                    y1={padT}
                    x2={activePtCoords.x}
                    y2={padT + innerH}
                    stroke="#0F4C81"
                    strokeDasharray="3 3"
                    strokeWidth="1"
                    opacity="0.7"
                  />
                  <circle
                    cx={activePtCoords.x}
                    cy={activePtCoords.y}
                    r="4.5"
                    className="fill-[#0F4C81] stroke-white dark:stroke-[#111927]"
                    strokeWidth="2"
                  />
                </g>
              )}

              {/* X-axis dates */}
              {visibleHistory.map((p, idx) => {
                const step = Math.max(1, Math.floor(visibleHistory.length / 5));
                if (idx !== 0 && idx !== visibleHistory.length - 1 && idx % step !== 0) return null;
                const pt = chartStats.pts[idx];
                if (!pt) return null;
                return (
                  <text
                    key={`lbl-${p.isoDate}`}
                    x={pt.x}
                    y={chartH - 10}
                    textAnchor="middle"
                    className="fill-[#475569] dark:fill-[#94A3B8] text-[9px] font-mono"
                  >
                    {p.dateLabel}
                  </text>
                );
              })}

              {/* Interactive hit columns */}
              {visibleHistory.map((p, idx) => {
                const pt = chartStats.pts[idx];
                if (!pt) return null;
                const colW = innerW / Math.max(1, visibleHistory.length);
                return (
                  <rect
                    key={`hit-${p.isoDate}`}
                    x={pt.x - colW / 2}
                    y={padT}
                    width={colW}
                    height={innerH}
                    fill="transparent"
                    onMouseEnter={() => setHoverIdx(idx)}
                    onClick={() => setHoverIdx(idx)}
                    style={{ cursor: 'crosshair' }}
                  />
                );
              })}
            </svg>
            <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] text-[#475569] dark:text-[#94A3B8] mt-1">
              <div className="flex items-center gap-3">
                <span className="flex items-center gap-1">
                  <span className="w-2.5 h-2 rounded-xs bg-emerald-500/50 inline-block" /> Entrées réserve
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-2.5 h-2 rounded-xs bg-rose-500/50 inline-block" /> Retraits Pm
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-3 h-0.5 bg-[#0F4C81] dark:bg-[#38BDF8] inline-block" /> Cours AC / USD
                </span>
              </div>
              <span>Données de simulation pré-lancement</span>
            </div>
          </div>
        )}
      </div>

      {/* Deterministic Forecast Simulator */}
      <div className="rounded-xl bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146] p-4 space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <div className="flex items-center gap-1.5 text-xs font-bold text-[#0F172A] dark:text-[#F1F5F9]">
              <SlidersHorizontal className="w-4 h-4 text-amber-600 dark:text-amber-400" />
              <span>Prévision mathématique à 6 mois (simulation indicative)</span>
            </div>
            <p className="text-[11px] text-[#475569] dark:text-[#94A3B8] mt-0.5">
              Aucune promesse de valeur : testez comment la réserve (Rm), les abonnements et la masse d’AC font monter ou baisser le taux.
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            {(['prudent', 'base', 'croissance'] as ScenarioId[]).map((id) => (
              <button
                key={id}
                type="button"
                onClick={() => applyScenario(id)}
                className={`px-2.5 py-1 rounded-md text-[11px] font-bold cursor-pointer border ${
                  scenario === id
                    ? 'bg-[#0F172A] dark:bg-[#F1F5F9] text-white dark:text-[#0B111B] border-transparent'
                    : 'bg-white dark:bg-[#111927] text-[#475569] dark:text-[#94A3B8] border-[#D9E1EC] dark:border-[#243146]'
                }`}
                title={SCENARIO_LABELS[id].subtitle}
              >
                {SCENARIO_LABELS[id].title}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
          <div className="lg:col-span-7 bg-white dark:bg-[#111927] rounded-lg border border-[#D9E1EC] dark:border-[#243146] p-3">
            <svg viewBox={`0 0 ${fcW} ${fcH}`} className="w-full h-auto" role="img" aria-label="Projection 6 mois du taux AC/USD">
              {[0, 0.5, 1].map((t) => {
                const y = fcPadT + t * fcInnerH;
                const val = fcChart.maxR - t * (fcChart.maxR - fcChart.minR);
                return (
                  <g key={t}>
                    <line
                      x1={fcPadL}
                      y1={y}
                      x2={fcW - fcPadR}
                      y2={y}
                      stroke="currentColor"
                      className="text-[#D9E1EC] dark:text-[#243146]"
                      strokeDasharray="3 3"
                    />
                    <text
                      x={fcPadL - 6}
                      y={y + 3.5}
                      textAnchor="end"
                      className="fill-[#475569] dark:fill-[#94A3B8] text-[9px] font-mono"
                    >
                      {val.toFixed(4)}
                    </text>
                  </g>
                );
              })}
              <path
                d={fcChart.path}
                fill="none"
                stroke="#d97706"
                strokeWidth="2.2"
                strokeDasharray="5 3"
              />
              {forecastPoints.map((p, idx) => {
                const pt = fcChart.pts[idx];
                if (!pt) return null;
                return (
                  <g key={p.monthLabel}>
                    <circle cx={pt.x} cy={pt.y} r="3.5" fill="#d97706" />
                    <text
                      x={pt.x}
                      y={fcH - 8}
                      textAnchor="middle"
                      className="fill-[#475569] dark:fill-[#94A3B8] text-[9px] font-mono"
                    >
                      {p.monthLabel}
                    </text>
                    <text
                      x={pt.x}
                      y={Math.max(10, pt.y - 7)}
                      textAnchor="middle"
                      className="fill-[#0F172A] dark:fill-[#F1F5F9] text-[8.5px] font-mono font-bold"
                    >
                      {p.rateUsd.toFixed(4)}
                    </text>
                  </g>
                );
              })}
            </svg>
            {forecastPoints.length > 0 && (
              <div className="mt-2 pt-2 border-t border-[#D9E1EC] dark:border-[#243146] flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono tabular-nums">
                <span className="text-[#475569] dark:text-[#94A3B8]">
                  À M+6 : Rm = <strong className="text-emerald-700 dark:text-emerald-400">{fmtUsd(forecastPoints[forecastPoints.length - 1].reserveUsd)}</strong>
                </span>
                <span className="text-[#475569] dark:text-[#94A3B8]">
                  Pm = <strong className="text-[#0F4C81] dark:text-[#38BDF8]">{fmtUsd(forecastPoints[forecastPoints.length - 1].poolUsd)}</strong>
                </span>
                <span className="text-[#475569] dark:text-[#94A3B8]">
                  Offre = <strong className="text-[#0F172A] dark:text-[#F1F5F9]">{forecastPoints[forecastPoints.length - 1].eligibleSupplyAc} AC</strong>
                </span>
              </div>
            )}
          </div>

          <div className="lg:col-span-5 space-y-2.5 text-[11px]">
            <label className="block space-y-1">
              <div className="flex justify-between font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                <span>Abonnés payants / mois</span>
                <span className="font-mono tabular-nums">{forecastParams.monthlyNewSubscribers}</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={forecastParams.monthlyNewSubscribers}
                onChange={(e) =>
                  setForecastParams((p) => ({ ...p, monthlyNewSubscribers: Number(e.target.value) }))
                }
                className="w-full accent-[#0F4C81] dark:accent-[#38BDF8]"
              />
            </label>

            <label className="block space-y-1">
              <div className="flex justify-between font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                <span>Part versée à la réserve Rm</span>
                <span className="font-mono tabular-nums">{forecastParams.reserveSharePct}%</span>
              </div>
              <input
                type="range"
                min={5}
                max={50}
                value={forecastParams.reserveSharePct}
                onChange={(e) =>
                  setForecastParams((p) => ({ ...p, reserveSharePct: Number(e.target.value) }))
                }
                className="w-full accent-emerald-600"
              />
            </label>

            <label className="block space-y-1">
              <div className="flex justify-between font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                <span>Croissance mensuelle d’AC éligibles</span>
                <span className="font-mono tabular-nums">+{forecastParams.monthlyEligibleCoinGrowth} AC</span>
              </div>
              <input
                type="range"
                min={20}
                max={1000}
                step={20}
                value={forecastParams.monthlyEligibleCoinGrowth}
                onChange={(e) =>
                  setForecastParams((p) => ({ ...p, monthlyEligibleCoinGrowth: Number(e.target.value) }))
                }
                className="w-full accent-amber-600"
              />
            </label>

            <label className="block space-y-1">
              <div className="flex justify-between font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                <span>Retraits mensuels estimés</span>
                <span className="font-mono tabular-nums">{fmtUsd(forecastParams.monthlyPayoutsUsd)}</span>
              </div>
              <input
                type="range"
                min={0}
                max={30}
                step={0.5}
                value={forecastParams.monthlyPayoutsUsd}
                onChange={(e) =>
                  setForecastParams((p) => ({ ...p, monthlyPayoutsUsd: Number(e.target.value) }))
                }
                className="w-full accent-rose-600"
              />
            </label>
          </div>
        </div>
      </div>

      {/* Monetization & Blue Badge Plans */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-bold text-[#0F172A] dark:text-[#F1F5F9]">
            <BadgeCheck className="w-4 h-4 text-[#0F4C81] dark:text-[#38BDF8]" />
            <span>Offres & Vérification Badge Bleu (aperçu avant ouverture des paiements)</span>
          </div>
          <span className="text-[10px] font-semibold text-[#475569] dark:text-[#94A3B8]">
            Aucun paiement réel n’est prélevé actuellement
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {AEHS_MONETIZATION_PLANS.map((plan) => (
            <div
              key={plan.id}
              className={`rounded-xl border p-4 space-y-2.5 flex flex-col justify-between ${
                plan.id === 'badge_bleu'
                  ? 'bg-[#EBF3FA] dark:bg-[#162B44] border-[#0F4C81]/50 dark:border-[#38BDF8]/50'
                  : 'bg-[#EFF3F8] dark:bg-[#182235] border-[#D9E1EC] dark:border-[#243146]'
              }`}
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9] flex items-center gap-1.5">
                    {plan.id === 'badge_bleu' && <BadgeCheck className="w-4 h-4 text-[#0F4C81] dark:text-[#38BDF8]" />}
                    {plan.id === 'premium' && <Crown className="w-4 h-4 text-amber-500" />}
                    {plan.id === 'gratuit' && <Coins className="w-4 h-4 text-emerald-600" />}
                    {plan.name}
                  </span>
                  <span className="text-[11px] font-mono font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                    {plan.withdrawalWindowsPerMonth} retrait/mois max
                  </span>
                </div>
                <div className="text-xs font-mono font-bold text-[#0F4C81] dark:text-[#38BDF8]">
                  {plan.billingLabel}
                </div>
                <p className="text-[11px] text-[#475569] dark:text-[#94A3B8] leading-relaxed">
                  {plan.summary}
                </p>
                <ul className="space-y-1 pt-1">
                  {plan.features.map((f) => (
                    <li
                      key={f}
                      className="text-[11px] text-[#0F172A] dark:text-[#F1F5F9] flex items-start gap-1.5"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="pt-2 border-t border-[#D9E1EC] dark:border-[#243146] text-[10px] text-[#475569] dark:text-[#94A3B8] leading-relaxed">
                {plan.caveat}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Interactive Withdrawal Eligibility Checker (Server-side evaluation) */}
      <div className="rounded-xl bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146] p-4 space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <div className="flex items-center gap-1.5 text-xs font-bold text-[#0F172A] dark:text-[#F1F5F9]">
              <Wallet className="w-4 h-4 text-emerald-600" />
              <span>Contrôle d’éligibilité au retrait (vérifié par le serveur)</span>
            </div>
            <p className="text-[11px] text-[#475569] dark:text-[#94A3B8] mt-0.5">
              Min/max initial : <strong>{fmtUsd(AEHS_CAPITAL_MODEL.minWithdrawalUsd)}</strong> · Gel {AEHS_CAPITAL_MODEL.coinFreezeDays} j · Ancienneté {AEHS_CAPITAL_MODEL.minAccountAgeDays} j · Frais Mobile Money estimés ≈{' '}
              <strong>{fmtUsd(AEHS_CAPITAL_MODEL.estimatedMobileMoneyFeeUsd)}</strong>.
            </p>
          </div>
          <button
            type="button"
            disabled={checking}
            onClick={() => void runWithdrawalCheck()}
            className="px-3.5 py-2 rounded-lg bg-[#0F4C81] hover:bg-[#0B3B66] dark:bg-[#38BDF8] dark:hover:bg-[#0EA5E9] disabled:opacity-60 text-white dark:text-[#0B111B] text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>{checking ? 'Vérification…' : 'Vérifier côté serveur'}</span>
          </button>
        </div>

        <div className="rounded-lg bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-[11px]">
          <div className="space-y-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2 font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
              <Globe className="w-3.5 h-3.5 text-[#0F4C81] dark:text-[#38BDF8] shrink-0" />
              <span>Conformité par pays : {activeCountryRule.name}</span>
              <span
                className={`px-2 py-0.5 rounded-md font-mono text-[10px] font-bold ${
                  activeCountryRule.p2pTransfersAllowed
                    ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                    : 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300'
                }`}
              >
                {activeCountryRule.p2pTransfersAllowed ? 'P2P autorisé' : 'P2P désactivé'}
              </span>
            </div>
            <div className="text-[#475569] dark:text-[#94A3B8] leading-snug">
              {activeCountryRule.p2pLegalNote} Majorité numérique : <strong>{activeCountryRule.minorConsentAge} ans</strong> ·{' '}
              {activeCountryRule.dataProtectionLaw} · Conservation journaux sécurité max :{' '}
              <strong>{activeCountryRule.maxRetentionDaysForSecurityLogs} j</strong>.
            </div>
            <div className="text-[10px] text-[#475569] dark:text-[#94A3B8]">
              Mineurs : {activeCountryRule.parentalRule}
            </div>
          </div>
          <label className="shrink-0 space-y-1">
            <span className="text-[10px] font-semibold text-[#475569] dark:text-[#94A3B8] block">
              Juridiction
            </span>
            <select
              value={countryCode}
              onChange={(e) => setCountryCode(e.target.value)}
              aria-label="Choisir le pays de conformité"
              className="px-2.5 py-1.5 rounded-md bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146] text-[#0F172A] dark:text-[#F1F5F9] text-[11px] font-semibold"
            >
              {AEHS_COUNTRY_COMPLIANCE_RULES.map((rule) => (
                <option key={rule.code} value={rule.code}>
                  {rule.code} — {rule.name}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 text-[11px]">
          <label className="space-y-1">
            <span className="text-[#475569] dark:text-[#94A3B8] block">Ancienneté (j)</span>
            <input
              type="number"
              min={0}
              max={999}
              value={simAccountAgeDays}
              onChange={(e) => setSimAccountAgeDays(Math.max(0, Number(e.target.value) || 0))}
              className="w-full px-2 py-1.5 rounded-md bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] font-mono text-[#0F172A] dark:text-[#F1F5F9]"
            />
          </label>
          <label className="space-y-1">
            <span className="text-[#475569] dark:text-[#94A3B8] block">AC éligibles</span>
            <input
              type="number"
              min={0}
              max={10000}
              value={simEligibleAc}
              onChange={(e) => setSimEligibleAc(Math.max(0, Number(e.target.value) || 0))}
              className="w-full px-2 py-1.5 rounded-md bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] font-mono text-[#0F172A] dark:text-[#F1F5F9]"
            />
          </label>
          <label className="space-y-1">
            <span className="text-[#475569] dark:text-[#94A3B8] block">Gel écoulé (j)</span>
            <input
              type="number"
              min={0}
              max={365}
              value={simFrozenDays}
              onChange={(e) => setSimFrozenDays(Math.max(0, Number(e.target.value) || 0))}
              className="w-full px-2 py-1.5 rounded-md bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] font-mono text-[#0F172A] dark:text-[#F1F5F9]"
            />
          </label>
          <label className="space-y-1">
            <span className="text-[#475569] dark:text-[#94A3B8] block">Offre testée</span>
            <select
              value={simTier}
              onChange={(e) => setSimTier(e.target.value === 'premium' ? 'premium' : 'gratuit')}
              className="w-full px-2 py-1.5 rounded-md bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] text-[#0F172A] dark:text-[#F1F5F9]"
            >
              <option value="gratuit">Gratuit (1/mois)</option>
              <option value="premium">Premium (3/mois)</option>
            </select>
          </label>
          <label className="flex items-center gap-1.5 pt-4 cursor-pointer">
            <input
              type="checkbox"
              checked={simPastSub}
              onChange={(e) => setSimPastSub(e.target.checked)}
              className="accent-[#0F4C81] dark:accent-[#38BDF8]"
            />
            <span className="text-[#0F172A] dark:text-[#F1F5F9]">Déjà abonné (≥1×)</span>
          </label>
          <label className="flex items-center gap-1.5 pt-4 cursor-pointer">
            <input
              type="checkbox"
              checked={simBlueBadge}
              onChange={(e) => setSimBlueBadge(e.target.checked)}
              className="accent-[#0F4C81] dark:accent-[#38BDF8]"
            />
            <span className="text-[#0F172A] dark:text-[#F1F5F9]">Badge Bleu actif</span>
          </label>
        </div>

        <label className="inline-flex items-center gap-2 text-[11px] text-[#475569] dark:text-[#94A3B8]">
          <span>Retraits déjà utilisés ce mois-ci :</span>
          <input
            type="number"
            min={0}
            max={5}
            value={simWithdrawalsUsed}
            onChange={(e) => setSimWithdrawalsUsed(Math.max(0, Number(e.target.value) || 0))}
            className="w-14 px-2 py-0.5 rounded-md bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] font-mono text-[#0F172A] dark:text-[#F1F5F9]"
          />
        </label>

        {checkResult && (
          <div className="space-y-2.5 pt-2 border-t border-[#D9E1EC] dark:border-[#243146]">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span
                className={`font-bold flex items-center gap-1.5 ${
                  checkResult.eligible
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : 'text-amber-700 dark:text-amber-400'
                }`}
              >
                {checkResult.eligible ? (
                  <CheckCircle2 className="w-4 h-4" />
                ) : (
                  <Lock className="w-4 h-4" />
                )}
                {checkResult.eligible
                  ? 'Toutes les conditions simulées sont remplies'
                  : `Retrait bloqué (${checkResult.reasons.length} condition${checkResult.reasons.length > 1 ? 's' : ''} non remplie${checkResult.reasons.length > 1 ? 's' : ''})`}
              </span>
              <span className="font-mono text-[11px] text-[#475569] dark:text-[#94A3B8]">
                Net estimé après frais Mobile Money :{' '}
                <strong className="text-[#0F172A] dark:text-[#F1F5F9]">
                  {fmtUsd(checkResult.estimatedNetUsd)}
                </strong>{' '}
                / {fmtUsd(checkResult.estimatedGrossUsd)}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[11px]">
              {checkResult.checks.map((c) => (
                <div
                  key={c.id}
                  className={`px-2.5 py-1.5 rounded-lg border flex items-start gap-1.5 ${
                    c.ok
                      ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800/60 text-emerald-900 dark:text-emerald-200'
                      : 'bg-white dark:bg-[#111927] border-[#D9E1EC] dark:border-[#243146] text-[#475569] dark:text-[#94A3B8]'
                  }`}
                >
                  {c.ok ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                  ) : (
                    <XCircle className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                  )}
                  <div className="min-w-0">
                    <div className="font-semibold text-[#0F172A] dark:text-[#F1F5F9]">{c.label}</div>
                    <div className="text-[10px] leading-snug">{c.detail}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Transparency Warnings (Mobile Money Fees, Solvency Cap, Non-Guaranteed Value) */}
      <div className="rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-300/80 dark:border-amber-800 p-3.5 space-y-1.5 text-[11px] text-amber-950 dark:text-amber-200">
        <div className="font-bold flex items-center gap-1.5">
          <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
          <span>Transparence financière & avertissements importants</span>
        </div>
        <ul className="space-y-1 list-disc pl-5 leading-relaxed">
          {(market?.warnings || [
            'Pm = min(Bm, 20 % × Rm) protège la réserve : avec 20 $ de réserve, la cagnotte est automatiquement plafonnée à 4,00 $/mois. Les plafonds individuels (30 AC/mois, 1 $ de retrait) ne garantissent pas une capacité de paiement collective.',
            'La condition historique past_subscription pour compte gratuit est en revue juridique afin de ne jamais imposer d’achat déguisé.',
            'Plafond mensuel global strictement concilié à 30 AC/mois (pédagogique + parrainage inclus, sans double comptage).',
            'Les frais Mobile Money (0,25 USD estimés) sont une hypothèse non vérifiée en attente de contrats opérateurs officiels.',
            'Aucune valeur monétaire ni aucun gain financier n’est garanti en mode pre_monetization_frozen.',
          ]).map((w) => (
            <li key={w}>{w}</li>
          ))}
        </ul>
      </div>
      </div>
      )}
    </div>
  );
};
