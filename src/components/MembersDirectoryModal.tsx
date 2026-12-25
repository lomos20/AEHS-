import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Circle,
  Search,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import { UserPresenceRecord } from '../types/virtualLife';
import {
  filterAndSortPresence,
  formatPresenceStatus,
  getMemberInitials,
  isPresenceOnline,
  PresenceFilterMode,
} from '../utils/presence';
import { formatFrenchCount } from '../utils/frenchGrammar';

interface MembersDirectoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  members: UserPresenceRecord[];
  isAuthenticated: boolean;
  currentUid?: string;
  initialSearch?: string;
  onOpenPublicPortfolio?: (username: string) => void;
  onSignInGoogle?: () => void;
}

export const MembersDirectoryModal: React.FC<MembersDirectoryModalProps> = ({
  isOpen,
  onClose,
  members,
  isAuthenticated,
  currentUid,
  initialSearch = '',
  onOpenPublicPortfolio,
  onSignInGoogle,
}) => {
  const [searchQuery, setSearchQuery] = useState(initialSearch);
  const [filterMode, setFilterMode] = useState<PresenceFilterMode>('all');
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  useEffect(() => {
    if (!isOpen) return;
    setSearchQuery(initialSearch);
    setNowMs(Date.now());
    const timer = window.setInterval(() => setNowMs(Date.now()), 30000);
    return () => window.clearInterval(timer);
  }, [isOpen, initialSearch]);

  const counts = useMemo(() => {
    const online = members.filter((m) => isPresenceOnline(m, nowMs)).length;
    return {
      total: members.length,
      online,
      offline: Math.max(0, members.length - online),
    };
  }, [members, nowMs]);

  const visibleMembers = useMemo(
    () => filterAndSortPresence(members, searchQuery, filterMode, nowMs),
    [members, searchQuery, filterMode, nowMs]
  );

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Membres de l'Académie AEHS"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl rounded-xl bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] shadow-2xl overflow-hidden flex flex-col max-h-[86vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-[#D9E1EC] dark:border-[#243146] flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-10 h-10 rounded-xl bg-[#EBF3FA] dark:bg-[#162B44] text-[#0F4C81] dark:text-[#38BDF8] flex items-center justify-center shrink-0">
              <Users className="w-5 h-5" />
            </span>
            <div className="min-w-0">
              <h2 className="text-base font-bold text-[#0F172A] dark:text-[#F1F5F9] truncate font-display">
                Membres & Présence en direct
              </h2>
              <p className="text-xs text-[#475569] dark:text-[#94A3B8] truncate">
                {isAuthenticated
                  ? `${formatFrenchCount(counts.online, 'en ligne')} · ${formatFrenchCount(counts.total, 'membre inscrit', 'membres inscrits')}`
                  : 'Connectez-vous avec Google pour voir les membres en temps réel'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-lg bg-[#EFF3F8] dark:bg-[#182235] hover:bg-[#D9E1EC] dark:hover:bg-[#243146] text-[#0F172A] dark:text-[#F1F5F9] flex items-center justify-center cursor-pointer transition-colors shrink-0"
            aria-label="Fermer l'annuaire des membres"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {!isAuthenticated ? (
          <div className="p-8 text-center space-y-4">
            <div className="w-12 h-12 rounded-xl bg-[#EBF3FA] dark:bg-[#162B44] text-[#0F4C81] dark:text-[#38BDF8] flex items-center justify-center mx-auto">
              <Users className="w-6 h-6" />
            </div>
            <div className="space-y-1.5 max-w-md mx-auto">
              <h3 className="text-base font-bold text-[#0F172A] dark:text-[#F1F5F9] font-display">
                Réservé aux membres connectés
              </h3>
              <p className="text-xs text-[#475569] dark:text-[#94A3B8] leading-relaxed">
                En mode Découverte, la liste des autres apprenants et leur statut en ligne ne sont pas accessibles pour protéger la confidentialité de la communauté. Connectez-vous avec Google pour rechercher des membres par nom et voir qui est en ligne.
              </p>
            </div>
            {onSignInGoogle && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onSignInGoogle();
                }}
                className="px-5 py-2.5 rounded-lg bg-[#0F4C81] hover:bg-[#0B3B66] dark:bg-[#38BDF8] dark:hover:bg-[#0EA5E9] text-white dark:text-[#0B111B] text-xs font-bold cursor-pointer transition-colors"
              >
                Se connecter avec Google
              </button>
            )}
          </div>
        ) : (
          <>
            {/* Stats + Search + Filter Bar */}
            <div className="p-4 border-b border-[#D9E1EC] dark:border-[#243146] space-y-3">
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="p-2.5 rounded-xl bg-[#EFF3F8] dark:bg-[#182235]">
                  <div className="text-lg font-bold text-[#0F172A] dark:text-[#F1F5F9] tabular-nums">
                    {counts.total}
                  </div>
                  <div className="text-[11px] text-[#475569] dark:text-[#94A3B8]">Membres</div>
                </div>
                <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200/70 dark:border-emerald-800/60">
                  <div className="text-lg font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                    {counts.online}
                  </div>
                  <div className="text-[11px] text-emerald-800 dark:text-emerald-300">En ligne</div>
                </div>
                <div className="p-2.5 rounded-xl bg-[#EFF3F8] dark:bg-[#182235]">
                  <div className="text-lg font-bold text-[#475569] dark:text-[#94A3B8] tabular-nums">
                    {counts.offline}
                  </div>
                  <div className="text-[11px] text-[#475569] dark:text-[#94A3B8]">Hors ligne</div>
                </div>
              </div>

              <div className="flex items-center gap-2 bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146] rounded-xl px-3.5 py-2">
                <Search className="w-4 h-4 text-[#475569] dark:text-[#94A3B8] shrink-0" />
                <input
                  type="text"
                  autoFocus
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Rechercher un utilisateur par nom, @username ou classe..."
                  className="w-full text-sm bg-transparent text-[#0F172A] dark:text-[#F1F5F9] placeholder-[#475569] dark:placeholder-[#94A3B8] focus:outline-none"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="p-1 rounded-lg hover:bg-[#D9E1EC] dark:hover:bg-[#243146] text-[#475569] dark:text-[#94A3B8] cursor-pointer"
                    aria-label="Effacer la recherche"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  {(
                    [
                      { id: 'all', label: `Tous (${counts.total})` },
                      { id: 'online', label: `En ligne (${counts.online})` },
                      { id: 'offline', label: `Hors ligne (${counts.offline})` },
                    ] as const
                  ).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setFilterMode(item.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                        filterMode === item.id
                          ? 'bg-[#EBF3FA] dark:bg-[#162B44] text-[#0F4C81] dark:text-[#38BDF8]'
                          : 'bg-[#EFF3F8] dark:bg-[#182235] text-[#0F172A] dark:text-[#F1F5F9] hover:bg-[#D9E1EC] dark:hover:bg-[#243146]'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-1 text-[11px] text-[#475569] dark:text-[#94A3B8]">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <span>Mineurs anonymisés</span>
                </div>
              </div>
            </div>

            {/* Member List */}
            <div className="overflow-y-auto divide-y divide-[#D9E1EC] dark:divide-[#243146] flex-1">
              {visibleMembers.length === 0 ? (
                <div className="p-8 text-center space-y-2">
                  <Users className="w-8 h-8 text-[#475569] dark:text-[#94A3B8] mx-auto" />
                  <div className="text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                    Aucun utilisateur trouvé
                  </div>
                  <p className="text-xs text-[#475569] dark:text-[#94A3B8]">
                    {searchQuery
                      ? `Aucun membre ne correspond à « ${searchQuery} ». Essayez un autre prénom ou nom.`
                      : filterMode === 'online'
                      ? 'Aucun membre n’est actuellement en ligne.'
                      : 'Les membres apparaîtront ici dès leur première connexion.'}
                  </p>
                </div>
              ) : (
                visibleMembers.map((rec) => {
                  const online = isPresenceOnline(rec, nowMs);
                  const isSelf = Boolean(currentUid && rec.uid === currentUid);
                  const displayName = rec.isMinor ? 'Apprenant Mode Enfant' : rec.displayLabel;
                  const initials = getMemberInitials(displayName);
                  const canViewPortfolio = Boolean(
                    !rec.isMinor && rec.username && onOpenPublicPortfolio
                  );

                  return (
                    <div
                      key={rec.uid}
                      className="px-4 py-3 flex items-center justify-between gap-3 hover:bg-[#EFF3F8]/70 dark:hover:bg-[#182235]/50 transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="relative shrink-0">
                          <span
                            className={`w-10 h-10 rounded-xl flex items-center justify-center text-xs font-bold ${
                              rec.isMinor
                                ? 'bg-[#EFF3F8] dark:bg-[#182235] text-[#475569] dark:text-[#94A3B8]'
                                : isSelf
                                ? 'bg-[#0F4C81] dark:bg-[#38BDF8] text-white dark:text-[#0B111B]'
                                : 'bg-[#EBF3FA] dark:bg-[#162B44] text-[#0F4C81] dark:text-[#38BDF8]'
                            }`}
                          >
                            {initials}
                          </span>
                          <span
                            aria-label={online ? 'En ligne' : 'Hors ligne'}
                            className={`absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-white dark:border-[#111927] ${
                              online ? 'bg-[#047857]' : 'bg-[#8D949E]'
                            }`}
                          />
                        </div>

                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9] truncate">
                              {displayName}
                            </span>
                            {isSelf && (
                              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#EBF3FA] dark:bg-[#162B44] text-[#0F4C81] dark:text-[#38BDF8]">
                                Vous
                              </span>
                            )}
                            {!rec.isMinor && rec.username && (
                              <span className="text-xs text-[#475569] dark:text-[#94A3B8] truncate">
                                @{rec.username}
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-[#475569] dark:text-[#94A3B8] truncate">
                            {rec.stageTitle || 'Académie AEHS'}
                          </div>
                          <div
                            className={`text-[11px] font-semibold flex items-center gap-1 mt-0.5 ${
                              online
                                ? 'text-[#047857] dark:text-emerald-400'
                                : 'text-[#475569] dark:text-[#94A3B8]'
                            }`}
                          >
                            <Circle
                              className={`w-2 h-2 fill-current ${
                                online ? 'text-[#047857] dark:text-emerald-400' : 'text-[#8D949E]'
                              }`}
                            />
                            <span>{formatPresenceStatus(rec, nowMs)}</span>
                          </div>
                        </div>
                      </div>

                      {canViewPortfolio && (
                        <button
                          type="button"
                          onClick={() => {
                            onOpenPublicPortfolio?.(rec.username);
                            onClose();
                          }}
                          className="px-3 py-1.5 rounded-lg bg-[#EBF3FA] dark:bg-[#162B44] hover:opacity-90 text-[#0F4C81] dark:text-[#38BDF8] text-xs font-semibold flex items-center gap-1 shrink-0 cursor-pointer transition-colors"
                        >
                          <span className="hidden sm:inline">Voir profil</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
};
