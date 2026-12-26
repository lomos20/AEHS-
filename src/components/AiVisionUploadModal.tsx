import React, { useState, useRef } from 'react';
import {
  Camera,
  Upload,
  Sparkles,
  CheckCircle2,
  FileText,
  Calculator,
  BookOpen,
  AlertCircle,
  X,
  RefreshCw,
  Award,
  ChevronRight,
  HelpCircle,
} from 'lucide-react';

interface AiVisionUploadModalProps {
  onClose?: () => void;
  learnerName?: string;
  stageTitle?: string;
}

interface VisionAnalysisResult {
  detectedTitle: string;
  transcribedContent: string;
  isCorrect: boolean;
  scoreOn20: number;
  identifiedErrors: string[];
  pedagogicalExplanation: string;
  nextRecommendedStep: string;
  confidencePct: number;
}

// 1x1 base64 transparent PNG fallback for instant testing
const SAMPLE_IMAGE_BASE64 =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=';

export const AiVisionUploadModal: React.FC<AiVisionUploadModalProps> = ({
  onClose,
  learnerName = 'Élève AEHS',
  stageTitle = 'Cycle Supérieur & Entrepreneuriat',
}) => {
  const [selectedMode, setSelectedMode] = useState<'cahier' | 'calcul' | 'comptabilite'>('cahier');
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<VisionAnalysisResult | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleSelectFile = (file: File) => {
    setErrorMessage(null);
    if (!file.type.startsWith('image/')) {
      setErrorMessage('Veuillez sélectionner un fichier image valide (JPG, PNG ou WEBP).');
      return;
    }
    const reader = new FileReader();
    reader.onload = (e) => {
      const b64 = e.target?.result as string;
      setImagePreview(b64);
    };
    reader.readAsDataURL(file);
  };

  const handleUseSample = (mode: 'cahier' | 'calcul' | 'comptabilite') => {
    setSelectedMode(mode);
    setImagePreview(SAMPLE_IMAGE_BASE64);
    setAnalysisResult(null);
    setErrorMessage(null);
  };

  const handleRunAnalysis = async () => {
    const payloadImage = imagePreview || SAMPLE_IMAGE_BASE64;
    setIsAnalyzing(true);
    setErrorMessage(null);
    setAnalysisResult(null);

    try {
      const res = await fetch('/api/ai/vision-scan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: selectedMode,
          imageBase64: payloadImage,
          learnerName,
          stageTitle,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Erreur lors de l’analyse visuelle IA.');
      }
      setAnalysisResult(data.analysis);
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : 'Impossible de contacter le service de vision IA. Réessayez dans un instant.'
      );
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-950/70 backdrop-blur-xs animate-fadeIn overflow-y-auto">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl w-full max-w-3xl max-h-[90vh] shadow-2xl overflow-y-auto flex flex-col">
        {/* Header */}
        <div className="bg-gradient-to-r from-teal-900 via-cyan-900 to-slate-900 text-white p-5 sm:p-6 rounded-t-3xl relative overflow-hidden shrink-0">
          <div className="flex items-start justify-between relative z-10">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-2 bg-teal-800/80 text-teal-200 px-3 py-1 rounded-full text-xs font-semibold">
                <Sparkles className="w-3.5 h-3.5" /> IA Multimodale Vision
              </div>
              <h2 className="text-xl sm:text-2xl font-bold tracking-tight">
                Correction Visuelle IA : Cahiers, Calculs & Schémas OHADA
              </h2>
              <p className="text-teal-200 text-xs sm:text-sm mt-1 max-w-xl">
                Photographiez votre cahier d'écolier, vos équations manuscrites ou votre bilan comptable. Le modèle analyse l'écriture et vous guide pas-à-pas.
              </p>
            </div>
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors shrink-0"
                aria-label="Fermer"
              >
                <X className="w-5 h-5" />
              </button>
            )}
          </div>
        </div>

        {/* Body */}
        <div className="p-5 sm:p-6 space-y-6 flex-1">
          {/* Mode Selector */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <button
              type="button"
              onClick={() => {
                setSelectedMode('cahier');
                setAnalysisResult(null);
              }}
              className={`p-4 rounded-2xl border text-left transition-all cursor-pointer ${
                selectedMode === 'cahier'
                  ? 'border-teal-500 bg-teal-50/60 dark:bg-teal-950/40 shadow-sm ring-2 ring-teal-500/20'
                  : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-750'
              }`}
            >
              <BookOpen className="w-5 h-5 text-teal-600 mb-1.5" />
              <h4 className="font-bold text-slate-900 dark:text-white text-xs sm:text-sm">
                Cahier & Écriture
              </h4>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-tight">
                Notes cursives, rédaction et dictées.
              </p>
            </button>

            <button
              type="button"
              onClick={() => {
                setSelectedMode('calcul');
                setAnalysisResult(null);
              }}
              className={`p-4 rounded-2xl border text-left transition-all cursor-pointer ${
                selectedMode === 'calcul'
                  ? 'border-teal-500 bg-teal-50/60 dark:bg-teal-950/40 shadow-sm ring-2 ring-teal-500/20'
                  : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-750'
              }`}
            >
              <Calculator className="w-5 h-5 text-teal-600 mb-1.5" />
              <h4 className="font-bold text-slate-900 dark:text-white text-xs sm:text-sm">
                Calculs & Équations
              </h4>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-tight">
                Algèbre, signes, intégrales, racines.
              </p>
            </button>

            <button
              type="button"
              onClick={() => {
                setSelectedMode('comptabilite');
                setAnalysisResult(null);
              }}
              className={`p-4 rounded-2xl border text-left transition-all cursor-pointer ${
                selectedMode === 'comptabilite'
                  ? 'border-teal-500 bg-teal-50/60 dark:bg-teal-950/40 shadow-sm ring-2 ring-teal-500/20'
                  : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-750'
              }`}
            >
              <FileText className="w-5 h-5 text-teal-600 mb-1.5" />
              <h4 className="font-bold text-slate-900 dark:text-white text-xs sm:text-sm">
                Bilan SYSCOHADA
              </h4>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-tight">
                Classes 1-9 OHADA & équilibre débit/crédit.
              </p>
            </button>
          </div>

          {/* Upload and Sample Buttons */}
          <div className="border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-2xl p-6 text-center space-y-4 bg-slate-50/50 dark:bg-slate-800/30">
            <input
              type="file"
              ref={fileInputRef}
              accept="image/*"
              capture="environment"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleSelectFile(f);
              }}
            />

            {imagePreview ? (
              <div className="space-y-3">
                <div className="relative inline-block mx-auto max-w-xs rounded-xl overflow-hidden border border-slate-300 dark:border-slate-700 shadow-md">
                  <img
                    src={imagePreview}
                    alt="Aperçu du scan"
                    className="max-h-48 w-auto object-contain bg-slate-900"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setImagePreview(null);
                      setAnalysisResult(null);
                    }}
                    className="absolute top-2 right-2 w-7 h-7 bg-red-600 hover:bg-red-700 text-white rounded-full flex items-center justify-center text-xs shadow-md"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  Image prête pour l'analyse IA.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="w-14 h-14 bg-teal-100 dark:bg-teal-950/80 text-teal-700 dark:text-teal-300 rounded-2xl flex items-center justify-center mx-auto shadow-xs">
                  <Camera className="w-7 h-7" />
                </div>
                <div>
                  <h4 className="font-bold text-slate-900 dark:text-white text-sm">
                    Prendre une photo ou importer un document
                  </h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    Cahiers d'école, feuilles de calculs ou liasses SYSCOHADA.
                  </p>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold shadow-md flex items-center gap-1.5 cursor-pointer"
                  >
                    <Upload className="w-4 h-4" /> Parcourir la caméra / fichiers
                  </button>
                  <button
                    type="button"
                    onClick={() => handleUseSample(selectedMode)}
                    className="px-4 py-2 rounded-xl bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 hover:bg-slate-50 text-slate-700 dark:text-slate-200 text-xs font-medium flex items-center gap-1.5 cursor-pointer"
                  >
                    <Sparkles className="w-4 h-4 text-amber-500" /> Charger un cas d'exemple
                  </button>
                </div>
              </div>
            )}

            <div className="pt-2">
              <button
                type="button"
                disabled={isAnalyzing}
                onClick={handleRunAnalysis}
                className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-gradient-to-r from-teal-600 to-cyan-600 hover:from-teal-700 hover:to-cyan-700 text-white text-xs font-bold shadow-md disabled:opacity-50 transition-all flex items-center justify-center gap-2 mx-auto cursor-pointer"
              >
                {isAnalyzing ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" /> Analyse multimodale en cours...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" /> Décrypter avec Gemini Vision
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Error notice */}
          {errorMessage && (
            <div className="p-4 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-red-700 dark:text-red-300 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Results Display */}
          {analysisResult && (
            <div className="bg-teal-50/80 dark:bg-teal-950/30 border border-teal-200 dark:border-teal-800 rounded-2xl p-5 space-y-4 animate-fadeIn">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-teal-200 dark:border-teal-800">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-teal-600 text-white flex items-center justify-center font-bold text-xs">
                    {analysisResult.scoreOn20}/20
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-900 dark:text-white text-sm">
                      {analysisResult.detectedTitle}
                    </h3>
                    <p className="text-[11px] text-teal-700 dark:text-teal-300">
                      Indice de confiance optique : {analysisResult.confidencePct}%
                    </p>
                  </div>
                </div>

                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-white dark:bg-slate-800 border border-teal-300 dark:border-teal-700 text-teal-800 dark:text-teal-200">
                  <CheckCircle2 className="w-3.5 h-3.5 text-teal-600" />
                  <span>{analysisResult.isCorrect ? 'Validé' : 'À retravailler'}</span>
                </div>
              </div>

              {/* Transcription */}
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wide">
                  Contenu transcrit fidèlement :
                </label>
                <div className="p-3 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 font-mono text-xs text-slate-800 dark:text-slate-200 whitespace-pre-wrap">
                  {analysisResult.transcribedContent}
                </div>
              </div>

              {/* Identified errors */}
              {analysisResult.identifiedErrors.length > 0 && (
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-red-700 dark:text-red-400 uppercase tracking-wide">
                    Points d'attention & erreurs détectées :
                  </label>
                  <ul className="space-y-1">
                    {analysisResult.identifiedErrors.map((err, idx) => (
                      <li
                        key={idx}
                        className="text-xs text-red-800 dark:text-red-300 flex items-start gap-1.5"
                      >
                        <span className="font-bold">•</span>
                        <span>{err}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Pedagogical explanation */}
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-teal-800 dark:text-teal-300 uppercase tracking-wide">
                  Explication pédagogique du Tuteur :
                </label>
                <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed bg-white/70 dark:bg-slate-900/60 p-3 rounded-xl border border-teal-100 dark:border-teal-900">
                  {analysisResult.pedagogicalExplanation}
                </p>
              </div>

              {/* Next step */}
              <div className="flex items-center justify-between gap-3 pt-2 text-xs text-slate-700 dark:text-slate-300">
                <div className="flex items-center gap-1.5 font-medium">
                  <ChevronRight className="w-4 h-4 text-teal-600" />
                  <span>Étape suivante : {analysisResult.nextRecommendedStep}</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
