import React, { useState, useEffect, useRef } from 'react';
import { Capacitor } from '@capacitor/core';
import { ThemePreference } from '../types/virtualLife';
import { ThemeToggle } from './ThemeToggle';
import { BrandLogo } from './BrandLogo';
import {
  computeAgeFromBirthDate,
  sanitizeUsername,
  checkUsernameAvailability,
  generateUsernameSuggestions,
} from '../firebase';
import { maskEmailForDisplay } from '../utils/safetyGuards';
import {
  ArrowRight,
  ArrowLeft,
  Clock,
  BookOpen,
  Sprout,
  ShieldCheck,
  Sparkles,
  ExternalLink,
  AlertTriangle,
  UserCheck,
  RefreshCw,
  Lock,
  CheckCircle2,
  Loader2,
  AtSign,
} from 'lucide-react';

interface OnboardingScreenProps {
  initialName?: string;
  userEmail?: string | null;
  authIntent?: 'login' | 'register' | null;
  isGoogleAuthenticated: boolean;
  isGuestMode?: boolean;
  onStartLife: (
    name: string,
    startingAge: 2,
    bio: string,
    profileMeta?: {
      birthDate: string;
      realAgeYears: number;
      isMinorProtected: boolean;
      username: string;
    }
  ) => Promise<void> | void;
  onGoogleLogin: (intent?: 'login' | 'register') => void;
  onSwitchGoogleAccount?: () => void;
  onStartGuestMode?: () => void;
  onBackToLanding?: () => void;
  authLoading?: boolean;
  authError?: string | null;
  theme?: ThemePreference;
  onToggleTheme?: () => void;
}

export const OnboardingScreen: React.FC<OnboardingScreenProps> = ({
  initialName = '',
  userEmail = null,
  authIntent = null,
  isGoogleAuthenticated,
  isGuestMode = false,
  onStartLife,
  onGoogleLogin,
  onSwitchGoogleAccount,
  onStartGuestMode,
  onBackToLanding,
  authLoading = false,
  authError = null,
  theme = 'light',
  onToggleTheme,
}) => {
  const [name, setName] = useState(initialName || (isGuestMode ? 'Apprenant Invité' : ''));
  const [bio, setBio] = useState('');
  const [birthDate, setBirthDate] = useState('2004-01-15');
  const [username, setUsername] = useState('');
  const [hasManuallyCustomizedUsername, setHasManuallyCustomizedUsername] = useState(false);
  const [usernameCheck, setUsernameCheck] = useState<{
    checking: boolean;
    available: boolean;
    clean: string;
    reason?: string;
  }>({ checking: false, available: false, clean: '' });
  const [availableSuggestions, setAvailableSuggestions] = useState<string[]>([]);
  const startingAge = 2 as const;
  const [submitting, setSubmitting] = useState(false);
  const [parentalConsent, setParentalConsent] = useState(false);
  const checkTimerRef = useRef<number | null>(null);

  const inIframe = typeof window !== 'undefined' && window.self !== window.top;
  const isNativeApp = Capacitor.isNativePlatform();
  const directAppUrl = typeof window !== 'undefined' ? window.location.href : '';

  const computedRealAge = computeAgeFromBirthDate(birthDate) ?? 18;
  const isMinorProtected = computedRealAge <= 12;

  const canSubmit = isGoogleAuthenticated || isGuestMode;

  // Real-time username suggestion based on name typing
  useEffect(() => {
    if (isMinorProtected) return;
    const baseName = name.trim();
    if (!baseName) {
      if (!hasManuallyCustomizedUsername) {
        setUsername('');
        setUsernameCheck({ checking: false, available: false, clean: '' });
      }
      setAvailableSuggestions([]);
      return;
    }

    const candidates = generateUsernameSuggestions(baseName);
    setAvailableSuggestions(candidates);

    if (!hasManuallyCustomizedUsername) {
      // Pick first valid candidate and propose it in real time
      const preferred = candidates[0] || sanitizeUsername(baseName);
      setUsername(preferred);
    }
  }, [name, hasManuallyCustomizedUsername, isMinorProtected]);

  // Real-time debounced availability check
  useEffect(() => {
    if (isMinorProtected || !username) {
      setUsernameCheck({ checking: false, available: false, clean: '' });
      return;
    }

    const clean = sanitizeUsername(username);
    if (!clean || clean.length < 3) {
      setUsernameCheck({
        checking: false,
        available: false,
        clean,
        reason: 'Au moins 3 caractères requis (a-z, 0-9, _).',
      });
      return;
    }

    setUsernameCheck((prev) => ({ ...prev, checking: true, clean }));

    if (checkTimerRef.current) {
      window.clearTimeout(checkTimerRef.current);
    }

    checkTimerRef.current = window.setTimeout(async () => {
      try {
        const res = await checkUsernameAvailability(clean);
        setUsernameCheck({
          checking: false,
          available: res.available,
          clean: res.clean,
          reason: res.reason,
        });

        // If current candidate is taken and user hasn't manually customized, try next candidate
        if (!res.available && !hasManuallyCustomizedUsername) {
          const altCandidates = generateUsernameSuggestions(name);
          for (const alt of altCandidates) {
            if (alt === clean) continue;
            const altRes = await checkUsernameAvailability(alt);
            if (altRes.available) {
              setUsername(alt);
              setUsernameCheck({
                checking: false,
                available: true,
                clean: alt,
              });
              break;
            }
          }
        }
      } catch {
        setUsernameCheck({ checking: false, available: true, clean });
      }
    }, 250);

    return () => {
      if (checkTimerRef.current) window.clearTimeout(checkTimerRef.current);
    };
  }, [username, isMinorProtected, hasManuallyCustomizedUsername, name]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit || submitting || authLoading) return;
    if (computedRealAge < 18 && !parentalConsent) return;
    const cleaned = name.trim() || (isGuestMode ? 'Apprenant Invité' : 'Jeune Apprenant');
    const finalUsername = isMinorProtected
      ? ''
      : sanitizeUsername(username || generateUsernameSuggestions(cleaned)[0] || 'apprenant');
    setSubmitting(true);
    try {
      await onStartLife(cleaned, startingAge, bio.trim(), {
        birthDate,
        realAgeYears: computedRealAge,
        isMinorProtected,
        username: finalUsername,
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F0F2F5] dark:bg-[#18191A] flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-5xl bg-white dark:bg-[#242526] border border-[#CED0D4] dark:border-[#3E4042] rounded-xl overflow-hidden grid grid-cols-1 lg:grid-cols-2 items-stretch shadow-lg">
        {/* Left: Google Gate & Mandatory Preschool Start */}
        <div className="p-8 sm:p-12 flex flex-col justify-between space-y-6">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              {onBackToLanding ? (
                <button
                  type="button"
                  onClick={onBackToLanding}
                  className="text-xs font-semibold text-[#65676B] dark:text-[#B0B3B8] hover:text-[#1877F2] dark:hover:text-[#4599FF] flex items-center gap-1 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" /> Retour à l’accueil
                </button>
              ) : (
                <span />
              )}
              {onToggleTheme && <ThemeToggle theme={theme} onToggle={onToggleTheme} compact />}
            </div>

            <div className="flex items-center gap-3 text-xs font-bold text-[#1877F2] dark:text-[#4599FF]">
              <BrandLogo sizeClass="w-11 h-11" />
              <div className="flex items-center gap-1.5 min-w-0">
                <Sprout className="w-4 h-4 shrink-0" />
                <span>
                  {isGoogleAuthenticated
                    ? 'Compte Google vérifié · Inscription unique en 1re Année Maternelle'
                    : isGuestMode
                    ? 'Mode Découverte · Session locale en 1re Année Maternelle'
                    : 'Académie AEHS · Connexion ou Inscription unique'}
                </span>
              </div>
            </div>

            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#050505] dark:text-[#E4E6EB] leading-tight [text-wrap:balance]">
              {isGoogleAuthenticated && authIntent === 'login'
                ? 'Aucun compte à vie trouvé pour cette adresse.'
                : 'Tout le monde commence en 1re Année Maternelle, pour la vie.'}
            </h1>

            <p className="text-sm text-[#65676B] dark:text-[#B0B3B8] leading-relaxed max-w-md">
              L’inscription se fait une seule fois : votre compte est à vie, ne peut jamais être réinitialisé et vous suit sur tous vos appareils dès la petite enfance jusqu’au Doctorat.
            </p>
          </div>

          {!canSubmit ? (
            <div className="space-y-4 bg-[#F0F2F5] dark:bg-[#3A3B3C]/60 border border-[#CED0D4] dark:border-[#3E4042] rounded-xl p-6">
              <div className="flex items-start gap-3">
                <ShieldCheck className="w-5 h-5 text-[#1877F2] dark:text-[#4599FF] shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <div className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    Connexion ou Inscription unique avec Google
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    Si vous avez déjà un compte sur un autre appareil, utilisez <strong>Se connecter</strong> avec la même adresse Google pour retrouver votre progression. Sinon, inscrivez-vous une seule fois.
                  </p>
                </div>
              </div>

              {authError && (
                <div className="p-3.5 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 rounded-xl space-y-2">
                  <div className="flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
                    <p className="text-xs text-red-800 dark:text-red-300 font-medium leading-relaxed">
                      {authError}
                    </p>
                  </div>
                  {inIframe && !isNativeApp && (
                    <a
                      href={directAppUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-red-700 hover:bg-red-800 text-white rounded-lg text-xs font-semibold"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>Ouvrir en plein écran</span>
                    </a>
                  )}
                </div>
              )}

              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={() => onGoogleLogin('login')}
                  disabled={authLoading}
                  className="w-full py-3 px-5 bg-[#1877F2] hover:bg-[#166FE5] disabled:opacity-50 text-white text-sm font-bold rounded-lg transition-colors flex items-center justify-center gap-2 cursor-pointer"
                >
                  <UserCheck className="w-4 h-4 text-white" />
                  <span>{authLoading ? 'Connexion...' : 'Se connecter (Compte à vie existant)'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => onGoogleLogin('register')}
                  disabled={authLoading}
                  className="w-full py-3.5 px-6 bg-[#42B72A] hover:bg-[#36A420] disabled:opacity-50 text-white text-sm font-bold rounded-lg transition-colors flex items-center justify-center gap-2.5 cursor-pointer"
                >
                  <span>
                    {authLoading
                      ? 'Vérification Google...'
                      : 'S’inscrire avec Google (Nouveau compte)'}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>

              {onStartGuestMode && (
                <div className="pt-2 border-t border-slate-200 dark:border-slate-700 text-center">
                  <button
                    type="button"
                    onClick={onStartGuestMode}
                    className="w-full py-2.5 px-4 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200 text-xs font-semibold rounded-xl flex items-center justify-center gap-2 cursor-pointer transition-colors"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                    <span>Continuer en mode Découverte locale (sans compte)</span>
                  </button>
                </div>
              )}
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {isGoogleAuthenticated && authIntent === 'login' && (
                <div className="p-4 bg-amber-50 dark:bg-amber-950/50 border border-amber-300 dark:border-amber-800 rounded-xl space-y-2.5">
                  <div className="flex items-start gap-2.5">
                    <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                    <div className="space-y-1 text-xs text-amber-950 dark:text-amber-100">
                      <div className="font-bold">
                        Aucun dossier trouvé pour ce compte Google ({maskEmailForDisplay(userEmail)})
                      </div>
                      <p className="text-amber-900/90 dark:text-amber-200/90 leading-relaxed">
                        Si vous vous êtes déjà inscrit sur un autre appareil, vous avez peut-être utilisé une autre adresse Google. Changez de compte Google ci-dessous, ou finalisez votre inscription unique si c’est votre première fois.
                      </p>
                    </div>
                  </div>
                  {onSwitchGoogleAccount && (
                    <button
                      type="button"
                      onClick={onSwitchGoogleAccount}
                      disabled={authLoading}
                      className="px-3.5 py-2 bg-white dark:bg-[#242526] border border-amber-400 dark:border-amber-700 hover:bg-amber-100/70 dark:hover:bg-[#3A3B3C] text-amber-950 dark:text-amber-100 text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>Changer de compte Google</span>
                    </button>
                  )}
                </div>
              )}

              {isGoogleAuthenticated && authIntent !== 'login' && (
                <div className="p-3 bg-[#E7F3FF] dark:bg-[#263951] border border-[#BFD9FA] dark:border-[#3E5775] rounded-xl text-xs flex items-start justify-between gap-2 text-[#050505] dark:text-[#E4E6EB]">
                  <div className="flex items-start gap-2">
                    <Lock className="w-4 h-4 text-[#1877F2] dark:text-[#4599FF] shrink-0 mt-0.5" />
                    <span>
                      Compte Google vérifié (<strong>{maskEmailForDisplay(userEmail)}</strong> · adresse masquée pour votre sécurité). Inscription unique à vie.
                    </span>
                  </div>
                  {onSwitchGoogleAccount && (
                    <button
                      type="button"
                      onClick={onSwitchGoogleAccount}
                      disabled={authLoading}
                      className="text-[#1877F2] dark:text-[#4599FF] font-semibold hover:underline shrink-0 cursor-pointer"
                    >
                      Changer
                    </button>
                  )}
                </div>
              )}

              {isGuestMode && !isGoogleAuthenticated && (
                <div className="p-3 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 rounded-xl text-xs flex items-center gap-2 text-amber-900 dark:text-amber-200">
                  <Sparkles className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                  <span>Mode Découverte active : sauvegarde locale dans ce navigateur. Pour synchroniser à vie entre appareils, liez un compte Google.</span>
                </div>
              )}

              {authError && (
                <div className="p-3 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 rounded-xl text-xs text-red-800 dark:text-red-300 flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
                  <span>{authError}</span>
                </div>
              )}

              <div className="space-y-1.5">
                <label htmlFor="learner-name" className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                  Votre Nom Complet Réel (affiché sur vos futurs certificats internes AEHS)
                </label>
                <input
                  id="learner-name"
                  type="text"
                  maxLength={80}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ex: Prénom Nom"
                  className="w-full px-4 py-3 text-sm bg-[#F0F2F5] dark:bg-[#3A3B3C] border border-[#CED0D4] dark:border-[#3E4042] rounded-xl text-[#050505] dark:text-[#E4E6EB] focus:outline-none focus:ring-2 focus:ring-[#1877F2] focus:bg-white dark:focus:bg-[#242526] transition-colors"
                  required
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label htmlFor="learner-dob" className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                    Date de naissance réelle (protection mineurs)
                  </label>
                  <input
                    id="learner-dob"
                    type="date"
                    value={birthDate}
                    onChange={(e) => setBirthDate(e.target.value)}
                    className="w-full px-3 py-2.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-slate-100"
                    required
                  />
                </div>

                {!isMinorProtected ? (
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <label htmlFor="learner-username" className="font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-1">
                        <AtSign className="w-3.5 h-3.5 text-[#1877F2] dark:text-[#4599FF]" />
                        <span>Identifiant unique @username</span>
                      </label>
                      {usernameCheck.checking ? (
                        <span className="text-[11px] text-[#1877F2] dark:text-[#4599FF] flex items-center gap-1">
                          <Loader2 className="w-3 h-3 animate-spin" /> Vérification...
                        </span>
                      ) : usernameCheck.available && usernameCheck.clean ? (
                        <span className="text-[11px] font-semibold text-emerald-600 flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3" /> Disponible & unique
                        </span>
                      ) : usernameCheck.reason ? (
                        <span className="text-[11px] font-semibold text-amber-600 truncate max-w-[180px]">
                          {usernameCheck.reason}
                        </span>
                      ) : null}
                    </div>

                    <div className="relative">
                      <input
                        id="learner-username"
                        type="text"
                        maxLength={30}
                        value={username}
                        onChange={(e) => {
                          setHasManuallyCustomizedUsername(true);
                          setUsername(sanitizeUsername(e.target.value));
                        }}
                        placeholder="ex: jean_kabila"
                        className={`w-full px-3 py-2.5 text-xs bg-slate-50 dark:bg-slate-800 border rounded-xl text-slate-900 dark:text-slate-100 transition-colors ${
                          usernameCheck.available && usernameCheck.clean
                            ? 'border-emerald-500 focus:ring-emerald-500'
                            : usernameCheck.reason
                            ? 'border-amber-400 focus:ring-amber-500'
                            : 'border-slate-200 dark:border-slate-700'
                        }`}
                      />
                    </div>

                    {/* Real-time Unique Suggestions Bar */}
                    {availableSuggestions.length > 0 && (
                      <div className="space-y-1 pt-1">
                        <div className="text-[10px] text-slate-500 dark:text-slate-400 flex items-center justify-between">
                          <span>Suggestions uniques en temps réel :</span>
                          {hasManuallyCustomizedUsername && (
                            <button
                              type="button"
                              onClick={() => {
                                setHasManuallyCustomizedUsername(false);
                                setUsername(availableSuggestions[0] || sanitizeUsername(name));
                              }}
                              className="text-[10px] text-[#1877F2] dark:text-[#4599FF] hover:underline cursor-pointer"
                            >
                              Ré-aligner sur le nom
                            </button>
                          )}
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {availableSuggestions.slice(0, 4).map((sugg) => {
                            const isCurrent = sugg === username;
                            return (
                              <button
                                key={sugg}
                                type="button"
                                onClick={() => {
                                  setHasManuallyCustomizedUsername(true);
                                  setUsername(sugg);
                                }}
                                className={`px-2 py-1 rounded-lg text-[11px] font-mono transition-colors cursor-pointer flex items-center gap-1 ${
                                  isCurrent
                                    ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-400'
                                    : 'bg-[#F0F2F5] dark:bg-[#3A3B3C] hover:bg-[#E7F3FF] dark:hover:bg-[#263951] text-[#050505] dark:text-[#E4E6EB] border border-[#CED0D4] dark:border-[#3E4042]'
                                }`}
                              >
                                <span>@{sugg}</span>
                                {isCurrent && <CheckCircle2 className="w-2.5 h-2.5" />}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-[11px] text-emerald-900 dark:text-emerald-200 flex items-center">
                    <span>
                      <strong>Mode Enfant Renforcé ({computedRealAge} ans · 2–12 ans) :</strong> interface simplifiée, modération stricte, aucun classement public, aucune image conservée et aucun suivi parental.
                    </span>
                  </div>
                )}
              </div>

              <div className="space-y-1.5">
                <label htmlFor="learner-bio" className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                  Vision / Biographie courte (optionnel)
                </label>
                <input
                  id="learner-bio"
                  type="text"
                  maxLength={400}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="Ex : Ambition d’entrepreneur, analyste ou bâtisseur..."
                  className="w-full px-4 py-2.5 text-xs bg-[#F0F2F5] dark:bg-[#3A3B3C] border border-[#CED0D4] dark:border-[#3E4042] rounded-xl text-[#050505] dark:text-[#E4E6EB] focus:outline-none focus:ring-2 focus:ring-[#1877F2] focus:bg-white dark:focus:bg-[#242526] transition-colors"
                />
              </div>

              <div className="p-3.5 rounded-xl bg-[#E7F3FF] dark:bg-[#263951] border border-[#1877F2]/40 space-y-1">
                <div className="text-xs font-bold text-[#050505] dark:text-[#E4E6EB] flex items-center justify-between gap-2">
                  <span>Âge de démarrage virtuel en 1re Année Maternelle : 2 ans</span>
                  <span className="text-[11px] font-bold text-[#1877F2] dark:text-[#4599FF]">Palier 1/16</span>
                </div>
                <p className="text-[11px] text-[#65676B] dark:text-[#B0B3B8] leading-relaxed">
                  Tout apprenant commence son parcours virtuel à <strong>2 ans</strong> (jamais 3 ans), quel que soit son âge réel : il s’agit uniquement du point de départ académique dans l’application.
                </p>
              </div>

              {computedRealAge < 18 && (
                <label className="flex items-start gap-2.5 p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 text-[11px] text-amber-950 dark:text-amber-100 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={parentalConsent}
                    onChange={(e) => setParentalConsent(e.target.checked)}
                    className="mt-0.5 rounded border-amber-500 text-[#1877F2] focus:ring-[#1877F2]"
                    required
                  />
                  <span>
                    <strong>Accord parental requis ({computedRealAge} ans) :</strong> je confirme être un parent ou représentant légal autorisant la création de ce compte éducatif et l’acceptation des CGU.
                  </span>
                </label>
              )}

              <div className="grid grid-cols-2 gap-4 pt-2 border-t border-[#E4E6EB] dark:border-[#3E4042] text-xs text-[#65676B] dark:text-[#B0B3B8]">
                <div className="flex items-start gap-2">
                  <Clock className="w-4 h-4 text-[#1877F2] dark:text-[#4599FF] shrink-0 mt-0.5" />
                  <span>Compte à vie · Aucune réinitialisation</span>
                </div>
                <div className="flex items-start gap-2">
                  <BookOpen className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0 mt-0.5" />
                  <span>16 paliers jusqu’au Doctorat & Carrière</span>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting || authLoading || (computedRealAge < 18 && !parentalConsent)}
                className="w-full py-3.5 px-6 bg-[#1877F2] hover:bg-[#166FE5] disabled:opacity-60 text-white text-sm font-bold rounded-lg transition-colors flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>
                  {submitting
                    ? 'Création du compte à vie...'
                    : 'Valider mon inscription unique (Départ 2 ans)'}
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          )}
        </div>

        {/* Right: Warm Preschool Illustration */}
        <div className="relative min-h-[320px] lg:min-h-full bg-slate-100 dark:bg-slate-800">
          <img
            src="/images/stage_maternelle_blocks_1796920858752.jpg"
            alt="Salle de classe maternelle lumineuse avec cubes en bois et livres d'images"
            referrerPolicy="no-referrer"
            onError={(e) => {
              const img = e.currentTarget;
              if (!img.dataset.fbTried) {
                img.dataset.fbTried = '1';
                img.src = '/src/assets/images/stage_maternelle_blocks_1796920858752.jpg';
              }
            }}
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-900/80 via-slate-900/25 to-transparent flex flex-col justify-end p-8 text-white">
            <div className="text-xs font-medium text-blue-200 mb-1">
              Inscription unique · Compte à vie AEHS
            </div>
            <p className="text-sm text-white/95 leading-relaxed max-w-sm">
              Vous ne créez votre dossier qu’une seule fois en 1re Année Maternelle. Votre compte grandit avec vous pour la vie et reste accessible par simple connexion sur n’importe quel appareil.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
