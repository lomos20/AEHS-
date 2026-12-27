import React, { useEffect, useRef, useState } from 'react';
import { Mic, MicOff } from 'lucide-react';
import { isSpeechRecognitionSupported, startSpeechRecognition } from '../utils/speech';

interface VoiceMicButtonProps {
  lang?: 'fr' | 'en' | 'ln' | 'sw';
  onTranscript: (text: string) => void;
  onError?: (msg: string) => void;
  label?: string;
  compact?: boolean;
}

export const VoiceMicButton: React.FC<VoiceMicButtonProps> = ({
  lang = 'fr',
  onTranscript,
  onError,
  label = 'Dicter',
  compact = false,
}) => {
  const [listening, setListening] = useState(false);
  const stopRef = useRef<(() => void) | null>(null);
  const supported = isSpeechRecognitionSupported();

  useEffect(() => {
    return () => {
      stopRef.current?.();
      stopRef.current = null;
    };
  }, []);

  if (!supported) return null;

  const toggle = () => {
    if (listening) {
      stopRef.current?.();
      stopRef.current = null;
      setListening(false);
      return;
    }

    setListening(true);
    const stop = startSpeechRecognition({
      lang,
      onTranscript: (text, isFinal) => {
        if (isFinal) {
          onTranscript(text);
        }
      },
      onError: (msg) => {
        setListening(false);
        onError?.(msg);
      },
      onEnd: () => {
        setListening(false);
        stopRef.current = null;
      },
    });
    if (!stop) {
      setListening(false);
    } else {
      stopRef.current = stop;
    }
  };

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={listening ? 'Arrêter la dictée vocale' : 'Démarrer la dictée vocale'}
      title={listening ? 'Cliquez pour arrêter le micro' : 'Dicter à la voix'}
      className={`inline-flex items-center justify-center gap-1.5 rounded-xl border text-xs font-semibold transition-colors cursor-pointer shrink-0 ${
        compact ? 'p-2.5' : 'px-3 py-2'
      } ${
        listening
          ? 'bg-red-600 border-red-600 text-white animate-pulse'
          : 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700'
      }`}
    >
      {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
      {!compact && <span>{listening ? 'Écoute...' : label}</span>}
    </button>
  );
};
