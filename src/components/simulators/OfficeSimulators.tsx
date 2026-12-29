import React, { useMemo, useRef, useState } from 'react';
import {
  AlignCenter,
  AlignLeft,
  Bold,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  FileText,
  Folder,
  FolderOpen,
  Globe,
  HardDrive,
  Italic,
  List,
  Monitor,
  Play,
  Plus,
  Presentation,
  RotateCcw,
  Trash2,
  Underline,
} from 'lucide-react';
import type { SimulatorToolId } from '../../data/masterTrainingCatalog';

// ============================================================================
// 1. BUREAU OS AEHS (Explorateur de fichiers, Device Detector, Navigateur)
// ============================================================================

interface VirtualFile {
  id: string;
  folder: string;
  name: string;
  ext: string;
  size: string;
  preview: string;
  openIn: SimulatorToolId;
}

const VIRTUAL_FILES: VirtualFile[] = [
  { id: 'vf1', folder: '01_Administration', name: '2026-01_PV_Reunion_Direction.doc', ext: 'DOC', size: '48 Ko', preview: 'Procès-verbal de réunion : validation du budget trimestriel et suivi des échéances.', openIn: 'word' },
  { id: 'vf2', folder: '01_Administration', name: 'CV_Candidat_Impact_AEHS.doc', ext: 'DOC', size: '36 Ko', preview: 'Modèle de CV orienté résultats chiffrés compatible ATS.', openIn: 'word' },
  { id: 'vf3', folder: '02_Finance_Sage', name: 'Journal_SYSCOHADA_TVA_16pct.xlsx', ext: 'XLSX', size: '112 Ko', preview: 'Tableau multi-feuilles Ventes, Budget et KPI automatisés.', openIn: 'excel' },
  { id: 'vf4', folder: '02_Finance_Sage', name: 'Cloture_Comptable_Balance.sage', ext: 'SAGE', size: '240 Ko', preview: 'Dossier comptable SYSCOHADA avec TVA, IBP et contrôle Débit = Crédit.', openIn: 'sage_erp' },
  { id: 'vf5', folder: '03_Presentations', name: 'Pitch_Executif_Anime_2026.pptx', ext: 'PPTX', size: '1.4 Mo', preview: 'Deck animé de 4 diapositives avec notes orateur.', openIn: 'powerpoint' },
  { id: 'vf6', folder: '04_Code_Data', name: 'analyse_clients_kinshasa.sql', ext: 'SQL', size: '14 Ko', preview: 'Requêtes analytiques SELECT/WHERE/GROUP BY sécurisées.', openIn: 'terminal_code' },
  { id: 'vf7', folder: '04_Code_Data', name: 'portail_pme_accessible.html', ext: 'HTML', size: '18 Ko', preview: 'Page sémantique responsive contrastée WCAG AA.', openIn: 'terminal_code' },
  { id: 'vf8', folder: '05_Marketing_IA', name: 'Carte_Visite_Affiche_Pro.svg', ext: 'SVG', size: '22 Ko', preview: 'Gabarit visuel vectoriel éditable style Canva/Express.', openIn: 'creative_marketing' },
  { id: 'vf9', folder: '05_Marketing_IA', name: 'Prompts_MultiModeles_AEHS.txt', ext: 'TXT', size: '9 Ko', preview: 'Bibliothèque de prompts ChatGPT, Gemini, Claude et DeepSeek.', openIn: 'ai_lab' },
];

const INTERNAL_WIKI: Record<string, string> = {
  syscohada: 'Le Système Comptable OHADA révisé (en vigueur depuis le 1er janvier 2018) harmonise les comptes de 17 pays d’Afrique, dont la RDC, sur 9 classes comptables.',
  excel: 'Excel / Google Sheets : utilisez des références absolues ($A$1), les fonctions =SOMME.SI, =NB.SI, =RECHERCHEX et Power Query pour éviter tout calcul manuel fragile.',
  ohada: 'L’OHADA (Organisation pour l’Harmonisation en Afrique du Droit des Affaires) regroupe des Actes Uniformes : droit commercial général, sociétés, sûretés, comptabilité, etc.',
  termux: 'Termux est un émulateur de terminal Linux pour Android permettant de pratiquer Python, Git, SSH et les commandes shell sans avoir à rooter son appareil.',
  bitcoin: 'Les actifs numériques fonctionnent sur des registres décentralisés (blockchain). Ne partagez jamais une phrase de récupération de 12 ou 24 mots.',
  bible: 'La Bible regroupe l’Ancien Testament et le Nouveau Testament. La méthode inductive recommande : Observation → Interprétation contextuelle → Application.',
};

export const DesktopOsSimulator: React.FC<{ onLaunchTool: (tool: SimulatorToolId) => void }> = ({
  onLaunchTool,
}) => {
  const folders = Array.from(new Set(VIRTUAL_FILES.map((f) => f.folder)));
  const [selectedFolder, setSelectedFolder] = useState(folders[0]);
  const [selectedFile, setSelectedFile] = useState<VirtualFile>(VIRTUAL_FILES[0]);
  const [searchTerm, setSearchTerm] = useState('syscohada');
  const [subTab, setSubTab] = useState<'files' | 'device' | 'browser'>('files');

  const deviceInfo = useMemo(() => {
    if (typeof navigator === 'undefined') {
      return { platform: 'N/A', lang: 'fr', online: true, screen: 'N/A', cores: 'N/A', memory: 'N/A' };
    }
    const nav = navigator as Navigator & { deviceMemory?: number };
    return {
      platform: navigator.platform || 'Inconnu',
      lang: navigator.language || 'fr-FR',
      online: navigator.onLine,
      screen: typeof window !== 'undefined' ? `${window.screen.width} × ${window.screen.height} px` : 'N/A',
      cores: navigator.hardwareConcurrency ? `${navigator.hardwareConcurrency} cœurs` : 'Non exposé',
      memory: nav.deviceMemory ? `${nav.deviceMemory} Go (approx.)` : 'Non exposé',
    };
  }, []);

  const wikiResult = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    const matchKey = Object.keys(INTERNAL_WIKI).find((k) => q.includes(k) || k.includes(q));
    if (matchKey) return { title: matchKey.toUpperCase(), body: INTERNAL_WIKI[matchKey] };
    return {
      title: 'Recherche interne AEHS',
      body: 'Essayez : « syscohada », « excel », « ohada », « termux », « bitcoin » ou « bible » pour consulter une fiche vérifiée hors-ligne.',
    };
  }, [searchTerm]);

  const folderFiles = VIRTUAL_FILES.filter((f) => f.folder === selectedFolder);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-[#182235] w-fit">
        {([
          { id: 'files', label: 'Explorateur de fichiers', icon: Folder },
          { id: 'device', label: 'Device Detector', icon: Monitor },
          { id: 'browser', label: 'Chrome & Wikipédia', icon: Globe },
        ] as const).map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setSubTab(id)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
              subTab === id
                ? 'bg-white dark:bg-[#111927] text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Icon className="w-3.5 h-3.5" />
            <span>{label}</span>
          </button>
        ))}
      </div>

      {subTab === 'files' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-4 space-y-1.5 border border-[#D9E1EC] dark:border-[#243146] rounded-lg p-3 bg-slate-50/70 dark:bg-[#0B111B]">
            <div className="text-xs font-semibold text-slate-600 dark:text-slate-400 px-2 pb-1 flex items-center gap-1.5">
              <HardDrive className="w-3.5 h-3.5" />
              <span>Disque local (C:) / AEHS_OS</span>
            </div>
            {folders.map((folder) => {
              const active = folder === selectedFolder;
              return (
                <button
                  key={folder}
                  type="button"
                  onClick={() => {
                    setSelectedFolder(folder);
                    const first = VIRTUAL_FILES.find((f) => f.folder === folder);
                    if (first) setSelectedFile(first);
                  }}
                  className={`w-full text-left px-2.5 py-2 rounded-md text-xs flex items-center gap-2 cursor-pointer ${
                    active
                      ? 'bg-[#EBF3FA] dark:bg-[#162B44] text-[#0F4C81] dark:text-[#38BDF8] font-semibold'
                      : 'text-slate-700 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-[#182235]'
                  }`}
                >
                  {active ? <FolderOpen className="w-4 h-4 shrink-0" /> : <Folder className="w-4 h-4 shrink-0" />}
                  <span className="truncate">{folder}</span>
                </button>
              );
            })}
          </div>

          <div className="lg:col-span-8 space-y-3">
            <div className="border border-[#D9E1EC] dark:border-[#243146] rounded-lg overflow-hidden">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-100 dark:bg-[#182235] text-slate-600 dark:text-slate-400">
                  <tr>
                    <th className="py-2 px-3">Nom du fichier</th>
                    <th className="py-2 px-3">Type</th>
                    <th className="py-2 px-3 text-right">Taille</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#D9E1EC] dark:divide-[#243146]">
                  {folderFiles.map((file) => (
                    <tr
                      key={file.id}
                      onClick={() => setSelectedFile(file)}
                      className={`cursor-pointer ${
                        selectedFile.id === file.id
                          ? 'bg-[#EBF3FA] dark:bg-[#162B44]'
                          : 'hover:bg-slate-50 dark:hover:bg-[#182235]/50'
                      }`}
                    >
                      <td className="py-2.5 px-3 font-medium text-slate-900 dark:text-slate-100">{file.name}</td>
                      <td className="py-2.5 px-3 font-mono text-slate-500">{file.ext}</td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-500">{file.size}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="p-4 rounded-lg border border-[#D9E1EC] dark:border-[#243146] bg-white dark:bg-[#111927] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1 min-w-0">
                <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                  {selectedFile.name}
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-400">{selectedFile.preview}</p>
              </div>
              <button
                type="button"
                onClick={() => onLaunchTool(selectedFile.openIn)}
                className="px-4 py-2 rounded-lg bg-[#0F4C81] hover:bg-[#0B3B66] dark:bg-[#38BDF8] dark:text-[#0B111B] text-white text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
              >
                Ouvrir dans l’outil
              </button>
            </div>
          </div>
        </div>
      )}

      {subTab === 'device' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
          {[
            { label: 'Système / Plateforme', value: deviceInfo.platform },
            { label: 'Résolution d’écran', value: deviceInfo.screen },
            { label: 'Processeur logique', value: deviceInfo.cores },
            { label: 'Mémoire RAM estimée', value: deviceInfo.memory },
            { label: 'Langue du navigateur', value: deviceInfo.lang },
            { label: 'État réseau', value: deviceInfo.online ? 'Connecté (En ligne)' : 'Mode hors-ligne actif' },
          ].map((item) => (
            <div
              key={item.label}
              className="p-4 rounded-lg border border-[#D9E1EC] dark:border-[#243146] bg-slate-50/70 dark:bg-[#182235] space-y-1"
            >
              <div className="text-slate-500 dark:text-slate-400">{item.label}</div>
              <div className="font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums">{item.value}</div>
            </div>
          ))}
        </div>
      )}

      {subTab === 'browser' && (
        <div className="space-y-3">
          <div className="flex flex-wrap gap-2">
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Rechercher dans l’encyclopédie locale (ex: syscohada, excel, termux, bible)..."
              className="flex-1 min-w-[200px] px-3 py-2 text-xs rounded-lg border border-[#D9E1EC] dark:border-[#243146] bg-white dark:bg-[#111927] text-slate-900 dark:text-slate-100"
            />
          </div>
          <div className="flex flex-wrap gap-2 text-xs">
            {Object.keys(INTERNAL_WIKI).map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => setSearchTerm(k)}
                className="px-2.5 py-1 rounded-md border border-[#D9E1EC] dark:border-[#243146] hover:bg-slate-100 dark:hover:bg-[#182235] text-slate-700 dark:text-slate-300 cursor-pointer"
              >
                {k}
              </button>
            ))}
          </div>
          <div className="p-4 rounded-lg border border-[#D9E1EC] dark:border-[#243146] bg-white dark:bg-[#111927] space-y-1.5">
            <div className="text-xs font-semibold text-[#0F4C81] dark:text-[#38BDF8]">
              Wikipédia / Fiche de référence · {wikiResult.title}
            </div>
            <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">{wikiResult.body}</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Méthode de recherche : utilisez site:gouv.cd ou filetype:pdf pour vérifier les sources officielles.
            </p>
          </div>
        </div>
      )}
    </div>
  );
};

// ============================================================================
// 2. WORD STUDIO A→Z (Éditeur riche, modèles réels & export .doc)
// ============================================================================

const WORD_TEMPLATES: Record<string, { label: string; title: string; body: string }> = {
  note_service: {
    label: 'Note de service',
    title: 'NOTE DE SERVICE N° 04/2026',
    body: `À l’attention de : L’ensemble des chefs de département\nObjet : Respect des échéances de clôture mensuelle et archivage numérique\nDate d’effet : Immédiate\n\n1. Contexte\nAfin d’améliorer la fiabilité de notre reporting financier, toutes les pièces justificatives doivent être transmises au service comptable au plus tard le 3 de chaque mois.\n\n2. Directives\n• Scanner chaque facture au format PDF avec nommage AAAA-MM-JJ_Fournisseur_Montant.\n• Joindre systématiquement le bon de commande et le bon de livraison.\n\n3. Signature\nLa Direction Générale`,
  },
  pv_reunion: {
    label: 'Procès-Verbal (PV)',
    title: 'PROCÈS-VERBAL DE RÉUNION DE DIRECTION',
    body: `Date : 29 décembre 2026 | Lieu : Salle de conseil / Teams\nPrésents : Direction Générale, DAF, Responsable Commercial, RH\n\nOrdre du jour :\n1. Point sur la trésorerie et les ventes du mois\n2. Plan d’action recrutement et formation\n\nDécisions actées :\n• Action 1 : Relance des factures > 30 jours (Responsable : DAF | Échéance : J+7)\n• Action 2 : Audit des stocks critiques (Responsable : Logistique | Échéance : J+10)\n\nLe Secrétaire de séance`,
  },
  cv_impact: {
    label: 'CV à impact',
    title: 'NOM PRÉNOM — RESPONSABLE ADMINISTRATIF & FINANCIER',
    body: `Contact : Ville, RDC | Téléphone | Email | LinkedIn\n\nRÉSUMÉ EXÉCUTIF\nProfessionnel rigoureux orienté résultats avec expérience en comptabilité SYSCOHADA, Excel avancé et gestion administrative.\n\nEXPÉRIENCES & IMPACTS CHIFFRÉS\n• Entreprise X (2023–2026) — Assistant Comptable\n  - Traitement mensuel de 220 factures sous Sage avec 0 pénalité de retard fiscal.\n  - Automatisation du suivi de trésorerie sous Excel (-45 % de temps de saisie).\n\nCOMPÉTENCES CLÉS\nWord (A→Z) · Excel (RECHERCHEX, TCD, Power Query) · Sage SYSCOHADA · Fiscalité RDC · Anglais pro`,
  },
  lettre_motiv: {
    label: 'Lettre de motivation',
    title: 'LETTRE DE MOTIVATION — CANDIDATURE CIBLÉE',
    body: `Madame, Monsieur,\n\n[VOUS — Compréhension du besoin]\nVotre organisation renforce actuellement son pilotage financier et la digitalisation de ses dossiers administratifs. Ces enjeux exigent à la fois rigueur comptable et maîtrise des outils bureautiques.\n\n[MOI — Preuves chiffrées]\nAu cours de mes expériences pratiques, j’ai structuré des tableaux de bord automatisés sous Excel, assuré des rapprochements bancaires réguliers et rédigé des procédures internes claires.\n\n[NOUS — Proposition d’entretien]\nJe serais ravi d’échanger avec vous lors d’un entretien pour vous présenter comment contribuer dès les 90 premiers jours.\n\nVeuillez agréer, Madame, Monsieur, l’expression de mes salutations distinguées.`,
  },
  contrat_ohada: {
    label: 'Contrat OHADA',
    title: 'CONTRAT DE PRESTATION DE SERVICES (MODÈLE PÉDAGOGIQUE)',
    body: `Entre les soussignés :\nLa Société [Client SARL], immatriculée au RCCM [N°],\nEt le Prestataire [Nom / Société],\n\nArticle 1 – Objet : Définition précise des livrables attendus.\nArticle 2 – Rémunération & TVA : Montant HT, TVA applicable (16 % en RDC le cas échéant), échéancier.\nArticle 3 – Délais & pénalités : Date de livraison et pénalité plafonnée.\nArticle 4 – Confidentialité & Propriété intellectuelle : Protection stricte des données.\nArticle 5 – Règlement des litiges : Recherche amiable préalable puis juridiction compétente.\n\n[Mention pédagogique : vérifier toute clause avec un juriste qualifié avant signature réelle.]`,
  },
  etude_biblique: {
    label: 'Fiche biblique',
    title: 'FICHE D’ÉTUDE BIBLIQUE INDUCTIVE',
    body: `Passage étudié : Proverbes 11:1 (ou autre passage au choix)\n\n1. OBSERVATION (Que dit le texte exactement ?)\nNoter les mots répétés, l’auteur, le contexte historique et les contrastes.\n\n2. INTERPRÉTATION (Que signifiait-il pour les premiers auditeurs ?)\nComprendre la vérité morale ou spirituelle centrale dans son contexte.\n\n3. APPLICATION (Comment le vivre concrètement cette semaine ?)\n• Intégrité dans mes chiffres, mes paroles et mes engagements professionnels.`,
  },
};

export const WordStudioSimulator: React.FC = () => {
  const [docTitle, setDocTitle] = useState(WORD_TEMPLATES.note_service.title);
  const [docBody, setDocBody] = useState(WORD_TEMPLATES.note_service.body);
  const [savedMsg, setSavedMsg] = useState('');
  const editorRef = useRef<HTMLDivElement>(null);

  const wordCount = docBody.trim() ? docBody.trim().split(/\s+/).length : 0;
  const pageEst = Math.max(1, Math.ceil(wordCount / 260));

  const loadTemplate = (key: string) => {
    const tpl = WORD_TEMPLATES[key];
    if (!tpl) return;
    setDocTitle(tpl.title);
    setDocBody(tpl.body);
    if (editorRef.current) editorRef.current.innerText = tpl.body;
    setSavedMsg(`Modèle « ${tpl.label} » chargé.`);
    setTimeout(() => setSavedMsg(''), 2000);
  };

  const applyCmd = (cmd: string) => {
    editorRef.current?.focus();
    try {
      document.execCommand(cmd, false);
      if (editorRef.current) setDocBody(editorRef.current.innerText || '');
    } catch {
      // ignore unsupported browsers
    }
  };

  const handleExportDoc = () => {
    const safeTitle = docTitle.replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const safeBody = docBody
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .split('\n')
      .map((l) => `<p style="margin:0 0 6px 0;line-height:1.5;">${l || '&nbsp;'}</p>`)
      .join('');
    const html = `<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><title>${safeTitle}</title></head><body style="font-family:Calibri,Arial,sans-serif;font-size:11pt;color:#0f172a;padding:24px;"><h1 style="font-size:16pt;border-bottom:2px solid #0F4C81;padding-bottom:6px;">${safeTitle}</h1>${safeBody}</body></html>`;
    const blob = new Blob(['\ufeff', html], { type: 'application/msword;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${docTitle.toLowerCase().replace(/[^a-z0-9]+/gi, '_').slice(0, 40) || 'document_aehs'}.doc`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {Object.entries(WORD_TEMPLATES).map(([key, tpl]) => (
            <button
              key={key}
              type="button"
              onClick={() => loadTemplate(key)}
              className="px-2.5 py-1.5 rounded-md border border-[#D9E1EC] dark:border-[#243146] bg-white dark:bg-[#111927] hover:bg-slate-100 dark:hover:bg-[#182235] text-xs font-medium text-slate-700 dark:text-slate-200 whitespace-nowrap cursor-pointer"
            >
              {tpl.label}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={handleExportDoc}
          className="px-3 py-1.5 rounded-lg bg-[#0F4C81] hover:bg-[#0B3B66] dark:bg-[#38BDF8] dark:text-[#0B111B] text-white text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Exporter .doc</span>
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-1 p-1.5 rounded-lg border border-[#D9E1EC] dark:border-[#243146] bg-slate-50 dark:bg-[#182235]">
        {([
          { cmd: 'bold', icon: Bold, label: 'Gras' },
          { cmd: 'italic', icon: Italic, label: 'Italique' },
          { cmd: 'underline', icon: Underline, label: 'Souligné' },
          { cmd: 'insertUnorderedList', icon: List, label: 'Puces' },
          { cmd: 'justifyLeft', icon: AlignLeft, label: 'Aligner à gauche' },
          { cmd: 'justifyCenter', icon: AlignCenter, label: 'Centrer' },
        ] as const).map(({ cmd, icon: Icon, label }) => (
          <button
            key={cmd}
            type="button"
            title={label}
            aria-label={label}
            onClick={() => applyCmd(cmd)}
            className="p-2 rounded hover:bg-slate-200 dark:hover:bg-[#243146] text-slate-700 dark:text-slate-200 cursor-pointer"
          >
            <Icon className="w-4 h-4" />
          </button>
        ))}
        <span className="ml-auto text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400 px-2">
          {wordCount} mots · {pageEst} page(s)
        </span>
      </div>

      <div className="max-w-3xl mx-auto rounded-md border border-slate-300 dark:border-[#243146] bg-white text-slate-900 shadow-xs p-5 sm:p-8 space-y-4">
        <input
          type="text"
          value={docTitle}
          onChange={(e) => setDocTitle(e.target.value)}
          className="w-full text-lg font-bold border-b-2 border-[#0F4C81] pb-2 bg-transparent text-slate-900 outline-none"
          aria-label="Titre du document Word"
        />
        <div
          ref={editorRef}
          contentEditable
          suppressContentEditableWarning
          onInput={() => {
            if (editorRef.current) setDocBody(editorRef.current.innerText || '');
          }}
          className="min-h-[260px] outline-none text-sm leading-relaxed whitespace-pre-wrap text-slate-800"
        >
          {docBody}
        </div>
      </div>

      {savedMsg && (
        <div className="text-xs font-medium text-emerald-700 dark:text-emerald-300 flex items-center gap-1.5">
          <CheckCircle2 className="w-4 h-4" />
          <span>{savedMsg}</span>
        </div>
      )}
    </div>
  );
};

// ============================================================================
// 3. EXCEL & POWER BI STUDIO A→Z (Moteur déterministe FR/EN sûr, 0 eval)
// ============================================================================

const EXCEL_COLS = ['A', 'B', 'C', 'D', 'E', 'F'] as const;
const EXCEL_ROWS = [1, 2, 3, 4, 5, 6, 7, 8] as const;

type SheetName = 'Ventes' | 'Budget' | 'KPI';

const INITIAL_SHEETS: Record<SheetName, Record<string, string>> = {
  Ventes: {
    A1: 'Produit', B1: 'Qte', C1: 'Prix_USD', D1: 'CA_USD', E1: 'Statut', F1: 'Bonus',
    A2: 'Ordinateur', B2: '4', C2: '450', D2: '=B2*C2', E2: '=SI(D2>=1000;"Fort";"Normal")', F2: '=SI(D2>=1000;50;15)',
    A3: 'Imprimante', B3: '3', C3: '220', D3: '=B3*C3', E3: '=SI(D3>=1000;"Fort";"Normal")', F3: '=SI(D3>=1000;50;15)',
    A4: 'Routeur', B4: '8', C4: '65', D4: '=B4*C4', E4: '=SI(D4>=1000;"Fort";"Normal")', F4: '=SI(D4>=1000;50;15)',
    A5: 'Onduleur', B5: '6', C5: '180', D5: '=B5*C5', E5: '=SI(D5>=1000;"Fort";"Normal")', F5: '=SI(D5>=1000;50;15)',
    A6: 'Total CA', B6: '=SOMME(B2:B5)', C6: '=MOYENNE(C2:C5)', D6: '=SOMME(D2:D5)', E6: '=NB.SI(D2:D5;">=1000")', F6: '=SOMME(F2:F5)',
    A7: 'Recherche', B7: 'Routeur', C7: '=RECHERCHEV(B7;A2:D5;4)', D7: 'CA Routeur', E7: '', F7: '',
  },
  Budget: {
    A1: 'Poste', B1: 'Prevu_USD', C1: 'Reel_USD', D1: 'Ecart', E1: 'Alerte', F1: 'Pct',
    A2: 'Loyer', B2: '1200', C2: '1200', D2: '=C2-B2', E2: '=SI(D2>0;"Depassement";"Conforme")', F2: '=C2/B2',
    A3: 'Salaires', B3: '3500', C3: '3650', D3: '=C3-B3', E3: '=SI(D3>0;"Depassement";"Conforme")', F3: '=C3/B3',
    A4: 'Energie', B4: '450', C4: '520', D4: '=C4-B4', E4: '=SI(D4>0;"Depassement";"Conforme")', F4: '=C4/B4',
    A5: 'Marketing', B5: '800', C5: '740', D5: '=C5-B5', E5: '=SI(D5>0;"Depassement";"Conforme")', F5: '=C5/B5',
    A6: 'Total', B6: '=SOMME(B2:B5)', C6: '=SOMME(C2:C5)', D6: '=C6-B6', E6: '=NB.SI(D2:D5;">0")', F6: '=MOYENNE(F2:F5)',
  },
  KPI: {
    A1: 'Trimestre', B1: 'CA_USD', C1: 'Charges_USD', D1: 'Marge_USD', E1: 'Objectif', F1: 'Statut',
    A2: 'T1', B2: '18500', C2: '12400', D2: '=B2-C2', E2: '5000', F2: '=SI(D2>=E2;"Atteint";"En cours")',
    A3: 'T2', B3: '21200', C3: '13800', D3: '=B3-C3', E3: '6000', F3: '=SI(D3>=E3;"Atteint";"En cours")',
    A4: 'T3', B4: '19800', C4: '14900', D4: '=B4-C4', E4: '6500', F4: '=SI(D4>=E4;"Atteint";"En cours")',
    A5: 'T4', B5: '26400', C5: '16200', D5: '=B5-C5', E5: '8000', F5: '=SI(D5>=E5;"Atteint";"En cours")',
    A6: 'Annuel', B6: '=SOMME(B2:B5)', C6: '=SOMME(C2:C5)', D6: '=SOMME(D2:D5)', E6: '=SOMME(E2:E5)', F6: '=NB.SI(D2:D5;">=6000")',
  },
};

function excelColIdx(letter: string): number {
  return EXCEL_COLS.indexOf(letter.toUpperCase() as (typeof EXCEL_COLS)[number]);
}

function expandExcelRange(range: string): string[] {
  const m = range.trim().match(/^([A-F])([1-8]):([A-F])([1-8])$/i);
  if (!m) return [];
  const c1 = excelColIdx(m[1]);
  const r1 = Number(m[2]);
  const c2 = excelColIdx(m[3]);
  const r2 = Number(m[4]);
  const out: string[] = [];
  for (let r = Math.min(r1, r2); r <= Math.max(r1, r2); r++) {
    for (let c = Math.min(c1, c2); c <= Math.max(c1, c2); c++) {
      out.push(`${EXCEL_COLS[c]}${r}`);
    }
  }
  return out;
}

function splitFormulaArgs(argStr: string): string[] {
  const out: string[] = [];
  let buf = '';
  let inQuotes = false;
  let depth = 0;
  for (const ch of argStr) {
    if (ch === '"') inQuotes = !inQuotes;
    else if (!inQuotes && ch === '(') depth++;
    else if (!inQuotes && ch === ')') depth--;
    else if (!inQuotes && depth === 0 && (ch === ';' || ch === ',')) {
      out.push(buf.trim());
      buf = '';
      continue;
    }
    buf += ch;
  }
  if (buf.trim()) out.push(buf.trim());
  return out;
}

function unquote(val: string): string {
  const t = val.trim();
  if ((t.startsWith('"') && t.endsWith('"')) || (t.startsWith("'") && t.endsWith("'"))) {
    return t.slice(1, -1);
  }
  return t;
}

function evalExcelCondition(leftVal: number | string, criteria: string): boolean {
  const cleaned = unquote(criteria).trim();
  const m = cleaned.match(/^(>=|<=|<>|!=|>|<|=)(.+)$/);
  if (m) {
    const op = m[1];
    const rhsNum = Number(m[2].replace(',', '.'));
    const lhsNum = Number(String(leftVal).replace(',', '.'));
    if (Number.isFinite(rhsNum) && Number.isFinite(lhsNum)) {
      if (op === '>=') return lhsNum >= rhsNum;
      if (op === '<=') return lhsNum <= rhsNum;
      if (op === '>') return lhsNum > rhsNum;
      if (op === '<') return lhsNum < rhsNum;
      if (op === '=') return lhsNum === rhsNum;
      return lhsNum !== rhsNum;
    }
    const lhsStr = String(leftVal).toLowerCase();
    const rhsStr = m[2].trim().toLowerCase();
    return op === '=' ? lhsStr === rhsStr : lhsStr !== rhsStr;
  }
  return String(leftVal).toLowerCase() === cleaned.toLowerCase();
}

function evalExcelSafe(raw: string, grid: Record<string, string>, visited = new Set<string>()): string {
  const trimmed = raw.trim();
  if (!trimmed.startsWith('=')) return trimmed;
  const expr = trimmed.slice(1).trim();

  const resolveAtom = (token: string): string => {
    const t = token.trim();
    if (/^".*"$/.test(t) || /^'.*'$/.test(t)) return unquote(t);
    if (/^[A-F][1-8]$/i.test(t)) {
      const k = t.toUpperCase();
      if (visited.has(k)) return '0';
      const nextVis = new Set(visited);
      nextVis.add(k);
      const cellRaw = grid[k] || '';
      return cellRaw.startsWith('=') ? evalExcelSafe(cellRaw, grid, nextVis) : cellRaw;
    }
    return t;
  };

  const resolveNum = (token: string): number => {
    const n = Number(resolveAtom(token).replace(',', '.'));
    return Number.isFinite(n) ? n : 0;
  };

  const fnMatch = expr.match(/^([A-ZÀ-ÿ.]+)\(([\s\S]*)\)$/i);
  if (fnMatch) {
    const fn = fnMatch[1].toUpperCase();
    const args = splitFormulaArgs(fnMatch[2]);

    if (fn === 'SUM' || fn === 'SOMME' || fn === 'AVG' || fn === 'AVERAGE' || fn === 'MOYENNE' || fn === 'MIN' || fn === 'MAX' || fn === 'COUNT' || fn === 'NB') {
      const refs = args.flatMap((a) => (a.includes(':') ? expandExcelRange(a) : [a]));
      const nums = refs.map((r) => resolveNum(r));
      if (nums.length === 0) return '0';
      if (fn === 'SUM' || fn === 'SOMME') return String(Math.round(nums.reduce((a, b) => a + b, 0) * 100) / 100);
      if (fn === 'AVG' || fn === 'AVERAGE' || fn === 'MOYENNE') return String(Math.round((nums.reduce((a, b) => a + b, 0) / nums.length) * 100) / 100);
      if (fn === 'MIN') return String(Math.min(...nums));
      if (fn === 'MAX') return String(Math.max(...nums));
      return String(nums.length);
    }

    if ((fn === 'IF' || fn === 'SI') && args.length >= 2) {
      const cond = args[0];
      const condMatch = cond.match(/^(.+?)(>=|<=|<>|!=|>|<|=)(.+)$/);
      let ok = false;
      if (condMatch) {
        const l = resolveAtom(condMatch[1]);
        const op = condMatch[2];
        const r = resolveAtom(condMatch[3]);
        ok = evalExcelCondition(l, `${op}${r}`);
      } else {
        ok = resolveNum(cond) !== 0;
      }
      const chosen = ok ? args[1] : args[2] ?? '';
      return resolveAtom(chosen);
    }

    if ((fn === 'COUNTIF' || fn === 'NB.SI') && args.length >= 2) {
      const refs = expandExcelRange(args[0]);
      const count = refs.filter((r) => evalExcelCondition(resolveAtom(r), args[1])).length;
      return String(count);
    }

    if ((fn === 'SUMIF' || fn === 'SOMME.SI') && args.length >= 2) {
      const critRefs = expandExcelRange(args[0]);
      const sumRefs = args[2] ? expandExcelRange(args[2]) : critRefs;
      let total = 0;
      critRefs.forEach((r, idx) => {
        if (evalExcelCondition(resolveAtom(r), args[1])) {
          total += resolveNum(sumRefs[idx] || r);
        }
      });
      return String(Math.round(total * 100) / 100);
    }

    if ((fn === 'VLOOKUP' || fn === 'RECHERCHEV') && args.length >= 3) {
      const needle = resolveAtom(args[0]).toLowerCase();
      const rangeMatch = args[1].match(/^([A-F])([1-8]):([A-F])([1-8])$/i);
      const colOffset = Math.max(1, Math.round(resolveNum(args[2]))) - 1;
      if (!rangeMatch) return '#PLAGE';
      const c1 = excelColIdx(rangeMatch[1]);
      const r1 = Number(rangeMatch[2]);
      const r2 = Number(rangeMatch[4]);
      for (let r = Math.min(r1, r2); r <= Math.max(r1, r2); r++) {
        const keyVal = resolveAtom(`${EXCEL_COLS[c1]}${r}`).toLowerCase();
        if (keyVal === needle) {
          const targetCol = EXCEL_COLS[c1 + colOffset];
          return targetCol ? resolveAtom(`${targetCol}${r}`) : '#REF!';
        }
      }
      return '#N/A';
    }

    if ((fn === 'XLOOKUP' || fn === 'RECHERCHEX') && args.length >= 3) {
      const needle = resolveAtom(args[0]).toLowerCase();
      const lookRefs = expandExcelRange(args[1]);
      const retRefs = expandExcelRange(args[2]);
      const idx = lookRefs.findIndex((r) => resolveAtom(r).toLowerCase() === needle);
      if (idx >= 0 && retRefs[idx]) return resolveAtom(retRefs[idx]);
      return args[3] ? unquote(args[3]) : '#N/A';
    }
  }

  const binMatch = expr.match(/^([A-F][1-8]|\d+(?:[.,]\d+)?)\s*([+\-*/])\s*([A-F][1-8]|\d+(?:[.,]\d+)?)$/i);
  if (binMatch) {
    const a = resolveNum(binMatch[1]);
    const b = resolveNum(binMatch[3]);
    const op = binMatch[2];
    if (op === '+') return String(Math.round((a + b) * 100) / 100);
    if (op === '-') return String(Math.round((a - b) * 100) / 100);
    if (op === '*') return String(Math.round(a * b * 100) / 100);
    if (op === '/') return b !== 0 ? String(Math.round((a / b) * 100) / 100) : '#DIV/0!';
  }

  if (/^[A-F][1-8]$/i.test(expr)) return resolveAtom(expr);
  return '#FORMULE';
}

export const ExcelStudioSimulator: React.FC = () => {
  const [sheet, setSheet] = useState<SheetName>('Ventes');
  const [sheets, setSheets] = useState<Record<SheetName, Record<string, string>>>(INITIAL_SHEETS);
  const [selectedCell, setSelectedCell] = useState('D6');

  const grid = sheets[sheet];

  const chartData = useMemo(() => {
    const rows = [2, 3, 4, 5].map((r) => {
      const label = grid[`A${r}`] || `L${r}`;
      const valRaw = sheet === 'Budget' ? grid[`C${r}`] || '0' : sheet === 'KPI' ? grid[`D${r}`] || '0' : grid[`D${r}`] || '0';
      const num = Number(evalExcelSafe(valRaw, grid).replace(',', '.')) || 0;
      return { label, value: Math.max(0, num) };
    });
    const max = Math.max(1, ...rows.map((r) => r.value));
    return { rows, max };
  }, [grid, sheet]);

  const exportCsv = () => {
    const lines = EXCEL_ROWS.map((r) =>
      EXCEL_COLS.map((c) => `"${evalExcelSafe(grid[`${c}${r}`] || '', grid).replace(/"/g, '""')}"`).join(',')
    ).join('\n');
    const blob = new Blob([lines], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `aehs_excel_${sheet.toLowerCase()}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-[#182235]">
          {(['Ventes', 'Budget', 'KPI'] as SheetName[]).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => {
                setSheet(s);
                setSelectedCell('D2');
              }}
              className={`px-3 py-1.5 text-xs font-medium rounded-md flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                sheet === s
                  ? 'bg-white dark:bg-[#111927] text-emerald-700 dark:text-emerald-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>{s}</span>
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSheets(INITIAL_SHEETS)}
            className="px-2.5 py-1.5 text-xs rounded-md border border-[#D9E1EC] dark:border-[#243146] text-slate-700 dark:text-slate-300 flex items-center gap-1 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Réinitialiser</span>
          </button>
          <button
            type="button"
            onClick={exportCsv}
            className="px-3 py-1.5 text-xs font-semibold rounded-md bg-emerald-700 hover:bg-emerald-800 text-white flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Exporter CSV</span>
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 p-2 rounded-lg border border-[#D9E1EC] dark:border-[#243146] bg-slate-50 dark:bg-[#182235]">
        <span className="font-mono font-bold text-xs px-2 py-1 rounded bg-emerald-700 text-white">
          {selectedCell}
        </span>
        <input
          type="text"
          value={grid[selectedCell] || ''}
          onChange={(e) =>
            setSheets((prev) => ({
              ...prev,
              [sheet]: { ...prev[sheet], [selectedCell]: e.target.value },
            }))
          }
          placeholder="fx  Ex: =SOMME(B2:B5)  ·  =SI(D2>1000;&quot;Fort&quot;;&quot;Normal&quot;)  ·  =NB.SI(D2:D5;&quot;>=500&quot;)  ·  =RECHERCHEV(B7;A2:D5;4)"
          className="flex-1 min-w-[200px] px-3 py-1.5 text-xs font-mono rounded border border-[#D9E1EC] dark:border-[#243146] bg-white dark:bg-[#111927] text-slate-900 dark:text-slate-100"
        />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <div className="xl:col-span-8 overflow-x-auto border border-[#D9E1EC] dark:border-[#243146] rounded-lg">
          <table className="w-full border-collapse text-xs">
            <thead>
              <tr className="bg-slate-100 dark:bg-[#182235]">
                <th className="w-8 p-1.5 border border-[#D9E1EC] dark:border-[#243146]" />
                {EXCEL_COLS.map((c) => (
                  <th key={c} className="p-1.5 border border-[#D9E1EC] dark:border-[#243146] font-mono text-slate-600 dark:text-slate-300">
                    {c}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {EXCEL_ROWS.map((r) => (
                <tr key={r}>
                  <td className="p-1.5 border border-[#D9E1EC] dark:border-[#243146] bg-slate-100 dark:bg-[#182235] font-mono text-center text-slate-500">
                    {r}
                  </td>
                  {EXCEL_COLS.map((c) => {
                    const ref = `${c}${r}`;
                    const display = evalExcelSafe(grid[ref] || '', grid);
                    const isSel = selectedCell === ref;
                    const isAlert = /depassement|en cours/i.test(display);
                    const isGood = /fort|atteint|conforme/i.test(display);
                    return (
                      <td
                        key={ref}
                        onClick={() => setSelectedCell(ref)}
                        className={`p-1.5 border cursor-pointer font-mono tabular-nums min-w-[82px] ${
                          isSel
                            ? 'border-2 border-emerald-600 bg-emerald-50 dark:bg-emerald-950/40'
                            : 'border-[#D9E1EC] dark:border-[#243146] bg-white dark:bg-[#111927]'
                        } ${
                          isAlert
                            ? 'text-amber-700 dark:text-amber-300 font-semibold'
                            : isGood
                            ? 'text-emerald-700 dark:text-emerald-300 font-semibold'
                            : 'text-slate-900 dark:text-slate-100'
                        }`}
                      >
                        {display}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="xl:col-span-4 p-4 rounded-lg border border-[#D9E1EC] dark:border-[#243146] bg-slate-50/70 dark:bg-[#182235] space-y-3">
          <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
            Visualisation Power BI en direct ({sheet})
          </div>
          <div className="space-y-2.5">
            {chartData.rows.map((row) => (
              <div key={row.label} className="space-y-1 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate text-slate-700 dark:text-slate-300">{row.label}</span>
                  <span className="font-mono tabular-nums text-slate-900 dark:text-slate-100">
                    {row.value.toLocaleString('fr-FR')}
                  </span>
                </div>
                <div className="h-2.5 rounded-sm bg-slate-200 dark:bg-[#0B111B] overflow-hidden">
                  <div
                    className="h-full bg-[#0F4C81] dark:bg-[#38BDF8] transition-all duration-200"
                    style={{ width: `${Math.round((row.value / chartData.max) * 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed pt-2 border-t border-[#D9E1EC] dark:border-[#243146]">
            Fonctions supportées : =SOMME / =SUM, =MOYENNE / =AVG, =MIN, =MAX, =NB / =COUNT, =SI / =IF, =NB.SI / =COUNTIF, =SOMME.SI / =SUMIF, =RECHERCHEV / =VLOOKUP, =RECHERCHEX / =XLOOKUP.
          </p>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 4. POWERPOINT STUDIO ANIMÉ A→Z
// ============================================================================

interface DeckSlide {
  id: string;
  title: string;
  subtitle: string;
  bullets: string;
  notes: string;
}

const SLIDE_THEMES = {
  sapphire: { label: 'Direction Bleu', bg: 'bg-[#0F4C81] text-white', sub: 'text-sky-200' },
  slate: { label: 'Sobre Ardoise', bg: 'bg-slate-900 text-white', sub: 'text-slate-300' },
  paper: { label: 'Académique Clair', bg: 'bg-white text-slate-900 border-2 border-slate-200', sub: 'text-[#0F4C81]' },
} as const;

export const PowerPointStudioSimulator: React.FC = () => {
  const [slides, setSlides] = useState<DeckSlide[]>([
    {
      id: 's1',
      title: 'Croissance PME & Digitalisation 2026',
      subtitle: 'Comité de Direction · Synthèse exécutive',
      bullets: '• +28 % de chiffre d’affaires cible sur 12 mois\n• Automatisation Sage + Excel Power BI\n• Déploiement de la relation client WhatsApp',
      notes: 'Ouvrir par un chiffre fort, marquer 2 secondes de silence puis annoncer les 3 axes.',
    },
    {
      id: 's2',
      title: 'Diagnostic actuel & priorités',
      subtitle: 'Constats vérifiés sur les 6 derniers mois',
      bullets: '• Délais de paiement clients trop longs (42 j)\n• Rapprochement bancaire encore manuel\n• Forte demande non couverte sur Kinshasa',
      notes: 'Citer les données exactes de la balance âgée sans lire la slide mot à mot.',
    },
    {
      id: 's3',
      title: 'Plan d’action 90 jours',
      subtitle: 'Exécution mesurable par responsable',
      bullets: '• J+30 : Paramétrage modèles Factures & TVA\n• J+60 : Formation équipes bureautique & vente\n• J+90 : Revue des KPI et budget trimestriel',
      notes: 'Terminer par la décision attendue du comité et ouvrir les questions.',
    },
  ]);
  const [activeIdx, setActiveIdx] = useState(0);
  const [theme, setTheme] = useState<keyof typeof SLIDE_THEMES>('sapphire');
  const [transition, setTransition] = useState<'fade' | 'slide'>('fade');
  const [presenting, setPresenting] = useState(false);

  const current = slides[Math.min(activeIdx, slides.length - 1)] || slides[0];
  const themeStyle = SLIDE_THEMES[theme];

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <select
            value={theme}
            onChange={(e) => setTheme(e.target.value as keyof typeof SLIDE_THEMES)}
            className="px-2.5 py-1.5 rounded-md border border-[#D9E1EC] dark:border-[#243146] bg-white dark:bg-[#111927]"
          >
            {Object.entries(SLIDE_THEMES).map(([k, v]) => (
              <option key={k} value={k}>Thème : {v.label}</option>
            ))}
          </select>
          <select
            value={transition}
            onChange={(e) => setTransition(e.target.value as 'fade' | 'slide')}
            className="px-2.5 py-1.5 rounded-md border border-[#D9E1EC] dark:border-[#243146] bg-white dark:bg-[#111927]"
          >
            <option value="fade">Transition : Fondu</option>
            <option value="slide">Transition : Glissement</option>
          </select>
        </div>
        <button
          type="button"
          onClick={() => setPresenting((p) => !p)}
          className="px-3.5 py-1.5 rounded-lg bg-[#0F4C81] hover:bg-[#0B3B66] dark:bg-[#38BDF8] dark:text-[#0B111B] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
        >
          <Play className="w-3.5 h-3.5" />
          <span>{presenting ? 'Quitter diaporama' : 'Lancer diaporama'}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {!presenting && (
          <div className="lg:col-span-4 space-y-2">
            {slides.map((sl, i) => (
              <div
                key={sl.id}
                onClick={() => setActiveIdx(i)}
                className={`p-2.5 rounded-lg border cursor-pointer flex items-center justify-between gap-2 text-xs ${
                  i === activeIdx
                    ? 'border-[#0F4C81] dark:border-[#38BDF8] bg-[#EBF3FA] dark:bg-[#162B44]'
                    : 'border-[#D9E1EC] dark:border-[#243146] bg-slate-50 dark:bg-[#182235]'
                }`}
              >
                <span className="truncate font-medium">
                  {i + 1}. {sl.title || 'Sans titre'}
                </span>
                {slides.length > 1 && (
                  <button
                    type="button"
                    aria-label="Supprimer la diapositive"
                    onClick={(e) => {
                      e.stopPropagation();
                      setSlides((prev) => prev.filter((_, idx) => idx !== i));
                      setActiveIdx(0);
                    }}
                    className="p-1 text-slate-500 hover:text-rose-600 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            ))}
            <button
              type="button"
              onClick={() => {
                setSlides((prev) => [
                  ...prev,
                  {
                    id: `sl_${Date.now()}`,
                    title: 'Nouvelle diapositive',
                    subtitle: 'Sous-titre d’action',
                    bullets: '• Point clé 1\n• Point clé 2\n• Point clé 3',
                    notes: 'Ajoutez ici vos repères oraux.',
                  },
                ]);
                setActiveIdx(slides.length);
              }}
              className="w-full py-2 rounded-lg border border-dashed border-[#0F4C81] dark:border-[#38BDF8] text-[#0F4C81] dark:text-[#38BDF8] text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Ajouter une diapositive</span>
            </button>
          </div>
        )}

        <div className={presenting ? 'lg:col-span-12 space-y-3' : 'lg:col-span-8 space-y-3'}>
          <div
            key={`${current.id}-${transition}-${activeIdx}`}
            className={`rounded-xl p-6 sm:p-10 min-h-[280px] flex flex-col justify-between transition-all duration-300 ${themeStyle.bg} ${
              transition === 'slide' ? 'translate-x-0 opacity-100' : 'opacity-100'
            }`}
          >
            <div className="space-y-2">
              <div className={`text-xs font-medium ${themeStyle.sub}`}>{current.subtitle}</div>
              {presenting ? (
                <h3 className="text-2xl sm:text-3xl font-bold leading-tight">{current.title}</h3>
              ) : (
                <input
                  type="text"
                  value={current.title}
                  onChange={(e) =>
                    setSlides((prev) =>
                      prev.map((s, idx) => (idx === activeIdx ? { ...s, title: e.target.value } : s))
                    )
                  }
                  className="w-full text-xl sm:text-2xl font-bold bg-transparent border-b border-current/25 pb-1 outline-none"
                />
              )}
            </div>
            {presenting ? (
              <div className="text-base sm:text-lg whitespace-pre-wrap leading-relaxed py-4">
                {current.bullets}
              </div>
            ) : (
              <textarea
                rows={4}
                value={current.bullets}
                onChange={(e) =>
                  setSlides((prev) =>
                    prev.map((s, idx) => (idx === activeIdx ? { ...s, bullets: e.target.value } : s))
                  )
                }
                className="w-full bg-transparent text-sm leading-relaxed outline-none resize-none my-4"
              />
            )}
            <div className="flex items-center justify-between text-xs opacity-75">
              <span className="flex items-center gap-1.5">
                <Presentation className="w-3.5 h-3.5" />
                <span>AEHS Presentations</span>
              </span>
              <span className="font-mono tabular-nums">
                {activeIdx + 1} / {slides.length}
              </span>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              disabled={activeIdx <= 0}
              onClick={() => setActiveIdx((i) => Math.max(0, i - 1))}
              className="px-3 py-1.5 text-xs rounded-md border border-[#D9E1EC] dark:border-[#243146] disabled:opacity-40 cursor-pointer"
            >
              Précédente
            </button>
            <button
              type="button"
              disabled={activeIdx >= slides.length - 1}
              onClick={() => setActiveIdx((i) => Math.min(slides.length - 1, i + 1))}
              className="px-3 py-1.5 text-xs rounded-md border border-[#D9E1EC] dark:border-[#243146] disabled:opacity-40 cursor-pointer"
            >
              Suivante
            </button>
          </div>

          {!presenting && (
            <label className="block space-y-1 text-xs">
              <span className="font-semibold text-slate-600 dark:text-slate-400">
                Notes du présentateur (visibles uniquement par l’orateur)
              </span>
              <textarea
                rows={2}
                value={current.notes}
                onChange={(e) =>
                  setSlides((prev) =>
                    prev.map((s, idx) => (idx === activeIdx ? { ...s, notes: e.target.value } : s))
                  )
                }
                className="w-full p-2.5 rounded-lg border border-[#D9E1EC] dark:border-[#243146] bg-white dark:bg-[#111927] text-xs"
              />
            </label>
          )}
        </div>
      </div>
    </div>
  );
};
