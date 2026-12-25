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
        className="w-full max-w-2xl rounded-2xl bg-white dark:bg-[#242526] border border-[#CED0D4] dark:border-[#3E4042] shadow-2xl overflow-hidden flex flex-col max-h-[86vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-[#E4E6EB] dark:border-[#3E4042] flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-10 h-10 rounded-full bg-[#E7F3FF] dark:bg-[#263951] text-[#1877F2] dark:text-[#4599FF] flex items-center justify-center shrink-0">
              <Users className="w-5 h-5" />
            </span>
            <div className="min-w-0">
              <h2 className="text-base font-bold text-[#050505] dark:text-[#E4E6EB] truncate">
                Membres & Présence en direct
              </h2>
              <p className="text-xs text-[#65676B] dark:text-[#B0B3B8] truncate">
                {isAuthenticated
                  ? `${formatFrenchCount(counts.online, 'en ligne')} · ${formatFrenchCount(counts.total, 'membre inscrit', 'membres inscrits')}`
                  : 'Connectez-vous avec Google pour voir les membres en temps réel'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-[#E4E6EB] dark:bg-[#3A3B3C] hover:bg-[#D8DADF] dark:hover:bg-[#4E4F50] text-[#050505] dark:text-[#E4E6EB] flex items-center justify-center cursor-pointer transition-colors shrink-0"
            aria-label="Fermer l'annuaire des membres"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {!isAuthenticated ? (
          <div className="p-8 text-center space-y-4">
            <div className="w-12 h-12 rounded-full bg-[#E7F3FF] dark:bg-[#263951] text-[#1877F2] dark:text-[#4599FF] flex items-center justify-center mx-auto">
              <Users className="w-6 h-6" />
            </div>
            <div className="space-y-1.5 max-w-md mx-auto">
              <h3 className="text-base font-bold text-[#050505] dark:text-[#E4E6EB]">
                Réservé aux membres connectés
              </h3>
              <p className="text-xs text-[#65676B] dark:text-[#B0B3B8] leading-relaxed">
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
                className="px-5 py-2.5 rounded-lg bg-[#1877F2] hover:bg-[#166FE5] text-white text-xs font-bold cursor-pointer transition-colors"
              >
                Se connecter avec Google
              </button>
            )}
          </div>
        ) : (
          <>
            {/* Stats + Search + Filter Bar */}
            <div className="p-4 border-b border-[#E4E6EB] dark:border-[#3E4042] space-y-3">
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="p-2.5 rounded-xl bg-[#F0F2F5] dark:bg-[#3A3B3C]">
                  <div className="text-lg font-bold text-[#050505] dark:text-[#E4E6EB] tabular-nums">
                    {counts.total}
                  </div>
                  <div className="text-[11px] text-[#65676B] dark:text-[#B0B3B8]">Membres</div>
                </div>
                <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200/70 dark:border-emerald-800/60">
                  <div className="text-lg font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                    {counts.online}
                  </div>
                  <div className="text-[11px] text-emerald-800 dark:text-emerald-300">En ligne</div>
                </div>
                <div className="p-2.5 rounded-xl bg-[#F0F2F5] dark:bg-[#3A3B3C]">
                  <div className="text-lg font-bold text-[#65676B] dark:text-[#B0B3B8] tabular-nums">
                    {counts.offline}
                  </div>
                  <div className="text-[11px] text-[#65676B] dark:text-[#B0B3B8]">Hors ligne</div>
                </div>
              </div>

              <div className="flex items-center gap-2 bg-[#F0F2F5] dark:bg-[#3A3B3C] rounded-full px-3.5 py-2">
                <Search className="w-4 h-4 text-[#65676B] dark:text-[#B0B3B8] shrink-0" />
                <input
                  type="text"
                  autoFocus
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Rechercher un utilisateur par nom, @username ou classe..."
                  className="w-full text-sm bg-transparent text-[#050505] dark:text-[#E4E6EB] placeholder-[#65676B] dark:placeholder-[#B0B3B8] focus:outline-none"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="p-1 rounded-full hover:bg-[#E4E6EB] dark:hover:bg-[#4E4F50] text-[#65676B] dark:text-[#B0B3B8] cursor-pointer"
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
                      className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                        filterMode === item.id
                          ? 'bg-[#E7F3FF] dark:bg-[#263951] text-[#1877F2] dark:text-[#4599FF]'
                          : 'bg-[#F0F2F5] dark:bg-[#3A3B3C] text-[#050505] dark:text-[#E4E6EB] hover:bg-[#E4E6EB] dark:hover:bg-[#4E4F50]'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-1 text-[11px] text-[#65676B] dark:text-[#B0B3B8]">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <span>Mineurs anonymisés</span>
                </div>
              </div>
            </div>

            {/* Member List */}
            <div className="overflow-y-auto divide-y divide-[#E4E6EB] dark:divide-[#3E4042] flex-1">
              {visibleMembers.length === 0 ? (
                <div className="p-8 text-center space-y-2">
                  <Users className="w-8 h-8 text-[#65676B] dark:text-[#B0B3B8] mx-auto" />
                  <div className="text-sm font-semibold text-[#050505] dark:text-[#E4E6EB]">
                    Aucun utilisateur trouvé
                  </div>
                  <p className="text-xs text-[#65676B] dark:text-[#B0B3B8]">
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
                      className="px-4 py-3 flex items-center justify-between gap-3 hover:bg-[#F0F2F5]/70 dark:hover:bg-[#3A3B3C]/50 transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="relative shrink-0">
                          <span
                            className={`w-10 h-10 rounded-full flex items-center justify-center text-xs font-bold ${
                              rec.isMinor
                                ? 'bg-slate-200 dark:bg-[#3A3B3C] text-[#65676B] dark:text-[#B0B3B8]'
                                : isSelf
                                ? 'bg-[#1877F2] text-white'
                                : 'bg-[#E7F3FF] dark:bg-[#263951] text-[#1877F2] dark:text-[#4599FF]'
                            }`}
                          >
                            {initials}
                          </span>
                          <span
                            aria-label={online ? 'En ligne' : 'Hors ligne'}
                            className={`absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-white dark:border-[#242526] ${
                              online ? 'bg-[#31A24C]' : 'bg-[#8D949E]'
                            }`}
                          />
                        </div>

                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-sm font-semibold text-[#050505] dark:text-[#E4E6EB] truncate">
                              {displayName}
                            </span>
                            {isSelf && (
                              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#E7F3FF] dark:bg-[#263951] text-[#1877F2] dark:text-[#4599FF]">
                                Vous
                              </span>
                            )}
                            {!rec.isMinor && rec.username && (
                              <span className="text-xs text-[#65676B] dark:text-[#B0B3B8] truncate">
                                @{rec.username}
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-[#65676B] dark:text-[#B0B3B8] truncate">
                            {rec.stageTitle || 'Académie AEHS'}
                          </div>
                          <div
                            className={`text-[11px] font-semibold flex items-center gap-1 mt-0.5 ${
                              online
                                ? 'text-[#31A24C] dark:text-emerald-400'
                                : 'text-[#65676B] dark:text-[#B0B3B8]'
                            }`}
                          >
                            <Circle
                              className={`w-2 h-2 fill-current ${
                                online ? 'text-[#31A24C]' : 'text-[#8D949E]'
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
                          className="px-3 py-1.5 rounded-lg bg-[#E7F3FF] dark:bg-[#263951] hover:bg-[#D7E9FD] dark:hover:bg-[#324A68] text-[#1877F2] dark:text-[#4599FF] text-xs font-semibold flex items-center gap-1 shrink-0 cursor-pointer transition-colors"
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
