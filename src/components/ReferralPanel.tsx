import React, { useCallback, useEffect, useState } from 'react';
import {
  Check,
  Copy,
  Gift,
  Lock,
  Share2,
  ShieldCheck,
  UserPlus,
  Users,
} from 'lucide-react';
import { useI18n } from '../contexts/I18nContext';
import { getAppBaseUrl, shareReferralOnWhatsApp } from '../utils/whatsappShare';

interface ReferralInviteeItem {
  id?: string;
  alias?: string;
  status: 'actif' | 'en_attente';
  createdAt?: string;
}

interface ReferralSummary {
  referralCode: string;
  coinsBalanceAc: number;
  rewardStatusLabel: string;
  invitees: ReferralInviteeItem[];
  stats: {
    totalInvited: number;
    activeCount: number;
    pendingCount: number;
  };
}

export interface ReferralPanelProps {
  learnerName: string;
  localUid?: string;
  isMinorProtected?: boolean;
  onRequestIdToken?: () => Promise<string | null>;
}

export const ReferralPanel: React.FC<ReferralPanelProps> = ({
  learnerName,
  localUid,
  isMinorProtected = false,
  onRequestIdToken,
}) => {
  const { t } = useI18n();
  const [summary, setSummary] = useState<ReferralSummary | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [statusMsg, setStatusMsg] = useState('');
  const [copied, setCopied] = useState(false);
  const [codeInput, setCodeInput] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadSummary = useCallback(async () => {
    if (isMinorProtected) return;
    setLoading(true);
    setErrorMsg('');
    try {
      const headers: Record<string, string> = {};
      if (onRequestIdToken) {
        const token = await onRequestIdToken().catch(() => null);
        if (token) headers.Authorization = `Bearer ${token}`;
      }
      const query = localUid ? `?localUid=${encodeURIComponent(localUid)}` : '';
      const res = await fetch(`/api/referrals/me${query}`, { headers });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const data = await res.json();
      setSummary({
        referralCode: String(data.referralCode || 'AEHS-INVITE'),
        coinsBalanceAc: Number(data.coinsBalanceAc ?? 0),
        rewardStatusLabel: String(
          data.rewardStatusLabel || 'Activées au lancement officiel'
        ),
        invitees: Array.isArray(data.invitees) ? data.invitees : [],
        stats: {
          totalInvited: Number(data.stats?.totalInvited ?? 0),
          activeCount: Number(data.stats?.activeCount ?? 0),
          pendingCount: Number(data.stats?.pendingCount ?? 0),
        },
      });
    } catch {
      const fallbackCode = `AEHS-${(localUid || learnerName || 'MEMBRE')
        .replace(/[^a-zA-Z0-9]/g, '')
        .slice(0, 6)
        .toUpperCase()}`;
      setSummary({
        referralCode: fallbackCode,
        coinsBalanceAc: 0,
        rewardStatusLabel: 'Activées au lancement officiel',
        invitees: [],
        stats: { totalInvited: 0, activeCount: 0, pendingCount: 0 },
      });
    } finally {
      setLoading(false);
    }
  }, [isMinorProtected, learnerName, localUid, onRequestIdToken]);

  useEffect(() => {
    void loadSummary();
  }, [loadSummary]);

  const referralCode = summary?.referralCode || '';
  const shareLink = referralCode
    ? `${getAppBaseUrl()}/?ref=${encodeURIComponent(referralCode)}`
    : getAppBaseUrl();

  const handleCopy = async () => {
    if (!referralCode) return;
    try {
      await navigator.clipboard.writeText(shareLink);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setStatusMsg(`Lien : ${shareLink}`);
    }
  };

  const handleRegisterCode = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = codeInput.trim().toUpperCase();
    if (!cleaned || isMinorProtected) return;
    setSubmitting(true);
    setErrorMsg('');
    setStatusMsg('');
    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };
      if (onRequestIdToken) {
        const token = await onRequestIdToken().catch(() => null);
        if (token) headers.Authorization = `Bearer ${token}`;
      }
      const res = await fetch('/api/referrals/register-invitee', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          referralCode: cleaned,
          inviteeUid: localUid,
          alias: learnerName.slice(0, 40),
          isMinorProtected: false,
          isActiveLearner: true,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMsg(String(data.error || 'Code de parrainage refusé.'));
        return;
      }
      setStatusMsg(
        `${t.referralInviteSuccess} (Solde crédité : 0 AC — ${
          data.rewardStatusLabel || 'Activées au lancement officiel'
        })`
      );
      setCodeInput('');
      void loadSummary();
    } catch {
      setErrorMsg('Impossible de joindre le serveur de parrainage.');
    } finally {
      setSubmitting(false);
    }
  };

  if (isMinorProtected) {
    return (
      <section
        aria-labelledby="referral-minor-heading"
        className="rounded-3xl border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 p-5 flex items-start gap-3"
      >
        <Lock className="h-5 w-5 text-amber-700 dark:text-amber-300 shrink-0 mt-0.5" aria-hidden="true" />
        <div>
          <h3 id="referral-minor-heading" className="text-sm font-bold text-amber-900 dark:text-amber-100">
            {t.referralSectionTitle}
          </h3>
          <p className="mt-1 text-xs text-amber-800 dark:text-amber-200">
            {t.referralMinorNotice}
          </p>
        </div>
      </section>
    );
  }

  return (
    <section
      aria-labelledby="referral-section-heading"
      className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3
            id="referral-section-heading"
            className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2"
          >
            <Gift className="h-5 w-5 text-sky-700 dark:text-sky-400" aria-hidden="true" />
            <span>{t.referralSectionTitle}</span>
          </h3>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
            {t.referralFrozenNotice}
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 px-3 py-1 text-[11px] font-bold text-emerald-800 dark:text-emerald-200">
          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
          <span>0 AC · {summary?.rewardStatusLabel || 'Activées au lancement officiel'}</span>
        </span>
      </div>

      {/* Shareable personal code + WhatsApp */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            {t.referralCodeLabel}
          </p>
          <p className="mt-0.5 text-lg font-extrabold tracking-wider text-slate-900 dark:text-white font-mono">
            {loading ? '...' : referralCode || '—'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void handleCopy()}
            aria-label={t.referralCopyBtn}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            {copied ? (
              <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
            ) : (
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>{copied ? t.referralCopiedLabel : t.referralCopyBtn}</span>
          </button>
          <button
            type="button"
            disabled={!referralCode}
            onClick={() =>
              shareReferralOnWhatsApp({ referralCode, learnerName })
            }
            aria-label={t.referralShareWhatsapp}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 px-3.5 py-2 text-xs font-bold text-white cursor-pointer disabled:opacity-50"
          >
            <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t.referralShareWhatsapp}</span>
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-2.5 text-center">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 p-3">
          <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">Invités</p>
          <p className="text-xl font-extrabold text-slate-900 dark:text-white">
            {summary?.stats.totalInvited ?? 0}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 p-3">
          <p className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">Actifs</p>
          <p className="text-xl font-extrabold text-emerald-700 dark:text-emerald-400">
            {summary?.stats.activeCount ?? 0}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 p-3">
          <p className="text-[11px] font-semibold text-amber-700 dark:text-amber-400">En attente</p>
          <p className="text-xl font-extrabold text-amber-700 dark:text-amber-400">
            {summary?.stats.pendingCount ?? 0}
          </p>
        </div>
      </div>

      {/* Register an invite code */}
      <form onSubmit={handleRegisterCode} className="space-y-2">
        <label
          htmlFor="referral-code-input"
          className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
        >
          {t.referralInviteInputLabel}
        </label>
        <div className="flex flex-wrap gap-2">
          <input
            id="referral-code-input"
            type="text"
            value={codeInput}
            onChange={(e) => setCodeInput(e.target.value)}
            placeholder="AEHS-XXXXXX"
            className="flex-1 min-w-[180px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs font-mono text-slate-900 dark:text-white"
          />
          <button
            type="submit"
            disabled={submitting || !codeInput.trim()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-sky-700 hover:bg-sky-800 dark:bg-sky-500 dark:hover:bg-sky-400 px-4 py-2 text-xs font-bold text-white dark:text-slate-950 disabled:opacity-50 cursor-pointer"
          >
            <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t.referralInviteBtn}</span>
          </button>
        </div>
        <div aria-live="polite" className="min-h-[18px]">
          {errorMsg && (
            <p className="text-xs font-semibold text-rose-600 dark:text-rose-400">{errorMsg}</p>
          )}
          {statusMsg && (
            <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
              {statusMsg}
            </p>
          )}
        </div>
      </form>

      {/* Invitees tracking */}
      <div className="space-y-2">
        <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
          <Users className="h-3.5 w-3.5 text-sky-700 dark:text-sky-400" aria-hidden="true" />
          <span>Suivi des filleuls</span>
        </h4>
        {!summary || summary.invitees.length === 0 ? (
          <p className="text-xs text-slate-600 dark:text-slate-400 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-4">
            {t.referralEmptyList}
          </p>
        ) : (
          <ul className="space-y-2">
            {summary.invitees.map((inv, idx) => (
              <li
                key={inv.id || `${idx}-${inv.alias || 'filleul'}`}
                className="flex items-center justify-between gap-3 rounded-2xl border border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 px-3.5 py-2.5 text-xs"
              >
                <span className="font-semibold text-slate-800 dark:text-slate-200">
                  {inv.alias || `Filleul #${idx + 1}`}
                </span>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                    inv.status === 'actif'
                      ? 'bg-emerald-100 dark:bg-emerald-900/50 text-emerald-800 dark:text-emerald-200'
                      : 'bg-amber-100 dark:bg-amber-900/50 text-amber-800 dark:text-amber-200'
                  }`}
                >
                  {inv.status === 'actif' ? 'Actif' : 'En attente'}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Rewards notice */}
      <p className="text-[11px] text-slate-500 dark:text-slate-400 border-t border-slate-100 dark:border-slate-800 pt-3">
        Récompenses AEHS Coins prévues (parrain &amp; filleul actif) :{' '}
        <strong>activées au lancement officiel</strong>. Solde actuel gelé à{' '}
        <strong>{summary?.coinsBalanceAc ?? 0} AC</strong>. Toute écriture est validée côté serveur.
      </p>
    </section>
  );
};
