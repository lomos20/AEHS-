import React, { useState, useEffect, useRef } from 'react';
import QRCode from 'qrcode';
import { ACADEMIC_STAGES, SECONDARY_OPTIONS, AcademicStage, SkillDomain } from '../data/curriculumData';
import { VirtualLifeState } from '../types/virtualLife';
import { BrandLogo } from './BrandLogo';
import { AcademicArchivePanel } from './AcademicArchivePanel';
import { ReferralPanel } from './ReferralPanel';
import { formatFrenchCount } from '../utils/frenchGrammar';
import { maskEmailForDisplay } from '../utils/safetyGuards';
import { getAppBaseUrl } from '../utils/whatsappShare';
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
  sanitizeUsername,
  buildDeterministicCertCode,
  publishPublicCertificate,
} from '../firebase';
import {
  Award,
  AtSign,
  BarChart3,
  Briefcase,
  Camera,
  CheckCircle2,
  Clock,
  Cloud,
  Edit3,
  ExternalLink,
  FileText,
  Globe,
  GraduationCap,
  ImagePlus,
  Lock,
  LogOut,
  MapPin,
  Printer,
  ShieldAlert,
  Trash2,
  Trophy,
  User,
  X,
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
  onOpenSocialMedia?: () => void;
  onUpdateProfile: (updates: {
    learnerName: string;
    username?: string;
    bio: string;
    photoUrl: string;
    coverPhotoUrl?: string;
    coverTheme?: string;
    school?: string;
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

const COVER_THEMES: Array<{ id: string; label: string; gradient: string }> = [
  { id: 'cobalt', label: 'Cobalt AEHS', gradient: 'from-[#0F4C81] via-[#1D6FA5] to-[#0B2E4F]' },
  { id: 'emerald', label: 'Émeraude', gradient: 'from-[#065F46] via-[#047857] to-[#022C22]' },
  { id: 'slate', label: 'Ardoise', gradient: 'from-[#1E293B] via-[#334155] to-[#0F172A]' },
  { id: 'amber', label: 'Or & Ambre', gradient: 'from-[#92400E] via-[#B45309] to-[#451A03]' },
  { id: 'ocean', label: 'Océan', gradient: 'from-[#0E7490] via-[#0284C7] to-[#0C4A6E]' },
  { id: 'night', label: 'Nocturne', gradient: 'from-[#312E81] via-[#1E3A8A] to-[#090D16]' },
];

type FacebookTabId = 'posts' | 'about' | 'skills' | 'diplomas';

export const ProfileModal: React.FC<ProfileModalProps> = ({
  isOpen,
  onClose,
  ownerUid,
  life,
  totalHoursCompleted,
  isGoogleLinked,
  userEmail,
  onSignOut,
  onOpenSocialMedia,
  onUpdateProfile,
  onToggleLeaderboardOptIn,
  onUpdateStudyCadence,
  onRequestIdToken,
}) => {
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const avatarInputRef = useRef<HTMLInputElement | null>(null);
  const coverInputRef = useRef<HTMLInputElement | null>(null);

  const [activeTab, setActiveTab] = useState<FacebookTabId>('posts');
  const [diplomaSubTab, setDiplomaSubTab] = useState<'certs' | 'archives' | 'referral'>('certs');
  const [isEditing, setIsEditing] = useState(false);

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
  const [editingUsername, setEditingUsername] = useState(life.username || '');
  const [editingBio, setEditingBio] = useState(life.bio || '');
  const [editingPhotoUrl, setEditingPhotoUrl] = useState(life.photoUrl || '');
  const [editingCoverPhotoUrl, setEditingCoverPhotoUrl] = useState(life.coverPhotoUrl || '');
  const [editingCoverTheme, setEditingCoverTheme] = useState(life.coverTheme || 'cobalt');
  const [editingSchool, setEditingSchool] = useState(life.school || '');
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
    setEditingUsername(life.username || '');
    setEditingBio(life.bio || '');
    setEditingPhotoUrl(life.photoUrl || '');
    setEditingCoverPhotoUrl(life.coverPhotoUrl || '');
    setEditingCoverTheme(life.coverTheme || 'cobalt');
    setEditingSchool(life.school || '');
    setEditingHeadline(life.headline || '');
    setEditingLocation(life.location || '');
    setEditingLinkedinUrl(life.linkedinUrl || '');
    setFormError(null);
  }, [
    life.learnerName,
    life.username,
    life.bio,
    life.photoUrl,
    life.coverPhotoUrl,
    life.coverTheme,
    life.school,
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
    const verifyUrl = `${getAppBaseUrl()}/?cert=${encodeURIComponent(code)}`;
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

  useEffect(() => {
    if (!isOpen || activeTab !== 'diplomas' || diplomaSubTab !== 'certs' || !ownerUid) return;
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
    diplomaSubTab,
    ownerUid,
    life.currentStageId,
    life.completedCourseIds,
    life.passedJuryStageIds,
    life.learnerName,
    totalHoursCompleted,
    life.schoolYear,
  ]);

  useEffect(() => {
    if (!isOpen) return;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    dialogRef.current?.focus();
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      previouslyFocused?.focus();
    };
  }, [isOpen, onClose]);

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
  const registrationAgeDisplay = life.registrationAgeYears ?? life.realAgeYears ?? null;

  const domainHours: Record<SkillDomain, number> = { langage: 0, logique: 0, economie: 0, social: 0 };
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

  const handleCompressImage = (
    file: File,
    targetW: number,
    targetH: number,
    maxLen: number,
    onDone: (dataUri: string) => void
  ) => {
    if (!file.type.startsWith('image/')) {
      setFormError('Veuillez sélectionner une image JPEG, PNG ou WebP.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        const targetRatio = targetW / targetH;
        const srcRatio = img.width / img.height;
        let sx = 0;
        let sy = 0;
        let sw = img.width;
        let sh = img.height;
        if (srcRatio > targetRatio) {
          sw = img.height * targetRatio;
          sx = (img.width - sw) / 2;
        } else {
          sh = img.width / targetRatio;
          sy = (img.height - sh) / 2;
        }
        ctx.drawImage(img, sx, sy, sw, sh, 0, 0, targetW, targetH);
        const dataUri = canvas.toDataURL('image/jpeg', 0.78);
        if (dataUri.length > maxLen) {
          setFormError('Image trop lourde même après compression. Choisissez une autre image.');
          return;
        }
        setFormError(null);
        onDone(dataUri);
      };
      if (typeof reader.result === 'string') img.src = reader.result;
    };
    reader.readAsDataURL(file);
  };

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    handleCompressImage(file, 200, 200, 40000, (uri) => {
      setEditingPhotoUrl(uri);
      onUpdateProfile({
        learnerName: life.learnerName,
        username: life.username,
        bio: life.bio || '',
        photoUrl: uri,
        coverPhotoUrl: life.coverPhotoUrl || '',
        coverTheme: life.coverTheme || 'cobalt',
        school: life.school || '',
        headline: life.headline || '',
        location: life.location || '',
        linkedinUrl: life.linkedinUrl || '',
      });
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 2500);
    });
  };

  const handleCoverUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    handleCompressImage(file, 640, 220, 39000, (uri) => {
      setEditingCoverPhotoUrl(uri);
      onUpdateProfile({
        learnerName: life.learnerName,
        username: life.username,
        bio: life.bio || '',
        photoUrl: life.photoUrl || '',
        coverPhotoUrl: uri,
        coverTheme: life.coverTheme || 'cobalt',
        school: life.school || '',
        headline: life.headline || '',
        location: life.location || '',
        linkedinUrl: life.linkedinUrl || '',
      });
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 2500);
    });
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedName = editingName.trim().slice(0, 80) || life.learnerName;
    const cleanedUsername = editingUsername.trim() ? sanitizeUsername(editingUsername) : '';
    if (editingUsername.trim() && cleanedUsername.length < 3) {
      setFormError('L’identifiant unique doit comporter au moins 3 caractères.');
      return;
    }
    const cleanedPhoto = sanitizePhotoUrl(editingPhotoUrl);
    if (editingPhotoUrl.trim() && !cleanedPhoto) {
      setFormError('URL photo invalide (utilisez https:// ou importez un fichier).');
      return;
    }
    const cleanedCover = sanitizePhotoUrl(editingCoverPhotoUrl);
    if (editingCoverPhotoUrl.trim() && !cleanedCover) {
      setFormError('URL photo de couverture invalide (utilisez https:// ou importez un fichier).');
      return;
    }
    const cleanedLinkedin = sanitizeLinkedinUrl(editingLinkedinUrl);
    if (editingLinkedinUrl.trim() && !cleanedLinkedin) {
      setFormError('Lien LinkedIn invalide (https://linkedin.com/...).');
      return;
    }

    setFormError(null);
    onUpdateProfile({
      learnerName: cleanedName,
      username: cleanedUsername || undefined,
      bio: editingBio.trim().slice(0, 400),
      photoUrl: cleanedPhoto,
      coverPhotoUrl: cleanedCover,
      coverTheme: editingCoverTheme || 'cobalt',
      school: editingSchool.trim().slice(0, 100),
      headline: editingHeadline.trim().slice(0, 120),
      location: editingLocation.trim().slice(0, 80),
      linkedinUrl: cleanedLinkedin,
    });
    setSavedNotice(true);
    setIsEditing(false);
    setTimeout(() => setSavedNotice(false), 2800);
  };

  const buildLinkedinCertHref = (stage: AcademicStage) => {
    const code = buildDeterministicCertCode(ownerUid, stage.id);
    const verifyUrl = `${getAppBaseUrl()}/?cert=${encodeURIComponent(code)}`;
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

  const buildWhatsAppShareHref = (stage: AcademicStage) => {
    const code = buildDeterministicCertCode(ownerUid, stage.id);
    const verifyUrl = `${getAppBaseUrl()}/?cert=${encodeURIComponent(code)}`;
    const text = `Je viens de valider « ${stage.milestoneTitle} » (${stage.title}) sur l’Académie AEHS ! Vérifier (code ${code}) : ${verifyUrl}`;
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

  const safeSavedPhoto = sanitizePhotoUrl(life.photoUrl);
  const safeSavedCover = sanitizePhotoUrl(life.coverPhotoUrl);
  const safeSavedLinkedin = sanitizeLinkedinUrl(life.linkedinUrl);
  const activeCoverTheme =
    COVER_THEMES.find((t) => t.id === (editingCoverTheme || life.coverTheme || 'cobalt')) ||
    COVER_THEMES[0];
  const penaltyLog = Array.isArray(life.xpPenaltyLog) ? life.xpPenaltyLog : [];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-0 sm:p-4">
      <div
        ref={dialogRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={`Profil de ${life.learnerName}`}
        className="bg-[#F0F2F5] dark:bg-[#0B111B] sm:border border-[#D9E1EC] dark:border-[#243146] sm:rounded-2xl w-full max-w-4xl h-full sm:h-auto sm:max-h-[92vh] overflow-hidden flex flex-col shadow-2xl"
      >
        {/* Scrollable Facebook-style Profile Container */}
        <div className="flex-1 overflow-y-auto">
          {/* Header Card (Cover + Avatar + Name + Actions + Tabs) */}
          <div className="bg-white dark:bg-[#111927] border-b border-[#D9E1EC] dark:border-[#243146] no-print">
            {/* Cover Banner */}
            <div className={`relative h-36 sm:h-52 w-full bg-gradient-to-br ${activeCoverTheme.gradient} overflow-hidden`}>
              {safeSavedCover && (
                <img
                  src={safeSavedCover}
                  alt="Couverture du profil"
                  className="w-full h-full object-cover"
                />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-black/15" />

              <button
                type="button"
                onClick={onClose}
                className="absolute top-3 right-3 w-9 h-9 rounded-full bg-black/45 hover:bg-black/65 text-white flex items-center justify-center cursor-pointer"
                aria-label="Fermer le profil"
              >
                <X className="w-5 h-5" />
              </button>

              <button
                type="button"
                onClick={() => coverInputRef.current?.click()}
                className="absolute bottom-3 right-3 px-3 py-1.5 rounded-lg bg-white/90 hover:bg-white text-[#0F172A] text-[11px] font-bold inline-flex items-center gap-1.5 shadow-sm cursor-pointer"
              >
                <ImagePlus className="w-3.5 h-3.5" />
                <span>Changer la couverture</span>
              </button>
              <input
                ref={coverInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleCoverUpload}
                className="hidden"
              />
            </div>

            {/* Avatar + Name + Action Buttons */}
            <div className="px-4 sm:px-7 pb-4">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 -mt-12 sm:-mt-14 relative z-10">
                <div className="flex flex-col sm:flex-row sm:items-end gap-3 sm:gap-5">
                  {/* Overlapping circular avatar */}
                  <div className="relative w-24 h-24 sm:w-32 sm:h-32 shrink-0">
                    {safeSavedPhoto ? (
                      <img
                        src={safeSavedPhoto}
                        alt={life.learnerName}
                        referrerPolicy="no-referrer"
                        className="w-24 h-24 sm:w-32 sm:h-32 rounded-full object-cover border-4 border-white dark:border-[#111927] bg-white shadow-md"
                      />
                    ) : (
                      <div className="w-24 h-24 sm:w-32 sm:h-32 rounded-full bg-[#0F4C81] dark:bg-[#38BDF8] text-white dark:text-[#0B111B] border-4 border-white dark:border-[#111927] flex items-center justify-center shadow-md">
                        <User className="w-10 h-10 sm:w-12 sm:h-12" />
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={() => avatarInputRef.current?.click()}
                      className="absolute bottom-1 right-1 w-8 h-8 rounded-full bg-[#E4E6EB] dark:bg-[#243146] hover:bg-[#D8DADF] text-[#0F172A] dark:text-[#F1F5F9] border-2 border-white dark:border-[#111927] flex items-center justify-center shadow cursor-pointer"
                      aria-label="Modifier la photo de profil"
                      title="Modifier la photo"
                    >
                      <Camera className="w-4 h-4" />
                    </button>
                    <input
                      ref={avatarInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleAvatarUpload}
                      className="hidden"
                    />
                  </div>

                  {/* Identity block */}
                  <div className="pb-1 space-y-0.5 min-w-0">
                    <h2 className="font-display text-xl sm:text-2xl font-extrabold text-[#0F172A] dark:text-[#F1F5F9] leading-tight">
                      {life.learnerName}
                    </h2>
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs text-[#475569] dark:text-[#94A3B8]">
                      {life.username && (
                        <span className="font-mono font-semibold text-[#0F4C81] dark:text-[#38BDF8]">
                          @{life.username}
                        </span>
                      )}
                      <span>{currentStage.title}</span>
                      <span className="font-mono tabular-nums">
                        · {Math.max(0, Math.round(life.xpPoints || 0)).toLocaleString('fr-FR')} XP
                      </span>
                    </div>
                    {life.headline && (
                      <p className="text-xs font-medium text-[#334155] dark:text-[#CBD5E1] pt-0.5">
                        {life.headline}
                      </p>
                    )}
                  </div>
                </div>

                {/* Primary Facebook-style action row */}
                <div className="flex flex-wrap items-center gap-2 pb-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => setIsEditing((v) => !v)}
                    className="px-4 py-2 rounded-lg bg-[#0F4C81] hover:bg-[#0B3B66] dark:bg-[#38BDF8] dark:hover:bg-[#0EA5E9] text-white dark:text-[#0B111B] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shadow-xs"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>{isEditing ? 'Fermer l’édition' : 'Modifier le profil'}</span>
                  </button>
                  {onOpenSocialMedia && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenSocialMedia();
                      }}
                      className="px-3.5 py-2 rounded-lg bg-[#E4E6EB] dark:bg-[#1E293B] hover:bg-[#D8DADF] dark:hover:bg-[#2A3950] text-[#0F172A] dark:text-[#F1F5F9] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Globe className="w-3.5 h-3.5" />
                      <span>Social Media</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={onSignOut}
                    className="px-3 py-2 rounded-lg bg-[#E4E6EB] dark:bg-[#1E293B] hover:bg-rose-100 dark:hover:bg-rose-950/50 text-[#0F172A] dark:text-[#F1F5F9] hover:text-rose-700 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    title="Se déconnecter"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Déconnexion</span>
                  </button>
                </div>
              </div>

              {savedNotice && (
                <div className="mt-3 p-2.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                  Profil mis à jour et sauvegardé.
                </div>
              )}

              {/* Facebook-style 4 Horizontal Tabs */}
              <div className="mt-4 pt-2 border-t border-[#E4E6EB] dark:border-[#1E293B] flex items-center gap-1 sm:gap-2 overflow-x-auto text-xs sm:text-sm font-semibold">
                {(
                  [
                    { id: 'posts', label: 'Publications & Parcours' },
                    { id: 'about', label: 'À propos & CV' },
                    { id: 'skills', label: 'Compétences' },
                    { id: 'diplomas', label: `Diplômes & QR (${earnedStages.length})` },
                  ] as Array<{ id: FacebookTabId; label: string }>
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(tab.id);
                      setPreviewCertStage(null);
                    }}
                    className={`px-3.5 py-2.5 border-b-[3px] whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      activeTab === tab.id
                        ? 'border-[#0F4C81] dark:border-[#38BDF8] text-[#0F4C81] dark:text-[#38BDF8]'
                        : 'border-transparent text-[#65676B] dark:text-[#94A3B8] hover:bg-[#F0F2F5] dark:hover:bg-[#182235] rounded-t-lg'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Inline Facebook-style Edit Profile Panel */}
          {isEditing && (
            <form
              onSubmit={handleSave}
              className="m-3 sm:m-5 p-4 sm:p-5 bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] rounded-2xl shadow-sm space-y-4 no-print"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                  Modifier mon profil (modifiable même après l’inscription)
                </h3>
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#64748B] dark:text-[#94A3B8]">
                  <Lock className="w-3 h-3" /> Âge d’inscription figé
                </span>
              </div>

              {/* Cover Theme Selector */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] block">
                  Couleur de bannière de couverture
                </label>
                <div className="flex flex-wrap gap-2">
                  {COVER_THEMES.map((theme) => (
                    <button
                      key={theme.id}
                      type="button"
                      onClick={() => {
                        setEditingCoverTheme(theme.id);
                        setEditingCoverPhotoUrl('');
                      }}
                      className={`h-8 px-3 rounded-lg bg-gradient-to-r ${theme.gradient} text-white text-[11px] font-semibold cursor-pointer ${
                        editingCoverTheme === theme.id && !editingCoverPhotoUrl
                          ? 'ring-2 ring-offset-2 ring-[#0F4C81] dark:ring-[#38BDF8]'
                          : 'opacity-85 hover:opacity-100'
                      }`}
                    >
                      {theme.label}
                    </button>
                  ))}
                  {editingCoverPhotoUrl && (
                    <button
                      type="button"
                      onClick={() => setEditingCoverPhotoUrl('')}
                      className="h-8 px-3 rounded-lg bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" /> Retirer la photo de couverture
                    </button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="block font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1">
                    Nom complet
                  </label>
                  <input
                    type="text"
                    maxLength={80}
                    value={editingName}
                    onChange={(e) => setEditingName(e.target.value)}
                    required
                    className="w-full px-3 py-2 rounded-lg bg-[#F0F2F5] dark:bg-[#0B111B] border border-[#D9E1EC] dark:border-[#243146] text-[#0F172A] dark:text-[#F1F5F9]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1">
                    Identifiant unique (@identifiant)
                  </label>
                  <div className="relative">
                    <AtSign className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-[#64748B]" />
                    <input
                      type="text"
                      maxLength={30}
                      value={editingUsername}
                      onChange={(e) => setEditingUsername(e.target.value.replace(/^@+/, ''))}
                      placeholder="ex: joseph.aehs"
                      className="w-full pl-8 pr-3 py-2 rounded-lg bg-[#F0F2F5] dark:bg-[#0B111B] border border-[#D9E1EC] dark:border-[#243146] text-[#0F172A] dark:text-[#F1F5F9] font-mono"
                    />
                  </div>
                </div>
                <div>
                  <label className="block font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1">
                    Titre / Fonction affichée
                  </label>
                  <input
                    type="text"
                    maxLength={120}
                    value={editingHeadline}
                    onChange={(e) => setEditingHeadline(e.target.value)}
                    placeholder="Ex: Étudiant Finance & Entrepreneuriat"
                    className="w-full px-3 py-2 rounded-lg bg-[#F0F2F5] dark:bg-[#0B111B] border border-[#D9E1EC] dark:border-[#243146] text-[#0F172A] dark:text-[#F1F5F9]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1">
                    École / Établissement / Organisation
                  </label>
                  <input
                    type="text"
                    maxLength={100}
                    value={editingSchool}
                    onChange={(e) => setEditingSchool(e.target.value)}
                    placeholder="Ex: Académie AEHS / Université de Kinshasa"
                    className="w-full px-3 py-2 rounded-lg bg-[#F0F2F5] dark:bg-[#0B111B] border border-[#D9E1EC] dark:border-[#243146] text-[#0F172A] dark:text-[#F1F5F9]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1">
                    Ville &amp; Pays
                  </label>
                  <input
                    type="text"
                    maxLength={80}
                    value={editingLocation}
                    onChange={(e) => setEditingLocation(e.target.value)}
                    placeholder="Ex: Kinshasa, RDC"
                    className="w-full px-3 py-2 rounded-lg bg-[#F0F2F5] dark:bg-[#0B111B] border border-[#D9E1EC] dark:border-[#243146] text-[#0F172A] dark:text-[#F1F5F9]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1">
                    Lien LinkedIn
                  </label>
                  <input
                    type="url"
                    maxLength={240}
                    value={editingLinkedinUrl}
                    onChange={(e) => setEditingLinkedinUrl(e.target.value)}
                    placeholder="https://www.linkedin.com/in/..."
                    className="w-full px-3 py-2 rounded-lg bg-[#F0F2F5] dark:bg-[#0B111B] border border-[#D9E1EC] dark:border-[#243146] text-[#0F172A] dark:text-[#F1F5F9]"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1">
                    Biographie
                  </label>
                  <textarea
                    rows={3}
                    maxLength={400}
                    value={editingBio}
                    onChange={(e) => setEditingBio(e.target.value)}
                    placeholder="Présentez votre vision, vos objectifs et votre parcours..."
                    className="w-full px-3 py-2 rounded-lg bg-[#F0F2F5] dark:bg-[#0B111B] border border-[#D9E1EC] dark:border-[#243146] text-[#0F172A] dark:text-[#F1F5F9]"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1">
                    Lien photo de profil (optionnel https://)
                  </label>
                  <input
                    type="url"
                    value={editingPhotoUrl.startsWith('data:') ? '' : editingPhotoUrl}
                    onChange={(e) => setEditingPhotoUrl(e.target.value)}
                    placeholder="https://..."
                    className="w-full px-3 py-2 rounded-lg bg-[#F0F2F5] dark:bg-[#0B111B] border border-[#D9E1EC] dark:border-[#243146] text-[#0F172A] dark:text-[#F1F5F9]"
                  />
                </div>
              </div>

              {formError && <div className="text-xs font-semibold text-rose-700 dark:text-rose-400">{formError}</div>}

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsEditing(false)}
                  className="px-4 py-2 rounded-lg bg-[#E4E6EB] dark:bg-[#1E293B] text-[#0F172A] dark:text-[#F1F5F9] text-xs font-semibold cursor-pointer"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg bg-[#0F4C81] hover:bg-[#0B3B66] dark:bg-[#38BDF8] dark:text-[#0B111B] text-white text-xs font-bold cursor-pointer"
                >
                  Enregistrer les modifications
                </button>
              </div>
            </form>
          )}

          {/* TAB CONTENT */}
          <div className="p-3 sm:p-5 space-y-4">
            {/* TAB 1: PUBLICATIONS & PARCOURS (Facebook 2-column layout) */}
            {activeTab === 'posts' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                {/* Left Intro Card */}
                <div className="lg:col-span-5 space-y-4">
                  <div className="bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] rounded-2xl p-4 space-y-3">
                    <h3 className="text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9]">Intro</h3>
                    {life.bio ? (
                      <p className="text-xs text-[#334155] dark:text-[#CBD5E1] leading-relaxed text-center border-b border-[#E4E6EB] dark:border-[#1E293B] pb-3">
                        {life.bio}
                      </p>
                    ) : (
                      <p className="text-xs text-[#64748B] dark:text-[#94A3B8] text-center border-b border-[#E4E6EB] dark:border-[#1E293B] pb-3">
                        Ajoutez une biographie pour présenter votre ambition.
                      </p>
                    )}

                    <ul className="space-y-2.5 text-xs text-[#334155] dark:text-[#CBD5E1]">
                      <li className="flex items-center gap-2.5">
                        <GraduationCap className="w-4 h-4 text-[#0F4C81] dark:text-[#38BDF8] shrink-0" />
                        <span>
                          Palier actuel : <strong>{currentStage.title}</strong>
                        </span>
                      </li>
                      {life.school && (
                        <li className="flex items-center gap-2.5">
                          <Briefcase className="w-4 h-4 text-[#0F4C81] dark:text-[#38BDF8] shrink-0" />
                          <span>{life.school}</span>
                        </li>
                      )}
                      {life.location && (
                        <li className="flex items-center gap-2.5">
                          <MapPin className="w-4 h-4 text-[#0F4C81] dark:text-[#38BDF8] shrink-0" />
                          <span>Vit à <strong>{life.location}</strong></span>
                        </li>
                      )}
                      {registrationAgeDisplay != null && (
                        <li className="flex items-center gap-2.5">
                          <Lock className="w-4 h-4 text-[#64748B] shrink-0" />
                          <span>
                            Âge à l’inscription (figé) : <strong>{registrationAgeDisplay} ans</strong>
                          </span>
                        </li>
                      )}
                      <li className="flex items-center gap-2.5">
                        <Clock className="w-4 h-4 text-[#047857] dark:text-emerald-400 shrink-0" />
                        <span>
                          <strong>{totalHoursCompleted}h</strong> d’étude cumulées · <strong>{life.passedJuryStageIds.length}</strong> jurys validés
                        </span>
                      </li>
                      {isGoogleLinked && userEmail && (
                        <li className="flex items-center gap-2.5">
                          <Cloud className="w-4 h-4 text-[#0F4C81] dark:text-[#38BDF8] shrink-0" />
                          <span className="truncate">{maskEmailForDisplay(userEmail)}</span>
                        </li>
                      )}
                    </ul>

                    <button
                      type="button"
                      onClick={() => setIsEditing(true)}
                      className="w-full py-2 rounded-lg bg-[#E4E6EB] dark:bg-[#1E293B] hover:bg-[#D8DADF] text-[#0F172A] dark:text-[#F1F5F9] text-xs font-bold cursor-pointer"
                    >
                      Modifier les infos
                    </button>
                  </div>

                  {/* Opt-in Public Ranking */}
                  <div className="bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] rounded-2xl p-4 space-y-2.5">
                    <div className="flex items-center gap-2 text-xs font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                      <Trophy className="w-4 h-4 text-[#B45309] dark:text-amber-400" />
                      <span>Classements Social Media</span>
                    </div>
                    <p className="text-[11px] text-[#475569] dark:text-[#94A3B8]">
                      Autoriser l’affichage de vos performances réelles dans les classements officiels AEHS.
                    </p>
                    <button
                      type="button"
                      onClick={() => onToggleLeaderboardOptIn(!life.leaderboardOptIn)}
                      className={`w-full py-2 rounded-lg text-xs font-bold cursor-pointer ${
                        life.leaderboardOptIn
                          ? 'bg-[#047857] hover:bg-[#065F46] text-white'
                          : 'bg-[#E4E6EB] dark:bg-[#1E293B] text-[#0F172A] dark:text-[#F1F5F9]'
                      }`}
                    >
                      {life.leaderboardOptIn ? 'Visible dans les classements (Actif)' : 'Privé (Activer)'}
                    </button>
                  </div>
                </div>

                {/* Right Timeline (Achievements + Penalties + Cadence) */}
                <div className="lg:col-span-7 space-y-4">
                  {/* Recent XP Deductions notice */}
                  {penaltyLog.length > 0 && (
                    <div className="bg-white dark:bg-[#111927] border border-rose-200 dark:border-rose-900 rounded-2xl p-4 space-y-2">
                      <div className="flex items-center gap-2 text-xs font-bold text-rose-700 dark:text-rose-400">
                        <ShieldAlert className="w-4 h-4" />
                        <span>Dernières déductions d’XP ({penaltyLog.length})</span>
                      </div>
                      {penaltyLog.slice(0, 3).map((ev) => (
                        <div key={ev.id} className="flex items-center justify-between gap-2 text-[11px] py-1 border-t border-rose-100 dark:border-rose-950">
                          <span className="text-[#334155] dark:text-[#CBD5E1] truncate">{ev.label} — {ev.detail}</span>
                          <span className="font-mono font-bold text-rose-700 dark:text-rose-400 shrink-0">−{ev.amountXp} XP</span>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Cadence & Justified Pause */}
                  <div className="bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] rounded-2xl p-4 space-y-3 text-xs">
                    <div>
                      <div className="font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                        Rythme souple &amp; Pause justifiée
                      </div>
                      <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                        Une pause justifiée active suspend automatiquement toute déduction d’XP liée à l’inactivité.
                      </p>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <select
                        value={sessionsPerWeek}
                        onChange={(e) => setSessionsPerWeek(Number(e.target.value) as 3 | 4 | 5)}
                        className="px-3 py-1.5 rounded-lg bg-[#F0F2F5] dark:bg-[#0B111B] border border-[#D9E1EC] dark:border-[#243146]"
                      >
                        <option value={3}>3 séances / sem.</option>
                        <option value={4}>4 séances / sem.</option>
                        <option value={5}>5 séances / sem.</option>
                      </select>
                      <select
                        value={minutesPerSession}
                        onChange={(e) => setMinutesPerSession(Number(e.target.value) as 25 | 30 | 35 | 40 | 45)}
                        className="px-3 py-1.5 rounded-lg bg-[#F0F2F5] dark:bg-[#0B111B] border border-[#D9E1EC] dark:border-[#243146]"
                      >
                        <option value={25}>25 min</option>
                        <option value={30}>30 min</option>
                        <option value={35}>35 min</option>
                        <option value={40}>40 min</option>
                        <option value={45}>45 min</option>
                      </select>
                      <label className="flex items-center gap-2 cursor-pointer px-1">
                        <input
                          type="checkbox"
                          checked={remindersEnabled}
                          onChange={(e) => setRemindersEnabled(e.target.checked)}
                        />
                        <span>Rappels doux</span>
                      </label>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={pauseActive}
                          onChange={(e) => setPauseActive(e.target.checked)}
                        />
                        <span>Pause justifiée active</span>
                      </label>
                      <select
                        value={pauseCategory}
                        onChange={(e) => setPauseCategory(e.target.value as any)}
                        className="px-3 py-1.5 rounded-lg bg-[#F0F2F5] dark:bg-[#0B111B] border border-[#D9E1EC] dark:border-[#243146]"
                      >
                        <option value="travail">Travail / Stage</option>
                        <option value="sante">Santé</option>
                        <option value="famille">Famille</option>
                        <option value="examens_externes">Examens externes</option>
                        <option value="autre">Autre</option>
                      </select>
                      <input
                        type="text"
                        placeholder="Précision"
                        value={pauseNote}
                        onChange={(e) => setPauseNote(e.target.value)}
                        className="px-3 py-1.5 rounded-lg bg-[#F0F2F5] dark:bg-[#0B111B] border border-[#D9E1EC] dark:border-[#243146]"
                      />
                    </div>
                    <div className="flex items-center justify-between">
                      {cadenceSaved ? (
                        <span className="text-emerald-700 dark:text-emerald-400 font-semibold">Enregistré.</span>
                      ) : <span />}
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
                          setTimeout(() => setCadenceSaved(false), 2500);
                        }}
                        className="px-3.5 py-1.5 rounded-lg bg-[#0F4C81] text-white dark:bg-[#38BDF8] dark:text-[#0B111B] font-semibold cursor-pointer"
                      >
                        Sauvegarder
                      </button>
                    </div>
                  </div>

                  {/* Journal Feed Cards */}
                  <div className="bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] rounded-2xl p-4 space-y-3">
                    <h3 className="text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                      Journal d’accomplissements
                    </h3>
                    {(life.journal || []).slice(0, 8).map((entry) => (
                      <div
                        key={entry.id}
                        className="p-3 rounded-xl bg-[#F0F2F5] dark:bg-[#0B111B] border border-[#E4E6EB] dark:border-[#1E293B] space-y-0.5 text-xs"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-[#0F4C81] dark:text-[#38BDF8]">
                            {entry.stageTitle}
                          </span>
                          <span className="text-[10.5px] font-mono text-[#64748B]">
                            Jour {entry.day}
                          </span>
                        </div>
                        <p className="text-[#334155] dark:text-[#CBD5E1]">{entry.text}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 2: ABOUT & CV */}
            {activeTab === 'about' && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 no-print">
                  <div className="text-xs text-[#475569] dark:text-[#94A3B8]">
                    CV certifié AEHS prêt pour export PDF et LinkedIn.
                  </div>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="px-4 py-2 bg-[#0F4C81] hover:bg-[#0B3B66] dark:bg-[#38BDF8] text-white dark:text-[#0B111B] text-xs font-bold rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>Exporter CV en PDF</span>
                  </button>
                </div>

                <div className="print-cv-target bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] rounded-2xl p-6 space-y-5">
                  <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-[#D9E1EC] dark:border-[#243146]">
                    <div className="flex items-start gap-4">
                      {safeSavedPhoto ? (
                        <img
                          src={safeSavedPhoto}
                          alt={life.learnerName}
                          referrerPolicy="no-referrer"
                          className="w-16 h-16 rounded-full object-cover border border-[#D9E1EC]"
                        />
                      ) : (
                        <div className="w-16 h-16 rounded-full bg-[#EBF3FA] dark:bg-[#162B44] text-[#0F4C81] dark:text-[#38BDF8] flex items-center justify-center">
                          <FileText className="w-6 h-6" />
                        </div>
                      )}
                      <div className="space-y-1">
                        <h3 className="font-display text-xl font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                          {life.learnerName}
                        </h3>
                        <div className="text-xs font-semibold text-[#0F4C81] dark:text-[#38BDF8]">
                          {life.headline || CAREER_LABELS[life.careerTrack] || currentStage.title}
                        </div>
                        <div className="flex flex-wrap items-center gap-3 text-[11px] text-[#475569] dark:text-[#94A3B8]">
                          {life.location && (
                            <span className="inline-flex items-center gap-1"><MapPin className="w-3 h-3" /> {life.location}</span>
                          )}
                          {life.username && <span>@{life.username}</span>}
                          {life.school && <span>{life.school}</span>}
                          {safeSavedLinkedin && (
                            <a
                              href={safeSavedLinkedin}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-[#0F4C81] dark:text-[#38BDF8] font-semibold hover:underline"
                            >
                              LinkedIn <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="text-right text-[11px] font-mono text-[#475569] dark:text-[#94A3B8]">
                      <div>{totalHoursCompleted}h validées</div>
                      <div>{formatFrenchCount(earnedStages.length, 'diplôme')}</div>
                    </div>
                  </div>

                  {chosenOptionObj && (
                    <div className="text-xs">
                      <span className="text-[#64748B]">Option :</span>{' '}
                      <strong className="text-[#0F172A] dark:text-[#F1F5F9]">{chosenOptionObj.title}</strong>
                    </div>
                  )}

                  {life.bio && (
                    <p className="text-xs text-[#334155] dark:text-[#CBD5E1] leading-relaxed">{life.bio}</p>
                  )}

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                    {domainMeta.map((d) => (
                      <div key={d.key} className="p-3 rounded-xl bg-[#F0F2F5] dark:bg-[#0B111B]">
                        <div className="text-[11px] text-[#64748B] truncate">{d.label}</div>
                        <div className="font-mono font-bold text-[#0F172A] dark:text-[#F1F5F9] mt-0.5">
                          {d.score}% ({domainHours[d.key]}h)
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 3: SKILLS & ANALYTICS */}
            {activeTab === 'skills' && (
              <div className="bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] rounded-2xl p-5 space-y-5">
                <div className="flex items-center gap-2 text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                  <BarChart3 className="w-4 h-4 text-[#0F4C81] dark:text-[#38BDF8]" />
                  <span>Compétences &amp; Évaluation cognitive</span>
                </div>
                <p className="text-xs text-[#475569] dark:text-[#94A3B8]">
                  Domaine dominant : <strong>{strongestDomain.label}</strong> ({strongestDomain.score}%).
                </p>

                <div className="space-y-3">
                  {domainMeta.map((dom) => (
                    <div key={dom.key} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-[#0F172A] dark:text-[#F1F5F9]">{dom.label}</span>
                        <span className="font-mono text-[#475569] dark:text-[#94A3B8]">
                          {domainHours[dom.key]}h · {dom.score}%
                        </span>
                      </div>
                      <div className="h-2 bg-[#E4E6EB] dark:bg-[#0B111B] rounded-full overflow-hidden">
                        <div className={`h-full ${dom.color} rounded-full`} style={{ width: `${dom.score}%` }} />
                      </div>
                    </div>
                  ))}
                </div>

                {(() => {
                  const diag = buildLearnerDiagnosticSnapshot(life.learnerName);
                  const band = resolveCognitiveBand(currentStage);
                  const dims = computeCognitiveDimensionScores({ stage: currentStage, rawStats: diag.byDimension });
                  const iqProf = loadIntelligenceGameProfile(life.learnerName);
                  const iqAcc =
                    iqProf.totalAnswered > 0
                      ? Math.round(((iqProf.totalCorrect + iqProf.totalPartial * 0.5) / iqProf.totalAnswered) * 100)
                      : 0;
                  return (
                    <div className="space-y-4 pt-3 border-t border-[#E4E6EB] dark:border-[#1E293B]">
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
                        <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/30">
                          <div className="text-[11px] text-emerald-800 dark:text-emerald-300">Maîtrisées</div>
                          <div className="font-mono font-bold text-base">{diag.mastered.length}</div>
                        </div>
                        <div className="p-3 rounded-xl bg-[#EBF3FA] dark:bg-[#162B44]">
                          <div className="text-[11px] text-[#0F4C81] dark:text-[#38BDF8]">En cours</div>
                          <div className="font-mono font-bold text-base">{diag.partial.length}</div>
                        </div>
                        <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30">
                          <div className="text-[11px] text-amber-800 dark:text-amber-300">À renforcer</div>
                          <div className="font-mono font-bold text-base">{diag.needsWork.length}</div>
                        </div>
                        <div className="p-3 rounded-xl bg-[#F0F2F5] dark:bg-[#182235]">
                          <div className="text-[11px] text-[#64748B]">Jeu d’intel.</div>
                          <div className="font-mono font-bold text-base">{iqAcc}%</div>
                        </div>
                      </div>

                      <div className="space-y-2">
                        <div className="text-xs font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                          5 dimensions cognitives · {COGNITIVE_BAND_LABELS[band]}
                        </div>
                        {dims.map((dim) => (
                          <div key={dim.id} className="space-y-1 text-xs">
                            <div className="flex justify-between">
                              <span className="font-medium">{dim.label}</span>
                              <span className="font-mono text-[11px] text-[#64748B]">{dim.scorePct}%</span>
                            </div>
                            <div className="h-1.5 bg-[#E4E6EB] dark:bg-[#0B111B] rounded-full overflow-hidden">
                              <div className="h-full bg-[#0F4C81] dark:bg-[#38BDF8]" style={{ width: `${dim.scorePct}%` }} />
                            </div>
                          </div>
                        ))}
                      </div>
                      {diag.recurringErrors.length > 0 && (
                        <div className="p-3 rounded-xl bg-amber-50/60 dark:bg-amber-950/20 text-[11px] space-y-1">
                          <div className="font-bold">À revoir :</div>
                          {diag.recurringErrors.slice(0, 3).map((item) => (
                            <div key={`${item.courseId}_${item.competency}`}>
                              • {item.competency} ({DURABLE_MASTERY_LABELS[item.tier]} · {item.accuracyPct}%)
                            </div>
                          ))}
                        </div>
                      )}
                      <div className="text-[11px] text-[#64748B]">
                        Niveau jeu : {iqProf.currentLevel} · {DIFFICULTY_LABELS[iqProf.currentLevel]} · Série max {iqProf.bestStreak}
                      </div>
                    </div>
                  );
                })()}
              </div>
            )}

            {/* TAB 4: DIPLOMAS, QR, ARCHIVES & REFERRAL */}
            {activeTab === 'diplomas' && (
              <div className="space-y-4">
                <div className="flex items-center gap-2 no-print">
                  {(
                    [
                      { id: 'certs', label: `Diplômes & QR (${earnedStages.length})` },
                      { id: 'archives', label: 'Archives' },
                      { id: 'referral', label: 'Invitations' },
                    ] as const
                  ).map((st) => (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => setDiplomaSubTab(st.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                        diplomaSubTab === st.id
                          ? 'bg-[#0F4C81] text-white dark:bg-[#38BDF8] dark:text-[#0B111B]'
                          : 'bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] text-[#475569] dark:text-[#94A3B8]'
                      }`}
                    >
                      {st.label}
                    </button>
                  ))}
                </div>

                {diplomaSubTab === 'certs' && (
                  <div className="space-y-4">
                    {previewCertStage && (
                      <div className="print-certificate-target bg-white border-2 border-[#0F172A] rounded-2xl p-6 text-center space-y-4 text-[#0F172A]">
                        <div className="flex justify-center"><BrandLogo sizeClass="w-14 h-14" /></div>
                        <div className="text-xs font-bold uppercase tracking-widest text-[#0F4C81]">
                          Académie AEHS · Attestation Vérifiable
                        </div>
                        <h3 className="font-display text-xl font-bold">{previewCertStage.milestoneTitle}</h3>
                        <p className="text-sm font-semibold">{life.learnerName}</p>
                        <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-[#D9E1EC] text-xs">
                          <div className="text-left">
                            <div>{totalHoursCompleted}h validées · {previewCertStage.title}</div>
                            {certCodeLabel && <div className="font-mono font-bold">Code : {certCodeLabel}</div>}
                          </div>
                          {certQrDataUrl && (
                            <img src={certQrDataUrl} alt={certCodeLabel} className="w-20 h-20 border rounded-lg p-1" />
                          )}
                        </div>
                        <div className="no-print flex flex-wrap justify-center gap-2">
                          <button type="button" onClick={() => window.print()} className="px-3.5 py-2 bg-[#0F4C81] text-white text-xs font-bold rounded-lg cursor-pointer">Imprimer / PDF</button>
                          <a href={buildLinkedinCertHref(previewCertStage)} target="_blank" rel="noopener noreferrer" onClick={() => ensurePublicCertPublished(previewCertStage)} className="px-3.5 py-2 bg-[#0A66C2] text-white text-xs font-bold rounded-lg">LinkedIn</a>
                          <a href={buildWhatsAppShareHref(previewCertStage)} target="_blank" rel="noopener noreferrer" onClick={() => ensurePublicCertPublished(previewCertStage)} className="px-3.5 py-2 bg-[#25D366] text-white text-xs font-bold rounded-lg">WhatsApp</a>
                          <button type="button" onClick={() => setPreviewCertStage(null)} className="px-3.5 py-2 bg-[#EFF3F8] text-[#0F172A] text-xs font-bold rounded-lg cursor-pointer">Fermer</button>
                        </div>
                      </div>
                    )}

                    <div className="bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] rounded-2xl p-4 space-y-3 no-print">
                      <h3 className="text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9] flex items-center gap-2">
                        <Award className="w-4 h-4 text-[#0F4C81] dark:text-[#38BDF8]" />
                        <span>Diplômes &amp; Brevets ({earnedStages.length})</span>
                      </h3>
                      {earnedStages.length === 0 ? (
                        <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                          Validez votre palier actuel ({currentStage.title}) pour obtenir votre premier diplôme vérifiable par QR code.
                        </p>
                      ) : (
                        earnedStages.map((s) => (
                          <div key={s.id} className="p-3.5 rounded-xl bg-emerald-50/50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 flex flex-wrap items-center justify-between gap-2 text-xs">
                            <div>
                              <div className="font-bold flex items-center gap-1.5">
                                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                                {s.milestoneTitle}
                              </div>
                              <div className="text-[11px] text-[#64748B]">{s.title}</div>
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                setPreviewCertStage(s);
                                setTimeout(() => window.print(), 300);
                              }}
                              className="px-3 py-1.5 rounded-lg bg-[#0F4C81] text-white font-semibold cursor-pointer inline-flex items-center gap-1"
                            >
                              <Printer className="w-3.5 h-3.5" /> PDF &amp; QR
                            </button>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}

                {diplomaSubTab === 'archives' && (
                  <div className="bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] rounded-2xl p-4">
                    <AcademicArchivePanel life={life} currentStage={currentStage} />
                  </div>
                )}

                {diplomaSubTab === 'referral' && (
                  <div className="bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] rounded-2xl p-4">
                    <ReferralPanel
                      learnerName={life.learnerName || 'Apprenant'}
                      localUid={ownerUid}
                      isMinorProtected={Boolean(life.isMinorProtected)}
                      onRequestIdToken={onRequestIdToken}
                    />
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
