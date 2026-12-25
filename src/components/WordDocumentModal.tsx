import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  Bold,
  CheckCircle2,
  Download,
  FileText,
  Heading2,
  Italic,
  List,
  ListOrdered,
  Printer,
  RemoveFormatting,
  Send,
  Sparkles,
  Underline,
  X,
  Calculator,
  Scale,
  Layers,
} from 'lucide-react';
import { syncStructuredDraft } from '../utils/learnerRecordSync';
import { ScratchpadCalculator } from './ScratchpadCalculator';

export type AcademicDocumentKind = 'tutoriel' | 'stage' | 'pratique' | 'memoire';

export interface DocumentPageSpec {
  minPages: number;
  maxPages: number;
  wordsPerPage: number;
  pageLabel: string;
  toneLabel: string;
  recommendedSections: string[];
  placeholder: string;
}

export function getDocumentPageSpec(params: {
  stageId?: string;
  stageOrder?: number;
  stageCategory?: string;
  kind?: AcademicDocumentKind;
}): DocumentPageSpec {
  const { stageId = '', stageOrder = 1, stageCategory = '', kind = 'tutoriel' } = params;
  const cat = stageCategory.toLowerCase();
  const isPractice = kind === 'pratique';

  if (cat === 'maternelle' || stageId.startsWith('stage_m') || stageOrder <= 3) {
    return {
      minPages: 0.5,
      maxPages: 1,
      wordsPerPage: 45,
      pageLabel: '½ à 1 petite fiche illustrée',
      toneLabel: 'Fiche d’éveil (Maternelle)',
      recommendedSections: [
        '1. Ce que j’ai regardé et trié',
        '2. Les couleurs, formes ou nombres',
        '3. Ce que j’ai bien compris aujourd’hui',
      ],
      placeholder:
        'Écris ici avec des mots simples (ou avec l’aide d’un adulte) ce que tu as observé, trié et compté...',
    };
  }

  if (cat === 'primaire' || stageId.startsWith('stage_p') || stageOrder <= 6) {
    return {
      minPages: isPractice ? 0.5 : 1,
      maxPages: isPractice ? 1 : 2,
      wordsPerPage: 120,
      pageLabel: isPractice ? '½ à 1 page scolaire' : '1 à 2 pages scolaires',
      toneLabel: 'Rapport scolaire (Primaire)',
      recommendedSections: [
        '1. Mon sujet en une phrase',
        '2. Ce que j’ai fait (étapes et calculs)',
        '3. Ma réponse et ce que je retiens',
      ],
      placeholder:
        'Rédige proprement ton rapport scolaire avec des phrases complètes, tes calculs et ta conclusion...',
    };
  }

  if (cat === 'secondaire' || stageId.startsWith('stage_s') || stageOrder <= 9) {
    return {
      minPages: isPractice ? 1 : 2,
      maxPages: isPractice ? 2 : 4,
      wordsPerPage: 220,
      pageLabel: isPractice ? '1 à 2 pages structurées' : '2 à 4 pages structurées',
      toneLabel: 'Rapport structuré (Secondaire)',
      recommendedSections: [
        'I. Introduction & présentation du contexte',
        'II. Analyse, données et calculs vérifiés',
        'III. Risques ou erreurs à éviter',
        'IV. Plan d’action & conclusion',
      ],
      placeholder:
        'Structurez votre document en sections claires : contexte, calculs, risques identifiés et recommandations...',
    };
  }

  if (stageId === 'stage_u3' || stageOrder === 13) {
    return {
      minPages: isPractice ? 2 : 8,
      maxPages: isPractice ? 4 : 15,
      wordsPerPage: 280,
      pageLabel: isPractice ? '2 à 4 pages d’analyse' : '8 à 15 pages (Niveau TFC / Mémoire L3)',
      toneLabel: 'Rapport académique L3 / TFC',
      recommendedSections: [
        'I. Introduction & problématique',
        'II. Méthodologie & données terrain',
        'III. Résultats chiffrés & interprétation critique',
        'IV. Recommandations opérationnelles & limites',
        'V. Conclusion générale',
      ],
      placeholder:
        'Rédigez votre mémoire / rapport L3 complet avec problématique, méthodologie, chiffres et recommandations...',
    };
  }

  if (stageId === 'stage_m_prof' || stageOrder === 14) {
    return {
      minPages: isPractice ? 2 : 12,
      maxPages: isPractice ? 5 : 25,
      wordsPerPage: 280,
      pageLabel: isPractice ? '2 à 5 pages stratégiques' : '12 à 25 pages (Niveau Master)',
      toneLabel: 'Rapport stratégique (Master)',
      recommendedSections: [
        'Résumé exécutif',
        'I. Diagnostic stratégique & cadre normatif (OHADA / IFRS)',
        'II. Modélisation financière & évaluation des risques',
        'III. Plan de mise en œuvre & indicateurs (KPI)',
        'IV. Conclusion & gouvernance',
      ],
      placeholder:
        'Rédigez votre dossier stratégique de niveau Master (résumé exécutif, analyse chiffrée, normes, KPI)...',
    };
  }

  if (stageId === 'stage_doc' || stageOrder === 15) {
    return {
      minPages: isPractice ? 3 : 20,
      maxPages: isPractice ? 6 : 40,
      wordsPerPage: 300,
      pageLabel: isPractice ? '3 à 6 pages scientifiques' : '20 à 40 pages (Note doctorale)',
      toneLabel: 'Note scientifique (Doctorat)',
      recommendedSections: [
        'Résumé & mots-clés',
        '1. État de l’art & cadre épistémologique',
        '2. Protocole empirique & réfutabilité',
        '3. Discussion des résultats & limites',
        '4. Contributions & conclusion',
      ],
      placeholder:
        'Rédigez votre note scientifique avec cadre théorique, protocole empirique, discussion critique et contributions...',
    };
  }

  if (stageId === 'stage_pro' || cat === 'carriere' || stageOrder >= 16) {
    return {
      minPages: isPractice ? 1 : 4,
      maxPages: isPractice ? 3 : 8,
      wordsPerPage: 270,
      pageLabel: isPractice ? '1 à 3 pages exécutives' : '4 à 8 pages (Dossier exécutif)',
      toneLabel: 'Note exécutive (Carrière & Direction)',
      recommendedSections: [
        'Synthèse décisionnelle (1 paragraphe)',
        'I. Diagnostic chiffré de la situation',
        'II. Scénarios & arbitrages risques/rendements',
        'III. Plan d’action 90 jours & conformité',
      ],
      placeholder:
        'Rédigez votre note exécutive orientée décision : faits chiffrés, arbitrages, conformité et plan d’action...',
    };
  }

  // Prépa / L1 / L2 default university level
  return {
    minPages: isPractice ? 1 : 3,
    maxPages: isPractice ? 3 : 6,
    wordsPerPage: 260,
    pageLabel: isPractice ? '1 à 3 pages académiques' : '3 à 6 pages académiques',
    toneLabel: 'Rapport universitaire (Prépa / L1–L2)',
    recommendedSections: [
      'I. Contexte & problématique',
      'II. Analyse chiffrée & règles applicables (SYSCOHADA / DGI)',
      'III. Risques identifiés & maîtrise interne',
      'IV. Recommandations & conclusion',
    ],
    placeholder:
      'Rédigez votre rapport structuré : problématique, calculs vérifiés, base légale, risques et plan d’action...',
  };
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).filter(Boolean).length;
}

function plainTextToParagraphHtml(text: string): string {
  if (!text.trim()) return '';
  return text
    .split(/\n/)
    .map((line) => {
      const safe = escapeHtml(line);
      return safe ? `<p style="margin:0 0 8px 0;line-height:1.55;">${safe}</p>` : '<p style="margin:0 0 8px 0;">&nbsp;</p>';
    })
    .join('');
}

interface WordDocumentModalProps {
  isOpen: boolean;
  onClose: () => void;
  documentTitle: string;
  subtitle?: string;
  promptText: string;
  learnerName: string;
  stageTitle: string;
  pageSpec: DocumentPageSpec;
  value: string;
  onChange: (nextText: string) => void;
  onSubmit?: () => void;
  submitLabel?: string;
  submitting?: boolean;
  readOnly?: boolean;
  draftKey?: string;
}

export const WordDocumentModal: React.FC<WordDocumentModalProps> = ({
  isOpen,
  onClose,
  documentTitle,
  subtitle,
  promptText,
  learnerName,
  stageTitle,
  pageSpec,
  value,
  onChange,
  onSubmit,
  submitLabel = 'Soumettre mon document',
  submitting = false,
  readOnly = false,
  draftKey,
}) => {
  const editorRef = useRef<HTMLDivElement>(null);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [docFontSize, setDocFontSize] = useState<'sm' | 'base' | 'lg'>('base');
  const [showScratchpad, setShowScratchpad] = useState(false);
  const [analysisBusy, setAnalysisBusy] = useState<'long' | 'dual' | null>(null);
  const [analysisReport, setAnalysisReport] = useState<{
    kind: 'long' | 'dual';
    title: string;
    summary: string;
    scorePct: number;
    details: string[];
  } | null>(null);

  const todayFormatted = useMemo(() => {
    try {
      return new Date().toLocaleDateString('fr-FR', {
        day: '2-digit',
        month: 'long',
        year: 'numeric',
      });
    } catch {
      return new Date().toISOString().slice(0, 10);
    }
  }, []);

  // Load initial content into contentEditable safely (without unsanitized HTML injection)
  useEffect(() => {
    if (!isOpen) return;
    const el = editorRef.current;
    if (!el) return;

    let initial = value;
    if (!initial && draftKey && !readOnly) {
      try {
        const stored = window.localStorage.getItem(draftKey);
        if (stored && stored.trim()) {
          initial = stored;
          onChange(stored);
        }
      } catch {
        // Ignore storage errors
      }
    }
    el.innerText = initial;
  }, [isOpen, draftKey, readOnly]);

  // Lock background scroll while Word document is open
  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen]);

  // Sync draft to localStorage automatically
  useEffect(() => {
    if (!isOpen || !draftKey || readOnly) return;
    try {
      window.localStorage.setItem(draftKey, value);
    } catch {
      // Ignore quota errors
    }
  }, [isOpen, draftKey, value, readOnly]);

  if (!isOpen || typeof document === 'undefined') return null;

  const words = countWords(value);
  const chars = value.length;
  const estPages = words === 0 ? 0 : Math.max(0.1, Number((words / pageSpec.wordsPerPage).toFixed(1)));
  const currentPageDisplay = Math.max(1, Math.ceil(estPages || 1));
  const minWordsTarget = Math.max(15, Math.round(pageSpec.minPages * pageSpec.wordsPerPage));
  const progressPct = Math.min(100, Math.round((words / minWordsTarget) * 100));

  const syncFromEditor = () => {
    const el = editorRef.current;
    if (!el) return;
    onChange(el.innerText || '');
  };

  const applyFormat = (cmd: string, arg?: string) => {
    if (readOnly) return;
    editorRef.current?.focus();
    try {
      document.execCommand(cmd, false, arg);
      syncFromEditor();
    } catch {
      // execCommand fallback ignored on unsupported browsers
    }
  };

  const handleInsertOutline = () => {
    if (readOnly) return;
    const el = editorRef.current;
    if (!el) return;
    const outline = pageSpec.recommendedSections.map((s) => `${s}\n\n`).join('\n');
    const existing = (el.innerText || '').trim();
    const next = existing ? `${existing}\n\n${outline}` : outline;
    el.innerText = next;
    onChange(next);
    el.focus();
  };

  const buildStructuredDocJson = (rawText: string) => {
    const blocks = rawText
      .split(/\n{2,}/)
      .map((b) => b.trim())
      .filter(Boolean)
      .map((block, idx) => ({
        id: `blk_${idx + 1}`,
        type: /^(?:#{1,3}\s+|[IVX]+\.\s+|\d+\.\s+|CHAPITRE|SECTION|PARTIE|ANNEXE)/i.test(block)
          ? 'heading'
          : block.startsWith('•') || block.startsWith('- ')
          ? 'bullet_list'
          : 'paragraph',
        text: block,
      }));
    return JSON.stringify({ schemaVersion: 1, title: documentTitle, blocks });
  };

  const handleSaveDraft = () => {
    if (draftKey && !readOnly) {
      try {
        window.localStorage.setItem(draftKey, value);
      } catch {
        // Ignore quota errors
      }
      void syncStructuredDraft({
        projectId: draftKey,
        version: 1,
        documentJson: buildStructuredDocJson(value),
        plainText: value,
        wordCount: countWords(value),
        pageEstimate: Math.max(1, Math.ceil(countWords(value) / Math.max(1, pageSpec.wordsPerPage))),
        status: 'draft',
      });
    }
    setSavedNotice('Brouillon structuré enregistré');
    window.setTimeout(() => setSavedNotice(null), 2200);
  };

  const handleRunLongDocEval = async () => {
    if (!value.trim()) return;
    setAnalysisBusy('long');
    setAnalysisReport(null);
    try {
      const res = await fetch('/api/long-doc/evaluate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: documentTitle,
          stageTitle,
          text: value,
          expectedSections: pageSpec.recommendedSections,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.success) {
        setAnalysisReport({
          kind: 'long',
          title: `Évaluation par sections (${data.sectionCount} section(s) · ~${data.estimatedPages} p.)`,
          summary: `Score global : ${data.globalScorePct} % (Barème 100 pts : ${data.rubricTotal100}/100) · Source : ${data.source}${data.wasCapped ? ' · borne technique atteinte' : ''}`,
          scorePct: Number(data.globalScorePct) || 0,
          details: Array.isArray(data.consistency?.notes) ? data.consistency.notes.slice(0, 4) : [],
        });
      }
    } catch {
      setAnalysisReport({
        kind: 'long',
        title: 'Évaluation longue indisponible',
        summary: 'Vérifiez votre connexion puis réessayez. Votre texte est conservé localement.',
        scorePct: 0,
        details: [],
      });
    } finally {
      setAnalysisBusy(null);
    }
  };

  const handleRunDualEval = async () => {
    if (!value.trim()) return;
    setAnalysisBusy('dual');
    setAnalysisReport(null);
    try {
      const res = await fetch('/api/dual-evaluate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: documentTitle,
          stageTitle,
          content: value,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.success) {
        setAnalysisReport({
          kind: 'dual',
          title: `Double évaluation : Bienveillant ${data.benevolent?.scorePct}% / Exigeant ${data.strict?.scorePct}%`,
          summary: String(data.divergenceReport || ''),
          scorePct: Number(data.averagePct) || 0,
          details: [
            `Bienveillant (${data.benevolent?.provider}) : ${data.benevolent?.summary || ''}`,
            `Exigeant (${data.strict?.provider}) : ${data.strict?.summary || ''}`,
          ],
        });
      }
    } catch {
      setAnalysisReport({
        kind: 'dual',
        title: 'Double évaluation indisponible',
        summary: 'Réessayez lorsque le serveur est joignable.',
        scorePct: 0,
        details: [],
      });
    } finally {
      setAnalysisBusy(null);
    }
  };

  const handleExportDoc = () => {
    const safeTitle = escapeHtml(documentTitle);
    const safeStage = escapeHtml(stageTitle);
    const safeLearner = escapeHtml(learnerName || 'Apprenant AEHS');
    const safePrompt = escapeHtml(promptText);
    const bodyHtml = plainTextToParagraphHtml(value || '(Document vide)');

    const htmlDoc = `<!DOCTYPE html>
<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" lang="fr">
<head>
<meta charset="utf-8" />
<title>${safeTitle}</title>
<style>
  @page { size: A4; margin: 2.2cm; }
  body { font-family: Calibri, Arial, sans-serif; font-size: 11pt; color: #111827; line-height: 1.5; }
  .header { border-bottom: 2px solid #185ABD; padding-bottom: 10px; margin-bottom: 18px; }
  .brand { color: #185ABD; font-size: 10pt; font-weight: bold; letter-spacing: 0.5px; text-transform: uppercase; }
  h1 { font-size: 16pt; margin: 6px 0 4px 0; color: #0f172a; }
  .meta { font-size: 9.5pt; color: #475569; }
  .prompt { background: #f1f5f9; border-left: 3px solid #185ABD; padding: 10px 12px; margin-bottom: 16px; font-size: 10pt; }
  .footer { margin-top: 28px; border-top: 1px solid #cbd5e1; padding-top: 8px; font-size: 8.5pt; color: #64748b; }
</style>
</head>
<body>
  <div class="header">
    <div class="brand">Académie d’Excellence &amp; Hautes Sciences (AEHS)</div>
    <h1>${safeTitle}</h1>
    <div class="meta">Auteur : ${safeLearner} &nbsp;|&nbsp; Niveau : ${safeStage} &nbsp;|&nbsp; Date : ${escapeHtml(todayFormatted)} &nbsp;|&nbsp; Gabarit : ${escapeHtml(pageSpec.pageLabel)}</div>
  </div>
  <div class="prompt"><strong>Consigne :</strong> ${safePrompt}</div>
  <div>${bodyHtml}</div>
  <div class="footer">Document généré depuis l’éditeur académique AEHS · ${words} mots · env. ${estPages || 0} page(s)</div>
</body>
</html>`;

    const blob = new Blob(['\ufeff', htmlDoc], { type: 'application/msword;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${documentTitle.toLowerCase().replace(/[^a-z0-9]+/gi, '_').slice(0, 48) || 'rapport_aehs'}.doc`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handlePrint = () => {
    window.print();
  };

  const fontSizeClass =
    docFontSize === 'sm' ? 'text-[13px]' : docFontSize === 'lg' ? 'text-[16px]' : 'text-[14.5px]';

  return createPortal(
    <div
      className="fixed inset-0 z-[95] flex flex-col bg-[#EFF3F8] dark:bg-[#0B111B] text-[#0F172A] dark:text-[#F1F5F9]"
      role="dialog"
      aria-modal="true"
      aria-label={`Éditeur Word — ${documentTitle}`}
    >
      {/* Atelier Sapphire Header Bar */}
      <header className="bg-[#0F4C81] text-white px-3 sm:px-5 h-13 flex items-center justify-between gap-2 shrink-0 shadow-sm">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-white/15 flex items-center justify-center shrink-0">
            <FileText className="w-4.5 h-4.5 text-white" />
          </div>
          <div className="min-w-0">
            <div className="font-display text-xs sm:text-sm font-bold truncate leading-tight">
              {documentTitle}
            </div>
            <div className="text-[10px] sm:text-[11px] text-white/80 truncate">
              {pageSpec.toneLabel} · Exigé : {pageSpec.pageLabel}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {savedNotice && (
            <span className="hidden sm:inline-flex items-center gap-1 px-2 py-1 rounded bg-white/15 text-[11px] font-semibold">
              <CheckCircle2 className="w-3.5 h-3.5" />
              {savedNotice}
            </span>
          )}
          <button
            type="button"
            onClick={handleExportDoc}
            className="px-2.5 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-white text-[11px] font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap"
            title="Télécharger au format Microsoft Word (.doc)"
          >
            <Download className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Word (.doc)</span>
          </button>
          <button
            type="button"
            onClick={handlePrint}
            className="hidden sm:inline-flex px-2.5 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-white text-[11px] font-semibold items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap"
            title="Imprimer ou enregistrer en PDF"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Imprimer</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-white/10 hover:bg-white/25 text-white cursor-pointer transition-colors"
            aria-label="Fermer le document Word"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* Word Formatting Ribbon */}
      <div className="bg-white dark:bg-[#111927] border-b border-[#D9E1EC] dark:border-[#243146] px-2 sm:px-5 py-1.5 flex items-center gap-1 overflow-x-auto shrink-0 no-scrollbar">
        <div className="flex items-center gap-0.5 pr-2 border-r border-[#D9E1EC] dark:border-[#243146] shrink-0">
          <button
            type="button"
            disabled={readOnly}
            onClick={() => applyFormat('bold')}
            className="p-2 rounded hover:bg-[#EFF3F8] dark:hover:bg-[#182235] disabled:opacity-40 cursor-pointer"
            title="Gras"
          >
            <Bold className="w-4 h-4" />
          </button>
          <button
            type="button"
            disabled={readOnly}
            onClick={() => applyFormat('italic')}
            className="p-2 rounded hover:bg-[#EFF3F8] dark:hover:bg-[#182235] disabled:opacity-40 cursor-pointer"
            title="Italique"
          >
            <Italic className="w-4 h-4" />
          </button>
          <button
            type="button"
            disabled={readOnly}
            onClick={() => applyFormat('underline')}
            className="p-2 rounded hover:bg-[#EFF3F8] dark:hover:bg-[#182235] disabled:opacity-40 cursor-pointer"
            title="Souligné"
          >
            <Underline className="w-4 h-4" />
          </button>
          <button
            type="button"
            disabled={readOnly}
            onClick={() => applyFormat('formatBlock', 'H3')}
            className="p-2 rounded hover:bg-[#EFF3F8] dark:hover:bg-[#182235] disabled:opacity-40 cursor-pointer"
            title="Titre de section"
          >
            <Heading2 className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-center gap-0.5 px-2 border-r border-[#D9E1EC] dark:border-[#243146] shrink-0">
          <button
            type="button"
            disabled={readOnly}
            onClick={() => applyFormat('insertUnorderedList')}
            className="p-2 rounded hover:bg-[#EFF3F8] dark:hover:bg-[#182235] disabled:opacity-40 cursor-pointer"
            title="Liste à puces"
          >
            <List className="w-4 h-4" />
          </button>
          <button
            type="button"
            disabled={readOnly}
            onClick={() => applyFormat('insertOrderedList')}
            className="p-2 rounded hover:bg-[#EFF3F8] dark:hover:bg-[#182235] disabled:opacity-40 cursor-pointer"
            title="Liste numérotée"
          >
            <ListOrdered className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-center gap-0.5 px-2 border-r border-[#D9E1EC] dark:border-[#243146] shrink-0">
          <button
            type="button"
            disabled={readOnly}
            onClick={() => applyFormat('justifyLeft')}
            className="p-2 rounded hover:bg-[#EFF3F8] dark:hover:bg-[#182235] disabled:opacity-40 cursor-pointer"
            title="Aligner à gauche"
          >
            <AlignLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            disabled={readOnly}
            onClick={() => applyFormat('justifyCenter')}
            className="p-2 rounded hover:bg-[#EFF3F8] dark:hover:bg-[#182235] disabled:opacity-40 cursor-pointer"
            title="Centrer"
          >
            <AlignCenter className="w-4 h-4" />
          </button>
          <button
            type="button"
            disabled={readOnly}
            onClick={() => applyFormat('justifyFull')}
            className="p-2 rounded hover:bg-[#EFF3F8] dark:hover:bg-[#182235] disabled:opacity-40 cursor-pointer"
            title="Justifier"
          >
            <AlignJustify className="w-4 h-4" />
          </button>
          <button
            type="button"
            disabled={readOnly}
            onClick={() => applyFormat('removeFormat')}
            className="p-2 rounded hover:bg-[#EFF3F8] dark:hover:bg-[#182235] disabled:opacity-40 cursor-pointer"
            title="Effacer la mise en forme"
          >
            <RemoveFormatting className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-center gap-1 px-2 border-r border-[#D9E1EC] dark:border-[#243146] shrink-0">
          {(['sm', 'base', 'lg'] as const).map((sz) => (
            <button
              key={sz}
              type="button"
              onClick={() => setDocFontSize(sz)}
              className={`px-2 py-1 rounded text-[11px] font-bold cursor-pointer ${
                docFontSize === sz
                  ? 'bg-[#EBF3FA] dark:bg-[#162B44] text-[#0F4C81] dark:text-[#38BDF8]'
                  : 'text-[#475569] dark:text-[#94A3B8] hover:bg-[#EFF3F8] dark:hover:bg-[#182235]'
              }`}
              title={`Taille du texte (${sz})`}
            >
              {sz === 'sm' ? 'A-' : sz === 'lg' ? 'A+' : 'A'}
            </button>
          ))}
        </div>

        {!readOnly && (
          <button
            type="button"
            onClick={handleInsertOutline}
            className="ml-1 px-2.5 py-1.5 rounded-lg bg-[#EBF3FA] dark:bg-[#162B44] hover:bg-[#BFD9F2]/50 text-[#0F4C81] dark:text-[#38BDF8] text-[11px] font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Insérer le plan type</span>
          </button>
        )}
      </div>

      {/* Main Scrollable Word Canvas with Realistic A4 White Paper Sheet */}
      <div className="flex-1 overflow-y-auto px-2 sm:px-6 py-4 sm:py-6">
        <div className="max-w-[820px] mx-auto bg-white text-slate-900 shadow-xl rounded-sm border border-slate-300 min-h-[70vh] flex flex-col">
          {/* Running Academic Page Header */}
          <div className="px-5 sm:px-12 pt-6 sm:pt-10 pb-4 border-b-2 border-[#185ABD] space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] sm:text-[11px] font-bold tracking-wider uppercase text-[#185ABD]">
              <span>Académie d’Excellence &amp; Hautes Sciences (AEHS)</span>
              <span className="font-mono normal-case text-slate-500">
                Page 1 / {Math.max(pageSpec.maxPages >= 1 ? Math.round(pageSpec.minPages) : 1, currentPageDisplay)}
              </span>
            </div>
            <h2 className="text-lg sm:text-2xl font-serif font-bold text-slate-900 leading-snug">
              {documentTitle}
            </h2>
            {subtitle && (
              <div className="text-xs font-medium text-slate-600">{subtitle}</div>
            )}
            <div className="flex flex-wrap gap-x-4 gap-y-1 pt-1 text-[11px] text-slate-600">
              <span><strong>Auteur :</strong> {learnerName || 'Apprenant AEHS'}</span>
              <span><strong>Classe :</strong> {stageTitle}</span>
              <span><strong>Date :</strong> {todayFormatted}</span>
            </div>
          </div>

          {/* Consigne / Sujet Box */}
          <div className="mx-5 sm:mx-12 mt-5 p-3.5 rounded bg-slate-50 border-l-4 border-[#185ABD] text-xs text-slate-700 leading-relaxed">
            <strong className="text-slate-900">Sujet / Consigne : </strong>
            {promptText}
          </div>

          {/* Editable Word Sheet Body */}
          <div className="relative flex-1 px-5 sm:px-12 py-5 flex flex-col">
            {!value.trim() && !readOnly && (
              <div className="pointer-events-none absolute top-5 left-5 right-5 sm:left-12 sm:right-12 text-slate-400 text-sm leading-relaxed select-none">
                {pageSpec.placeholder}
              </div>
            )}
            <div
              ref={editorRef}
              contentEditable={!readOnly}
              suppressContentEditableWarning
              onInput={syncFromEditor}
              spellCheck
              className={`flex-1 min-h-[340px] sm:min-h-[460px] outline-none font-serif leading-[1.7] text-slate-900 whitespace-pre-wrap break-words ${fontSizeClass} ${
                readOnly ? 'opacity-90 cursor-default' : ''
              }`}
              aria-label="Feuille de rédaction du document Word"
            />
          </div>

          {/* Running Academic Page Footer */}
          <div className="px-5 sm:px-12 py-4 border-t border-slate-200 bg-slate-50/70 space-y-2 mt-auto">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 font-mono tabular-nums">
                <span><strong>{words}</strong> mots</span>
                <span><strong>{chars}</strong> car.</span>
                <span>≈ <strong>{estPages.toFixed(1)}</strong> page(s)</span>
              </div>
              <span className="font-semibold text-[#185ABD]">
                Objectif du niveau : {pageSpec.pageLabel}
              </span>
            </div>
            <div className="h-1.5 w-full bg-slate-200 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all ${
                  progressPct >= 100 ? 'bg-emerald-600' : 'bg-[#185ABD]'
                }`}
                style={{ width: `${progressPct}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-[10px] text-slate-500">
              <span>
                {progressPct >= 100
                  ? 'Volume minimal recommandé atteint ✓'
                  : `Encore environ ${Math.max(0, minWordsTarget - words)} mot(s) pour atteindre le volume minimal (${pageSpec.minPages} p.)`}
              </span>
              <span className="font-mono">{progressPct}%</span>
            </div>
          </div>
        </div>
      </div>

      {/* Optional Scratchpad & Evaluation Report Drawer */}
      {(showScratchpad || analysisReport) && (
        <div className="bg-[#EFF3F8] dark:bg-[#182235] border-t border-[#D9E1EC] dark:border-[#243146] px-3 sm:px-6 py-2.5 space-y-2 max-h-56 overflow-y-auto shrink-0">
          {analysisReport && (
            <div className="p-3 rounded-xl bg-white dark:bg-[#111927] border border-[#BFD9F2] dark:border-[#264366] text-xs space-y-1">
              <div className="flex items-center justify-between gap-2 font-bold text-[#0F4C81] dark:text-[#38BDF8]">
                <span>{analysisReport.title}</span>
                <button
                  type="button"
                  onClick={() => setAnalysisReport(null)}
                  className="text-[#475569] dark:text-[#94A3B8] hover:text-red-600 cursor-pointer"
                  aria-label="Fermer le rapport"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              <p className="text-[11px] text-[#0F172A] dark:text-[#F1F5F9]">{analysisReport.summary}</p>
              {analysisReport.details.length > 0 && (
                <ul className="list-disc list-inside text-[11px] text-[#475569] dark:text-[#94A3B8]">
                  {analysisReport.details.map((d, i) => <li key={i}>{d}</li>)}
                </ul>
              )}
            </div>
          )}
          {showScratchpad && (
            <ScratchpadCalculator
              compact
              sessionTag={documentTitle.slice(0, 28)}
              onInsertAppendix={
                readOnly
                  ? undefined
                  : (appendixText) => {
                      const next = value.trim() ? `${value.trim()}\n\n${appendixText}` : appendixText;
                      if (editorRef.current) editorRef.current.innerText = next;
                      onChange(next);
                    }
              }
            />
          )}
        </div>
      )}

      {/* Bottom Sticky Action Bar */}
      <footer className="bg-white dark:bg-[#111927] border-t border-[#D9E1EC] dark:border-[#243146] px-3 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-2 shrink-0">
        <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#475569] dark:text-[#94A3B8] font-mono tabular-nums">
          <span>{words} mots · env. {estPages.toFixed(1)} p. ({pageSpec.pageLabel})</span>
          <button
            type="button"
            onClick={() => setShowScratchpad((v) => !v)}
            className="px-2 py-1 rounded-lg bg-[#EFF3F8] dark:bg-[#182235] text-[#0F172A] dark:text-[#F1F5F9] font-sans font-semibold inline-flex items-center gap-1 cursor-pointer"
          >
            <Calculator className="w-3 h-3" /> Calculs
          </button>
          <button
            type="button"
            disabled={analysisBusy !== null || !value.trim()}
            onClick={handleRunLongDocEval}
            className="px-2 py-1 rounded-lg bg-[#EFF3F8] dark:bg-[#182235] text-[#0F172A] dark:text-[#F1F5F9] font-sans font-semibold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
          >
            <Layers className="w-3 h-3" /> {analysisBusy === 'long' ? 'Analyse...' : 'Par sections'}
          </button>
          <button
            type="button"
            disabled={analysisBusy !== null || !value.trim()}
            onClick={handleRunDualEval}
            className="px-2 py-1 rounded-lg bg-[#EFF3F8] dark:bg-[#182235] text-[#0F172A] dark:text-[#F1F5F9] font-sans font-semibold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
          >
            <Scale className="w-3 h-3" /> {analysisBusy === 'dual' ? 'Double avis...' : '2 regards IA'}
          </button>
        </div>
        <div className="flex items-center gap-2 ml-auto">
          {!readOnly && (
            <button
              type="button"
              onClick={handleSaveDraft}
              className="px-3 py-2 rounded-xl bg-[#EFF3F8] dark:bg-[#182235] hover:bg-[#D9E1EC] dark:hover:bg-[#243146] text-[#0F172A] dark:text-[#F1F5F9] text-xs font-semibold cursor-pointer"
            >
              Enregistrer
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-2 rounded-xl border border-[#D9E1EC] dark:border-[#243146] text-[#0F172A] dark:text-[#F1F5F9] text-xs font-semibold cursor-pointer"
          >
            Fermer
          </button>
          {onSubmit && !readOnly && (
            <button
              type="button"
              disabled={submitting || !value.trim()}
              onClick={onSubmit}
              className="px-4 py-2 rounded-xl bg-[#0F4C81] hover:bg-[#0B3B66] dark:bg-[#38BDF8] dark:hover:bg-[#0EA5E9] disabled:opacity-50 text-white dark:text-[#0B111B] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shadow-xs"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{submitting ? 'Évaluation...' : submitLabel}</span>
            </button>
          )}
        </div>
      </footer>
    </div>,
    document.body
  );
};

interface WordDocumentTriggerCardProps {
  title: string;
  value: string;
  pageSpec: DocumentPageSpec;
  disabled?: boolean;
  locked?: boolean;
  lockedLabel?: string;
  buttonLabel?: string;
  onOpen: () => void;
}

export const WordDocumentTriggerCard: React.FC<WordDocumentTriggerCardProps> = ({
  title,
  value,
  pageSpec,
  disabled = false,
  locked = false,
  lockedLabel = 'Document validé et verrouillé (lecture seule)',
  buttonLabel,
  onOpen,
}) => {
  const words = countWords(value);
  const estPages = words === 0 ? 0 : Math.max(0.1, Number((words / pageSpec.wordsPerPage).toFixed(1)));
  const preview = value.trim();

  return (
    <div
      className={`rounded-xl border transition-all overflow-hidden ${
        locked
          ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50/40 dark:bg-emerald-950/20'
          : 'border-[#BFD9F2] dark:border-[#264366] bg-white dark:bg-[#111927] shadow-xs'
      }`}
    >
      {/* Mini Word Title Strip */}
      <div className="bg-[#0F4C81] text-white px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 text-[11px]">
        <div className="flex items-center gap-1.5 font-bold truncate">
          <FileText className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">{title}</span>
        </div>
        <span className="px-2 py-0.5 rounded bg-white/15 font-semibold whitespace-nowrap">
          {pageSpec.pageLabel}
        </span>
      </div>

      {/* Document Sheet Preview */}
      <div className="p-3.5 space-y-3">
        <div className="rounded-lg border border-dashed border-[#D9E1EC] dark:border-[#243146] bg-[#EFF3F8]/60 dark:bg-[#182235] p-3 min-h-[74px] flex flex-col justify-between gap-2">
          {preview ? (
            <p className="text-xs font-serif text-[#0F172A] dark:text-[#F1F5F9] line-clamp-3 whitespace-pre-wrap leading-relaxed">
              {preview}
            </p>
          ) : (
            <p className="text-xs text-[#475569] dark:text-[#94A3B8] italic leading-relaxed">
              {locked
                ? lockedLabel
                : disabled
                ? 'Terminez d’abord le pré-entraînement ci-dessus pour ouvrir la feuille Word.'
                : pageSpec.placeholder}
            </p>
          )}
          <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono text-[#475569] dark:text-[#94A3B8] tabular-nums">
            <span>{words} mots · env. {estPages.toFixed(1)} page(s)</span>
            <span>{pageSpec.toneLabel}</span>
          </div>
        </div>

        <button
          type="button"
          disabled={disabled && !locked}
          onClick={onOpen}
          className={`w-full py-2.5 px-4 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-2 transition-colors ${
            locked
              ? 'bg-emerald-600/15 text-emerald-800 dark:text-emerald-200 border border-emerald-400/50 cursor-pointer'
              : disabled
              ? 'bg-[#EFF3F8] dark:bg-[#182235] text-[#475569] dark:text-[#94A3B8] cursor-not-allowed'
              : 'bg-[#0F4C81] hover:bg-[#0B3B66] dark:bg-[#38BDF8] dark:hover:bg-[#0EA5E9] text-white dark:text-[#0B111B] cursor-pointer shadow-xs'
          }`}
        >
          <FileText className="w-4 h-4" />
          <span>
            {buttonLabel ||
              (locked
                ? 'Consulter mon document Word'
                : preview
                ? 'Continuer la rédaction (Document Word)'
                : 'Ouvrir le document Word & Rédiger')}
          </span>
        </button>
      </div>
    </div>
  );
};
