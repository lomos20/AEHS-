import React, { useState, useEffect } from 'react';
import { AuthorshipAndJusticePanel } from './CivicAndFieldLabPanel';
import { PublishedSkillsShelf } from './PublishedSkillsShelf';
import { SafeLazyBoundary } from './SafeLazyBoundary';
import { lazyWithRetry } from '../utils/lazyWithRetry';

const AcademicResearchPanel = lazyWithRetry(() =>
  import('./AcademicResearchPanel').then((m) => ({ default: m.AcademicResearchPanel }))
);
import {
  BookOpen,
  Search,
  Upload,
  FileText,
  Sparkles,
  CheckCircle2,
  NotebookPen,
  Layers,
  AlertCircle,
  Plus,
  Trash2,
  GitBranch,
  Download,
  HardDrive,
  Lock,
  ShieldCheck,
  ExternalLink,
  RefreshCw,
  Check,
} from 'lucide-react';
import {
  VirtualLifeState,
  CurriculumEnrichment,
  NotebookNote,
  CurriculumProposalRecord,
} from '../types/virtualLife';
import { formatFrenchCount } from '../utils/frenchGrammar';
import { ACADEMIC_STAGES, AcademicStage } from '../data/curriculumData';
import { saveCurriculumProposal, fetchCurriculumProposals } from '../firebase';
import {
  getOfflineCacheStats,
  listOfflineStageBundles,
  OfflineCacheStats,
  OfflineStageSnapshot,
  removeOfflineStageBundle,
  saveOfflineNotebook,
  saveOfflineStageCourses,
} from '../utils/offlineCache';
import {
  OFFICIAL_RDC_OHADA_REGISTRY,
  REGULATORY_CATEGORY_LABELS,
  REGULATORY_STATUS_LABELS,
  RegulatoryCategory,
  verifyRegulatoryCitation,
  RegulatoryVerificationResult,
  UNVERIFIED_REGULATORY_MESSAGE,
} from '../data/rdcOhadaRegistry';
import {
  SYSCOHADA_CLASS_LABELS,
  SYSCOHADA_REVISED_ACCOUNTS,
  SyscohadaClassNumber,
} from '../data/syscohadaPlanComptable';
import { searchContextualDictionary } from '../data/contextualDictionary';
import {
  checkExtendedResourceTabAccess,
  checkResourceSubTabAccess,
  ExtendedResourceTab,
  ResourceSubTab,
} from '../config/navigationConfig';

interface LibraryAndDocsHubProps {
  life: VirtualLifeState;
  currentStage?: AcademicStage;
  uid: string;
  initialTab?: 'library' | 'documents' | 'notebook' | 'knowledge_center' | 'research';
  founderUnlimited?: boolean;
  onAddEnrichment: (item: CurriculumEnrichment) => void;
  onUpdateEnrichmentStatus: (id: string, status: CurriculumEnrichment['validationStatus']) => void;
  onSaveNotes: (notes: NotebookNote[]) => void;
  onManualSyncOffline?: () => Promise<void>;
  onRequestIdToken?: () => Promise<string | null>;
}

export const LibraryAndDocsHub: React.FC<LibraryAndDocsHubProps> = ({
  life,
  currentStage,
  uid,
  initialTab,
  founderUnlimited = false,
  onAddEnrichment,
  onUpdateEnrichmentStatus,
  onSaveNotes,
  onManualSyncOffline,
  onRequestIdToken,
}) => {
  const libraryAccess = checkResourceSubTabAccess('library', life, currentStage, founderUnlimited);
  const documentsAccess = checkResourceSubTabAccess('documents', life, currentStage, founderUnlimited);
  const notebookAccess = checkResourceSubTabAccess('notebook', life, currentStage, founderUnlimited);
  const knowledgeCenterAccess = checkExtendedResourceTabAccess(
    'knowledge_center',
    life,
    currentStage,
    founderUnlimited
  );
  const researchAccess = checkExtendedResourceTabAccess(
    'research',
    life,
    currentStage,
    founderUnlimited
  );

  const tabAccessMap: Record<ExtendedResourceTab, ReturnType<typeof checkResourceSubTabAccess>> = {
    library: libraryAccess,
    documents: documentsAccess,
    notebook: notebookAccess,
    knowledge_center: knowledgeCenterAccess,
    research: researchAccess,
  };

  const firstUnlockedTab: ExtendedResourceTab = notebookAccess.allowed
    ? 'notebook'
    : documentsAccess.allowed
    ? 'documents'
    : knowledgeCenterAccess.allowed
    ? 'knowledge_center'
    : researchAccess.allowed
    ? 'research'
    : 'library';

  const [activeTab, setActiveTab] = useState<ExtendedResourceTab>(() => {
    const requested = initialTab || firstUnlockedTab;
    return tabAccessMap[requested]?.allowed ? requested : firstUnlockedTab;
  });
  const [searchTerm, setSearchTerm] = useState('');
  const [dictSearch, setDictSearch] = useState('');
  const [selectedClassFilter, setSelectedClassFilter] = useState<string>('ALL');
  const [reformOnly, setReformOnly] = useState(false);
  const [accountsPage, setAccountsPage] = useState(1);

  // RDC/OHADA Regulatory Registry & RAG Citation Verifier
  const [regCategoryFilter, setRegCategoryFilter] = useState<RegulatoryCategory | 'all'>('all');
  const [ragCitationInput, setRagCitationInput] = useState('');
  const [ragVerifyResult, setRagVerifyResult] = useState<RegulatoryVerificationResult | null>(null);

  // Offline Stage Bundle & Sync Manager
  const [offlineBundles, setOfflineBundles] = useState<OfflineStageSnapshot[]>([]);
  const [offlineStats, setOfflineStats] = useState<OfflineCacheStats | null>(null);
  const [bundleBusyId, setBundleBusyId] = useState<string | null>(null);
  const [syncingOffline, setSyncingOffline] = useState(false);

  const refreshOfflineState = async () => {
    try {
      const [bundles, stats] = await Promise.all([
        listOfflineStageBundles(),
        getOfflineCacheStats(),
      ]);
      setOfflineBundles(bundles);
      setOfflineStats(stats);
    } catch {}
  };

  const [kcDocs, setKcDocs] = useState<Array<Record<string, any>>>([]);
  const [kcSearchQ, setKcSearchQ] = useState('');
  const [kcTitle, setKcTitle] = useState('');
  const [kcDesc, setKcDesc] = useState('');
  const [kcCategory, setKcCategory] = useState('Économie & Finance');
  const [kcAuthor, setKcAuthor] = useState(life.learnerName);
  const [kcRawText, setKcRawText] = useState('');
  const [kcFileName, setKcFileName] = useState('');
  const [kcMimeType, setKcMimeType] = useState('');
  const [kcFileB64, setKcFileB64] = useState('');
  const [kcRightsConfirmed, setKcRightsConfirmed] = useState(false);
  const [kcPublicContributionConfirmed, setKcPublicContributionConfirmed] = useState(false);
  const [kcBusy, setKcBusy] = useState(false);
  const [kcMessage, setKcMessage] = useState<string | null>(null);

  const refreshKnowledgeCenter = async (search = kcSearchQ) => {
    try {
      const token = onRequestIdToken ? await onRequestIdToken() : null;
      const headers: Record<string, string> = {};
      if (token) headers.Authorization = `Bearer ${token}`;
      const url = search.trim()
        ? `/api/knowledge/search?q=${encodeURIComponent(search.trim())}`
        : '/api/knowledge/overview';
      const r = await fetch(url, { headers, cache: 'no-store' });
      const d = await r.json();
      if (d?.success) {
        setKcDocs(Array.isArray(d.documents) ? d.documents : []);
      }
    } catch {}
  };

  useEffect(() => {
    refreshOfflineState();
    if (activeTab === 'knowledge_center' && knowledgeCenterAccess.allowed) {
      void refreshKnowledgeCenter();
    }
  }, [activeTab, life.notebookNotes?.length, knowledgeCenterAccess.allowed]);

  useEffect(() => {
    const candidate = initialTab || activeTab;
    if (tabAccessMap[candidate].allowed) {
      if (initialTab) setActiveTab(initialTab);
    } else if (tabAccessMap[firstUnlockedTab].allowed) {
      setActiveTab(firstUnlockedTab);
    }
  }, [
    initialTab,
    libraryAccess.allowed,
    documentsAccess.allowed,
    notebookAccess.allowed,
    knowledgeCenterAccess.allowed,
    researchAccess.allowed,
  ]);

  // Document upload & enrichment state
  const [selectedStageId, setSelectedStageId] = useState(life.currentStageId || 'stage_u1');
  const [selectedCourseId, setSelectedCourseId] = useState('general');
  const [rawDocText, setRawDocText] = useState('');
  const [selectedFileName, setSelectedFileName] = useState('');
  const [selectedFileMime, setSelectedFileMime] = useState('');
  const [selectedFileBase64, setSelectedFileBase64] = useState('');
  const [analyzingDoc, setAnalyzingDoc] = useState(false);
  const [docError, setDocError] = useState('');
  const [communityProposals, setCommunityProposals] = useState<CurriculumProposalRecord[]>([]);
  const [communityStageFilter, setCommunityStageFilter] = useState<string>('ALL');

  // Notebook state
  const [noteTitle, setNoteTitle] = useState('');
  const [noteCourseId, setNoteCourseId] = useState('general');
  const [noteContent, setNoteContent] = useState('');
  const [noteTags, setNoteTags] = useState('');

  const enrichments = life.curriculumEnrichments || [];
  const notes = life.notebookNotes || [];

  const targetStage = ACADEMIC_STAGES.find((s) => s.id === selectedStageId) || ACADEMIC_STAGES[0];

  useEffect(() => {
    fetchCurriculumProposals()
      .then((rows) => setCommunityProposals(rows))
      .catch(() => setCommunityProposals([]));
  }, []);

  useEffect(() => {
    saveOfflineNotebook(notes).catch(() => {});
  }, [notes]);

  const filteredAccounts = SYSCOHADA_REVISED_ACCOUNTS.filter((acc) => {
    const matchesClass =
      selectedClassFilter === 'ALL' || `Classe ${acc.classNumber}` === selectedClassFilter;
    const matchesReform = !reformOnly || Boolean(acc.isReform2018);
    const q = searchTerm.trim().toLowerCase();
    if (!q) return matchesClass && matchesReform;
    return (
      matchesClass &&
      matchesReform &&
      (acc.code.toLowerCase().includes(q) ||
        acc.label.toLowerCase().includes(q) ||
        (acc.example || '').toLowerCase().includes(q) ||
        (acc.reformNote || '').toLowerCase().includes(q) ||
        acc.nature.toLowerCase().includes(q))
    );
  });

  const LIB_PAGE_SIZE = 40;
  const libTotalPages = Math.max(1, Math.ceil(filteredAccounts.length / LIB_PAGE_SIZE));
  const safeLibPage = Math.min(accountsPage, libTotalPages);
  const paginatedAccounts = filteredAccounts.slice(
    (safeLibPage - 1) * LIB_PAGE_SIZE,
    safeLibPage * LIB_PAGE_SIZE
  );

  const filteredLaws = OFFICIAL_RDC_OHADA_REGISTRY.filter((item) => {
    if (regCategoryFilter !== 'all' && item.category !== regCategoryFilter) return false;
    const q = searchTerm.trim().toLowerCase();
    if (!q) return true;
    return (
      item.title.toLowerCase().includes(q) ||
      item.referenceNumber.toLowerCase().includes(q) ||
      item.emitter.toLowerCase().includes(q) ||
      item.summary.toLowerCase().includes(q)
    );
  });

  const handleVerifyRagCitation = () => {
    setRagVerifyResult(verifyRegulatoryCitation(ragCitationInput));
  };

  const handleDownloadStageBundle = async (stage: AcademicStage) => {
    setBundleBusyId(stage.id);
    try {
      await saveOfflineStageCourses(stage);
      await refreshOfflineState();
    } finally {
      setBundleBusyId(null);
    }
  };

  const handleRemoveStageBundle = async (stageId: string) => {
    setBundleBusyId(stageId);
    try {
      await removeOfflineStageBundle(stageId);
      await refreshOfflineState();
    } finally {
      setBundleBusyId(null);
    }
  };

  const handleTriggerManualSync = async () => {
    if (!onManualSyncOffline) return;
    setSyncingOffline(true);
    try {
      await onManualSyncOffline();
      await refreshOfflineState();
    } finally {
      setSyncingOffline(false);
    }
  };

  const handleFileSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    setDocError('');
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5.5 * 1024 * 1024) {
      setDocError('Fichier trop volumineux (maximum 5,5 Mo pour une lecture rapide).');
      return;
    }
    setSelectedFileName(file.name);
    setSelectedFileMime(file.type || 'application/octet-stream');
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setSelectedFileBase64(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleAnalyzeDocument = async () => {
    if (!selectedFileBase64 && !rawDocText.trim()) {
      setDocError('Importez un fichier PDF / DOCX / TXT ou collez le texte du cours à analyser.');
      return;
    }
    setAnalyzingDoc(true);
    setDocError('');
    try {
      const resp = await fetch('/api/analyze-document', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fileName: selectedFileName || 'Proposition_cours_AEHS.txt',
          mimeType: selectedFileMime || 'text/plain',
          fileBase64: selectedFileBase64,
          rawText: rawDocText.trim(),
          targetStageId: selectedStageId,
          targetCourseId: selectedCourseId,
          learnerName: life.learnerName,
        }),
      });
      const data = await resp.json();
      if (!resp.ok || !data.success || !data.enrichment) {
        setDocError(data.error || 'Analyse documentaire impossible pour le moment.');
        return;
      }
      const newEnrichment: CurriculumEnrichment = {
        id: `enr_${Date.now()}`,
        title: data.enrichment.title,
        sourceFileName: selectedFileName || 'Texte soumis',
        targetStageId: data.enrichment.targetStageId || selectedStageId,
        targetCourseId: data.enrichment.targetCourseId || selectedCourseId,
        bloomLevel: data.enrichment.bloomLevel,
        summary: data.enrichment.summary,
        keyAdditions: data.enrichment.keyAdditions || [],
        practicePrompt: data.enrichment.practicePrompt,
        beforeAfterReason: data.enrichment.beforeAfterReason,
        validationStatus: 'En verification',
        createdAtMs: Date.now(),
      };
      onAddEnrichment(newEnrichment);
      setRawDocText('');
      setSelectedFileBase64('');
      setSelectedFileName('');
    } catch {
      setDocError('Erreur réseau lors de la lecture du document par l’IA.');
    } finally {
      setAnalyzingDoc(false);
    }
  };

  const handleAdvanceStatus = async (item: CurriculumEnrichment) => {
    const nextMap: Record<CurriculumEnrichment['validationStatus'], CurriculumEnrichment['validationStatus']> = {
      Brouillon: 'En verification',
      'En verification': 'Valide',
      Valide: 'Publie',
      Publie: 'Publie',
    };
    const nextStatus = nextMap[item.validationStatus];
    onUpdateEnrichmentStatus(item.id, nextStatus);
    if (nextStatus === 'Publie') {
      try {
        await saveCurriculumProposal({
          id: item.id,
          authorUid: uid,
          authorName: life.isMinorProtected ? 'Apprenant AEHS' : life.learnerName,
          title: item.title,
          targetStageId: item.targetStageId,
          targetCourseId: item.targetCourseId,
          summary: item.summary,
          bloomLevel: item.bloomLevel,
          beforeAfterReason: item.beforeAfterReason,
          status: 'Publie',
        });
        const fresh = await fetchCurriculumProposals();
        setCommunityProposals(fresh);
      } catch {
        // non-blocking
      }
    }
  };

  const handleAdoptProposal = (prop: CurriculumProposalRecord) => {
    const alreadyAdopted = enrichments.some(
      (e) => e.id === prop.id || (e.title === prop.title && e.targetCourseId === prop.targetCourseId)
    );
    if (alreadyAdopted) return;
    onAddEnrichment({
      id: prop.id,
      title: prop.title,
      sourceFileName: `Bibliothèque communautaire (${prop.authorName})`,
      targetStageId: prop.targetStageId,
      targetCourseId: prop.targetCourseId,
      bloomLevel: prop.bloomLevel || 'Application',
      summary: prop.summary,
      keyAdditions: [
        `Contribution validée par la communauté (${prop.authorName})`,
        `Justification pédagogique : ${prop.beforeAfterReason}`,
      ],
      practicePrompt: prop.beforeAfterReason,
      beforeAfterReason: prop.beforeAfterReason,
      validationStatus: 'Publie',
      createdAtMs: prop.createdAtMs || Date.now(),
    });
  };

  const handleSaveNote = () => {
    if (!noteTitle.trim() || !noteContent.trim()) return;
    const item: NotebookNote = {
      id: `note_${Date.now()}`,
      courseId: noteCourseId,
      title: noteTitle.trim().slice(0, 100),
      content: noteContent.trim().slice(0, 2000),
      tags: noteTags
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean)
        .slice(0, 6),
      updatedAtMs: Date.now(),
    };
    onSaveNotes([item, ...notes].slice(0, 60));
    setNoteTitle('');
    setNoteContent('');
    setNoteTags('');
  };

  const handleDeleteNote = (id: string) => {
    onSaveNotes(notes.filter((n) => n.id !== id));
  };

  const handleExportNotes = () => {
    const txt = notes
      .map((n) => `# ${n.title} (${n.courseId})\nTags: ${n.tags.join(', ')}\n\n${n.content}\n\n---\n`)
      .join('\n');
    const blob = new Blob([txt || 'Aucune note enregistrée.'], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `cahier-intelligent-aehs-${life.learnerName.toLowerCase().replace(/\s+/g, '-')}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4 sm:space-y-5">
      <div className="rounded-xl border border-[#D9E1EC] dark:border-[#243146] bg-white dark:bg-[#111927] p-4 sm:p-5 space-y-3 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div>
            <p className="text-xs font-bold text-[#0F4C81] dark:text-[#38BDF8]">
              Ressources Vérifiées · SYSCOHADA · OHADA & DGI
            </p>
            <h1 className="text-lg sm:text-xl font-bold text-[#0F172A] dark:text-[#F1F5F9] mt-0.5 font-display">
              Bibliothèque, Documents & Cahier
            </h1>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 sm:flex items-center gap-1 p-1 bg-[#EFF3F8] dark:bg-[#182235] rounded-xl shrink-0">
            <button
              type="button"
              disabled={!libraryAccess.allowed}
              onClick={libraryAccess.allowed ? () => setActiveTab('library') : undefined}
              title={libraryAccess.allowed ? 'SYSCOHADA & Lois' : libraryAccess.reason}
              className={`min-h-[40px] px-2.5 sm:px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors truncate flex items-center justify-center gap-1.5 ${
                !libraryAccess.allowed
                  ? 'text-[#475569] dark:text-[#94A3B8] cursor-not-allowed opacity-70'
                  : activeTab === 'library'
                  ? 'bg-[#EBF3FA] dark:bg-[#162B44] text-[#0F4C81] dark:text-[#38BDF8] shadow-2xs cursor-pointer'
                  : 'text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9] cursor-pointer'
              }`}
            >
              {!libraryAccess.allowed && <Lock className="w-3.5 h-3.5 shrink-0" />}
              <span className="truncate">
                SYSCOHADA & Lois{!libraryAccess.allowed ? ` (P.${libraryAccess.requiredStageOrder})` : ''}
              </span>
            </button>
            <button
              type="button"
              disabled={!documentsAccess.allowed}
              onClick={documentsAccess.allowed ? () => setActiveTab('documents') : undefined}
              title={documentsAccess.allowed ? 'PDF / DOCX IA' : documentsAccess.reason}
              className={`min-h-[40px] px-2.5 sm:px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors truncate flex items-center justify-center gap-1.5 ${
                !documentsAccess.allowed
                  ? 'text-[#475569] dark:text-[#94A3B8] cursor-not-allowed opacity-70'
                  : activeTab === 'documents'
                  ? 'bg-[#EBF3FA] dark:bg-[#162B44] text-[#0F4C81] dark:text-[#38BDF8] shadow-2xs cursor-pointer'
                  : 'text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9] cursor-pointer'
              }`}
            >
              {!documentsAccess.allowed && <Lock className="w-3.5 h-3.5 shrink-0" />}
              <span className="truncate">
                PDF / DOCX IA{!documentsAccess.allowed ? ` (P.${documentsAccess.requiredStageOrder})` : ''}
              </span>
            </button>
            <button
              type="button"
              disabled={!notebookAccess.allowed}
              onClick={notebookAccess.allowed ? () => setActiveTab('notebook') : undefined}
              title={notebookAccess.allowed ? 'Cahier personnel' : notebookAccess.reason}
              className={`min-h-[40px] px-2.5 sm:px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors truncate flex items-center justify-center gap-1.5 ${
                !notebookAccess.allowed
                  ? 'text-[#475569] dark:text-[#94A3B8] cursor-not-allowed opacity-70'
                  : activeTab === 'notebook'
                  ? 'bg-[#EBF3FA] dark:bg-[#162B44] text-[#0F4C81] dark:text-[#38BDF8] shadow-2xs cursor-pointer'
                  : 'text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9] cursor-pointer'
              }`}
            >
              {!notebookAccess.allowed && <Lock className="w-3.5 h-3.5 shrink-0" />}
              <span className="truncate">
                Cahier ({notes.length}){!notebookAccess.allowed ? ` · P.${notebookAccess.requiredStageOrder}` : ''}
              </span>
            </button>
            <button
              type="button"
              disabled={!knowledgeCenterAccess.allowed}
              onClick={knowledgeCenterAccess.allowed ? () => setActiveTab('knowledge_center') : undefined}
              title={knowledgeCenterAccess.allowed ? 'Knowledge Center' : knowledgeCenterAccess.reason}
              className={`min-h-[40px] px-2.5 sm:px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors truncate flex items-center justify-center gap-1.5 ${
                !knowledgeCenterAccess.allowed
                  ? 'text-[#475569] dark:text-[#94A3B8] cursor-not-allowed opacity-70'
                  : activeTab === 'knowledge_center'
                  ? 'bg-[#EBF3FA] dark:bg-[#162B44] text-[#0F4C81] dark:text-[#38BDF8] shadow-2xs cursor-pointer'
                  : 'text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9] cursor-pointer'
              }`}
            >
              {knowledgeCenterAccess.allowed ? (
                <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
              ) : (
                <Lock className="w-3.5 h-3.5 shrink-0" />
              )}
              <span className="truncate">
                Knowledge Center{!knowledgeCenterAccess.allowed ? ` (P.${knowledgeCenterAccess.requiredStageOrder})` : ''}
              </span>
            </button>
            <button
              type="button"
              disabled={!researchAccess.allowed}
              onClick={researchAccess.allowed ? () => setActiveTab('research') : undefined}
              title={researchAccess.allowed ? 'Recherche & Livres' : researchAccess.reason}
              className={`min-h-[40px] px-2.5 sm:px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors truncate flex items-center justify-center gap-1.5 ${
                !researchAccess.allowed
                  ? 'text-[#475569] dark:text-[#94A3B8] cursor-not-allowed opacity-70'
                  : activeTab === 'research'
                  ? 'bg-[#EBF3FA] dark:bg-[#162B44] text-[#0F4C81] dark:text-[#38BDF8] shadow-2xs cursor-pointer'
                  : 'text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9] cursor-pointer'
              }`}
            >
              {researchAccess.allowed ? (
                <BookOpen className="w-3.5 h-3.5 shrink-0" />
              ) : (
                <Lock className="w-3.5 h-3.5 shrink-0" />
              )}
              <span className="truncate">
                Recherche &amp; Livres{!researchAccess.allowed ? ` (P.${researchAccess.requiredStageOrder})` : ''}
              </span>
            </button>
          </div>
        </div>

        {activeTab === 'library' && libraryAccess.allowed && (
          <div className="flex flex-col sm:flex-row gap-2.5 pt-2 border-t border-[#D9E1EC] dark:border-[#243146]">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#475569] dark:text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setAccountsPage(1);
                }}
                placeholder="Rechercher parmi les 1 337 comptes (ex: 404, 413, 475, 55, 656, 7015, 9011)..."
                className="w-full min-h-[42px] pl-9 pr-4 py-2 text-sm rounded-xl border border-[#D9E1EC] dark:border-[#243146] bg-[#EFF3F8] dark:bg-[#182235] text-[#0F172A] dark:text-[#F1F5F9] focus:outline-none focus:ring-2 focus:ring-[#0F4C81] dark:focus:ring-[#38BDF8]"
              />
            </div>
            <select
              value={selectedClassFilter}
              onChange={(e) => {
                setSelectedClassFilter(e.target.value);
                setAccountsPage(1);
              }}
              className="min-h-[42px] px-3 py-2 text-sm rounded-lg border border-[#D9E1EC] dark:border-[#243146] bg-[#EFF3F8] dark:bg-[#182235] text-[#0F172A] dark:text-[#F1F5F9]"
            >
              <option value="ALL">Toutes les classes (1 à 9 · {SYSCOHADA_REVISED_ACCOUNTS.length})</option>
              {([1, 2, 3, 4, 5, 6, 7, 8, 9] as SyscohadaClassNumber[]).map((num) => (
                <option key={num} value={`Classe ${num}`}>
                  {SYSCOHADA_CLASS_LABELS[num]}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => {
                setReformOnly((v) => !v);
                setAccountsPage(1);
              }}
              className={`min-h-[42px] px-3.5 py-2 text-xs font-semibold rounded-lg border transition-colors cursor-pointer shrink-0 ${
                reformOnly
                  ? 'bg-[#0F4C81] dark:bg-[#38BDF8] text-white dark:text-[#0B111B] border-[#0F4C81] dark:border-[#38BDF8]'
                  : 'bg-[#EFF3F8] dark:bg-[#182235] border-[#D9E1EC] dark:border-[#243146] text-[#0F172A] dark:text-[#F1F5F9]'
              }`}
            >
              Réforme 2018
            </button>
          </div>
        )}
      </div>

      {!tabAccessMap[activeTab].allowed && (
        <div className="rounded-xl border border-[#D9E1EC] dark:border-[#243146] bg-white dark:bg-[#111927] p-6 sm:p-8 space-y-4 shadow-xs">
          <div className="flex items-start gap-3">
            <span className="w-11 h-11 rounded-xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
              <Lock className="w-5 h-5" />
            </span>
            <div className="space-y-1">
              <h2 className="text-base sm:text-lg font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                Ressources progressives débloquées selon votre classe
              </h2>
              <p className="text-xs sm:text-sm text-[#475569] dark:text-[#94A3B8] leading-relaxed">
                Pour préserver votre concentration sur votre classe actuelle, l’accès aux ressources avancées s’ouvre étape par étape :
              </p>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 text-xs">
            <div className="p-3.5 rounded-xl bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146] space-y-1">
              <div className="font-bold text-[#0F4C81] dark:text-[#38BDF8]">Palier 3 · 3e Maternelle</div>
              <div className="text-[#0F172A] dark:text-[#F1F5F9] font-semibold">Knowledge Center</div>
            </div>
            <div className="p-3.5 rounded-xl bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146] space-y-1">
              <div className="font-bold text-[#0F4C81] dark:text-[#38BDF8]">Palier 4 · 1re & 2e Primaire</div>
              <div className="text-[#0F172A] dark:text-[#F1F5F9] font-semibold">Cahier Personnel Intelligent</div>
            </div>
            <div className="p-3.5 rounded-xl bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146] space-y-1">
              <div className="font-bold text-[#0F4C81] dark:text-[#38BDF8]">Palier 6 · 5e & 6e Primaire</div>
              <div className="text-[#0F172A] dark:text-[#F1F5F9] font-semibold">Lecture & Enrichissement PDF / DOCX IA</div>
            </div>
            <div className="p-3.5 rounded-xl bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146] space-y-1">
              <div className="font-bold text-[#0F4C81] dark:text-[#38BDF8]">Palier 7 · Cycle d’Orientation</div>
              <div className="text-[#0F172A] dark:text-[#F1F5F9] font-semibold">Recherche & Livres Académiques</div>
            </div>
            <div className="p-3.5 rounded-xl bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146] space-y-1">
              <div className="font-bold text-[#0F4C81] dark:text-[#38BDF8]">Palier 8 · 3e & 4e Humanités</div>
              <div className="text-[#0F172A] dark:text-[#F1F5F9] font-semibold">SYSCOHADA Classes 1–9 & Lois OHADA</div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'library' && libraryAccess.allowed && (
        <div className="space-y-5">
          <PublishedSkillsShelf />
          <div className="rounded-xl border border-[#D9E1EC] dark:border-[#243146] bg-white dark:bg-[#111927] p-4 sm:p-5 space-y-4 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#475569] dark:text-[#94A3B8]">
              <span className="font-mono tabular-nums">
                {formatFrenchCount(filteredAccounts.length, 'compte SYSCOHADA Révisé', 'comptes SYSCOHADA Révisé')} · Page{' '}
                {safeLibPage} / {libTotalPages}
              </span>
              {libTotalPages > 1 && (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={safeLibPage <= 1}
                    onClick={() => setAccountsPage((p) => Math.max(1, p - 1))}
                    className="px-2.5 py-1 rounded-lg border border-[#D9E1EC] dark:border-[#243146] disabled:opacity-40 font-semibold cursor-pointer"
                  >
                    Précédent
                  </button>
                  <button
                    type="button"
                    disabled={safeLibPage >= libTotalPages}
                    onClick={() => setAccountsPage((p) => Math.min(libTotalPages, p + 1))}
                    className="px-2.5 py-1 rounded-lg border border-[#D9E1EC] dark:border-[#243146] disabled:opacity-40 font-semibold cursor-pointer"
                  >
                    Suivant
                  </button>
                </div>
              )}
            </div>

            <div className="overflow-x-auto max-w-full">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-[#D9E1EC] dark:border-[#243146] text-xs text-[#475569] dark:text-[#94A3B8]">
                    <th className="py-2.5 pr-4 font-semibold">Compte</th>
                    <th className="py-2.5 pr-4 font-semibold">Intitulé SYSCOHADA</th>
                    <th className="py-2.5 pr-4 font-semibold">Nature & Sens</th>
                    <th className="py-2.5 font-semibold">Application / Réforme</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#D9E1EC] dark:divide-[#243146]">
                  {paginatedAccounts.map((acc) => (
                    <tr key={acc.code} className="hover:bg-[#EFF3F8] dark:hover:bg-[#182235]/60">
                      <td className="py-3 pr-4 font-mono font-semibold text-[#0F4C81] dark:text-[#38BDF8] tabular-nums align-top">
                        <div>{acc.code}</div>
                        {acc.isReform2018 && (
                          <span className="inline-block mt-1 px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 text-[10px] font-sans font-bold">
                            2018
                          </span>
                        )}
                      </td>
                      <td className="py-3 pr-4 font-medium text-[#0F172A] dark:text-[#F1F5F9] align-top">
                        {acc.label}
                        <div className="text-xs text-[#475569] dark:text-[#94A3B8]">{acc.classe}</div>
                      </td>
                      <td className="py-3 pr-4 text-[#475569] dark:text-[#94A3B8] text-xs align-top">{acc.nature}</td>
                      <td className="py-3 text-[#475569] dark:text-[#94A3B8] text-xs align-top">
                        {acc.reformNote || acc.example || `Compte de niveau ${acc.level} chiffres (${acc.classe.split('—')[0].trim()}).`}
                      </td>
                    </tr>
                  ))}
                  {paginatedAccounts.length === 0 && (
                    <tr>
                      <td colSpan={4} className="py-6 text-center text-[#475569] dark:text-[#94A3B8]">
                        Aucun compte SYSCOHADA trouvé pour cette recherche.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div className="rounded-xl border border-[#D9E1EC] dark:border-[#243146] bg-white dark:bg-[#111927] p-4 sm:p-5 space-y-4 shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div className="flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-[#0F4C81] dark:text-[#38BDF8]" />
                <div>
                  <h3 className="text-base sm:text-lg font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                    Veille Réglementaire RDC & OHADA (Sources Officielles Datées)
                  </h3>
                  <p className="text-xs text-[#475569] dark:text-[#94A3B8]">
                    Textes classés par catégorie avec émetteur, date d’effet, statut d’abrogation et lien officiel.
                  </p>
                </div>
              </div>
              <select
                value={regCategoryFilter}
                onChange={(e) => setRegCategoryFilter(e.target.value as RegulatoryCategory | 'all')}
                className="min-h-[40px] px-3 py-1.5 text-xs font-semibold rounded-lg border border-[#D9E1EC] dark:border-[#243146] bg-[#EFF3F8] dark:bg-[#182235] text-[#0F172A] dark:text-[#F1F5F9]"
              >
                <option value="all">Tous les domaines ({OFFICIAL_RDC_OHADA_REGISTRY.length})</option>
                {(Object.keys(REGULATORY_CATEGORY_LABELS) as RegulatoryCategory[]).map((cat) => (
                  <option key={cat} value={cat}>
                    {REGULATORY_CATEGORY_LABELS[cat]}
                  </option>
                ))}
              </select>
            </div>

            {/* RAG Anti-Hallucination Citation Verifier */}
            <div className="p-3.5 rounded-xl border border-[#D9E1EC] dark:border-[#243146] bg-[#EFF3F8] dark:bg-[#182235] space-y-2.5">
              <div className="text-xs font-bold text-[#0F172A] dark:text-[#F1F5F9] flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-[#0F4C81] dark:text-[#38BDF8]" />
                <span>Vérificateur de Citation RAG (Anti-source inventée)</span>
              </div>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={ragCitationInput}
                  onChange={(e) => setRagCitationInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleVerifyRagCitation();
                  }}
                  placeholder="Vérifier un texte ou impôt (ex: AUDCIF, TVA 16%, ICA, CNSS 16/009, ONEM)..."
                  className="flex-1 min-h-[40px] px-3 py-2 text-xs rounded-lg border border-[#D9E1EC] dark:border-[#243146] bg-white dark:bg-[#111927] text-[#0F172A] dark:text-[#F1F5F9] focus:outline-none focus:ring-2 focus:ring-[#0F4C81] dark:focus:ring-[#38BDF8]"
                />
                <button
                  type="button"
                  onClick={handleVerifyRagCitation}
                  className="min-h-[40px] px-4 py-2 rounded-lg bg-[#0F4C81] hover:bg-[#0B3B66] dark:bg-[#38BDF8] dark:hover:bg-[#0EA5E9] text-white dark:text-[#0B111B] text-xs font-semibold cursor-pointer shrink-0"
                >
                  Vérifier la source
                </button>
              </div>
              {ragVerifyResult && (
                <div
                  className={`p-3 rounded-lg border text-xs space-y-1 ${
                    !ragVerifyResult.verified
                      ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200'
                      : ragVerifyResult.isAbrogated
                      ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200'
                      : 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200'
                  }`}
                >
                  <div className="font-bold">{ragVerifyResult.statusLabel}</div>
                  {ragVerifyResult.source && (
                    <div>
                      <span className="font-semibold">{ragVerifyResult.source.title}</span> — Émetteur :{' '}
                      {ragVerifyResult.source.emitter} · Effet : {ragVerifyResult.source.effectiveDate}
                    </div>
                  )}
                  {ragVerifyResult.warning && <div>{ragVerifyResult.warning}</div>}
                  {!ragVerifyResult.verified && (
                    <div className="font-semibold pt-1">{UNVERIFIED_REGULATORY_MESSAGE}</div>
                  )}
                </div>
              )}
            </div>

            <div
              className={
                life.interfaceProfile?.current?.preferredView === 'list'
                  ? 'grid grid-cols-1 gap-3'
                  : 'grid grid-cols-1 md:grid-cols-2 gap-3.5'
              }
            >
              {filteredLaws.map((law) => (
                <div
                  key={law.id}
                  className="p-4 rounded-xl border border-[#D9E1EC] dark:border-[#243146] bg-[#EFF3F8] dark:bg-[#182235] space-y-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                    <span className="font-bold text-[#0F4C81] dark:text-[#38BDF8]">
                      {law.emitter} · {REGULATORY_CATEGORY_LABELS[law.category]}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded font-semibold ${
                        law.status === 'abroge'
                          ? 'bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300'
                          : law.status === 'modifie'
                          ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300'
                          : 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                      }`}
                    >
                      {REGULATORY_STATUS_LABELS[law.status]}
                    </span>
                  </div>
                  <h4 className="font-semibold text-sm text-[#0F172A] dark:text-[#F1F5F9]">{law.title}</h4>
                  <p className="text-xs text-[#475569] dark:text-[#94A3B8] leading-relaxed">{law.summary}</p>
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] text-[#475569] dark:text-[#94A3B8] border-t border-[#D9E1EC] dark:border-[#243146]">
                    <span>
                      Effet : {law.effectiveDate} · Vérifié : {law.lastVerifiedDate}
                    </span>
                    <a
                      href={law.officialUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-semibold text-[#0F4C81] dark:text-[#38BDF8] hover:underline"
                    >
                      <span>Source officielle</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Chantier 6 : Dictionnaire Contextuel Hors-Ligne & Multi-Disciplines */}
          <div className="rounded-xl border border-[#D9E1EC] dark:border-[#243146] bg-white dark:bg-[#111927] p-4 sm:p-5 space-y-4 shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <h3 className="text-base sm:text-lg font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                  Dictionnaire Contextuel AEHS (Hors-Ligne · Sens Général & Technique)
                </h3>
                <p className="text-xs text-[#475569] dark:text-[#94A3B8]">
                  Chaque mot est expliqué selon la discipline (Comptabilité, Droit OHADA, Fiscalité RDC, Économie, Cybersécurité).
                </p>
              </div>
              <input
                type="text"
                value={dictSearch}
                onChange={(e) => setDictSearch(e.target.value)}
                placeholder="Rechercher un terme (ex : Capital, Crédit, BFR)..."
                className="w-full sm:w-72 px-3 py-2 text-xs rounded-lg border border-[#D9E1EC] dark:border-[#243146] bg-[#EFF3F8] dark:bg-[#182235]"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              {searchContextualDictionary(dictSearch).map((entry) => (
                <div
                  key={entry.term}
                  className="p-4 rounded-xl border border-[#D9E1EC] dark:border-[#243146] bg-[#EFF3F8] dark:bg-[#182235] space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-sm text-[#0F4C81] dark:text-[#38BDF8]">{entry.term}</span>
                    {entry.pronunciation && (
                      <span className="font-mono text-[11px] text-[#475569] dark:text-[#94A3B8]">
                        {entry.pronunciation}
                      </span>
                    )}
                  </div>
                  <p className="text-[#0F172A] dark:text-[#F1F5F9]">
                    <strong>Sens général :</strong>{' '}
                    {life.age <= 12 ? entry.childFriendlyNote : entry.generalMeaning}
                  </p>
                  <div className="space-y-1">
                    {entry.senses.map((s) => (
                      <div key={s.discipline} className="text-[11px] text-[#475569] dark:text-[#94A3B8]">
                        <strong className="text-[#0F172A] dark:text-[#F1F5F9]">{s.disciplineLabel} :</strong>{' '}
                        {s.definition} <em>({s.concreteExample})</em>
                      </div>
                    ))}
                  </div>
                  <div className="text-[11px] text-[#475569] dark:text-[#94A3B8] pt-1 border-t border-[#D9E1EC] dark:border-[#243146]">
                    Synonymes : {entry.synonyms.join(', ')} · Liens : {entry.relatedTerms.join(', ')}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'documents' && documentsAccess.allowed && (
        <div className="space-y-5">
          <div className="rounded-xl border border-[#D9E1EC] dark:border-[#243146] bg-white dark:bg-[#111927] p-5 space-y-5 shadow-xs">
            <div>
              <h3 className="text-lg font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                Lire un Document (PDF, DOCX, Texte) & Mettre à Jour le Programme AEHS
              </h3>
              <p className="text-sm text-[#475569] dark:text-[#94A3B8] mt-1">
                L’IA lit et relit intégralement votre support de cours récent, le corrèle avec le niveau ciblé et produit une fiche structurée (Avant vs Maintenant + Bloom révisé).
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1.5">
                  Niveau d’études à enrichir
                </label>
                <select
                  value={selectedStageId}
                  onChange={(e) => {
                    setSelectedStageId(e.target.value);
                    setSelectedCourseId('general');
                  }}
                  className="w-full px-3 py-2.5 text-sm rounded-lg border border-[#D9E1EC] dark:border-[#243146] bg-[#EFF3F8] dark:bg-[#182235] text-[#0F172A] dark:text-[#F1F5F9]"
                >
                  {ACADEMIC_STAGES.filter(
                    (st) => founderUnlimited || !currentStage || st.order <= currentStage.order
                  ).map((st) => (
                    <option key={st.id} value={st.id}>
                      {st.title} ({st.ageLabel})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1.5">
                  Cours corrélé dans ce niveau
                </label>
                <select
                  value={selectedCourseId}
                  onChange={(e) => setSelectedCourseId(e.target.value)}
                  className="w-full px-3 py-2.5 text-sm rounded-lg border border-[#D9E1EC] dark:border-[#243146] bg-[#EFF3F8] dark:bg-[#182235] text-[#0F172A] dark:text-[#F1F5F9]"
                >
                  <option value="general">Programme global du palier ({targetStage.title})</option>
                  {targetStage.courses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.code} — {c.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <label className="flex flex-col items-center justify-center p-5 rounded-xl border border-dashed border-[#D9E1EC] dark:border-[#243146] bg-[#EFF3F8] dark:bg-[#182235] cursor-pointer hover:border-[#0F4C81] dark:hover:border-[#38BDF8] transition-colors text-center">
                <Upload className="w-6 h-6 text-[#0F4C81] dark:text-[#38BDF8] mb-2" />
                <span className="text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                  {selectedFileName ? selectedFileName : 'Importer un fichier PDF, DOCX ou TXT'}
                </span>
                <span className="text-xs text-[#475569] dark:text-[#94A3B8] mt-1">
                  Max 5,5 Mo · Lecture approfondie directe par l’IA
                </span>
                <input
                  type="file"
                  accept=".pdf,.docx,.txt,.md,.csv"
                  onChange={handleFileSelected}
                  className="hidden"
                />
              </label>

              <div>
                <label className="block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1.5">
                  Ou collez directement un sujet / extrait de matière actualisée
                </label>
                <textarea
                  rows={4}
                  value={rawDocText}
                  onChange={(e) => setRawDocText(e.target.value)}
                  placeholder="Collez ici une nouvelle loi fiscale, une norme SYSCOHADA, un cours insuffisant à compléter ou un sujet d’actualité économique..."
                  className="w-full p-3 text-sm rounded-lg border border-[#D9E1EC] dark:border-[#243146] bg-[#EFF3F8] dark:bg-[#182235] text-[#0F172A] dark:text-[#F1F5F9] focus:outline-none focus:ring-2 focus:ring-[#0F4C81] dark:focus:ring-[#38BDF8]"
                />
              </div>
            </div>

            {docError && (
              <div className="flex items-center gap-2 p-3 rounded-lg bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 text-sm">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{docError}</span>
              </div>
            )}

            <button
              type="button"
              disabled={analyzingDoc}
              onClick={handleAnalyzeDocument}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#0F4C81] hover:bg-[#0B3B66] dark:bg-[#38BDF8] dark:hover:bg-[#0EA5E9] disabled:opacity-60 text-white dark:text-[#0B111B] text-sm font-semibold transition-colors cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              {analyzingDoc ? 'Lecture & corrélation IA en cours...' : 'Analyser & proposer la mise à jour du cours'}
            </button>
          </div>

          <div className="rounded-xl border border-[#D9E1EC] dark:border-[#243146] bg-white dark:bg-[#111927] p-5 space-y-4 shadow-xs">
            <h3 className="text-lg font-bold text-[#0F172A] dark:text-[#F1F5F9]">
              Pipeline de Validation Académique ({enrichments.length})
            </h3>
            {enrichments.length === 0 ? (
              <p className="text-sm text-[#475569] dark:text-[#94A3B8]">
                Aucun document importé pour l’instant. Vos enrichissements apparaissent ici puis s’intègrent directement dans votre Salle de Classe.
              </p>
            ) : (
              <div className="space-y-4">
                {enrichments.map((item) => (
                  <div
                    key={item.id}
                    className="p-4 rounded-xl border border-[#D9E1EC] dark:border-[#243146] bg-[#EFF3F8] dark:bg-[#182235] space-y-2.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="text-xs font-medium text-[#0F4C81] dark:text-[#38BDF8]">
                          {item.targetStageId} · {item.bloomLevel} · Statut : {item.validationStatus}
                        </span>
                        <h4 className="font-bold text-[#0F172A] dark:text-[#F1F5F9]">{item.title}</h4>
                      </div>
                      {item.validationStatus !== 'Publie' ? (
                        <button
                          type="button"
                          onClick={() => handleAdvanceStatus(item)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          {item.validationStatus === 'Valide' ? 'Publier dans les cours' : 'Valider l’étape'}
                        </button>
                      ) : (
                        <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 inline-flex items-center gap-1">
                          <CheckCircle2 className="w-4 h-4" /> Actif dans la classe
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-[#0F172A] dark:text-[#F1F5F9]">{item.summary}</p>
                    <div className="text-xs text-[#475569] dark:text-[#94A3B8] bg-white dark:bg-[#111927] p-3 rounded-lg border border-[#D9E1EC] dark:border-[#243146]">
                      <strong className="text-[#0F172A] dark:text-[#F1F5F9]">Avant vs Maintenant :</strong>{' '}
                      {item.beforeAfterReason}
                    </div>
                    {item.keyAdditions.length > 0 && (
                      <ul className="list-disc pl-5 text-xs text-[#475569] dark:text-[#94A3B8] space-y-1">
                        {item.keyAdditions.map((k, idx) => (
                          <li key={idx}>{k}</li>
                        ))}
                      </ul>
                    )}
                    <div className="text-xs font-medium text-amber-700 dark:text-amber-400">
                      Application suggérée : {item.practicePrompt}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {communityProposals.length > 0 && (
              <div className="pt-4 border-t border-[#D9E1EC] dark:border-[#243146] space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9] flex items-center gap-2">
                    <FileText className="w-4 h-4 text-[#0F4C81] dark:text-[#38BDF8]" />
                    Bibliothèque Partagée & Validée par la Communauté AEHS ({communityProposals.length})
                  </h4>
                  <select
                    value={communityStageFilter}
                    onChange={(e) => setCommunityStageFilter(e.target.value)}
                    className="px-2.5 py-1.5 text-xs rounded-lg border border-[#D9E1EC] dark:border-[#243146] bg-[#EFF3F8] dark:bg-[#182235] text-[#0F172A] dark:text-[#F1F5F9]"
                  >
                    <option value="ALL">Tous les niveaux</option>
                    {ACADEMIC_STAGES.map((st) => (
                      <option key={st.id} value={st.id}>
                        {st.title}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {communityProposals
                    .filter((p) => communityStageFilter === 'ALL' || p.targetStageId === communityStageFilter)
                    .slice(0, 8)
                    .map((prop) => {
                      const adopted = enrichments.some(
                        (e) =>
                          e.id === prop.id ||
                          (e.title === prop.title && e.targetCourseId === prop.targetCourseId)
                      );
                      return (
                        <div
                          key={prop.id}
                          className="p-3.5 rounded-xl border border-[#D9E1EC] dark:border-[#243146] bg-[#EFF3F8] dark:bg-[#182235] flex flex-col justify-between gap-2.5"
                        >
                          <div className="space-y-1">
                            <div className="flex flex-wrap items-center justify-between gap-1 text-[11px] text-[#475569] dark:text-[#94A3B8]">
                              <span>
                                Par {prop.authorName} · {prop.targetStageId}
                              </span>
                              <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-semibold">
                                <ShieldCheck className="w-3 h-3" /> OHADA/SYSCOHADA
                              </span>
                            </div>
                            <div className="font-semibold text-sm text-[#0F172A] dark:text-[#F1F5F9]">
                              {prop.title}
                            </div>
                            <p className="text-xs text-[#475569] dark:text-[#94A3B8] line-clamp-2">
                              {prop.summary}
                            </p>
                          </div>

                          <button
                            type="button"
                            disabled={adopted}
                            onClick={() => handleAdoptProposal(prop)}
                            className={`w-full py-1.5 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 ${
                              adopted
                                ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
                                : 'bg-[#0F4C81] hover:bg-[#0B3B66] dark:bg-[#38BDF8] dark:hover:bg-[#0EA5E9] text-white dark:text-[#0B111B] cursor-pointer'
                            }`}
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>{adopted ? 'Déjà actif dans mes cours' : 'Adopter dans mes cours'}</span>
                          </button>
                        </div>
                      );
                    })}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'notebook' && notebookAccess.allowed && (
        <div className="space-y-5">
          {/* Offline Stage Bundles & Conflict-Safe Cloud Sync */}
          <div className="rounded-xl border border-[#D9E1EC] dark:border-[#243146] bg-white dark:bg-[#111927] p-4 sm:p-5 space-y-4 shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <div className="text-xs font-bold text-[#0F4C81] dark:text-[#38BDF8] flex items-center gap-1.5">
                  <HardDrive className="w-4 h-4" />
                  <span>Paquets Hors-Ligne Complets & Synchronisation sans Conflit</span>
                </div>
                <p className="text-xs text-[#475569] dark:text-[#94A3B8] mt-0.5 tabular-nums">
                  {offlineStats
                    ? `${formatFrenchCount(offlineStats.cachedStagesCount, 'niveau téléchargé', 'niveaux téléchargés')} · ${formatFrenchCount(offlineStats.cachedExercisesCount, 'exercice hors-ligne', 'exercices hors-ligne')} (${Math.max(1, Math.round((offlineStats.totalBundleBytes || 0) / 1024))} Ko) · ${formatFrenchCount(offlineStats.pendingMutationsCount, 'action en attente de synchro', 'actions en attente de synchro')}`
                    : 'Chargement de l’état du cache local...'}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {currentStage && (
                  <button
                    type="button"
                    disabled={bundleBusyId === currentStage.id}
                    onClick={() => handleDownloadStageBundle(currentStage)}
                    className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0F4C81] hover:bg-[#0B3B66] dark:bg-[#38BDF8] dark:hover:bg-[#0EA5E9] disabled:opacity-60 text-white dark:text-[#0B111B] text-xs font-semibold cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>
                      {bundleBusyId === currentStage.id
                        ? 'Téléchargement...'
                        : `Télécharger mon palier (${currentStage.title})`}
                    </span>
                  </button>
                )}
                {onManualSyncOffline && (
                  <button
                    type="button"
                    disabled={syncingOffline}
                    onClick={handleTriggerManualSync}
                    className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#D9E1EC] dark:border-[#243146] bg-[#EFF3F8] dark:bg-[#182235] hover:bg-[#D9E1EC] dark:hover:bg-[#243146] text-[#0F172A] dark:text-[#F1F5F9] text-xs font-semibold cursor-pointer"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${syncingOffline ? 'animate-spin' : ''}`} />
                    <span>{syncingOffline ? 'Synchronisation...' : 'Synchroniser & fusionner'}</span>
                  </button>
                )}
              </div>
            </div>

            {offlineBundles.length > 0 && (
              <div
                className={
                  life.interfaceProfile?.current?.preferredView === 'list'
                    ? 'grid grid-cols-1 gap-2.5'
                    : 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3'
                }
              >
                {offlineBundles.map((bundle) => {
                  const exCount = bundle.courses.reduce(
                    (acc, c) => acc + c.sessions.reduce((sAcc, s) => sAcc + (s.cachedExercises?.length || 0), 0),
                    0
                  );
                  return (
                    <div
                      key={bundle.stageId}
                      className="p-3 rounded-xl border border-[#D9E1EC] dark:border-[#243146] bg-[#EFF3F8] dark:bg-[#182235] flex items-center justify-between gap-2 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="font-bold text-[#0F172A] dark:text-[#F1F5F9] truncate flex items-center gap-1">
                          <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                          <span>{bundle.stageTitle}</span>
                        </div>
                        <div className="text-[#475569] dark:text-[#94A3B8] tabular-nums">
                          {formatFrenchCount(bundle.courses.length, 'cours', 'cours')} · {exCount} exercices ·{' '}
                          {Math.max(1, Math.round((bundle.bundleBytes || 0) / 1024))} Ko
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveStageBundle(bundle.stageId)}
                        aria-label={`Supprimer le paquet hors-ligne ${bundle.stageTitle}`}
                        className="p-1.5 rounded-lg text-[#475569] dark:text-[#94A3B8] hover:text-rose-600 hover:bg-white dark:hover:bg-[#111927] cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="rounded-xl border border-[#D9E1EC] dark:border-[#243146] bg-white dark:bg-[#111927] p-5 space-y-4 shadow-xs">
              <div className="flex items-center gap-2">
                <NotebookPen className="w-5 h-5 text-[#0F4C81] dark:text-[#38BDF8]" />
                <h3 className="text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                  Nouvelle Fiche / Synthèse
                </h3>
              </div>
              <input
                type="text"
                value={noteTitle}
                onChange={(e) => setNoteTitle(e.target.value)}
                placeholder="Titre de la fiche (ex: Équilibre FR / BFR / Trésorerie)"
                className="w-full px-3 py-2 text-sm rounded-lg border border-[#D9E1EC] dark:border-[#243146] bg-[#EFF3F8] dark:bg-[#182235] text-[#0F172A] dark:text-[#F1F5F9]"
              />
              <select
                value={noteCourseId}
                onChange={(e) => setNoteCourseId(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-[#D9E1EC] dark:border-[#243146] bg-[#EFF3F8] dark:bg-[#182235] text-[#0F172A] dark:text-[#F1F5F9]"
              >
                <option value="general">Général / Transversal</option>
                {ACADEMIC_STAGES.flatMap((s) => s.courses)
                  .slice(0, 40)
                  .map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
              </select>
              <textarea
                rows={5}
                value={noteContent}
                onChange={(e) => setNoteContent(e.target.value)}
                placeholder="Écrivez vos propres mots, formules clés, schémas mentaux ou pièges à éviter..."
                className="w-full p-3 text-sm rounded-lg border border-[#D9E1EC] dark:border-[#243146] bg-[#EFF3F8] dark:bg-[#182235] text-[#0F172A] dark:text-[#F1F5F9]"
              />
              <input
                type="text"
                value={noteTags}
                onChange={(e) => setNoteTags(e.target.value)}
                placeholder="Mots-clés séparés par virgule (ex: TVA, BFR, OHADA)"
                className="w-full px-3 py-2 text-sm rounded-lg border border-[#D9E1EC] dark:border-[#243146] bg-[#EFF3F8] dark:bg-[#182235] text-[#0F172A] dark:text-[#F1F5F9]"
              />
              <button
                type="button"
                onClick={handleSaveNote}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#0F4C81] hover:bg-[#0B3B66] dark:bg-[#38BDF8] dark:hover:bg-[#0EA5E9] text-white dark:text-[#0B111B] text-sm font-semibold cursor-pointer"
              >
                <Plus className="w-4 h-4" /> Enregistrer dans mon cahier
              </button>
            </div>

            <div className="lg:col-span-2 rounded-xl border border-[#D9E1EC] dark:border-[#243146] bg-white dark:bg-[#111927] p-5 space-y-4 shadow-xs">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <GitBranch className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                  <h3 className="text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                    Arbre des Connaissances & Fiches ({notes.length})
                  </h3>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                    <HardDrive className="w-3.5 h-3.5" /> Hors-ligne IndexedDB prêt
                  </span>
                  <button
                    type="button"
                    onClick={handleExportNotes}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#D9E1EC] dark:border-[#243146] text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] hover:bg-[#EFF3F8] dark:hover:bg-[#182235] cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" /> Exporter (.txt)
                  </button>
                </div>
              </div>

              {notes.length === 0 ? (
                <div className="p-8 text-center rounded-xl border border-dashed border-[#D9E1EC] dark:border-[#243146] text-sm text-[#475569] dark:text-[#94A3B8]">
                  Votre cahier intelligent est prêt. Ajoutez votre première fiche pour mémoriser durablement vos formules et concepts.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {notes.map((n) => (
                    <div
                      key={n.id}
                      className="p-4 rounded-xl border border-[#D9E1EC] dark:border-[#243146] bg-[#EFF3F8] dark:bg-[#182235] space-y-2"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="text-xs text-[#475569] dark:text-[#94A3B8] flex items-center gap-1.5">
                            <Layers className="w-3.5 h-3.5" />
                            <span>{n.courseId}</span>
                          </div>
                          <h4 className="font-bold text-[#0F172A] dark:text-[#F1F5F9]">{n.title}</h4>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDeleteNote(n.id)}
                          aria-label="Supprimer cette fiche"
                          className="p-1.5 text-[#475569] dark:text-[#94A3B8] hover:text-rose-600 rounded-lg cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                      <p className="text-xs text-[#0F172A] dark:text-[#F1F5F9] whitespace-pre-wrap leading-relaxed">
                        {n.content}
                      </p>
                      {n.tags.length > 0 && (
                        <div className="text-xs text-[#0F4C81] dark:text-[#38BDF8] font-medium">
                          {n.tags.join(' · ')}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'knowledge_center' && knowledgeCenterAccess.allowed && (
        <div className="space-y-4 text-xs">
          <div className="rounded-xl border border-[#D9E1EC] dark:border-[#243146] bg-white dark:bg-[#111927] p-5 space-y-4 shadow-xs">
            <div>
              <div className="text-xs font-bold text-[#0F4C81] dark:text-[#38BDF8]">
                Chapitre 13 · AEHS Knowledge Center &amp; Ingestion Sécurisée
              </div>
              <h2 className="text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                Dépôt multi-formats (PDF, DOCX, PPTX, XLSX, TXT, MD, CSV, images), Quarantaine &amp; Verdicts
              </h2>
              <p className="text-[#475569] dark:text-[#94A3B8]">
                Le dépôt n’emporte pas transfert automatique de propriété. Les fichiers suspects sont isolés <strong>En quarantaine</strong> et ne sont jamais indexés ; les documents <strong>Non pertinents</strong> ne modifient aucun cours.
              </p>
            </div>

            {kcMessage && (
              <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 font-semibold text-emerald-800 dark:text-emerald-200">
                {kcMessage}
              </div>
            )}

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setKcMessage(null);
                const token = onRequestIdToken ? await onRequestIdToken() : null;
                if (!token) {
                  setKcMessage('Connectez-vous avec Google pour déposer un document.');
                  return;
                }
                setKcBusy(true);
                try {
                  const resp = await fetch('/api/knowledge/upload', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                    body: JSON.stringify({
                      title: kcTitle.trim(),
                      description: kcDesc.trim(),
                      category: kcCategory,
                      declaredAuthor: kcAuthor.trim(),
                      rightsConfirmed: kcRightsConfirmed,
                      publicContributionConfirmed: kcPublicContributionConfirmed,
                      fileName: kcFileName || 'contribution.txt',
                      mimeType: kcMimeType || 'text/plain',
                      fileBase64: kcFileB64,
                      rawText: kcRawText.trim(),
                    }),
                  });
                  const d = await resp.json();
                  if (d.quarantined) {
                    setKcMessage(`Fichier bloqué En quarantaine (non indexé) : ${d.document?.quarantineReason || d.error}`);
                  } else if (!resp.ok || !d.success) {
                    setKcMessage(d.error || 'Dépôt refusé.');
                  } else {
                    setKcMessage(`Document classé « ${d.verdict} ».`);
                    setKcTitle('');
                    setKcDesc('');
                    setKcRawText('');
                    setKcFileName('');
                    setKcFileB64('');
                    setKcPublicContributionConfirmed(false);
                  }
                  await refreshKnowledgeCenter();
                } finally {
                  setKcBusy(false);
                }
              }}
              className="grid grid-cols-1 md:grid-cols-2 gap-3 p-4 rounded-xl bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146]"
            >
              <input
                type="text"
                required
                placeholder="Titre du document"
                value={kcTitle}
                onChange={(e) => setKcTitle(e.target.value)}
                className="px-3 py-2 rounded-lg bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146]"
              />
              <input
                type="text"
                required
                placeholder="Auteur déclaré"
                value={kcAuthor}
                onChange={(e) => setKcAuthor(e.target.value)}
                className="px-3 py-2 rounded-lg bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146]"
              />
              <input
                type="text"
                placeholder="Catégorie (ex: Comptabilité SYSCOHADA, Droit OHADA)"
                value={kcCategory}
                onChange={(e) => setKcCategory(e.target.value)}
                className="px-3 py-2 rounded-lg bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146]"
              />
              <input
                type="file"
                accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.txt,.md,.markdown,.csv,.png,.jpg,.jpeg,.webp"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (!f) return;
                  setKcFileName(f.name);
                  setKcMimeType(f.type || 'application/octet-stream');
                  const r = new FileReader();
                  r.onload = () => {
                    if (typeof r.result === 'string') setKcFileB64(r.result);
                  };
                  r.readAsDataURL(f);
                }}
                className="px-2 py-1.5 rounded-lg bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146]"
              />
              <textarea
                rows={2}
                placeholder="Description ou extrait de contenu..."
                value={kcRawText}
                onChange={(e) => setKcRawText(e.target.value)}
                className="md:col-span-2 px-3 py-2 rounded-lg bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146]"
              />
              <label className="md:col-span-2 flex items-start gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={kcRightsConfirmed}
                  onChange={(e) => setKcRightsConfirmed(e.target.checked)}
                  className="mt-0.5"
                />
                <span>
                  Je confirme disposer des droits nécessaires pour déposer et partager ce document (aucun transfert automatique de propriété, sans données confidentielles ou personnelles non autorisées).
                </span>
              </label>
              <label className="md:col-span-2 flex items-start gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={kcPublicContributionConfirmed}
                  onChange={(e) => setKcPublicContributionConfirmed(e.target.checked)}
                  className="mt-0.5"
                />
                <span>
                  Proposer ce document à la bibliothèque publique AEHS. Il restera privé jusqu’à une validation humaine et ne modifiera jamais directement un cours.
                </span>
              </label>
              <button
                type="submit"
                disabled={kcBusy}
                className="px-4 py-2 rounded-lg bg-[#0F4C81] hover:bg-[#0B3B66] dark:bg-[#38BDF8] dark:hover:bg-[#0EA5E9] disabled:opacity-50 text-white dark:text-[#0B111B] font-bold cursor-pointer w-fit"
              >
                {kcBusy ? 'Analyse & Quarantaine...' : 'Déposer dans Knowledge Center'}
              </button>
            </form>

            <div className="flex flex-wrap gap-2">
              <input
                type="text"
                placeholder="Rechercher dans la base de connaissances indexée..."
                value={kcSearchQ}
                onChange={(e) => setKcSearchQ(e.target.value)}
                className="flex-1 min-w-[220px] px-3 py-2 rounded-lg bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146]"
              />
              <button
                type="button"
                onClick={() => void refreshKnowledgeCenter(kcSearchQ)}
                className="px-4 py-2 rounded-lg bg-[#0F4C81] hover:bg-[#0B3B66] dark:bg-[#38BDF8] dark:hover:bg-[#0EA5E9] text-white dark:text-[#0B111B] font-bold cursor-pointer"
              >
                Rechercher
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {kcDocs.map((doc) => (
                <div
                  key={doc.id}
                  className="p-3.5 rounded-xl bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146] space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold">{doc.title}</span>
                    <span
                      className={`px-2 py-0.5 rounded font-bold text-[10px] ${
                        doc.verdict === 'Pertinent et validable'
                          ? 'bg-emerald-600 text-white'
                          : doc.verdict === 'En quarantaine'
                          ? 'bg-rose-600 text-white'
                          : 'bg-amber-600 text-white'
                      }`}
                    >
                      {doc.verdict}
                    </span>
                  </div>
                  <div className="text-[11px] text-[#475569] dark:text-[#94A3B8]">
                    {doc.fileName} · Auteur : {doc.declaredAuthor} · Indexé : {doc.indexedForSearch ? 'Oui' : 'Non'}
                  </div>
                  {doc.ownerUid === uid && (
                    <div className="flex gap-2 pt-1">
                      <button
                        type="button"
                        onClick={async () => {
                          const token = onRequestIdToken ? await onRequestIdToken() : null;
                          if (!token) return;
                          await fetch(`/api/knowledge/documents/${doc.id}/withdraw`, {
                            method: 'POST',
                            headers: { Authorization: `Bearer ${token}` },
                          });
                          await refreshKnowledgeCenter();
                        }}
                        className="px-2.5 py-1 rounded bg-amber-100 text-amber-800 font-semibold cursor-pointer"
                      >
                        Retirer du partage
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          const token = onRequestIdToken ? await onRequestIdToken() : null;
                          if (!token) return;
                          await fetch(`/api/knowledge/documents/${doc.id}`, {
                            method: 'DELETE',
                            headers: { Authorization: `Bearer ${token}` },
                          });
                          await refreshKnowledgeCenter();
                        }}
                        className="px-2.5 py-1 rounded bg-rose-100 text-rose-800 font-semibold cursor-pointer"
                      >
                        Supprimer
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'research' && researchAccess.allowed && (
        <SafeLazyBoundary compact label="Chargement du module de recherche...">
          <AcademicResearchPanel />
        </SafeLazyBoundary>
      )}

      <AuthorshipAndJusticePanel
        stageTitle={currentStage?.title || 'Académie AEHS'}
        stageOrder={currentStage?.order || 10}
      />
    </div>
  );
};
