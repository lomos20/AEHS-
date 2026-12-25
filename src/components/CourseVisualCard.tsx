import React, { useEffect, useMemo, useState } from 'react';
import { Volume2, Square, Image as ImageIcon, Check } from 'lucide-react';
import { AcademicStage, Course } from '../data/curriculumData';
import { speakFrench, stopSpeech, isSpeechSupported } from '../utils/speech';

import imgMaternelleComptage from '../assets/images/cours_maternelle_comptage_1797771728595.jpg';
import imgMaternelleFormes from '../assets/images/cours_maternelle_formes_couleurs_1797771729159.jpg';
import imgMaternelleSens from '../assets/images/cours_maternelle_sens_politesse_1797771728770.jpg';
import imgPrimaireMarche from '../assets/images/cours_primaire_marche_calcul_1797771730048.jpg';
import imgSecondaireBilan from '../assets/images/cours_secondaire_commerce_bilan_1797771730701.jpg';
import imgUniversiteFinance from '../assets/images/cours_universite_finance_ohada_1797771731297.jpg';

interface CourseVisualCardProps {
  stage: AcademicStage;
  course: Course;
  sectionTitle: string;
  sectionContent: string;
  sectionIdx: number;
  audioScript?: string;
  caption?: string;
  objectiveSummary?: string;
  compact?: boolean;
  showDiagram?: boolean;
}

type VisualThemeKey =
  | 'comptage'
  | 'formes'
  | 'sens'
  | 'marche'
  | 'bilan'
  | 'finance';

function resolveVisualTheme(
  stage: AcademicStage,
  course: Course,
  sectionTitle: string,
  sectionContent: string
): VisualThemeKey {
  const haystack = `${course.name} ${course.keyTopics.join(' ')} ${sectionTitle} ${sectionContent}`
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

  if (stage.category === 'maternelle') {
    if (/(couleur|forme|rond|carre|triangle|tri|taille|grand|petit|geometr)/.test(haystack)) {
      return 'formes';
    }
    if (/(politesse|bonjour|merci|hygiene|savon|mains|sens|ecout|regard|partage|emotion|corps|propre)/.test(haystack)) {
      return 'sens';
    }
    return 'comptage';
  }

  if (stage.category === 'primaire') {
    if (/(forme|angle|triangle|carre|rectangle|geometr)/.test(haystack)) return 'formes';
    if (/(bilan|actif|passif|commerce|facture|tva)/.test(haystack)) return 'bilan';
    return 'marche';
  }

  if (stage.category === 'secondaire') {
    if (/(finance|tresorerie|marche|droit|ohada|impot|fiscal|audit|strategie)/.test(haystack)) {
      return 'finance';
    }
    return 'bilan';
  }

  if (/(bilan|compte|amortissement|stock|syscohada|compta)/.test(haystack)) {
    return 'bilan';
  }
  return 'finance';
}

const VISUAL_META: Record<
  VisualThemeKey,
  { src: string; fallbackSrc: string; alt: string; label: string; fallbackBg: string }
> = {
  comptage: {
    src: '/images/cours_maternelle_comptage_1797771728595.jpg',
    fallbackSrc: imgMaternelleComptage,
    alt: 'Objets concrets pour compter et comparer les quantités',
    label: 'Repère visuel — Dénombrement',
    fallbackBg: 'from-amber-100 to-emerald-100 dark:from-amber-950/60 dark:to-emerald-950/60',
  },
  formes: {
    src: '/images/cours_maternelle_formes_couleurs_1797771729159.jpg',
    fallbackSrc: imgMaternelleFormes,
    alt: 'Couleurs primaires et formes géométriques illustrées avec des objets du quotidien',
    label: 'Repère visuel — Couleurs & Formes',
    fallbackBg: 'from-sky-100 to-violet-100 dark:from-sky-950/60 dark:to-violet-950/60',
  },
  sens: {
    src: '/images/cours_maternelle_sens_politesse_1797771728770.jpg',
    fallbackSrc: imgMaternelleSens,
    alt: 'Scène de classe illustrant l’écoute, le respect et le partage',
    label: 'Repère visuel — Vie en classe',
    fallbackBg: 'from-rose-100 to-amber-100 dark:from-rose-950/60 dark:to-amber-950/60',
  },
  marche: {
    src: '/images/cours_primaire_marche_calcul_1797771730048.jpg',
    fallbackSrc: imgPrimaireMarche,
    alt: 'Mise en situation concrète de calcul et de résolution de problèmes',
    label: 'Repère visuel — Application concrète',
    fallbackBg: 'from-emerald-100 to-sky-100 dark:from-emerald-950/60 dark:to-sky-950/60',
  },
  bilan: {
    src: '/images/cours_secondaire_commerce_bilan_1797771730701.jpg',
    fallbackSrc: imgSecondaireBilan,
    alt: 'Environnement de gestion commerciale, suivi de factures et équilibre comptable',
    label: 'Repère visuel — Gestion & Bilan',
    fallbackBg: 'from-slate-100 to-blue-100 dark:from-slate-800 dark:to-blue-950/60',
  },
  finance: {
    src: '/images/cours_universite_finance_ohada_1797771731297.jpg',
    fallbackSrc: imgUniversiteFinance,
    alt: 'Tableau de bord d’analyse financière, juridique et stratégique',
    label: 'Repère visuel — Analyse & Décision',
    fallbackBg: 'from-indigo-100 to-slate-100 dark:from-indigo-950/60 dark:to-slate-800',
  },
};

export const CourseVisualCard: React.FC<CourseVisualCardProps> = ({
  stage,
  course,
  sectionTitle,
  sectionContent,
  audioScript,
  caption,
  objectiveSummary,
  compact = false,
}) => {
  const [imgStage, setImgStage] = useState<'primary' | 'fallback' | 'failed'>('primary');
  const [playing, setPlaying] = useState(false);
  const speechAvailable = isSpeechSupported();

  const theme = useMemo(
    () => resolveVisualTheme(stage, course, sectionTitle, sectionContent),
    [stage, course, sectionTitle, sectionContent]
  );
  const meta = VISUAL_META[theme];

  useEffect(() => {
    setImgStage('primary');
  }, [meta.src, meta.fallbackSrc]);

  useEffect(() => {
    return () => {
      if (playing) stopSpeech();
    };
  }, [playing]);

  const handleToggleAudio = () => {
    if (!audioScript) return;
    if (playing) {
      stopSpeech();
      setPlaying(false);
      return;
    }
    setPlaying(true);
    speakFrench(audioScript, {
      rate: stage.category === 'maternelle' ? 0.86 : 0.95,
      onEnd: () => setPlaying(false),
    });
  };

  const activeImgSrc = imgStage === 'primary' ? meta.src : meta.fallbackSrc;
  const highlights = course.keyTopics.filter(Boolean).slice(0, 3);

  return (
    <figure className="rounded-xl border border-[#CED0D4] dark:border-[#3E4042] bg-white dark:bg-[#242526] overflow-hidden shadow-xs">
      <div className="grid grid-cols-1 md:grid-cols-12 gap-0">
        <div className="md:col-span-5 relative bg-[#F0F2F5] dark:bg-[#1C1E21]">
          {imgStage !== 'failed' ? (
            <img
              src={activeImgSrc}
              alt={meta.alt}
              referrerPolicy="no-referrer"
              loading="lazy"
              onError={() => {
                setImgStage((prev) => {
                  if (prev === 'primary' && meta.fallbackSrc && meta.fallbackSrc !== meta.src) {
                    return 'fallback';
                  }
                  return 'failed';
                });
              }}
              className={`w-full object-cover ${compact ? 'h-36 md:h-full' : 'h-48 md:h-full'}`}
            />
          ) : (
            <div
              className={`w-full flex flex-col items-center justify-center p-4 text-center bg-gradient-to-br ${meta.fallbackBg} ${
                compact ? 'h-36 md:h-full' : 'h-48 md:h-full'
              }`}
            >
              <ImageIcon className="w-7 h-7 text-[#1877F2] dark:text-[#4599FF] mb-1.5" />
              <span className="text-xs font-semibold text-[#050505] dark:text-[#E4E6EB]">
                {meta.label}
              </span>
            </div>
          )}
        </div>

        <div className="md:col-span-7 p-4 flex flex-col justify-between gap-3">
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <figcaption className="text-xs font-bold text-[#1877F2] dark:text-[#4599FF]">
                {caption || meta.label}
              </figcaption>
              {audioScript && speechAvailable && (
                <button
                  type="button"
                  onClick={handleToggleAudio}
                  className={`px-3 py-1.5 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    playing
                      ? 'bg-amber-600 text-white'
                      : 'bg-[#E7F3FF] dark:bg-[#263951] text-[#1877F2] dark:text-[#4599FF] hover:bg-[#D8EAFF] dark:hover:bg-[#2E4562] border border-[#1877F2]/30'
                  }`}
                >
                  {playing ? (
                    <>
                      <Square className="w-3 h-3" />
                      <span>Arrêter</span>
                    </>
                  ) : (
                    <>
                      <Volume2 className="w-3.5 h-3.5" />
                      <span>Écouter</span>
                    </>
                  )}
                </button>
              )}
            </div>

            {objectiveSummary && (
              <p className="text-xs text-[#050505] dark:text-[#E4E6EB] leading-relaxed font-medium">
                {objectiveSummary}
              </p>
            )}

            {highlights.length > 0 && (
              <ul className="space-y-1.5 pt-1 border-t border-[#E4E6EB] dark:border-[#3E4042]">
                {highlights.map((topic) => (
                  <li
                    key={topic}
                    className="flex items-start gap-2 text-[11px] text-[#050505] dark:text-[#E4E6EB]"
                  >
                    <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                    <span>{topic}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </figure>
  );
};
