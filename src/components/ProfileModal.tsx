import React, { useState, useEffect, useRef } from 'react';
import QRCode from 'qrcode';
import { ACADEMIC_STAGES, SECONDARY_OPTIONS, AcademicStage, SkillDomain } from '../data/curriculumData';
import { VirtualLifeState } from '../types/virtualLife';
import { BrandLogo } from './BrandLogo';
import { AcademicArchivePanel } from './AcademicArchivePanel';
import { ReferralPanel } from './ReferralPanel';
import { useI18n } from '../contexts/I18nContext';
import { formatFrenchCount } from '../utils/frenchGrammar';
import { maskEmailForDisplay } from '../utils/safetyGuards';
import { buildLearnerDiagnosticSnapshot, DURABLE_MASTERY_LABELS } from '../utils/adaptiveLearningEngine';
import {
  COGNITIVE_BAND_LABELS,
  computeCognitiveDimensionScores,
  resolveCognitiveBand,
} from '../utils/cognitiveDimensions';
import { DIFFICULTY_LABELS, loadIntelligenceGameProfile } from '../utils/intelligenceGameEngine';
import {
  sanitizePhotoUrl,
  sanitizeLinkedinUrl,
  buildDeterministicCertCode,
  publishPublicCertificate,
} from '../firebase';
import {
  User,
  Award,
  X,
  Clock,
  Cloud,
  LogOut,
  Printer,
  BarChart3,
  CheckCircle2,
  Camera,
  Trash2,
  Trophy,
  FileText,
  ExternalLink,
  MapPin,
  Briefcase,
  Sparkles,
} from 'lucide-react';

interface ProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  ownerUid: string;
  life: VirtualLifeState;
  totalHoursCompleted: number;
  isGoogleLinked: boolean;
  userEmail?: string | null;
  onSignOut: () => void;
  onGoogleLogin?: () => void;
  onUpdateProfile: (updates: {
    learnerName: string;
    bio: string;
    photoUrl: string;
    headline: string;
    location: string;
    linkedinUrl: string;
  }) => void;
  onToggleLeaderboardOptIn: (optIn: boolean) => void;
  onUpdateStudyCadence?: (updates: {
    studyCadence: NonNullable<VirtualLifeState['studyCadence']>;
    justifiedPause: NonNullable<VirtualLifeState['justifiedPause']>;
  }) => void;
  onRequestIdToken?: () => Promise<string | null>;
}

const CAREER_LABELS: Record<string, string> = {
  salarie: 'Cadre Salarié & Directeur Financier',
  entrepreneur: 'Entrepreneur PDG & Fondateur',
  homme_etat: 'Professeur, Formateur & Homme d’État',
};

export const ProfileModal: React.FC<ProfileModalProps> = ({
  isOpen,
  onClose,
  ownerUid,
  life,
  totalHoursCompleted,
  isGoogleLinked,
  userEmail,
  onSignOut,
  onGoogleLogin,
  onUpdateProfile,
  onToggleLeaderboardOptIn,
  onUpdateStudyCadence,
  onRequestIdToken,
}) => {
  const { t } = useI18n();
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const [activeTab, setActiveTab] = useState<'account' | 'cv' | 'analytics' | 'certificates' | 'archives' | 'referral'>('account');
  const [sessionsPerWeek, setSessionsPerWeek] = useState<3 | 4 | 5>(life.studyCadence?.sessionsPerWeek || 4);
  const [minutesPerSession, setMinutesPerSession] = useState<25 | 30 | 35 | 40 | 45>(life.studyCadence?.minutesPerSession || 35);
  const [remindersEnabled, setRemindersEnabled] = useState<boolean>(life.studyCadence?.remindersEnabled ?? true);
  const [pauseActive, setPauseActive] = useState<boolean>(life.justifiedPause?.active ?? false);
  const [pauseCategory, setPauseCategory] = useState<'travail' | 'sante' | 'famille' | 'examens_externes' | 'autre'>(
    life.justifiedPause?.reason || 'autre'
  );
  const [pauseNote, setPauseNote] = useState<string>(life.justifiedPause?.note || '');
  const [cadenceSaved, setCadenceSaved] = useState(false);
  const [editingName, setEditingName] = useState(life.learnerName);
  const [editingBio, setEditingBio] = useState(life.bio || '');
  const [editingPhotoUrl, setEditingPhotoUrl] = useState(life.photoUrl || '');
  const [editingHeadline, setEditingHeadline] = useState(life.headline || '');
  const [editingLocation, setEditingLocation] = useState(life.location || '');
  const [editingLinkedinUrl, setEditingLinkedinUrl] = useState(life.linkedinUrl || '');
  const [formError, setFormError] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState(false);
  const [previewCertStage, setPreviewCertStage] = useState<AcademicStage | null>(null);
  const [certQrDataUrl, setCertQrDataUrl] = useState<string>('');
  const [certCodeLabel, setCertCodeLabel] = useState<string>('');

  useEffect(() => {
    setEditingName(life.learnerName);
    setEditingBio(life.bio || '');
    setEditingPhotoUrl(life.photoUrl || '');
    setEditingHeadline(life.headline || '');
    setEditingLocation(life.location || '');
    setEditingLinkedinUrl(life.linkedinUrl || '');
    setFormError(null);
  }, [
    life.learnerName,
    life.bio,
    life.photoUrl,
    life.headline,
    life.location,
    life.linkedinUrl,
    isOpen,
  ]);

  useEffect(() => {
    if (!previewCertStage || !ownerUid) {
      setCertQrDataUrl('');
      setCertCodeLabel('');
      return;
    }
    const code = buildDeterministicCertCode(ownerUid, previewCertStage.id);
    setCertCodeLabel(code);
    const verifyUrl = `${window.location.origin}/?cert=${encodeURIComponent(code)}`;
    QRCode.toDataURL(verifyUrl, { width: 140, margin: 1 })
      .then((url) => setCertQrDataUrl(url))
      .catch(() => setCertQrDataUrl(''));

    publishPublicCertificate({
      certCode: code,
      ownerUid,
      holderName: life.learnerName,
      milestoneTitle: previewCertStage.milestoneTitle,
      stageTitle: previewCertStage.title,
      totalHours: totalHoursCompleted,
      issuedYear: life.schoolYear,
    }).catch(() => {});
  }, [previewCertStage, ownerUid, life.learnerName, totalHoursCompleted, life.schoolYear]);

  // Automatically ensure earned diplomas are registered in public verification registry
  useEffect(() => {
    if (!isOpen || activeTab !== 'certificates' || !ownerUid) return;
    const stageCurr =
      ACADEMIC_STAGES.find((s) => s.id === life.currentStageId) || ACADEMIC_STAGES[0];
    const earned = ACADEMIC_STAGES.filter(
      (s) =>
        s.order < stageCurr.order ||
        (s.courses.length > 0 &&
          s.courses.every((c) => life.completedCourseIds.includes(c.id)) &&
          (!s.hasJuryDefense || life.passedJuryStageIds.includes(s.id)))
    );
    earned.forEach((st) => {
      const code = buildDeterministicCertCode(ownerUid, st.id);
      publishPublicCertificate({
        certCode: code,
        ownerUid,
        holderName: life.learnerName,
        milestoneTitle: st.milestoneTitle,
        stageTitle: st.title,
        totalHours: totalHoursCompleted,
        issuedYear: life.schoolYear,
      }).catch(() => {});
    });
  }, [
    isOpen,
    activeTab,
    ownerUid,
    life.currentStageId,
    life.completedCourseIds,
    life.passedJuryStageIds,
    life.learnerName,
    totalHoursCompleted,
    life.schoolYear,
  ]);

  if (!isOpen) return null;

  const currentStage =
    ACADEMIC_STAGES.find((s) => s.id === life.currentStageId) || ACADEMIC_STAGES[0];
  const earnedStages = ACADEMIC_STAGES.filter(
    (s) =>
      s.order < currentStage.order ||
      (s.courses.length > 0 &&
        s.courses.every((c) => life.completedCourseIds.includes(c.id)) &&
        (!s.hasJuryDefense || life.passedJuryStageIds.includes(s.id)))
  );

  const chosenOptionObj = SECONDARY_OPTIONS.find((o) => o.id === life.chosenOption);

  const domainHours: Record<SkillDomain, number> = {
    langage: 0,
    logique: 0,
    economie: 0,
    social: 0,
  };

  ACADEMIC_STAGES.forEach((st) => {
    st.courses.forEach((course) => {
      const hours = course.sessions
        .filter((ses) => life.completedSessionIds.includes(ses.id))
        .reduce((acc, ses) => acc + ses.durationHours, 0);
      domainHours[course.skillDomain] += hours;
    });
  });

  const domainMeta: { key: SkillDomain; label: string; score: number; color: string }[] = [
    { key: 'langage', label: 'Langage & Expression', score: life.skills.langage, color: 'bg-[#0F4C81] dark:bg-[#38BDF8]' },
    { key: 'logique', label: 'Logique & Calcul', score: life.skills.logique, color: 'bg-[#047857]' },
    { key: 'economie', label: 'Gestion & Économie', score: life.skills.economie, color: 'bg-[#B45309]' },
    { key: 'social', label: 'Vie Sociale, Droit & État', score: life.skills.social, color: 'bg-[#475569] dark:bg-[#94A3B8]' },
  ];

  const strongestDomain = [...domainMeta].sort((a, b) => b.score - a.score)[0];

  const buildLinkedinCertHref = (stage: AcademicStage) => {
    const code = buildDeterministicCertCode(ownerUid, stage.id);
    const verifyUrl = `${window.location.origin}/?cert=${encodeURIComponent(code)}`;
    const params = new URLSearchParams({
      startTask: 'CERTIFICATION_NAME',
      name: `${stage.milestoneTitle} (${stage.title})`,
      organizationName: 'Académie d’Excellence & Hautes Sciences (AEHS)',
      issueYear: String(new Date().getFullYear()),
      issueMonth: String(new Date().getMonth() + 1),
      certId: code,
      certUrl: verifyUrl,
    });
    return `https://www.linkedin.com/profile/add?${params.toString()}`;
  };

  const buildFacebookShareHref = (stage: AcademicStage) => {
    const code = buildDeterministicCertCode(ownerUid, stage.id);
    const verifyUrl = `${window.location.origin}/?cert=${encodeURIComponent(code)}`;
    const quote = `Je viens de valider « ${stage.milestoneTitle} » (${stage.title}) sur l’Académie AEHS ! Code vérifiable : ${code}`;
    return `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(verifyUrl)}&quote=${encodeURIComponent(quote)}`;
  };

  const buildWhatsAppShareHref = (stage: AcademicStage) => {
    const code = buildDeterministicCertCode(ownerUid, stage.id);
    const verifyUrl = `${window.location.origin}/?cert=${encodeURIComponent(code)}`;
    const text = `Je viens de valider « ${stage.milestoneTitle} » (${stage.title}) sur l’Académie AEHS ! Vérifier mon diplôme (code ${code}) : ${verifyUrl}`;
    return `https://wa.me/?text=${encodeURIComponent(text)}`;
  };

  const ensurePublicCertPublished = (stage: AcademicStage) => {
    const code = buildDeterministicCertCode(ownerUid, stage.id);
    publishPublicCertificate({
      certCode: code,
      ownerUid,
      holderName: life.learnerName,
      milestoneTitle: stage.milestoneTitle,
      stageTitle: stage.title,
      totalHours: totalHoursCompleted,
      issuedYear: life.schoolYear,
    }).catch(() => {});
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormError(null);
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setFormError('Veuillez sélectionner une image JPEG, PNG ou WebP.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const size = 160;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);

        const dataUri = canvas.toDataURL('image/jpeg', 0.78);
        if (dataUri.length > 38000) {
          setFormError('L’image compressée reste trop volumineuse. Choisissez une autre photo.');
          return;
        }
        setEditingPhotoUrl(dataUri);
      };
      if (typeof reader.result === 'string') {
        img.src = reader.result;
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedName = editingName.trim().slice(0, 80) || life.learnerName;
    const cleanedBio = editingBio.trim().slice(0, 400);
    const cleanedPhoto = sanitizePhotoUrl(editingPhotoUrl);
    if (editingPhotoUrl.trim() && !cleanedPhoto) {
      setFormError('URL photo invalide : utilisez un lien https:// valide ou importez une image.');
      return;
    }
    const cleanedLinkedin = sanitizeLinkedinUrl(editingLinkedinUrl);
    if (editingLinkedinUrl.trim() && !cleanedLinkedin) {
      setFormError(
        'Lien LinkedIn invalide : il doit commencer par https://linkedin.com/... ou https://www.linkedin.com/...'
      );
      return;
    }

    setFormError(null);
    onUpdateProfile({
      learnerName: cleanedName,
      bio: cleanedBio,
      photoUrl: cleanedPhoto,
      headline: editingHeadline.trim().slice(0, 120),
      location: editingLocation.trim().slice(0, 80),
      linkedinUrl: cleanedLinkedin,
    });
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2500);
  };

  const handlePrintCertificate = (stage: AcademicStage) => {
    setPreviewCertStage(stage);
    setTimeout(() => {
      window.print();
    }, 300);
  };

  useEffect(() => {
    if (!isOpen) return;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const node = dialogRef.current;
    node?.focus();
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
        return;
      }
      if (e.key === 'Tab' && node) {
        const focusable = node.querySelectorAll<HTMLElement>(
          'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])'
        );
        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      previouslyFocused?.focus();
    };
  }, [isOpen, onClose]);

  const safePreviewPhoto = sanitizePhotoUrl(editingPhotoUrl);
  const safeSavedPhoto = sanitizePhotoUrl(life.photoUrl);
  const safeSavedLinkedin = sanitizeLinkedinUrl(life.linkedinUrl);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-xs p-4">
      <div
        ref={dialogRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={`Dossier de ${life.learnerName}`}
        className="bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] rounded-2xl w-full max-w-3xl max-h-[90vh] overflow-hidden flex flex-col shadow-xl"
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-[#D9E1EC] dark:border-[#243146] flex items-center justify-between no-print">
          <div className="flex items-center gap-3">
            {safeSavedPhoto ? (
              <img
                src={safeSavedPhoto}
                alt={life.learnerName}
                referrerPolicy="no-referrer"
                className="w-11 h-11 rounded-xl object-cover border border-[#D9E1EC] dark:border-[#243146]"
              />
            ) : (
              <div className="w-11 h-11 rounded-xl bg-[#EBF3FA] dark:bg-[#162B44] text-[#0F4C81] dark:text-[#38BDF8] flex items-center justify-center font-bold">
                <User className="w-5 h-5" />
              </div>
            )}
            <div>
              <h2 className="font-display text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                Dossier de {life.learnerName}
              </h2>
              <p className="text-xs text-[#475569] dark:text-[#94A3B8]">
                {life.age} ans · {currentStage.title}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-[#475569] hover:text-[#0F172A] dark:text-[#94A3B8] dark:hover:text-[#F1F5F9] rounded-xl hover:bg-[#EFF3F8] dark:hover:bg-[#182235] cursor-pointer"
            aria-label="Fermer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="px-6 border-b border-[#D9E1EC] dark:border-[#243146] flex items-center gap-6 text-xs font-semibold overflow-x-auto no-print">
          <button
            type="button"
            onClick={() => {
              setActiveTab('account');
              setPreviewCertStage(null);
            }}
            className={`py-3 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'account'
                ? 'border-[#0F4C81] dark:border-[#38BDF8] text-[#0F4C81] dark:text-[#38BDF8]'
                : 'border-transparent text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]'
            }`}
          >
            {t.profileTabAccount}
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab('cv');
              setPreviewCertStage(null);
            }}
            className={`py-3 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'cv'
                ? 'border-[#0F4C81] dark:border-[#38BDF8] text-[#0F4C81] dark:text-[#38BDF8]'
                : 'border-transparent text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]'
            }`}
          >
            {t.profileTabCv}
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab('analytics');
              setPreviewCertStage(null);
            }}
            className={`py-3 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'analytics'
                ? 'border-[#0F4C81] dark:border-[#38BDF8] text-[#0F4C81] dark:text-[#38BDF8]'
                : 'border-transparent text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]'
            }`}
          >
            {t.profileTabAnalytics}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('certificates')}
            className={`py-3 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'certificates'
                ? 'border-[#0F4C81] dark:border-[#38BDF8] text-[#0F4C81] dark:text-[#38BDF8]'
                : 'border-transparent text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]'
            }`}
          >
            {t.profileTabCerts} ({earnedStages.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('archives')}
            className={`py-3 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'archives'
                ? 'border-[#0F4C81] dark:border-[#38BDF8] text-[#0F4C81] dark:text-[#38BDF8]'
                : 'border-transparent text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]'
            }`}
          >
            {t.profileTabArchives}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('referral')}
            className={`py-3 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'referral'
                ? 'border-[#0F4C81] dark:border-[#38BDF8] text-[#0F4C81] dark:text-[#38BDF8]'
                : 'border-transparent text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]'
            }`}
          >
            {t.profileTabReferral}
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {activeTab === 'account' && (
            <>
              {/* Google Account Status */}
              <div className="p-4 bg-[#EFF3F8] dark:bg-[#0B111B] border border-[#D9E1EC] dark:border-[#243146] rounded-xl flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-start gap-3">
                  <Cloud className="w-5 h-5 text-[#0F4C81] dark:text-[#38BDF8] shrink-0 mt-0.5" />
                  <div className="space-y-0.5">
                    <div className="text-xs font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                      {isGoogleLinked
                        ? 'Compte vérifié via Google & synchronisé en temps réel'
                        : 'Mode Découverte locale (sauvegarde dans ce navigateur)'}
                    </div>
                    <p className="text-xs text-[#475569] dark:text-[#94A3B8]">
                      {isGoogleLinked && userEmail
                        ? `Session protégée active (${maskEmailForDisplay(userEmail)}). Vos diplômes, CV, bilans hebdomadaires et notes de jury sont sauvegardés.`
                        : 'Vos données sont sécurisées localement. Vous pouvez lier votre compte Google à tout moment pour certifier vos diplômes et apparaître au classement public.'}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {!isGoogleLinked && onGoogleLogin && (
                    <button
                      type="button"
                      onClick={onGoogleLogin}
                      className="px-3.5 py-2 bg-[#0F4C81] hover:bg-[#0B3B66] dark:bg-[#38BDF8] dark:hover:bg-[#0EA5E9] text-white dark:text-[#0B111B] text-xs font-semibold rounded-lg flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-amber-300 dark:text-[#0B111B]" />
                      <span>Lier mon compte Google</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={onSignOut}
                    className="px-3.5 py-2 bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] hover:bg-[#EFF3F8] dark:hover:bg-[#182235] text-[#0F172A] dark:text-[#F1F5F9] text-xs font-semibold rounded-xl flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>{isGoogleLinked ? 'Déconnexion' : 'Quitter la session'}</span>
                  </button>
                </div>
              </div>

              {/* Summary metrics */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3.5 bg-[#EFF3F8] dark:bg-[#0B111B] border border-[#D9E1EC] dark:border-[#243146] rounded-xl">
                  <div className="text-[11px] text-[#475569] dark:text-[#94A3B8]">Âge virtuel</div>
                  <div className="text-base font-mono font-bold text-[#0F172A] dark:text-[#F1F5F9] tabular-nums mt-0.5">
                    {life.age} ans
                  </div>
                </div>
                <div className="p-3.5 bg-[#EFF3F8] dark:bg-[#0B111B] border border-[#D9E1EC] dark:border-[#243146] rounded-xl">
                  <div className="text-[11px] text-[#475569] dark:text-[#94A3B8]">Heures d’étude</div>
                  <div className="text-base font-mono font-bold text-[#0F172A] dark:text-[#F1F5F9] tabular-nums mt-0.5 flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-[#0F4C81] dark:text-[#38BDF8]" />
                    {totalHoursCompleted}h
                  </div>
                </div>
                <div className="p-3.5 bg-[#EFF3F8] dark:bg-[#0B111B] border border-[#D9E1EC] dark:border-[#243146] rounded-xl">
                  <div className="text-[11px] text-[#475569] dark:text-[#94A3B8]">Jury validés</div>
                  <div className="text-base font-mono font-bold text-[#0F172A] dark:text-[#F1F5F9] tabular-nums mt-0.5">
                    {life.passedJuryStageIds.length}
                  </div>
                </div>
                <div className="p-3.5 bg-[#EFF3F8] dark:bg-[#0B111B] border border-[#D9E1EC] dark:border-[#243146] rounded-xl">
                  <div className="text-[11px] text-[#475569] dark:text-[#94A3B8]">Bilans hebdo</div>
                  <div className="text-base font-mono font-bold text-[#0F172A] dark:text-[#F1F5F9] tabular-nums mt-0.5">
                    {life.weeklyQuizzesCompleted || 0}
                  </div>
                </div>
              </div>

              {/* Editable Profile Form: Name, Photo, Headline, Location, LinkedIn, Bio */}
              <form
                onSubmit={handleSave}
                className="space-y-4 bg-[#EFF3F8] dark:bg-[#0B111B] border border-[#D9E1EC] dark:border-[#243146] rounded-xl p-5"
              >
                <div className="text-xs font-bold text-[#0F172A] dark:text-[#F1F5F9] uppercase tracking-wider">
                  Identité Officielle, CV & LinkedIn
                </div>

                {/* Photo upload & preview */}
                <div className="flex flex-wrap items-center gap-4">
                  {safePreviewPhoto ? (
                    <img
                      src={safePreviewPhoto}
                      alt="Aperçu profil"
                      referrerPolicy="no-referrer"
                      className="w-16 h-16 rounded-2xl object-cover border border-[#D9E1EC] dark:border-[#243146] bg-white dark:bg-[#111927]"
                    />
                  ) : (
                    <div className="w-16 h-16 rounded-2xl bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] flex items-center justify-center text-[#475569] dark:text-[#94A3B8]">
                      <Camera className="w-6 h-6" />
                    </div>
                  )}

                  <div className="flex-1 min-w-[200px] space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <label className="px-3 py-2 bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] hover:bg-[#EBF3FA] dark:hover:bg-[#182235] text-[#0F172A] dark:text-[#F1F5F9] text-xs font-semibold rounded-xl cursor-pointer inline-flex items-center gap-1.5">
                        <Camera className="w-3.5 h-3.5 text-[#0F4C81] dark:text-[#38BDF8]" />
                        <span>Importer une photo</span>
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          onChange={handlePhotoUpload}
                          className="hidden"
                        />
                      </label>
                      {editingPhotoUrl && (
                        <button
                          type="button"
                          onClick={() => setEditingPhotoUrl('')}
                          className="px-3 py-2 bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] hover:bg-red-50 dark:hover:bg-red-950/40 text-red-700 dark:text-red-400 text-xs font-semibold rounded-xl inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Retirer</span>
                        </button>
                      )}
                    </div>
                    <input
                      type="url"
                      value={editingPhotoUrl.startsWith('data:') ? '' : editingPhotoUrl}
                      onChange={(e) => setEditingPhotoUrl(e.target.value)}
                      placeholder="Ou coller un lien https:// de photo..."
                      className="w-full px-3 py-1.5 text-xs bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] rounded-lg text-[#0F172A] dark:text-[#F1F5F9]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1">
                      Nom complet réel (affiché sur vos diplômes & CV)
                    </label>
                    <input
                      type="text"
                      maxLength={80}
                      value={editingName}
                      onChange={(e) => setEditingName(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] rounded-xl text-[#0F172A] dark:text-[#F1F5F9] focus:outline-none focus:ring-2 focus:ring-[#0F4C81] dark:focus:ring-[#38BDF8]"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1">
                      Ville & Pays (CV)
                    </label>
                    <input
                      type="text"
                      maxLength={80}
                      value={editingLocation}
                      onChange={(e) => setEditingLocation(e.target.value)}
                      placeholder="Ex : Kinshasa, RDC"
                      className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] rounded-xl text-[#0F172A] dark:text-[#F1F5F9] focus:outline-none focus:ring-2 focus:ring-[#0F4C81] dark:focus:ring-[#38BDF8]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1">
                      Titre Professionnel / Spécialité (CV)
                    </label>
                    <input
                      type="text"
                      maxLength={120}
                      value={editingHeadline}
                      onChange={(e) => setEditingHeadline(e.target.value)}
                      placeholder="Ex : Spécialiste Entrepreneuriat EGPME & Finance OHADA"
                      className="w-full px-3.5 py-2.5 text-xs bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] rounded-xl text-[#0F172A] dark:text-[#F1F5F9] focus:outline-none focus:ring-2 focus:ring-[#0F4C81] dark:focus:ring-[#38BDF8]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1">
                      Profil LinkedIn (https://www.linkedin.com/...)
                    </label>
                    <input
                      type="url"
                      maxLength={240}
                      value={editingLinkedinUrl}
                      onChange={(e) => setEditingLinkedinUrl(e.target.value)}
                      placeholder="https://www.linkedin.com/in/votre-profil"
                      className="w-full px-3.5 py-2.5 text-xs bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] rounded-xl text-[#0F172A] dark:text-[#F1F5F9] focus:outline-none focus:ring-2 focus:ring-[#0F4C81] dark:focus:ring-[#38BDF8]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1">
                    Biographie & Vision (Ambition académique, entrepreneuriale ou d’État)
                  </label>
                  <textarea
                    rows={3}
                    maxLength={400}
                    value={editingBio}
                    onChange={(e) => setEditingBio(e.target.value)}
                    placeholder="Ex : Futur bâtisseur d’entreprise, professeur et serviteur de l’État..."
                    className="w-full px-3.5 py-2 text-xs bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] rounded-xl text-[#0F172A] dark:text-[#F1F5F9] focus:outline-none focus:ring-2 focus:ring-[#0F4C81] dark:focus:ring-[#38BDF8]"
                  />
                </div>

                {formError && <div className="text-xs text-red-700 dark:text-red-400">{formError}</div>}

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    {savedNotice && (
                      <span className="text-xs text-[#047857] dark:text-emerald-400 font-semibold">
                        Profil et CV mis à jour et synchronisés en temps réel.
                      </span>
                    )}
                  </div>
                  <button
                    type="submit"
                    className="px-5 py-2.5 bg-[#0F4C81] hover:bg-[#0B3B66] dark:bg-[#38BDF8] dark:hover:bg-[#0EA5E9] text-white dark:text-[#0B111B] text-xs font-semibold rounded-lg cursor-pointer whitespace-nowrap shrink-0"
                  >
                    Enregistrer mon profil
                  </button>
                </div>
              </form>

              {/* Rythme souple d'apprentissage & Pauses justifiées (Ch. 10.3 & 15.5) */}
              <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl space-y-3 text-xs">
                <div>
                  <div className="font-bold text-slate-900 dark:text-slate-100">
                    Organisation souple &amp; Pauses justifiées sans sanction financière (Ch. 10.3 &amp; 15.5)
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Rythme indicatif adaptable : 3 à 5 séances/semaine de 25 à 45 min. L’absence ou la pause justifiée (travail, santé, famille) ne déclenche jamais aucune sanction ni perte financière.
                  </p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <label className="space-y-1">
                    <span className="font-semibold block">Séances / semaine (3–5)</span>
                    <select
                      value={sessionsPerWeek}
                      onChange={(e) => setSessionsPerWeek(Number(e.target.value) as 3 | 4 | 5)}
                      className="w-full px-3 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                    >
                      <option value={3}>3 séances / semaine</option>
                      <option value={4}>4 séances / semaine</option>
                      <option value={5}>5 séances / semaine</option>
                    </select>
                  </label>
                  <label className="space-y-1">
                    <span className="font-semibold block">Durée / séance (25–45 min)</span>
                    <select
                      value={minutesPerSession}
                      onChange={(e) => setMinutesPerSession(Number(e.target.value) as 25 | 30 | 35 | 40 | 45)}
                      className="w-full px-3 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                    >
                      <option value={25}>25 min</option>
                      <option value={30}>30 min</option>
                      <option value={35}>35 min</option>
                      <option value={40}>40 min</option>
                      <option value={45}>45 min</option>
                    </select>
                  </label>
                  <label className="flex items-center gap-2 pt-4 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={remindersEnabled}
                      onChange={(e) => setRemindersEnabled(e.target.checked)}
                    />
                    <span>Rappels doux activés</span>
                  </label>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={pauseActive}
                      onChange={(e) => setPauseActive(e.target.checked)}
                    />
                    <span>Activer une pause justifiée (mise en veille sans pénalité)</span>
                  </label>
                  <select
                    value={pauseCategory}
                    onChange={(e) =>
                      setPauseCategory(
                        e.target.value as 'travail' | 'sante' | 'famille' | 'examens_externes' | 'autre'
                      )
                    }
                    className="px-3 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                  >
                    <option value="travail">Travail / Stage</option>
                    <option value="sante">Santé / Repos</option>
                    <option value="famille">Obligations familiales</option>
                    <option value="examens_externes">Examens externes</option>
                    <option value="autre">Autre motif proportionné</option>
                  </select>
                  <input
                    type="text"
                    placeholder="Précision optionnelle"
                    value={pauseNote}
                    onChange={(e) => setPauseNote(e.target.value)}
                    className="px-3 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                  />
                </div>
                <div className="flex items-center justify-between gap-2">
                  {cadenceSaved ? (
                    <span className="text-emerald-700 dark:text-emerald-400 font-semibold">
                      Préférences de rythme enregistrées.
                    </span>
                  ) : (
                    <span />
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      onUpdateStudyCadence?.({
                        studyCadence: {
                          sessionsPerWeek,
                          minutesPerSession,
                          remindersEnabled,
                          preferredDays: life.studyCadence?.preferredDays || ['Lundi', 'Mercredi', 'Vendredi'],
                        },
                        justifiedPause: {
                          active: pauseActive,
                          reason: pauseCategory,
                          note: pauseNote.trim(),
                          startedAtIso: pauseActive ? new Date().toISOString() : '',
                          untilIso: '',
                        },
                      });
                      setCadenceSaved(true);
                      setTimeout(() => setCadenceSaved(false), 3000);
                    }}
                    className="px-4 py-1.5 rounded-lg bg-[#0F4C81] hover:bg-[#0B3B66] dark:bg-[#38BDF8] dark:hover:bg-[#0EA5E9] text-white dark:text-[#0B111B] font-semibold cursor-pointer"
                  >
                    Enregistrer mon rythme
                  </button>
                </div>
              </div>

              {/* Orientation & Career Track Readout */}
              {(chosenOptionObj || life.careerTrack) && (
                <div className="p-4 bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] rounded-xl grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div>
                    <div className="text-[#475569] dark:text-[#94A3B8]">Option Humanités choisie</div>
                    <div className="font-bold text-[#0F172A] dark:text-[#F1F5F9] mt-0.5">
                      {chosenOptionObj ? chosenOptionObj.title : 'Non encore définie'}
                    </div>
                  </div>
                  <div>
                    <div className="text-[#475569] dark:text-[#94A3B8]">Voie de Carrière</div>
                    <div className="font-bold text-[#0F172A] dark:text-[#F1F5F9] mt-0.5">
                      {CAREER_LABELS[life.careerTrack] || 'En cours de formation'}
                    </div>
                  </div>
                </div>
              )}

              {/* Leaderboard Opt-in Toggle */}
              <div className="p-4 bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] rounded-xl flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-start gap-2.5 max-w-md">
                  <Trophy className="w-4 h-4 text-[#B45309] dark:text-amber-400 shrink-0 mt-0.5" />
                  <div>
                    <div className="text-xs font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                      Progression Publique & Tableau d’Honneur Réel AEHS
                    </div>
                    <p className="text-[11px] text-[#475569] dark:text-[#94A3B8]">
                      Partager votre nom, votre palier et vos réussites en temps réel avec les autres utilisateurs réels.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onToggleLeaderboardOptIn(!life.leaderboardOptIn)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
                    life.leaderboardOptIn
                      ? 'bg-[#047857] hover:bg-[#065F46] text-white'
                      : 'bg-[#EFF3F8] dark:bg-[#182235] hover:bg-[#EBF3FA] dark:hover:bg-[#162B44] text-[#0F172A] dark:text-[#F1F5F9]'
                  }`}
                >
                  {life.leaderboardOptIn ? 'Publié en direct (Actif)' : 'Privé (Activer)'}
                </button>
              </div>

              {/* Lifelong Account Notice */}
              <div className="pt-4 border-t border-[#D9E1EC] dark:border-[#243146] text-xs text-[#475569] dark:text-[#94A3B8]">
                Compte à vie : L’inscription se fait une seule fois et votre compte grandit avec vous pour la vie (pas de réinitialisation possible).
              </div>
            </>
          )}

          {activeTab === 'cv' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 no-print">
                <div className="text-xs text-[#475569] dark:text-[#94A3B8]">
                  CV certifié par l’Académie AEHS prêt pour les recruteurs et l’exportation LinkedIn.
                </div>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-4 py-2 bg-[#0F4C81] hover:bg-[#0B3B66] dark:bg-[#38BDF8] dark:hover:bg-[#0EA5E9] text-white dark:text-[#0B111B] text-xs font-semibold rounded-lg flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Exporter mon CV en PDF</span>
                </button>
              </div>

              <div className="print-cv-target bg-white dark:bg-[#0B111B] border border-[#D9E1EC] dark:border-[#243146] rounded-2xl p-6 sm:p-8 space-y-6 print:border-0 print:bg-white print:text-[#0F172A]">
                {/* CV Header */}
                <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-[#D9E1EC] dark:border-[#243146]">
                  <div className="flex items-start gap-4">
                    {safeSavedPhoto ? (
                      <img
                        src={safeSavedPhoto}
                        alt={life.learnerName}
                        referrerPolicy="no-referrer"
                        className="w-16 h-16 rounded-2xl object-cover border border-[#D9E1EC] dark:border-[#243146] shrink-0"
                      />
                    ) : (
                      <div className="w-16 h-16 rounded-2xl bg-[#EBF3FA] dark:bg-[#162B44] text-[#0F4C81] dark:text-[#38BDF8] flex items-center justify-center shrink-0">
                        <FileText className="w-6 h-6" />
                      </div>
                    )}
                    <div className="space-y-1">
                      <h3 className="font-display text-xl font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                        {life.learnerName}
                      </h3>
                      <div className="text-xs font-semibold text-[#0F4C81] dark:text-[#38BDF8]">
                        {life.headline ||
                          `${CAREER_LABELS[life.careerTrack] || `Apprenant d’Excellence · ${currentStage.title}`}`}
                      </div>
                      <div className="flex flex-wrap items-center gap-3 text-[11px] text-[#475569] dark:text-[#94A3B8]">
                        {life.location && (
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="w-3 h-3" /> {life.location}
                          </span>
                        )}
                        {life.username
                          ? <span>@{life.username}</span>
                          : userEmail
                          ? <span>{maskEmailForDisplay(userEmail)}</span>
                          : null}
                        {safeSavedLinkedin && (
                          <a
                            href={safeSavedLinkedin}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[#0F4C81] dark:text-[#38BDF8] font-semibold hover:underline"
                          >
                            <span>Profil LinkedIn</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="text-right text-[11px] font-mono text-[#475569] dark:text-[#94A3B8] tabular-nums">
                    <div>Académie AEHS · Dossier Vérifié</div>
                    <div>{totalHoursCompleted}h validées · {formatFrenchCount(earnedStages.length, 'diplôme')}</div>
                  </div>
                </div>

                {/* Bio */}
                {life.bio && (
                  <div className="space-y-1">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-[#475569] dark:text-[#94A3B8]">
                      Profil & Ambition
                    </div>
                    <p className="text-xs text-[#0F172A] dark:text-[#F1F5F9] leading-relaxed">{life.bio}</p>
                  </div>
                )}

                {/* Executive / Enterprise Management Experience */}
                <div className="space-y-2">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-[#475569] dark:text-[#94A3B8] flex items-center gap-1.5">
                    <Briefcase className="w-3.5 h-3.5 text-[#0F4C81] dark:text-[#38BDF8]" />
                    <span>Direction d’Entreprise & Immersion Pratique (Simulateur Réel AEHS)</span>
                  </div>
                  <div className="p-4 bg-[#EFF3F8] dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] rounded-xl grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                    <div>
                      <div className="text-[11px] text-[#475569] dark:text-[#94A3B8]">Société dirigée</div>
                      <div className="font-bold text-[#0F172A] dark:text-[#F1F5F9] truncate">
                        {life.enterprise?.companyName || 'Entreprise AEHS'}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-[#475569] dark:text-[#94A3B8]">Exercices pilotés</div>
                      <div className="font-mono font-bold text-[#0F172A] dark:text-[#F1F5F9] tabular-nums">
                        {life.enterprise?.month || 1} mois
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-[#475569] dark:text-[#94A3B8]">Conformité fiscale DGI</div>
                      <div className="font-mono font-bold text-[#047857] dark:text-emerald-400 tabular-nums">
                        {life.enterprise?.taxComplianceScore ?? 90}%
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-[#475569] dark:text-[#94A3B8]">Cas & Stages validés</div>
                      <div className="font-mono font-bold text-[#0F4C81] dark:text-[#38BDF8] tabular-nums">
                        {life.completedPracticeIds.length} cas · {life.completedWorkshopIds.length} stages
                      </div>
                    </div>
                  </div>
                </div>

                {/* Competence Pillars */}
                <div className="space-y-2">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-[#475569] dark:text-[#94A3B8]">
                    Compétences Certifiées & Évaluation Cognitive Continue
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {domainMeta.map((d) => (
                      <div
                        key={d.key}
                        className="p-3 bg-[#EFF3F8] dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] rounded-xl text-xs"
                      >
                        <div className="text-[11px] text-[#475569] dark:text-[#94A3B8] truncate">{d.label}</div>
                        <div className="font-mono font-bold text-[#0F172A] dark:text-[#F1F5F9] tabular-nums mt-0.5">
                          {d.score}% ({domainHours[d.key]}h)
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="text-[11px] text-[#475569] dark:text-[#94A3B8] font-mono tabular-nums">
                    Jury oraux directs validés : {life.passedJuryStageIds.length} · Bilans hebdomadaires de rétention réussis : {life.weeklyQuizzesCompleted || 0}
                  </div>
                </div>

                {/* Academic Stages & LinkedIn Export */}
                <div className="space-y-2.5">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-[#475569] dark:text-[#94A3B8]">
                    Formation Progressive & Diplômes Vérifiables
                  </div>
                  {earnedStages.length === 0 ? (
                    <div className="p-3.5 bg-[#EFF3F8] dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] rounded-xl text-xs text-[#475569] dark:text-[#94A3B8]">
                      Classe actuelle en cours : <strong>{currentStage.title}</strong> ({totalHoursCompleted}h cumulées). Validez votre premier palier pour débloquer votre premier diplôme officiel exportable vers LinkedIn.
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {earnedStages.map((s) => (
                        <div
                          key={s.id}
                          className="p-3.5 bg-[#EFF3F8] dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] rounded-xl flex flex-wrap items-center justify-between gap-3 text-xs"
                        >
                          <div>
                            <div className="font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                              {s.milestoneTitle} — {s.title}
                            </div>
                            <div className="text-[11px] font-mono text-[#475569] dark:text-[#94A3B8]">
                              Code : {buildDeterministicCertCode(ownerUid, s.id)}
                            </div>
                          </div>
                          <a
                            href={buildLinkedinCertHref(s)}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={() => ensurePublicCertPublished(s)}
                            className="no-print px-3 py-1.5 bg-[#0A66C2] hover:bg-[#004182] text-white text-[11px] font-semibold rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
                          >
                            <span>Ajouter sur LinkedIn</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'analytics' && (
            <div className="space-y-6">
              <div className="p-4 bg-[#EBF3FA] dark:bg-[#162B44] border border-[#BFD9F2] dark:border-[#264366] rounded-xl space-y-1.5">
                <div className="flex items-center gap-2 text-xs font-bold text-[#0F4C81] dark:text-[#38BDF8]">
                  <BarChart3 className="w-4 h-4 text-[#0F4C81] dark:text-[#38BDF8]" />
                  <span>Synthèse de Maîtrise — Académie AEHS</span>
                </div>
                <p className="text-xs text-[#0F172A] dark:text-[#F1F5F9] leading-relaxed">
                  {life.learnerName} évolue actuellement au palier <strong>{currentStage.title}</strong> ({life.age} ans). Domaine dominant :{' '}
                  <strong>{strongestDomain.label}</strong> ({strongestDomain.score}%).
                </p>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3.5 bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-xl">
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">Séances validées</div>
                  <div className="text-lg font-mono font-bold text-slate-900 dark:text-slate-100 tabular-nums mt-0.5">
                    {life.completedSessionIds.length}
                  </div>
                </div>
                <div className="p-3.5 bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-xl">
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">Cas entreprise</div>
                  <div className="text-lg font-mono font-bold text-slate-900 dark:text-slate-100 tabular-nums mt-0.5">
                    {life.completedPracticeIds.length}
                  </div>
                </div>
                <div className="p-3.5 bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-xl">
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">Stages & Missions</div>
                  <div className="text-lg font-mono font-bold text-slate-900 dark:text-slate-100 tabular-nums mt-0.5">
                    {life.completedWorkshopIds.length}
                  </div>
                </div>
                <div className="p-3.5 bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-xl">
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">Paliers ouverts</div>
                  <div className="text-lg font-mono font-bold text-slate-900 dark:text-slate-100 tabular-nums mt-0.5">
                    {life.unlockedStageIds.length} / {ACADEMIC_STAGES.length}
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                <h3 className="text-xs font-bold text-slate-900 dark:text-slate-100 uppercase tracking-wider">
                  Temps d’apprentissage et niveau par pilier
                </h3>
                <div className="space-y-3 bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-xl p-4">
                  {domainMeta.map((dom) => (
                    <div key={dom.key} className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-slate-800 dark:text-slate-200">{dom.label}</span>
                        <span className="font-mono text-slate-600 dark:text-slate-400 tabular-nums">
                          {domainHours[dom.key]}h pratiquées · {dom.score}%
                        </span>
                      </div>
                      <div className="h-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-full overflow-hidden">
                        <div
                          className={`h-full ${dom.color} rounded-full transition-all`}
                          style={{ width: `${dom.score}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <h3 className="text-xs font-bold text-slate-900 dark:text-slate-100 uppercase tracking-wider">
                  Progression horaire par palier débloqué
                </h3>
                <div className="divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                  {ACADEMIC_STAGES.filter((st) => life.unlockedStageIds.includes(st.id)).map(
                    (st) => {
                      const done = st.courses.reduce(
                        (sum, c) =>
                          sum +
                          c.sessions
                            .filter((ses) => life.completedSessionIds.includes(ses.id))
                            .reduce((s, ses) => s + ses.durationHours, 0),
                        0
                      );
                      return (
                        <div
                          key={st.id}
                          className="p-3.5 bg-white dark:bg-slate-900 flex items-center justify-between text-xs"
                        >
                          <div>
                            <div className="font-semibold text-slate-900 dark:text-slate-100">{st.title}</div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400">{st.ageLabel}</div>
                          </div>
                          <div className="font-mono font-semibold text-slate-800 dark:text-slate-200 tabular-nums">
                            {done}h / {st.totalHours}h
                          </div>
                        </div>
                      );
                    }
                  )}
                </div>
              </div>
              {/* Diagnostic intelligent, 5 dimensions cognitives & Jeu d'intelligence */}
              {(() => {
                const diag = buildLearnerDiagnosticSnapshot(life.learnerName);
                const band = resolveCognitiveBand(currentStage);
                const dims = computeCognitiveDimensionScores({
                  stage: currentStage,
                  rawStats: diag.byDimension,
                });
                const iqProf = loadIntelligenceGameProfile(life.learnerName);
                const iqAcc =
                  iqProf.totalAnswered > 0
                    ? Math.round(
                        ((iqProf.totalCorrect + iqProf.totalPartial * 0.5) / iqProf.totalAnswered) *
                          100
                      )
                    : 0;
                const dueReviewCount =
                  (life.memoryReviews || []).filter(
                    (r) => r.nextReviewDay <= life.virtualDay
                  ).length + diag.needsWork.filter((d) => d.needsReview).length;

                return (
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <h3 className="text-xs font-bold text-slate-900 dark:text-slate-100 uppercase tracking-wider">
                        Diagnostic de maîtrise & révisions
                      </h3>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
                        <div className="p-3 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800">
                          <div className="text-[11px] text-emerald-800 dark:text-emerald-300">Maîtrisées</div>
                          <div className="text-base font-mono font-bold text-emerald-900 dark:text-emerald-200 tabular-nums">
                            {diag.mastered.length}
                          </div>
                        </div>
                        <div className="p-3 rounded-xl bg-[#EBF3FA] dark:bg-[#162B44] border border-[#BFD9F2] dark:border-[#264366]">
                          <div className="text-[11px] text-[#0F4C81] dark:text-[#38BDF8]">En cours</div>
                          <div className="text-base font-mono font-bold text-[#0F172A] dark:text-[#F1F5F9] tabular-nums">
                            {diag.partial.length}
                          </div>
                        </div>
                        <div className="p-3 rounded-xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800">
                          <div className="text-[11px] text-amber-800 dark:text-amber-300">À renforcer</div>
                          <div className="text-base font-mono font-bold text-amber-900 dark:text-amber-200 tabular-nums">
                            {diag.needsWork.length}
                          </div>
                        </div>
                        <div className="p-3 rounded-xl bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146]">
                          <div className="text-[11px] text-[#475569] dark:text-[#94A3B8]">Révisions dues</div>
                          <div className="text-base font-mono font-bold text-[#0F172A] dark:text-[#F1F5F9] tabular-nums">
                            {dueReviewCount}
                          </div>
                        </div>
                      </div>
                      {diag.recurringErrors.length > 0 && (
                        <div className="p-3 rounded-xl bg-amber-50/50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800 text-[11px] space-y-1">
                          <div className="font-bold text-amber-900 dark:text-amber-200">
                            Notions avec erreurs récurrentes à reprendre en douceur :
                          </div>
                          {diag.recurringErrors.slice(0, 3).map((item) => (
                            <div key={`${item.courseId}_${item.competency}`} className="text-[#0F172A] dark:text-[#F1F5F9]">
                              • {item.competency} ({DURABLE_MASTERY_LABELS[item.tier]} · {item.accuracyPct}%)
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="space-y-2">
                      <h3 className="text-xs font-bold text-[#0F172A] dark:text-[#F1F5F9] uppercase tracking-wider">
                        5 dimensions cognitives · {COGNITIVE_BAND_LABELS[band]}
                      </h3>
                      <div className="space-y-2.5 bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146] rounded-xl p-4">
                        {dims.map((dim) => (
                          <div key={dim.id} className="space-y-1">
                            <div className="flex items-center justify-between text-xs gap-2">
                              <span className="font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                                {dim.label}
                              </span>
                              <span className="font-mono text-[11px] text-[#475569] dark:text-[#94A3B8] tabular-nums shrink-0">
                                {dim.attempts > 0 ? `${dim.scorePct}% (${dim.attempts} essai${dim.attempts > 1 ? 's' : ''})` : 'À explorer'}
                              </span>
                            </div>
                            <div className="h-1.5 bg-white dark:bg-[#0B111B] border border-[#D9E1EC] dark:border-[#243146] rounded-full overflow-hidden">
                              <div
                                className="h-full bg-[#0F4C81] dark:bg-[#38BDF8] rounded-full transition-all"
                                style={{ width: `${dim.scorePct}%` }}
                              />
                            </div>
                            <div className="text-[10.5px] text-[#475569] dark:text-[#94A3B8]">
                              {dim.bandObjective}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-2">
                      <h3 className="text-xs font-bold text-[#0F172A] dark:text-[#F1F5F9] uppercase tracking-wider">
                        Progression · Jeu d’intelligence
                      </h3>
                      <div className="p-4 rounded-xl bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146] grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                        <div>
                          <div className="text-[11px] text-[#475569] dark:text-[#94A3B8]">Niveau</div>
                          <div className="font-bold text-[#0F172A] dark:text-[#F1F5F9] mt-0.5">
                            {iqProf.currentLevel} · {DIFFICULTY_LABELS[iqProf.currentLevel]}
                          </div>
                        </div>
                        <div>
                          <div className="text-[11px] text-[#475569] dark:text-[#94A3B8]">XP du jeu</div>
                          <div className="font-mono font-bold text-[#0F4C81] dark:text-[#38BDF8] tabular-nums mt-0.5">
                            {iqProf.xp} XP
                          </div>
                        </div>
                        <div>
                          <div className="text-[11px] text-[#475569] dark:text-[#94A3B8]">Exactitude</div>
                          <div className="font-mono font-bold text-[#047857] dark:text-emerald-400 tabular-nums mt-0.5">
                            {iqAcc}%
                          </div>
                        </div>
                        <div>
                          <div className="text-[11px] text-[#475569] dark:text-[#94A3B8]">Badges / Série</div>
                          <div className="font-mono font-bold text-[#0F172A] dark:text-[#F1F5F9] tabular-nums mt-0.5">
                            {iqProf.badges.length} · max {iqProf.bestStreak}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })()}
            </div>
          )}

          {activeTab === 'certificates' && (
            <div className="space-y-5">
              {previewCertStage && (
                <div className="print-certificate-target bg-white border-2 border-[#0F172A] rounded-2xl p-8 space-y-6 text-center text-[#0F172A]">
                  <div className="flex justify-center">
                    <BrandLogo sizeClass="w-16 h-16" />
                  </div>
                  <div className="text-xs font-semibold uppercase tracking-widest text-[#0F4C81]">
                    Académie d’Excellence & Hautes Sciences (AEHS) · Attestation Interne
                  </div>
                  <div className="space-y-2">
                    <h3 className="font-display text-2xl font-bold text-[#0F172A]">
                      {previewCertStage.milestoneTitle}
                    </h3>
                    <p className="text-xs text-[#475569]">
                      {previewCertStage.title} ({previewCertStage.ageLabel})
                    </p>
                  </div>
                  <div className="py-4 border-y border-[#D9E1EC] space-y-2">
                    <p className="text-xs text-[#475569]">Décerné par mérite souverain à</p>
                    <p className="font-display text-xl font-bold text-[#0F172A]">{life.learnerName}</p>
                    {life.bio && (
                      <p className="text-xs text-[#475569] italic max-w-md mx-auto">{life.bio}</p>
                    )}
                    <p className="text-xs text-[#475569] max-w-md mx-auto leading-relaxed">
                      Pour avoir complété les enseignements mesurés en heures, réussi les simulations d’entreprise et validé les épreuves adaptatives de QI et de soutenance.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-4 text-xs text-[#475569] pt-2">
                    <div className="text-left space-y-1">
                      <div>Heures cumulées : {totalHoursCompleted}h</div>
                      <div>Année académique {life.schoolYear} · Jour {life.virtualDay}</div>
                      {certCodeLabel && (
                        <div className="font-mono font-semibold text-[#0F172A]">
                          Code vérifiable : {certCodeLabel}
                        </div>
                      )}
                    </div>
                    {certQrDataUrl && (
                      <div className="flex flex-col items-center gap-1">
                        <img
                          src={certQrDataUrl}
                          alt={`QR Code ${certCodeLabel}`}
                          className="w-20 h-20 border border-[#D9E1EC] rounded-lg bg-white p-1"
                        />
                        <span className="text-[10px] font-mono text-[#475569]">Scan Vérification</span>
                      </div>
                    )}
                  </div>
                  <div className="no-print pt-2 flex flex-wrap justify-center gap-3">
                    <button
                      type="button"
                      onClick={() => window.print()}
                      className="px-4 py-2 bg-[#0F4C81] hover:bg-[#0B3B66] text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 cursor-pointer"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>Imprimer / Enregistrer en PDF</span>
                    </button>
                    <a
                      href={buildLinkedinCertHref(previewCertStage)}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => ensurePublicCertPublished(previewCertStage)}
                      className="px-4 py-2 bg-[#0A66C2] hover:bg-[#004182] text-white text-xs font-semibold rounded-xl flex items-center gap-1.5"
                    >
                      <span>Ajouter sur LinkedIn</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                    <a
                      href={buildFacebookShareHref(previewCertStage)}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => ensurePublicCertPublished(previewCertStage)}
                      className="px-4 py-2 bg-[#0F4C81] hover:bg-[#0B3B66] text-white text-xs font-semibold rounded-xl flex items-center gap-1.5"
                    >
                      <span>Facebook</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                    <a
                      href={buildWhatsAppShareHref(previewCertStage)}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => ensurePublicCertPublished(previewCertStage)}
                      className="px-4 py-2 bg-[#25D366] hover:bg-[#1DA851] text-white text-xs font-semibold rounded-xl flex items-center gap-1.5"
                    >
                      <span>WhatsApp</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                    <button
                      type="button"
                      onClick={() => setPreviewCertStage(null)}
                      className="px-4 py-2 bg-[#EFF3F8] hover:bg-[#D9E1EC] text-[#0F172A] text-xs font-semibold rounded-xl cursor-pointer"
                    >
                      Fermer l’aperçu
                    </button>
                  </div>
                </div>
              )}

              <div className="space-y-3 no-print">
                <h3 className="font-display text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9] flex items-center gap-2">
                  <Award className="w-4 h-4 text-[#0F4C81] dark:text-[#38BDF8]" />
                  <span>Brevets & Diplômes Obtenus ({earnedStages.length})</span>
                </h3>
                {earnedStages.length === 0 ? (
                  <div className="p-5 bg-[#EFF3F8] dark:bg-[#0B111B] border border-[#D9E1EC] dark:border-[#243146] rounded-xl text-xs text-[#475569] dark:text-[#94A3B8] leading-relaxed">
                    Aucun brevet obtenu pour l’instant. Validez au moins 80% des heures de votre classe ({currentStage.title}), réussissez son stage et son examen adaptatif QI pour décrocher votre premier brevet AEHS imprimable et exportable sur LinkedIn !
                  </div>
                ) : (
                  <div className="space-y-3">
                    {earnedStages.map((s) => (
                      <div
                        key={s.id}
                        className="p-4 bg-emerald-50/40 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 rounded-xl flex flex-wrap items-center justify-between gap-3"
                      >
                        <div className="space-y-0.5">
                          <div className="text-xs font-bold text-[#0F172A] dark:text-[#F1F5F9] flex items-center gap-1.5">
                            <CheckCircle2 className="w-3.5 h-3.5 text-[#047857] dark:text-emerald-400" />
                            <span>{s.milestoneTitle}</span>
                          </div>
                          <div className="text-[11px] text-[#475569] dark:text-[#94A3B8]">
                            Décerné à {life.learnerName} · {s.title}
                          </div>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <a
                            href={buildLinkedinCertHref(s)}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={() => ensurePublicCertPublished(s)}
                            className="px-3 py-2 bg-[#0A66C2] hover:bg-[#004182] text-white text-xs font-semibold rounded-xl flex items-center gap-1.5 whitespace-nowrap shrink-0"
                          >
                            <span>LinkedIn</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                          <button
                            type="button"
                            onClick={() => handlePrintCertificate(s)}
                            className="px-3.5 py-2 bg-[#0F4C81] hover:bg-[#0B3B66] dark:bg-[#38BDF8] dark:hover:bg-[#0EA5E9] text-white dark:text-[#0B111B] text-xs font-semibold rounded-lg flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            <Printer className="w-3.5 h-3.5" />
                            <span>Aperçu & PDF</span>
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'archives' && (
            <AcademicArchivePanel
              life={life}
              currentStage={
                ACADEMIC_STAGES.find((s) => s.id === life.currentStageId) || ACADEMIC_STAGES[0]
              }
            />
          )}

          {activeTab === 'referral' && (
            <ReferralPanel
              learnerName={life.learnerName || 'Apprenant'}
              localUid={ownerUid}
              isMinorProtected={Boolean(life.isMinorProtected)}
              onRequestIdToken={onRequestIdToken}
            />
          )}
        </div>
      </div>
    </div>
  );
};
