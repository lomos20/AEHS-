import React, { useState, useEffect, useRef } from 'react';
import { Capacitor } from '@capacitor/core';
import { ThemePreference } from '../types/virtualLife';
import { ThemeToggle } from './ThemeToggle';
import { BrandLogo } from './BrandLogo';
import earlyAtelierImg from '../assets/images/stage_atelier_early_1798222998605.webp';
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

import {
  computeAgeFromBirthDate,
  sanitizeUsername,
  checkUsernameAvailability,
  generateUsernameSuggestions,
} from '../firebase';
import { maskEmailForDisplay } from '../utils/safetyGuards';
import { getAppBaseUrl } from '../utils/whatsappShare';

interface OnboardingScreenProps {
  initialName?: string;
  userEmail?: string | null;
  authIntent?: 'login' | 'register' | null;
  isGoogleAuthenticated: boolean;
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
  onEmailAuth?: (payload: {
    mode: 'login' | 'register';
    identifier: string;
    password: string;
  }) => Promise<void> | void;
  onPasswordReset?: (identifier: string) => Promise<{ ok: boolean; message: string }>;
  onSwitchGoogleAccount?: () => void;
  onBackToLanding?: () => void;
  authLoading?: boolean;
  authError?: string | null;
  onClearAuthError?: () => void;
  isEmailProviderDisabled?: boolean;
  emailVerified?: boolean;
  authProviderIsGoogle?: boolean;
  onResendVerification?: () => Promise<boolean> | void;
  onRefreshVerification?: () => Promise<boolean> | void;
  theme?: ThemePreference;
  onToggleTheme?: () => void;
}

export const OnboardingScreen: React.FC<OnboardingScreenProps> = ({
  initialName = '',
  userEmail = null,
  authIntent = null,
  isGoogleAuthenticated,
  onStartLife,
  onGoogleLogin,
  onEmailAuth,
  onPasswordReset,
  onSwitchGoogleAccount,
  onBackToLanding,
  authLoading = false,
  authError = null,
  onClearAuthError,
  isEmailProviderDisabled = false,
  emailVerified = true,
  authProviderIsGoogle = true,
  onResendVerification,
  onRefreshVerification,
  theme = 'light',
  onToggleTheme,
}) => {
  const [name, setName] = useState(initialName || '');
  const [bio, setBio] = useState('');
  const [birthDate, setBirthDate] = useState('2004-01-15');
  const [username, setUsername] = useState('');
  const [authTab, setAuthTab] = useState<'login' | 'register' | 'reset'>(
    authIntent === 'register' ? 'register' : 'login'
  );
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirm, setPasswordConfirm] = useState('');
  const [localAuthMsg, setLocalAuthMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [resetLoading, setResetLoading] = useState(false);
  const [verifyMsg, setVerifyMsg] = useState<string | null>(null);
  const [verifyBusy, setVerifyBusy] = useState(false);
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
  const directAppUrl = getAppBaseUrl();

  const computedRealAge = computeAgeFromBirthDate(birthDate) ?? 18;
  const isMinorProtected = computedRealAge <= 12;

  const canSubmit = isGoogleAuthenticated;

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
      const preferred = candidates[0] || sanitizeUsername(baseName);
      setUsername(preferred);
    }
  }, [name, hasManuallyCustomizedUsername, isMinorProtected]);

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
    const cleaned = name.trim() || 'Apprenant AEHS';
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
    <div className="min-h-screen bg-[#F7F8FA] dark:bg-[#0B111B] flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-5xl bg-white dark:bg-[#111927] border border-[#E2E6EC] dark:border-[#1F2A3C] rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-2 items-stretch shadow-sm">
        {/* Left: Atelier Enrollment Panel */}
        <div className="p-6 sm:p-10 flex flex-col justify-between space-y-6">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              {onBackToLanding ? (
                <button
                  type="button"
                  onClick={onBackToLanding}
                  className="text-xs font-semibold text-[#475467] dark:text-[#94A3B8] hover:text-[#0F4C81] dark:hover:text-[#38BDF8] flex items-center gap-1 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" /> Retour à l’accueil
                </button>
              ) : (
                <span />
              )}
              {onToggleTheme && <ThemeToggle theme={theme} onToggle={onToggleTheme} compact />}
            </div>

            <div className="flex items-center gap-3 text-xs font-bold text-[#0F4C81] dark:text-[#38BDF8]">
              <BrandLogo sizeClass="w-10 h-10" />
              <div className="flex items-center gap-1.5 min-w-0">
                <Sprout className="w-4 h-4 shrink-0" />
                <span>
                  {isGoogleAuthenticated
                    ? emailVerified
                      ? 'Compte vérifié · Inscription unique en 1re Année Maternelle'
                      : 'Compte créé · Vérification e-mail en attente'
                    : 'Atelier AEHS · Connexion ou Inscription unique'}
                </span>
              </div>
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#101828] dark:text-[#F1F5F9] leading-tight [text-wrap:balance]">
              {isGoogleAuthenticated && authIntent === 'login'
                ? 'Aucun compte à vie trouvé pour cette adresse.'
                : 'Tout le monde commence en 1re Année Maternelle, pour la vie.'}
            </h1>

            <p className="text-sm text-[#475467] dark:text-[#94A3B8] leading-relaxed max-w-md">
              L’inscription se fait une seule fois : votre dossier est à vie, ne peut jamais être réinitialisé et vous accompagne de la petite enfance jusqu’au Doctorat.
            </p>
          </div>

          {!canSubmit ? (
            <div className="space-y-4 bg-[#F7F8FA] dark:bg-[#182235] border border-[#E2E6EC] dark:border-[#1F2A3C] rounded-xl p-5 sm:p-6">
              <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-white dark:bg-[#111927] border border-[#E2E6EC] dark:border-[#1F2A3C]">
                {(
                  [
                    { id: 'login', label: 'Connexion' },
                    { id: 'register', label: 'Inscription' },
                    { id: 'reset', label: 'Oublié ?' },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setAuthTab(item.id);
                      setLocalAuthMsg(null);
                      onClearAuthError?.();
                    }}
                    className={`py-2 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                      authTab === item.id
                        ? 'bg-[#0F4C81] dark:bg-[#38BDF8] text-white dark:text-[#0B111B]'
                        : 'text-[#475467] dark:text-[#94A3B8]'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              {(authError || localAuthMsg) && (
                <div
                  role="alert"
                  className={`p-3 rounded-xl border text-xs font-medium leading-relaxed flex items-start gap-2 ${
                    localAuthMsg?.type === 'ok'
                      ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200'
                      : 'bg-red-50 dark:bg-red-950/50 border-red-200 dark:border-red-800 text-red-800 dark:text-red-300'
                  }`}
                >
                  {localAuthMsg?.type === 'ok' ? (
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
                  )}
                  <div className="space-y-2 min-w-0 flex-1">
                    <p>{localAuthMsg?.text || authError}</p>
                    {isEmailProviderDisabled && !localAuthMsg && (
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => onGoogleLogin(authTab === 'register' ? 'register' : 'login')}
                          disabled={authLoading}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#047857] hover:bg-[#065F46] text-white rounded-lg text-[11px] font-bold cursor-pointer disabled:opacity-50"
                        >
                          <UserCheck className="w-3.5 h-3.5" />
                          <span>
                            {authTab === 'register'
                              ? 'S’inscrire immédiatement avec Google'
                              : 'Se connecter immédiatement avec Google'}
                          </span>
                        </button>
                      </div>
                    )}
                    {authError &&
                      inIframe &&
                      !isNativeApp &&
                      (authError.includes('pop-up') || authError.includes('domaine')) && (
                        <a
                          href={directAppUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-3 py-1 bg-red-700 hover:bg-red-800 text-white rounded-lg text-[11px] font-semibold"
                        >
                          <ExternalLink className="w-3 h-3" />
                          <span>Ouvrir en plein écran</span>
                        </a>
                      )}
                  </div>
                </div>
              )}

              {onEmailAuth && (
                <form
                  className="space-y-3"
                  onSubmit={async (e) => {
                    e.preventDefault();
                    setLocalAuthMsg(null);
                    onClearAuthError?.();
                    const idClean = identifier.trim();
                    if (!idClean) {
                      setLocalAuthMsg({ type: 'err', text: 'Entrez votre adresse e-mail ou identifiant unique.' });
                      return;
                    }
                    if (authTab === 'register' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(idClean)) {
                      setLocalAuthMsg({ type: 'err', text: 'Adresse e-mail invalide. Vérifiez son orthographe (ex : nom@domaine.com).' });
                      return;
                    }
                    if (authTab === 'reset') {
                      if (!onPasswordReset || resetLoading) return;
                      setResetLoading(true);
                      try {
                        const res = await onPasswordReset(idClean);
                        setLocalAuthMsg({ type: res.ok ? 'ok' : 'err', text: res.message });
                      } catch {
                        setLocalAuthMsg({ type: 'err', text: 'Impossible d’envoyer le lien pour le moment.' });
                      } finally {
                        setResetLoading(false);
                      }
                      return;
                    }
                    if (password.length < 6) {
                      setLocalAuthMsg({ type: 'err', text: 'Mot de passe requis (minimum 6 caractères).' });
                      return;
                    }
                    if (authTab === 'register' && password !== passwordConfirm) {
                      setLocalAuthMsg({ type: 'err', text: 'Les deux mots de passe ne correspondent pas.' });
                      return;
                    }
                    try {
                      await onEmailAuth({ mode: authTab, identifier: idClean, password });
                    } catch {
                      // L'erreur est déjà affichée via authError dans le composant parent.
                    }
                  }}
                >
                  <div className="space-y-1">
                    <label htmlFor="auth-identifier" className="block text-[11px] font-bold text-[#101828] dark:text-[#F1F5F9]">
                      {authTab === 'register'
                        ? 'Adresse e-mail'
                        : 'Adresse e-mail ou @identifiant unique'}
                    </label>
                    <input
                      id="auth-identifier"
                      type={authTab === 'register' ? 'email' : 'text'}
                      inputMode={authTab === 'register' ? 'email' : undefined}
                      value={identifier}
                      onChange={(e) => setIdentifier(e.target.value)}
                      placeholder={authTab === 'register' ? 'exemple@gmail.com' : 'exemple@gmail.com ou @identifiant'}
                      autoComplete={authTab === 'register' ? 'email' : 'username'}
                      autoCapitalize="none"
                      autoCorrect="off"
                      required
                      className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-[#111927] border border-[#E2E6EC] dark:border-[#1F2A3C] rounded-xl text-[#101828] dark:text-[#F1F5F9]"
                    />
                  </div>

                  {authTab !== 'reset' && (
                    <div className="space-y-1">
                      <label htmlFor="auth-password" className="block text-[11px] font-bold text-[#101828] dark:text-[#F1F5F9]">
                        Mot de passe
                      </label>
                      <input
                        id="auth-password"
                        type="password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Minimum 6 caractères"
                        autoComplete={authTab === 'register' ? 'new-password' : 'current-password'}
                        required
                        className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-[#111927] border border-[#E2E6EC] dark:border-[#1F2A3C] rounded-xl text-[#101828] dark:text-[#F1F5F9]"
                      />
                    </div>
                  )}

                  {authTab === 'register' && (
                    <div className="space-y-1">
                      <label htmlFor="auth-password-confirm" className="block text-[11px] font-bold text-[#101828] dark:text-[#F1F5F9]">
                        Confirmer le mot de passe
                      </label>
                      <input
                        id="auth-password-confirm"
                        type="password"
                        value={passwordConfirm}
                        onChange={(e) => setPasswordConfirm(e.target.value)}
                        placeholder="Répétez le mot de passe"
                        autoComplete="new-password"
                        required
                        className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-[#111927] border border-[#E2E6EC] dark:border-[#1F2A3C] rounded-xl text-[#101828] dark:text-[#F1F5F9]"
                      />
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={authLoading || resetLoading}
                    className="w-full py-3 px-5 bg-[#0F4C81] hover:bg-[#0B3A63] dark:bg-[#38BDF8] dark:text-[#0B111B] disabled:opacity-50 text-white text-sm font-bold rounded-xl transition-colors flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Lock className="w-4 h-4" />
                    <span>
                      {authLoading
                        ? 'Vérification...'
                        : resetLoading
                        ? 'Envoi en cours...'
                        : authTab === 'login'
                        ? 'Se connecter'
                        : authTab === 'register'
                        ? 'Créer mon compte'
                        : 'Envoyer le lien de récupération'}
                    </span>
                  </button>
                </form>
              )}

              <div className="relative py-1 text-center text-[11px] text-[#64748B]">
                <span className="px-2 bg-[#F7F8FA] dark:bg-[#182235] relative z-10">ou continuer avec</span>
                <div className="absolute inset-x-0 top-1/2 border-t border-[#E2E6EC] dark:border-[#1F2A3C]" />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => onGoogleLogin('login')}
                  disabled={authLoading}
                  className="py-2.5 px-3 bg-white dark:bg-[#111927] border border-[#E2E6EC] dark:border-[#1F2A3C] hover:border-[#0F4C81]/40 text-[#101828] dark:text-[#F1F5F9] text-xs font-bold rounded-xl flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <UserCheck className="w-3.5 h-3.5 text-[#0F4C81] dark:text-[#38BDF8]" />
                  <span>Google (Connexion)</span>
                </button>
                <button
                  type="button"
                  onClick={() => onGoogleLogin('register')}
                  disabled={authLoading}
                  className="py-2.5 px-3 bg-[#047857] hover:bg-[#065F46] text-white text-xs font-bold rounded-xl flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <span>Google (Inscription)</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {isGoogleAuthenticated && authIntent === 'login' && (
                <div className="p-4 bg-amber-50 dark:bg-amber-950/50 border border-amber-300 dark:border-amber-800 rounded-xl space-y-2.5">
                  <div className="flex items-start gap-2.5">
                    <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                    <div className="space-y-1 text-xs text-amber-950 dark:text-amber-100">
                      <div className="font-bold">
                        Aucun dossier trouvé pour {authProviderIsGoogle ? 'ce compte Google' : 'ce compte'} ({maskEmailForDisplay(userEmail)})
                      </div>
                      <p className="text-amber-900/90 dark:text-amber-200/90 leading-relaxed">
                        Si vous vous êtes déjà inscrit sur un autre appareil, vous avez peut-être utilisé une autre adresse. Changez de compte ci-dessous, ou finalisez votre inscription unique si c’est votre première fois.
                      </p>
                    </div>
                  </div>
                  {onSwitchGoogleAccount && (
                    <button
                      type="button"
                      onClick={onSwitchGoogleAccount}
                      disabled={authLoading}
                      className="px-3.5 py-2 bg-white dark:bg-[#111927] border border-amber-400 dark:border-amber-700 text-amber-950 dark:text-amber-100 text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>{authProviderIsGoogle ? 'Changer de compte Google' : 'Changer de compte'}</span>
                    </button>
                  )}
                </div>
              )}

              {isGoogleAuthenticated && authIntent !== 'login' && (
                <div className="p-3 bg-[#0F4C81]/8 dark:bg-[#38BDF8]/10 border border-[#0F4C81]/25 dark:border-[#38BDF8]/30 rounded-xl text-xs space-y-2 text-[#101828] dark:text-[#F1F5F9]">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-2">
                      <Lock className="w-4 h-4 text-[#0F4C81] dark:text-[#38BDF8] shrink-0 mt-0.5" />
                      <span>
                        Compte connecté (<strong>{maskEmailForDisplay(userEmail)}</strong> · adresse masquée pour votre sécurité). Inscription unique à vie.
                      </span>
                    </div>
                    {onSwitchGoogleAccount && (
                      <button
                        type="button"
                        onClick={onSwitchGoogleAccount}
                        disabled={authLoading}
                        className="text-[#0F4C81] dark:text-[#38BDF8] font-semibold hover:underline shrink-0 cursor-pointer"
                      >
                        Changer
                      </button>
                    )}
                  </div>
                  {!emailVerified && (
                    <div className="pt-2 border-t border-[#0F4C81]/15 dark:border-[#38BDF8]/20 text-[11px] space-y-1.5 text-[#334155] dark:text-[#CBD5E1]">
                      <p>
                        Un lien de vérification a été envoyé à votre adresse e-mail. Vous pouvez finaliser votre dossier maintenant, puis cliquer sur ce lien pour activer la synchronisation cloud complète.
                      </p>
                      <div className="flex flex-wrap items-center gap-2">
                        {onResendVerification && (
                          <button
                            type="button"
                            disabled={verifyBusy}
                            onClick={async () => {
                              setVerifyBusy(true);
                              try {
                                await onResendVerification();
                                setVerifyMsg('Lien de vérification renvoyé.');
                              } catch {
                                setVerifyMsg('Patienter quelques instants avant de renvoyer.');
                              } finally {
                                setVerifyBusy(false);
                              }
                            }}
                            className="px-2.5 py-1 rounded-lg bg-white dark:bg-[#111927] border border-[#CBD5E1] dark:border-[#334155] font-semibold cursor-pointer disabled:opacity-50"
                          >
                            Renvoyer l’e-mail
                          </button>
                        )}
                        {onRefreshVerification && (
                          <button
                            type="button"
                            disabled={verifyBusy}
                            onClick={async () => {
                              setVerifyBusy(true);
                              try {
                                const ok = await onRefreshVerification();
                                setVerifyMsg(ok ? 'Adresse e-mail vérifiée !' : 'Pas encore vérifiée. Ouvrez le lien reçu par e-mail.');
                              } finally {
                                setVerifyBusy(false);
                              }
                            }}
                            className="px-2.5 py-1 rounded-lg bg-[#0F4C81] dark:bg-[#38BDF8] text-white dark:text-[#0B111B] font-semibold cursor-pointer disabled:opacity-50"
                          >
                            J’ai vérifié mon e-mail
                          </button>
                        )}
                        {verifyMsg && <span className="font-semibold text-[#0F4C81] dark:text-[#38BDF8]">{verifyMsg}</span>}
                      </div>
                    </div>
                  )}
                </div>
              )}



              {authError && (
                <div className="p-3 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 rounded-xl text-xs text-red-800 dark:text-red-300 flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
                  <span>{authError}</span>
                </div>
              )}

              <div className="space-y-1.5">
                <label htmlFor="learner-name" className="block text-xs font-semibold text-[#101828] dark:text-[#F1F5F9]">
                  Votre Nom Complet Réel (affiché sur vos futurs certificats internes AEHS)
                </label>
                <input
                  id="learner-name"
                  type="text"
                  maxLength={80}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ex: Prénom Nom"
                  className="w-full px-4 py-3 text-sm bg-[#F7F8FA] dark:bg-[#182235] border border-[#E2E6EC] dark:border-[#1F2A3C] rounded-xl text-[#101828] dark:text-[#F1F5F9] focus:outline-none focus:ring-2 focus:ring-[#0F4C81] dark:focus:ring-[#38BDF8] focus:bg-white dark:focus:bg-[#111927] transition-colors"
                  required
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label htmlFor="learner-dob" className="block text-xs font-semibold text-[#101828] dark:text-[#F1F5F9]">
                    Date de naissance réelle (protection mineurs)
                  </label>
                  <input
                    id="learner-dob"
                    type="date"
                    value={birthDate}
                    onChange={(e) => setBirthDate(e.target.value)}
                    className="w-full px-3 py-2.5 text-xs bg-[#F7F8FA] dark:bg-[#182235] border border-[#E2E6EC] dark:border-[#1F2A3C] rounded-xl text-[#101828] dark:text-[#F1F5F9]"
                    required
                  />
                </div>

                {!isMinorProtected ? (
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <label htmlFor="learner-username" className="font-semibold text-[#101828] dark:text-[#F1F5F9] flex items-center gap-1">
                        <AtSign className="w-3.5 h-3.5 text-[#0F4C81] dark:text-[#38BDF8]" />
                        <span>Identifiant unique @username</span>
                      </label>
                      {usernameCheck.checking ? (
                        <span className="text-[11px] text-[#0F4C81] dark:text-[#38BDF8] flex items-center gap-1">
                          <Loader2 className="w-3 h-3 animate-spin" /> Vérification...
                        </span>
                      ) : usernameCheck.available && usernameCheck.clean ? (
                        <span className="text-[11px] font-semibold text-[#047857] dark:text-[#10B981] flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3" /> Disponible & unique
                        </span>
                      ) : usernameCheck.reason ? (
                        <span className="text-[11px] font-semibold text-[#B45309] dark:text-[#F59E0B] truncate max-w-[180px]">
                          {usernameCheck.reason}
                        </span>
                      ) : null}
                    </div>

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
                      className={`w-full px-3 py-2.5 text-xs bg-[#F7F8FA] dark:bg-[#182235] border rounded-xl text-[#101828] dark:text-[#F1F5F9] transition-colors ${
                        usernameCheck.available && usernameCheck.clean
                          ? 'border-[#047857] dark:border-[#10B981]'
                          : usernameCheck.reason
                          ? 'border-[#B45309] dark:border-[#F59E0B]'
                          : 'border-[#E2E6EC] dark:border-[#1F2A3C]'
                      }`}
                    />

                    {availableSuggestions.length > 0 && (
                      <div className="space-y-1 pt-1">
                        <div className="text-[10px] text-[#475467] dark:text-[#94A3B8] flex items-center justify-between">
                          <span>Suggestions uniques en temps réel :</span>
                          {hasManuallyCustomizedUsername && (
                            <button
                              type="button"
                              onClick={() => {
                                setHasManuallyCustomizedUsername(false);
                                setUsername(availableSuggestions[0] || sanitizeUsername(name));
                              }}
                              className="text-[10px] text-[#0F4C81] dark:text-[#38BDF8] hover:underline cursor-pointer"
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
                                    : 'bg-[#F7F8FA] dark:bg-[#182235] hover:border-[#0F4C81]/40 text-[#101828] dark:text-[#F1F5F9] border border-[#E2E6EC] dark:border-[#1F2A3C]'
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
                      <strong>Mode Enfant Renforcé ({computedRealAge} ans · 2–12 ans) :</strong> interface simplifiée, modération stricte, aucun classement public, aucune image conservée et aucun suivi non sollicité.
                    </span>
                  </div>
                )}
              </div>

              <div className="space-y-1.5">
                <label htmlFor="learner-bio" className="block text-xs font-semibold text-[#101828] dark:text-[#F1F5F9]">
                  Vision / Biographie courte (optionnel)
                </label>
                <input
                  id="learner-bio"
                  type="text"
                  maxLength={400}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="Ex : Ambition d’entrepreneur, analyste ou bâtisseur..."
                  className="w-full px-4 py-2.5 text-xs bg-[#F7F8FA] dark:bg-[#182235] border border-[#E2E6EC] dark:border-[#1F2A3C] rounded-xl text-[#101828] dark:text-[#F1F5F9] focus:outline-none focus:ring-2 focus:ring-[#0F4C81] dark:focus:ring-[#38BDF8] focus:bg-white dark:focus:bg-[#111927] transition-colors"
                />
              </div>

              <div className="p-3.5 rounded-xl bg-[#0F4C81]/8 dark:bg-[#38BDF8]/10 border border-[#0F4C81]/25 dark:border-[#38BDF8]/30 space-y-1">
                <div className="text-xs font-bold text-[#101828] dark:text-[#F1F5F9] flex items-center justify-between gap-2">
                  <span>Âge de démarrage virtuel en 1re Année Maternelle : 2 ans</span>
                  <span className="text-[11px] font-mono font-bold text-[#0F4C81] dark:text-[#38BDF8]">
                    Palier 1/16
                  </span>
                </div>
                <p className="text-[11px] text-[#475467] dark:text-[#94A3B8] leading-relaxed">
                  Tout apprenant commence son parcours virtuel à <strong>2 ans</strong> (jamais 3 ans), quel que soit son âge réel : il s’agit uniquement du point de départ académique dans l’application.
                </p>
              </div>

              {computedRealAge < 18 && (
                <label className="flex items-start gap-2.5 p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 text-[11px] text-amber-950 dark:text-amber-100 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={parentalConsent}
                    onChange={(e) => setParentalConsent(e.target.checked)}
                    className="mt-0.5 rounded border-amber-500 text-[#0F4C81]"
                    required
                  />
                  <span>
                    <strong>Accord parental requis ({computedRealAge} ans) :</strong> je confirme être un parent ou représentant légal autorisant la création de ce compte éducatif et l’acceptation des CGU.
                  </span>
                </label>
              )}

              <div className="grid grid-cols-2 gap-4 pt-2 border-t border-[#E2E6EC] dark:border-[#1F2A3C] text-xs text-[#475467] dark:text-[#94A3B8]">
                <div className="flex items-start gap-2">
                  <Clock className="w-4 h-4 text-[#0F4C81] dark:text-[#38BDF8] shrink-0 mt-0.5" />
                  <span>Compte à vie · Aucune réinitialisation</span>
                </div>
                <div className="flex items-start gap-2">
                  <BookOpen className="w-4 h-4 text-[#047857] dark:text-[#10B981] shrink-0 mt-0.5" />
                  <span>16 paliers jusqu’au Doctorat & Carrière</span>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting || authLoading || (computedRealAge < 18 && !parentalConsent)}
                className="w-full py-3.5 px-6 bg-[#0F4C81] hover:bg-[#0B3A63] dark:bg-[#38BDF8] dark:text-[#0B111B] disabled:opacity-60 text-white text-sm font-bold rounded-xl transition-colors flex items-center justify-center gap-2 cursor-pointer"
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

        {/* Right: Atelier Early Childhood Visual */}
        <div className="relative min-h-[320px] lg:min-h-full bg-[#F7F8FA] dark:bg-[#182235]">
          <img
            src={earlyAtelierImg}
            alt="Atelier Montessori et d'éveil maternel AEHS"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0B111B]/85 via-[#0B111B]/30 to-transparent flex flex-col justify-end p-8 text-white">
            <div className="text-xs font-mono font-semibold text-[#38BDF8] mb-1">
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
