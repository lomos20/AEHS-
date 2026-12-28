import React, { useState, useEffect } from 'react';
import {
  Users,
  Timer,
  Play,
  Pause,
  RotateCcw,
  BookOpen,
  MessageSquare,
  Sparkles,
  CheckCircle2,
  Share2,
  FileText,
  Plus,
  Send,
  Coffee,
  Shield,
  X,
  Volume2,
} from 'lucide-react';
import { VirtualLifeState } from '../types/virtualLife';
import { buildChatStorageKey, loadSavedChatThread, saveChatThread } from '../utils/chatAutoSave';

interface VirtualStudyCoworkingModalProps {
  life: VirtualLifeState;
  onClose: () => void;
  onRewardCoins: (amount: number, reason: string) => void;
}

interface ForumMessage {
  id: string;
  author: string;
  role: string;
  level: 'enfants' | 'secondaire' | 'pro';
  text: string;
  timeIso: string;
  upvotes: number;
}

interface RevisionSheet {
  id: string;
  title: string;
  subject: string;
  level: 'enfants' | 'secondaire' | 'pro';
  summary: string;
  contributorsCount: number;
}

const INITIAL_REVISION_SHEETS: RevisionSheet[] = [
  {
    id: 'sheet_1',
    title: 'Les 9 Classes du Plan Comptable SYSCOHADA Révisé',
    subject: 'Comptabilité OHADA',
    level: 'pro',
    summary: 'Classe 1 (Ressources durables), Classe 2 (Actifs immobilisés), Classe 3 (Stocks), Classe 4 (Tiers), Classe 5 (Trésorerie), Classe 6 (Charges), Classe 7 (Produits), Classe 8 (Hao), Classe 9 (Engagements).',
    contributorsCount: 14,
  },
  {
    id: 'sheet_2',
    title: 'Table de Multiplication & Priorités Opératoires PEMDAS',
    subject: 'Mathématiques Fondamentales',
    level: 'enfants',
    summary: '1. Parenthèses d’abord. 2. Exposants. 3. Multiplication et Division de gauche à droite. 4. Addition et Soustraction.',
    contributorsCount: 22,
  },
  {
    id: 'sheet_3',
    title: 'Fiscalité d’Entreprise en RDC : TVA 16% & IBP 30%',
    subject: 'Droit Fiscal Congolais',
    level: 'secondaire',
    summary: 'Calcul pratique de la déductibilité TVA, déclaration mensuelle DGI avant le 15, et régimes synthétiques pour les PME.',
    contributorsCount: 9,
  },
];

const INITIAL_MESSAGES: ForumMessage[] = [
  {
    id: 'msg_1',
    author: 'Ketsia M. (L2 Économie)',
    role: 'Apprenante Pro',
    level: 'pro',
    text: 'Quelqu’un a vérifié l’imputation du compte 4011 vs 4012 pour les fournisseurs d’investissements ? Merci pour vos lumières !',
    timeIso: 'Il y a 12 min',
    upvotes: 4,
  },
  {
    id: 'msg_2',
    author: 'Daniel B. (4e Humanités Scientifiques)',
    role: 'Élève Secondaire',
    level: 'secondaire',
    text: 'Dans la session Pomodoro de 18h : on révise les équations trigonométriques pour le test hebdomadaire. Rejoignez le salon !',
    timeIso: 'Il y a 25 min',
    upvotes: 7,
  },
  {
    id: 'msg_3',
    author: 'Tuteur Bienveillant AEHS',
    role: 'Modérateur IA',
    level: 'enfants',
    text: 'Bravo à tous les petits champions pour leurs dessins d’éveil géométrique d’aujourd’hui ! Restez curieux.',
    timeIso: 'Il y a 40 min',
    upvotes: 12,
  },
];

export const VirtualStudyCoworkingModal: React.FC<VirtualStudyCoworkingModalProps> = ({
  life,
  onClose,
  onRewardCoins,
}) => {
  const [activeTab, setActiveTab] = useState<'pomodoro' | 'pair' | 'forum' | 'wiki'>('pomodoro');
  const [selectedPairChallengeIds, setSelectedPairChallengeIds] = useState<string[]>([]);
  const [pairedMentorName, setPairedMentorName] = useState<string | null>(null);
  const [previewSheet, setPreviewSheet] = useState<RevisionSheet | null>(null);
  const [selectedForumLevel, setSelectedForumLevel] = useState<'enfants' | 'secondaire' | 'pro'>(
    life.currentStageId.startsWith('stage_m') || life.currentStageId.startsWith('stage_p')
      ? 'enfants'
      : life.currentStageId.startsWith('stage_s')
      ? 'secondaire'
      : 'pro'
  );

  // Pomodoro state
  const [pomodoroMode, setPomodoroMode] = useState<'study' | 'break'>('study');
  const [secondsRemaining, setSecondsRemaining] = useState<number>(25 * 60);
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [completedSessionsCount, setCompletedSessionsCount] = useState<number>(0);
  const [activeRoomTitle, setActiveRoomTitle] = useState('Salon 1 : Réviseurs du Soir (Kinshasa & Diaspora)');

  const forumStorageKey = buildChatStorageKey(life.learnerName || 'guest', 'coworking_forum');
  const sheetsStorageKey = buildChatStorageKey(life.learnerName || 'guest', 'coworking_sheets');

  // Forum state (auto-persisted)
  const [messages, setMessages] = useState<ForumMessage[]>(() => {
    const saved = loadSavedChatThread<ForumMessage>(forumStorageKey);
    return saved && saved.messages.length > 0 ? saved.messages : INITIAL_MESSAGES;
  });
  const [newMsgText, setNewMsgText] = useState('');

  // Wiki state (auto-persisted)
  const [sheets, setSheets] = useState<RevisionSheet[]>(() => {
    const saved = loadSavedChatThread<RevisionSheet>(sheetsStorageKey);
    return saved && saved.messages.length > 0 ? saved.messages : INITIAL_REVISION_SHEETS;
  });
  const [newSheetTitle, setNewSheetTitle] = useState('');
  const [newSheetSummary, setNewSheetSummary] = useState('');
  const [isAddingSheet, setIsAddingSheet] = useState(false);

  useEffect(() => {
    saveChatThread(forumStorageKey, messages, 80);
  }, [forumStorageKey, messages]);

  useEffect(() => {
    saveChatThread(sheetsStorageKey, sheets, 60);
  }, [sheetsStorageKey, sheets]);

  // Timer tick
  useEffect(() => {
    let interval: NodeJS.Timeout | null = null;
    if (isRunning && secondsRemaining > 0) {
      interval = setInterval(() => {
        setSecondsRemaining((prev) => prev - 1);
      }, 1000);
    } else if (isRunning && secondsRemaining === 0) {
      // Session finished
      if (pomodoroMode === 'study') {
        setCompletedSessionsCount((c) => c + 1);
        onRewardCoins(25, 'Cycle Pomodoro de 25 min complété');
        setPomodoroMode('break');
        setSecondsRemaining(5 * 60);
      } else {
        setPomodoroMode('study');
        setSecondsRemaining(25 * 60);
      }
      setIsRunning(false);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isRunning, secondsRemaining, pomodoroMode, onRewardCoins]);

  const toggleTimer = () => setIsRunning(!isRunning);

  const resetTimer = () => {
    setIsRunning(false);
    setSecondsRemaining(pomodoroMode === 'study' ? 25 * 60 : 5 * 60);
  };

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const handlePostMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMsgText.trim()) return;

    const newMsg: ForumMessage = {
      id: `msg_${Date.now()}`,
      author: life.learnerName || 'Moi',
      role: 'Apprenant AEHS',
      level: selectedForumLevel,
      text: newMsgText.trim(),
      timeIso: 'À l’instant',
      upvotes: 1,
    };

    setMessages([newMsg, ...messages]);
    setNewMsgText('');
  };

  const handleCreateSheet = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSheetTitle.trim() || !newSheetSummary.trim()) return;

    const newSheet: RevisionSheet = {
      id: `sheet_${Date.now()}`,
      title: newSheetTitle.trim(),
      subject: 'Révision Collaborative',
      level: selectedForumLevel,
      summary: newSheetSummary.trim(),
      contributorsCount: 1,
    };

    setSheets([newSheet, ...sheets]);
    setNewSheetTitle('');
    setNewSheetSummary('');
    setIsAddingSheet(false);
    onRewardCoins(15, 'Fiche de révision partagée avec la communauté');
  };

  const filteredMessages = messages.filter((m) => m.level === selectedForumLevel);
  const filteredSheets = sheets.filter((s) => s.level === selectedForumLevel);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-950/70 backdrop-blur-xs animate-fadeIn overflow-y-auto">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl w-full max-w-4xl max-h-[92vh] shadow-2xl overflow-y-auto flex flex-col">
        {/* Header Banner */}
        <div className="bg-gradient-to-r from-blue-900 via-indigo-900 to-slate-900 text-white p-5 sm:p-6 rounded-t-3xl relative overflow-hidden shrink-0">
          <div className="flex items-start justify-between relative z-10">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-2 bg-blue-800/80 text-blue-200 px-3 py-1 rounded-full text-xs font-semibold">
                <Users className="w-3.5 h-3.5" /> Communauté & Salons d'Étude Synchronisés
              </div>
              <h2 className="text-xl sm:text-2xl font-bold tracking-tight">
                Coworking Virtuel Pomodoro, Forum Modéré & Wiki
              </h2>
              <p className="text-blue-200 text-xs sm:text-sm mt-1 max-w-xl">
                Révisez ensemble sans distraction. Choisissez votre salon, activez le minuteur partagé et échangez dans un espace sain cloisonné par niveau d’apprentissage.
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors shrink-0 cursor-pointer"
              aria-label="Fermer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Main Tab Bar */}
        <div className="px-5 pt-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap gap-2 shrink-0 bg-slate-50 dark:bg-slate-850">
          <button
            type="button"
            onClick={() => setActiveTab('pomodoro')}
            className={`pb-3 px-3 text-xs sm:text-sm font-bold flex items-center gap-2 border-b-2 transition-all cursor-pointer ${
              activeTab === 'pomodoro'
                ? 'border-blue-600 text-blue-600 dark:text-blue-400'
                : 'border-transparent text-slate-500 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Timer className="w-4 h-4" />
            <span>Salon Pomodoro Partagé</span>
            {completedSessionsCount > 0 && (
              <span className="bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300 px-1.5 py-0.5 rounded-full text-[10px]">
                {completedSessionsCount} validée{completedSessionsCount > 1 ? 's' : ''}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('pair')}
            className={`pb-3 px-3 text-xs sm:text-sm font-bold flex items-center gap-2 border-b-2 transition-all cursor-pointer ${
              activeTab === 'pair'
                ? 'border-blue-600 text-blue-600 dark:text-blue-400'
                : 'border-transparent text-slate-500 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>Binôme &amp; Mentorat</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('forum')}
            className={`pb-3 px-3 text-xs sm:text-sm font-bold flex items-center gap-2 border-b-2 transition-all cursor-pointer ${
              activeTab === 'forum'
                ? 'border-blue-600 text-blue-600 dark:text-blue-400'
                : 'border-transparent text-slate-500 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <MessageSquare className="w-4 h-4" />
            <span>Forum Modéré par Niveau</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('wiki')}
            className={`pb-3 px-3 text-xs sm:text-sm font-bold flex items-center gap-2 border-b-2 transition-all cursor-pointer ${
              activeTab === 'wiki'
                ? 'border-blue-600 text-blue-600 dark:text-blue-400'
                : 'border-transparent text-slate-500 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <FileText className="w-4 h-4" />
            <span>Wiki Collaboratif & Fiches</span>
          </button>
        </div>

        {/* Tab Content */}
        <div className="p-5 sm:p-6 space-y-6 flex-1 overflow-y-auto">
          {activeTab === 'pomodoro' && (
            <div className="space-y-6">
              {/* Active Room Selector */}
              <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-50 dark:bg-slate-800/60 p-4 rounded-2xl border border-slate-200 dark:border-slate-700">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-emerald-500 animate-ping" />
                  <div>
                    <h4 className="font-bold text-xs sm:text-sm text-slate-900 dark:text-white">
                      {activeRoomTitle}
                    </h4>
                    <p className="text-[11px] text-slate-500">
                      24 apprenants actuellement en ligne dans ce salon d'étude
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => setActiveRoomTitle('Salon 1 : Réviseurs du Soir (Kinshasa & Diaspora)')}
                    className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 text-[11px] cursor-pointer"
                  >
                    Kinshasa
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveRoomTitle('Salon 2 : Éloquence & Prépa Juridique')}
                    className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 text-[11px] cursor-pointer"
                  >
                    Droit/OHADA
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveRoomTitle('Salon 3 : Mathématiques & Sciences Pures')}
                    className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 text-[11px] cursor-pointer"
                  >
                    Maths
                  </button>
                </div>
              </div>

              {/* Pomodoro Timer Center Card */}
              <div className="bg-gradient-to-b from-blue-50/50 to-indigo-50/30 dark:from-slate-850 dark:to-slate-900 border border-blue-200 dark:border-blue-900/40 rounded-3xl p-8 text-center space-y-6 shadow-sm">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-white dark:bg-slate-800 border border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-300">
                  {pomodoroMode === 'study' ? (
                    <>
                      <BookOpen className="w-3.5 h-3.5 text-blue-600" /> Session de Concentration (25 min)
                    </>
                  ) : (
                    <>
                      <Coffee className="w-3.5 h-3.5 text-amber-600" /> Pause bien méritée (5 min)
                    </>
                  )}
                </div>

                {/* Big Digital Clock */}
                <div className="font-mono text-6xl sm:text-7xl font-extrabold text-slate-900 dark:text-white tracking-tight drop-shadow-xs">
                  {formatTime(secondsRemaining)}
                </div>

                {/* Action Controls */}
                <div className="flex items-center justify-center gap-4">
                  <button
                    type="button"
                    onClick={toggleTimer}
                    className={`px-6 py-3 rounded-2xl text-xs sm:text-sm font-bold shadow-lg transition-all flex items-center gap-2 cursor-pointer ${
                      isRunning
                        ? 'bg-amber-600 hover:bg-amber-700 text-white'
                        : 'bg-blue-600 hover:bg-blue-700 text-white'
                    }`}
                  >
                    {isRunning ? (
                      <>
                        <Pause className="w-4 h-4" /> Mettre en Pause
                      </>
                    ) : (
                      <>
                        <Play className="w-4 h-4" /> Démarrer la Session
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={resetTimer}
                    className="p-3 rounded-2xl bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-750 text-slate-700 dark:text-slate-300 transition-colors cursor-pointer"
                    title="Réinitialiser"
                  >
                    <RotateCcw className="w-4 h-4" />
                  </button>
                </div>

                <div className="text-xs text-slate-500 dark:text-slate-400">
                  Compléter 25 min de concentration rapporte <strong>+25 AEHS Coins</strong> et protège votre streak quotidien.
                </div>
              </div>
            </div>
          )}

          {activeTab === 'forum' && (
            <div className="space-y-4">
              {/* Level tabs for strict moderation */}
              <div className="flex flex-wrap items-center gap-2 pb-2 border-b border-slate-200 dark:border-slate-800">
                <span className="text-xs font-semibold text-slate-500 mr-2">Espace filtré :</span>
                <button
                  type="button"
                  onClick={() => setSelectedForumLevel('enfants')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer ${
                    selectedForumLevel === 'enfants'
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  Espace Enfants (Éveil & Primaire)
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedForumLevel('secondaire')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer ${
                    selectedForumLevel === 'secondaire'
                      ? 'bg-blue-600 text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  Espace Élèves (Secondaire)
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedForumLevel('pro')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer ${
                    selectedForumLevel === 'pro'
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  Espace Pro & État (Université)
                </button>
              </div>

              {/* Moderation safety notice */}
              <div className="p-3 bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-900 rounded-xl text-[11px] text-blue-800 dark:text-blue-300 flex items-center gap-2">
                <Shield className="w-4 h-4 text-blue-600 shrink-0" />
                <span>
                  Modération active et bienveillante. Aucun contenu commercial ou inapproprié n’est toléré. Les questions d'élèves reçoivent l’aide de pairs et de tuteurs certifiés.
                </span>
              </div>

              {/* Message form */}
              <form onSubmit={handlePostMessage} className="flex gap-2">
                <input
                  type="text"
                  value={newMsgText}
                  onChange={(e) => setNewMsgText(e.target.value)}
                  placeholder={`Poser une question ou partager une astuce dans l’${
                    selectedForumLevel === 'enfants'
                      ? 'Espace Enfants'
                      : selectedForumLevel === 'secondaire'
                      ? 'Espace Élèves'
                      : 'Espace Pro'
                  }...`}
                  className="flex-1 px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white"
                />
                <button
                  type="submit"
                  className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" /> Publier
                </button>
              </form>

              {/* Messages list */}
              <div className="space-y-3 pt-2">
                {filteredMessages.map((msg) => (
                  <div
                    key={msg.id}
                    className="p-4 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-xs space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-xs text-slate-900 dark:text-white">
                          {msg.author}
                        </span>
                        <span className="text-[10px] px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300">
                          {msg.role}
                        </span>
                      </div>
                      <span className="text-[10px] text-slate-400">{msg.timeIso}</span>
                    </div>
                    <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                      {msg.text}
                    </p>
                    <div className="flex items-center gap-2 pt-1 text-[11px] text-slate-500">
                      <button
                        type="button"
                        onClick={() => {
                          setMessages((prev) =>
                            prev.map((m) =>
                              m.id === msg.id ? { ...m, upvotes: m.upvotes + 1 } : m
                            )
                          );
                        }}
                        className="hover:text-blue-600 flex items-center gap-1 cursor-pointer"
                      >
                        👍 <span>{msg.upvotes} soutien{msg.upvotes > 1 ? 's' : ''}</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'wiki' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    Fiches de Révision Co-créées (Wiki AEHS)
                  </h3>
                  <p className="text-xs text-slate-500">
                    Synthèses partagées par la communauté d’apprenants et tuteurs.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsAddingSheet(!isAddingSheet)}
                  className="px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Proposer une fiche
                </button>
              </div>

              {isAddingSheet && (
                <form
                  onSubmit={handleCreateSheet}
                  className="p-4 rounded-2xl bg-blue-50/60 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900 space-y-3 animate-fadeIn"
                >
                  <h4 className="text-xs font-bold text-blue-900 dark:text-blue-200 uppercase tracking-wide">
                    Nouvelle fiche collaborative
                  </h4>
                  <input
                    type="text"
                    value={newSheetTitle}
                    onChange={(e) => setNewSheetTitle(e.target.value)}
                    placeholder="Titre de la fiche (ex: Les amortissements dégressifs SYSCOHADA)..."
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white"
                  />
                  <textarea
                    rows={3}
                    value={newSheetSummary}
                    onChange={(e) => setNewSheetSummary(e.target.value)}
                    placeholder="Résumé clé, formules, points d'attention et conseils d'examen..."
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white"
                  />
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setIsAddingSheet(false)}
                      className="px-3 py-1.5 rounded-xl bg-slate-200 dark:bg-slate-800 text-xs cursor-pointer"
                    >
                      Annuler
                    </button>
                    <button
                      type="submit"
                      className="px-4 py-1.5 rounded-xl bg-blue-600 text-white text-xs font-bold cursor-pointer"
                    >
                      Enregistrer la fiche (+15 Coins)
                    </button>
                  </div>
                </form>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {filteredSheets.map((sheet) => (
                  <div
                    key={sheet.id}
                    className="p-4 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-xs space-y-2 flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between text-[10px] text-blue-600 dark:text-blue-400 font-semibold mb-1">
                        <span>{sheet.subject}</span>
                        <span className="text-slate-400">
                          {sheet.contributorsCount} contributeur{sheet.contributorsCount > 1 ? 's' : ''}
                        </span>
                      </div>
                      <h4 className="font-bold text-xs sm:text-sm text-slate-900 dark:text-white">
                        {sheet.title}
                      </h4>
                      <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 leading-relaxed line-clamp-3">
                        {sheet.summary}
                      </p>
                    </div>

                    <div className="pt-2 flex items-center justify-between border-t border-slate-100 dark:border-slate-700/60 text-[11px]">
                      <span className="text-emerald-600 dark:text-emerald-400 font-medium">
                        ✓ Conforme programme officiel
                      </span>
                      <button
                        type="button"
                        onClick={() => setPreviewSheet(sheet)}
                        className="text-blue-600 hover:underline font-semibold cursor-pointer"
                      >
                        Consulter
                      </button>
                    </div>
                  </div>
                ))}
              </div>
              {previewSheet && (
                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-blue-300 dark:border-blue-700 space-y-2 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-sm text-slate-900 dark:text-white">
                      {previewSheet.title}
                    </span>
                    <button
                      type="button"
                      onClick={() => setPreviewSheet(null)}
                      className="text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                    >
                      Fermer
                    </button>
                  </div>
                  <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                    {previewSheet.summary}
                  </p>
                </div>
              )}
            </div>
          )}

          {activeTab === 'pair' && (
            <div className="space-y-5 text-xs">
              <div className="p-4 rounded-2xl bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900 space-y-1.5">
                <div className="font-bold text-sm text-blue-900 dark:text-blue-200 flex items-center gap-2">
                  <Shield className="w-4 h-4" />
                  <span>Apprentissage en Binôme &amp; Mentorat Peer-to-Peer</span>
                </div>
                <p className="text-slate-700 dark:text-slate-300">
                  {life.isMinorProtected
                    ? 'Mode Enfant Protégé : seuls les défis guidés et tuteurs certifiés AEHS sont proposés, sans mise en relation directe externe.'
                    : 'Travaillez en binôme de même niveau sur des défis chronométrés et partagez vos explications étape par étape.'}
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {[
                  {
                    id: 'pair_1',
                    mentor: life.isMinorProtected ? 'Atelier Guidé AEHS #1' : 'Sarah K. · Mentor L3 Finance',
                    topic: 'Quiz croisé 5 questions sans notes',
                    duration: '15 min',
                  },
                  {
                    id: 'pair_2',
                    mentor: life.isMinorProtected ? 'Atelier Guidé AEHS #2' : 'Jonas M. · Mentor SYSCOHADA',
                    topic: 'Vérification mutuelle d’un bilan ou exercice',
                    duration: '20 min',
                  },
                ].map((pair) => {
                  const isJoined = pairedMentorName === pair.mentor;
                  return (
                    <div
                      key={pair.id}
                      className="p-4 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 space-y-2"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-sm text-slate-900 dark:text-white">
                          {pair.mentor}
                        </span>
                        <span className="font-mono text-[11px] text-blue-600 dark:text-blue-400">
                          {pair.duration}
                        </span>
                      </div>
                      <p className="text-slate-600 dark:text-slate-300">{pair.topic}</p>
                      <button
                        type="button"
                        onClick={() => {
                          setPairedMentorName(pair.mentor);
                          setActiveTab('pomodoro');
                        }}
                        className="w-full py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold cursor-pointer"
                      >
                        {isJoined ? 'Session active' : 'Démarrer le binôme Pomodoro'}
                      </button>
                    </div>
                  );
                })}
              </div>

              <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-2.5">
                <div className="font-bold text-sm text-slate-900 dark:text-white">
                  Défis Collaboratifs du Jour
                </div>
                {[
                  { id: 'c1', label: 'Expliquer une notion à voix haute avec ses propres mots' },
                  { id: 'c2', label: 'Corriger une erreur type ensemble sans consulter la solution' },
                  { id: 'c3', label: 'Compléter un cycle Pomodoro de 25 min sans distraction' },
                ].map((ch) => {
                  const checked = selectedPairChallengeIds.includes(ch.id);
                  return (
                    <button
                      key={ch.id}
                      type="button"
                      onClick={() =>
                        setSelectedPairChallengeIds((prev) =>
                          prev.includes(ch.id) ? prev.filter((x) => x !== ch.id) : [...prev, ch.id]
                        )
                      }
                      className={`w-full p-3 rounded-xl border text-left flex items-center gap-2.5 cursor-pointer ${
                        checked
                          ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-400 text-emerald-900 dark:text-emerald-200 font-semibold'
                          : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200'
                      }`}
                    >
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      <span>{ch.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
