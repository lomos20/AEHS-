import React, { useEffect, useState } from 'react';
import { Award, Flame, Loader2, RefreshCw, ShieldCheck, Trophy, X } from 'lucide-react';
import {
  fetchArcadeLeaderboard,
  loadLocalBestScore,
  type ArcadeLeaderboardEntry,
} from '../../utils/arcadeLeaderboard';

interface ArcadeLeaderboardModalProps {
  isOpen: boolean;
  isMinorProtected: boolean;
  currentUserId?: string | null;
  onClose: () => void;
}

export const ArcadeLeaderboardModal: React.FC<ArcadeLeaderboardModalProps> = ({
  isOpen,
  isMinorProtected,
  currentUserId,
  onClose,
}) => {
  const [rows, setRows] = useState<ArcadeLeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    const res = await fetchArcadeLeaderboard('qpuc');
    setRows(res.rows);
    setError(res.error);
    setLoading(false);
  };

  useEffect(() => {
    if (!isOpen) return;
    void load();
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const localBest = loadLocalBestScore('qpuc');

  return (
    <div
      className="fixed inset-0 z-[98] flex items-center justify-center bg-black/75 p-3 sm:p-5 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Palmarès QPUC AEHS"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white dark:bg-[#0E1624] border border-[#D9E1EC] dark:border-[#243146] shadow-2xl p-5 sm:p-6 space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-[#D9E1EC] dark:border-[#243146] pb-3.5">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-mono font-bold uppercase text-[#0284C7] dark:text-[#38BDF8]">
              <Trophy className="w-4 h-4 text-[#F59E0B]" />
              <span>Classement en ligne · 0 AC gelé</span>
            </div>
            <h2 className="font-display text-lg sm:text-xl font-bold text-[#0F172A] dark:text-[#F1F5F9] mt-0.5 flex items-center gap-2">
              <Award className="w-5 h-5 text-[#0284C7] dark:text-[#38BDF8]" />
              <span>Palmarès Questions pour un Champion</span>
            </h2>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => void load()}
              aria-label="Actualiser le classement"
              className="p-2 rounded-lg bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146] text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-white cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Fermer le classement"
              className="p-2 rounded-lg bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146] text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {isMinorProtected && (
          <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/35 border border-amber-200 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2">
            <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" />
            <span>
              Mode protection des mineurs actif : vos meilleurs scores restent sauvegardés localement sur cet appareil, sans publication publique.
            </span>
          </div>
        )}

        {localBest && (
          <div className="p-3 rounded-xl bg-[#EFF3F8] dark:bg-[#111D30] border border-[#D9E1EC] dark:border-[#243146] flex items-center justify-between text-xs">
            <span className="font-semibold text-[#475569] dark:text-[#94A3B8]">
              Votre meilleur score local (QPUC)
            </span>
            <span className="font-mono font-extrabold text-[#0284C7] dark:text-[#38BDF8] tabular-nums">
              {localBest.score.toLocaleString('fr-FR')} pts · {localBest.gatesCorrect}/{localBest.gatesTotal}
            </span>
          </div>
        )}

        {/* List States: Loading / Error / Empty / Real rows */}
        {loading ? (
          <div className="py-10 flex flex-col items-center justify-center gap-2 text-xs text-[#475569] dark:text-[#94A3B8]">
            <Loader2 className="w-5 h-5 animate-spin text-[#0284C7] dark:text-[#38BDF8]" />
            <span>Chargement des records vérifiés…</span>
          </div>
        ) : error ? (
          <div className="p-4 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-800 dark:text-rose-200 space-y-2">
            <p className="font-semibold">{error}</p>
            <button
              type="button"
              onClick={() => void load()}
              className="px-3 py-1.5 rounded-lg bg-rose-600 text-white font-bold cursor-pointer"
            >
              Réessayer
            </button>
          </div>
        ) : rows.length === 0 ? (
          <div className="py-10 px-4 text-center rounded-xl bg-[#F8FAFC] dark:bg-[#111D30] border border-dashed border-[#CBD5E1] dark:border-[#2B3A52] space-y-2.5">
            <Trophy className="w-8 h-8 mx-auto text-[#94A3B8]" />
            <div className="text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9]">
              Aucun record public pour l’instant
            </div>
            <p className="text-xs text-[#475569] dark:text-[#94A3B8]">
              Terminez une partie de Questions pour un Champion avec un compte majeur vérifié pour ouvrir le classement réel (zéro donnée fictive).
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {rows.map((row, idx) => {
              const isMe = Boolean(currentUserId && row.userId === currentUserId);
              const accPct = row.gatesTotal > 0 ? Math.round((row.gatesCorrect / row.gatesTotal) * 100) : 0;
              return (
                <div
                  key={row.userId}
                  className={`p-3 rounded-xl border flex items-center justify-between gap-3 text-xs ${
                    isMe
                      ? 'bg-[#E0F2FE] dark:bg-[#0C2942] border-[#0284C7] dark:border-[#38BDF8]'
                      : 'bg-[#F8FAFC] dark:bg-[#111D30] border-[#D9E1EC] dark:border-[#243146]'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`w-7 h-7 rounded-lg font-mono font-extrabold text-xs flex items-center justify-center shrink-0 tabular-nums ${
                        idx === 0
                          ? 'bg-[#F59E0B] text-[#0F172A]'
                          : idx === 1
                          ? 'bg-[#CBD5E1] text-[#0F172A]'
                          : idx === 2
                          ? 'bg-[#FB923C] text-[#0F172A]'
                          : 'bg-[#E2E8F0] dark:bg-[#1E293B] text-[#334155] dark:text-[#CBD5E1]'
                      }`}
                    >
                      {idx + 1}
                    </span>
                    <div className="min-w-0">
                      <div className="font-bold text-[#0F172A] dark:text-[#F1F5F9] truncate">
                        {row.pseudo}
                        {isMe ? ' (Vous)' : ''}
                      </div>
                      <div className="text-[11px] text-[#475569] dark:text-[#94A3B8] font-mono tabular-nums flex items-center gap-2">
                        <span>Phase {Math.min(3, row.maxStage)}/3</span>
                        <span>{row.gatesCorrect}/{row.gatesTotal} ({accPct}%)</span>
                        <span className="inline-flex items-center gap-0.5 text-[#B45309] dark:text-[#F59E0B]">
                          <Flame className="w-3 h-3" /> {row.maxStreak}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="font-mono font-extrabold text-sm text-[#0284C7] dark:text-[#38BDF8] shrink-0 tabular-nums">
                    {row.score.toLocaleString('fr-FR')} pts
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
