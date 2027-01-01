import React, { useEffect, useMemo, useState } from 'react';
import {
  Volume2,
  Square,
  Check,
  Plus,
  Minus,
  RotateCcw,
  Scale,
  Calculator,
  Compass,
  Coins,
} from 'lucide-react';
import { AcademicStage, Course } from '../data/curriculumData';
import { speakFrench, stopSpeech, isSpeechSupported } from '../utils/speech';

import imgAtelierHero from '../assets/images/hero_atelier_academy_1798222998412.webp';
import imgAtelierEarly from '../assets/images/stage_atelier_early_1798222998605.webp';
import imgAtelierCommerce from '../assets/images/stage_atelier_commerce_1798223000104.webp';
import imgAtelierExecutive from '../assets/images/stage_atelier_executive_1798223001911.webp';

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

type VisualThemeKey = 'early' | 'commerce' | 'executive' | 'campus';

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

  if (stage.category === 'maternelle' || stage.category === 'primaire') {
    if (/(bilan|commerce|facture|tva|entreprise)/.test(haystack)) return 'commerce';
    return 'early';
  }
  if (stage.category === 'secondaire') {
    if (/(audit|strategie|gouvernance|etat|macro|finance|ohada)/.test(haystack)) return 'executive';
    return 'commerce';
  }
  if (/(bilan|syscohada|compta|negoce|marketing|vente|stock)/.test(haystack)) {
    return 'commerce';
  }
  if (/(strategie|macro|gouvernance|ethique|audit|fiscal|droit|these|doctorat)/.test(haystack)) {
    return 'executive';
  }
  return 'campus';
}

const VISUAL_META: Record<
  VisualThemeKey,
  { src: string; alt: string; label: string; eyebrow: string }
> = {
  early: {
    src: imgAtelierEarly,
    alt: 'Atelier d’éveil concret avec cubes, jetons colorés et matériel manipulable',
    label: 'Atelier Manipulation & Éveil',
    eyebrow: 'Observation directe',
  },
  commerce: {
    src: imgAtelierCommerce,
    alt: 'Atelier de gestion commerciale, registre d’inventaire et suivi financier',
    label: 'Atelier Gestion & Comptes',
    eyebrow: 'Modélisation pratique',
  },
  executive: {
    src: imgAtelierExecutive,
    alt: 'Salle d’analyse stratégique, conformité OHADA et pilotage de décision',
    label: 'Atelier Décision & Gouvernance',
    eyebrow: 'Arbitrage dirigeant',
  },
  campus: {
    src: imgAtelierHero,
    alt: 'Campus Atelier AEHS d’excellence en sciences économiques et gestion',
    label: 'Atelier Hautes Sciences',
    eyebrow: 'Synthèse méthodologique',
  },
};

type StrategicAngle = 'diagnostic' | 'risque' | 'levier';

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
  const [imgFailed, setImgFailed] = useState(false);
  const [playing, setPlaying] = useState(false);
  const speechAvailable = isSpeechSupported();

  // Interactive Micro-Lab state tailored by simType
  const maxTokens = stage.order <= 1 ? 5 : stage.order <= 3 ? 10 : 12;
  const [tokens, setTokens] = useState<number>(stage.order <= 2 ? 3 : 4);
  const [budgetNote, setBudgetNote] = useState<number>(5000);
  const [budgetSpend, setBudgetSpend] = useState<number>(3200);
  const [debitAmount, setDebitAmount] = useState<number>(1500);
  const [creditAmount, setCreditAmount] = useState<number>(1500);
  const [calcBase, setCalcBase] = useState<number>(10000);
  const [calcRate, setCalcRate] = useState<number>(16);
  const [activeAngle, setActiveAngle] = useState<StrategicAngle>('diagnostic');

  const theme = useMemo(
    () => resolveVisualTheme(stage, course, sectionTitle, sectionContent),
    [stage, course, sectionTitle, sectionContent]
  );
  const meta = VISUAL_META[theme];

  useEffect(() => {
    setImgFailed(false);
  }, [meta.src]);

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

  const highlights = course.keyTopics.filter(Boolean).slice(0, 3);
  const angleDescription: Record<StrategicAngle, string> = {
    diagnostic:
      objectiveSummary ||
      `Identifier les faits vérifiables liés à « ${sectionTitle} » avant toute conclusion.`,
    risque:
      highlights[1] ||
      `Repérer l’angle mort ou l’erreur de raisonnement classique sur « ${course.name} ».`,
    levier:
      highlights[2] ||
      highlights[0] ||
      `Transformer la règle de « ${sectionTitle} » en décision mesurable et traçable.`,
  };

  return (
    <figure className="rounded-xl border border-[#E2E6EC] dark:border-[#1F2A3C] bg-white dark:bg-[#111927] overflow-hidden">
      <div className="grid grid-cols-1 md:grid-cols-12">
        <div className="md:col-span-5 relative bg-[#EFF3F8] dark:bg-[#0B111B]">
          {!imgFailed ? (
            <img
              src={meta.src}
              alt={meta.alt}
              loading="lazy"
              onError={() => setImgFailed(true)}
              className={`w-full object-cover ${compact ? 'h-40 md:h-full' : 'h-52 md:h-full'}`}
            />
          ) : (
            <div
              className={`w-full flex flex-col items-center justify-center p-5 text-center bg-[#0F4C81]/10 dark:bg-[#0F4C81]/25 ${
                compact ? 'h-40 md:h-full' : 'h-52 md:h-full'
              }`}
            >
              <span className="text-[11px] font-mono uppercase tracking-wider text-[#0F4C81] dark:text-[#38BDF8]">
                {meta.eyebrow}
              </span>
              <span className="text-sm font-bold text-[#101828] dark:text-[#F1F5F9] mt-1">
                {meta.label}
              </span>
            </div>
          )}
        </div>

        <div className="md:col-span-7 p-4 sm:p-5 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-[11px] font-mono uppercase tracking-wider text-[#B45309] dark:text-[#F59E0B]">
                  {meta.eyebrow}
                </div>
                <figcaption className="text-xs font-bold text-[#0F4C81] dark:text-[#38BDF8]">
                  {caption || meta.label}
                </figcaption>
              </div>
              {audioScript && speechAvailable && (
                <button
                  type="button"
                  onClick={handleToggleAudio}
                  className={`px-3 py-1.5 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    playing
                      ? 'bg-[#B45309] text-white'
                      : 'bg-[#F7F8FA] dark:bg-[#182235] text-[#0F4C81] dark:text-[#38BDF8] border border-[#E2E6EC] dark:border-[#1F2A3C] hover:border-[#0F4C81] dark:hover:border-[#38BDF8]'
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
                      <span>Écouter la synthèse</span>
                    </>
                  )}
                </button>
              )}
            </div>

            {objectiveSummary && (
              <p className="text-xs text-[#101828] dark:text-[#F1F5F9] leading-relaxed font-medium">
                {objectiveSummary}
              </p>
            )}

            {/* Micro-Laboratoire Interactif intégré (remplace l'illustration passive) */}
            {!compact && (
              <div className="rounded-lg bg-[#F7F8FA] dark:bg-[#182235] border border-[#E2E6EC] dark:border-[#1F2A3C] p-3 space-y-2.5">
                {(course.simType === 'counting' || course.simType === 'sensory') && (
                  <>
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-bold text-[#0F4C81] dark:text-[#38BDF8]">
                        Micro-labo : Manipuler les jetons (0 à {maxTokens})
                      </span>
                      <span className="font-mono font-bold tabular-nums text-[#101828] dark:text-[#F1F5F9]">
                        {tokens} {tokens <= 1 ? 'jeton' : 'jetons'}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-1.5 min-h-[28px] items-center">
                      {Array.from({ length: tokens }).map((_, idx) => (
                        <span
                          key={idx}
                          className="w-6 h-6 rounded-md bg-[#0F4C81] dark:bg-[#38BDF8] text-white dark:text-[#0B111B] text-[11px] font-mono font-bold flex items-center justify-center tabular-nums"
                        >
                          {idx + 1}
                        </span>
                      ))}
                      {tokens === 0 && (
                        <span className="text-[11px] text-[#475467] dark:text-[#94A3B8]">
                          Table vide (0)
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setTokens((t) => Math.max(0, t - 1))}
                        className="px-2.5 py-1 rounded-md border border-[#E2E6EC] dark:border-[#1F2A3C] bg-white dark:bg-[#111927] text-xs font-semibold text-[#101828] dark:text-[#F1F5F9] inline-flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
                      >
                        <Minus className="w-3 h-3" /> 1
                      </button>
                      <button
                        type="button"
                        onClick={() => setTokens((t) => Math.min(maxTokens, t + 1))}
                        className="px-2.5 py-1 rounded-md bg-[#0F4C81] dark:bg-[#38BDF8] text-white dark:text-[#0B111B] text-xs font-semibold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
                      >
                        <Plus className="w-3 h-3" /> 1
                      </button>
                      <button
                        type="button"
                        onClick={() => setTokens(3)}
                        className="px-2 py-1 text-[11px] text-[#475467] dark:text-[#94A3B8] hover:text-[#0F4C81] dark:hover:text-[#38BDF8] inline-flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
                      >
                        <RotateCcw className="w-3 h-3" /> Réinitialiser
                      </button>
                    </div>
                  </>
                )}

                {course.simType === 'pocket_money' && (
                  <>
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-bold text-[#0F4C81] dark:text-[#38BDF8] inline-flex items-center gap-1">
                        <Coins className="w-3.5 h-3.5" /> Test rapide : Budget & Monnaie
                      </span>
                      <span className="font-mono font-bold tabular-nums text-[#047857] dark:text-[#10B981]">
                        Reste : {Math.max(0, budgetNote - budgetSpend).toLocaleString()} CDF
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-[11px]">
                      {[2000, 5000, 10000].map((billet) => (
                        <button
                          key={billet}
                          type="button"
                          onClick={() => setBudgetNote(billet)}
                          className={`px-2 py-1 rounded-md font-mono font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
                            budgetNote === billet
                              ? 'bg-[#0F4C81] dark:bg-[#38BDF8] text-white dark:text-[#0B111B]'
                              : 'bg-white dark:bg-[#111927] border border-[#E2E6EC] dark:border-[#1F2A3C] text-[#101828] dark:text-[#F1F5F9]'
                          }`}
                        >
                          {billet.toLocaleString()} CDF
                        </button>
                      ))}
                      <input
                        type="range"
                        min={500}
                        max={budgetNote}
                        step={500}
                        value={Math.min(budgetSpend, budgetNote)}
                        onChange={(e) => setBudgetSpend(Number(e.target.value))}
                        className="flex-1 min-w-[100px] accent-[#0F4C81]"
                      />
                    </div>
                  </>
                )}

                {course.simType === 'accounting' && (
                  <>
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-bold text-[#0F4C81] dark:text-[#38BDF8] inline-flex items-center gap-1">
                        <Scale className="w-3.5 h-3.5" /> Test immédiat : Partie Double OHADA
                      </span>
                      <span
                        className={`font-mono font-bold tabular-nums ${
                          debitAmount === creditAmount
                            ? 'text-[#047857] dark:text-[#10B981]'
                            : 'text-[#B45309] dark:text-[#F59E0B]'
                        }`}
                      >
                        {debitAmount === creditAmount
                          ? 'Équilibré (D = C)'
                          : `Écart : ${Math.abs(debitAmount - creditAmount)} USD`}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-[11px]">
                      <button
                        type="button"
                        onClick={() => setDebitAmount((d) => (d === 1500 ? 2000 : 1500))}
                        className="p-2 rounded-md bg-white dark:bg-[#111927] border border-[#E2E6EC] dark:border-[#1F2A3C] text-left cursor-pointer"
                      >
                        <div className="text-[#475467] dark:text-[#94A3B8]">Débit (Actif / Charge)</div>
                        <div className="font-mono font-bold tabular-nums text-[#101828] dark:text-[#F1F5F9]">
                          {debitAmount.toLocaleString()} USD
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => setCreditAmount((c) => (c === 1500 ? 2000 : 1500))}
                        className="p-2 rounded-md bg-white dark:bg-[#111927] border border-[#E2E6EC] dark:border-[#1F2A3C] text-left cursor-pointer"
                      >
                        <div className="text-[#475467] dark:text-[#94A3B8]">Crédit (Passif / Produit)</div>
                        <div className="font-mono font-bold tabular-nums text-[#101828] dark:text-[#F1F5F9]">
                          {creditAmount.toLocaleString()} USD
                        </div>
                      </button>
                    </div>
                  </>
                )}

                {(course.simType === 'finance' ||
                  course.simType === 'math_fin' ||
                  course.simType === 'tax') && (
                  <>
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-bold text-[#0F4C81] dark:text-[#38BDF8] inline-flex items-center gap-1">
                        <Calculator className="w-3.5 h-3.5" /> Calculette d’impact ({calcRate}%)
                      </span>
                      <span className="font-mono font-bold tabular-nums text-[#047857] dark:text-[#10B981]">
                        +{Math.round((calcBase * calcRate) / 100).toLocaleString()} USD · Total{' '}
                        {Math.round(calcBase * (1 + calcRate / 100)).toLocaleString()} USD
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                      {[5000, 10000, 25000].map((base) => (
                        <button
                          key={base}
                          type="button"
                          onClick={() => setCalcBase(base)}
                          className={`px-2 py-1 rounded-md font-mono font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
                            calcBase === base
                              ? 'bg-[#0F4C81] dark:bg-[#38BDF8] text-white dark:text-[#0B111B]'
                              : 'bg-white dark:bg-[#111927] border border-[#E2E6EC] dark:border-[#1F2A3C] text-[#101828] dark:text-[#F1F5F9]'
                          }`}
                        >
                          {base.toLocaleString()} $
                        </button>
                      ))}
                      {[8, 12, 16].map((rate) => (
                        <button
                          key={rate}
                          type="button"
                          onClick={() => setCalcRate(rate)}
                          className={`px-2 py-1 rounded-md font-mono font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
                            calcRate === rate
                              ? 'bg-[#B45309] text-white'
                              : 'bg-white dark:bg-[#111927] border border-[#E2E6EC] dark:border-[#1F2A3C] text-[#101828] dark:text-[#F1F5F9]'
                          }`}
                        >
                          {rate}%
                        </button>
                      ))}
                    </div>
                  </>
                )}

                {![
                  'counting',
                  'sensory',
                  'pocket_money',
                  'accounting',
                  'finance',
                  'math_fin',
                  'tax',
                ].includes(course.simType) && (
                  <>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                      <span className="font-bold text-[#0F4C81] dark:text-[#38BDF8] inline-flex items-center gap-1">
                        <Compass className="w-3.5 h-3.5" /> Prisme d’analyse Atelier
                      </span>
                      <div className="flex items-center gap-1">
                        {(
                          [
                            ['diagnostic', 'Faits'],
                            ['risque', 'Vigilance'],
                            ['levier', 'Décision'],
                          ] as Array<[StrategicAngle, string]>
                        ).map(([id, label]) => (
                          <button
                            key={id}
                            type="button"
                            onClick={() => setActiveAngle(id)}
                            className={`px-2 py-0.5 rounded-md font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
                              activeAngle === id
                                ? 'bg-[#0F4C81] dark:bg-[#38BDF8] text-white dark:text-[#0B111B]'
                                : 'bg-white dark:bg-[#111927] border border-[#E2E6EC] dark:border-[#1F2A3C] text-[#475467] dark:text-[#94A3B8]'
                            }`}
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                    </div>
                    <p className="text-[11px] text-[#101828] dark:text-[#F1F5F9] leading-relaxed">
                      {angleDescription[activeAngle]}
                    </p>
                  </>
                )}
              </div>
            )}

            {highlights.length > 0 && (
              <ul className="space-y-1.5 pt-2 border-t border-[#E2E6EC] dark:border-[#1F2A3C]">
                {highlights.map((topic) => (
                  <li
                    key={topic}
                    className="flex items-start gap-2 text-[11px] text-[#101828] dark:text-[#F1F5F9]"
                  >
                    <Check className="w-3.5 h-3.5 text-[#047857] dark:text-[#10B981] shrink-0 mt-0.5" />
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
