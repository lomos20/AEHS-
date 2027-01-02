export function isSpeechSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

export function isSpeechRecognitionSupported(): boolean {
  if (typeof window === 'undefined') return false;
  const w = window as unknown as {
    SpeechRecognition?: unknown;
    webkitSpeechRecognition?: unknown;
  };
  return Boolean(w.SpeechRecognition || w.webkitSpeechRecognition);
}

export function stopSpeech(): void {
  if (!isSpeechSupported()) return;
  try {
    if (window.speechSynthesis.speaking || window.speechSynthesis.pending) {
      window.speechSynthesis.cancel();
    }
  } catch {}
}

export function speakText(
  text: string,
  options?: { lang?: 'fr' | 'en' | 'ln' | 'sw'; rate?: number; onEnd?: () => void }
): void {
  if (!isSpeechSupported() || !text.trim()) return;
  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    const bcp47 = options?.lang === 'en' ? 'en-US' : options?.lang === 'sw' ? 'sw-CD' : 'fr-FR';
    utterance.lang = bcp47;
    utterance.rate = options?.rate ?? 0.95;
    utterance.pitch = 1.05;

    const voices = window.speechSynthesis.getVoices();
    const prefix = bcp47.slice(0, 2).toLowerCase();
    const matchedVoice = voices.find((v) => v.lang.toLowerCase().startsWith(prefix));
    if (matchedVoice) {
      utterance.voice = matchedVoice;
    }

    if (options?.onEnd) {
      utterance.onend = options.onEnd;
      utterance.onerror = options.onEnd;
    }
    window.speechSynthesis.speak(utterance);
  } catch {
    options?.onEnd?.();
  }
}

export function speakFrench(
  text: string,
  options?: { rate?: number; onEnd?: () => void }
): void {
  speakText(text, { lang: 'fr', rate: options?.rate, onEnd: options?.onEnd });
}

interface SpeechRecInstance {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: { results: ArrayLike<{ 0: { transcript: string }; isFinal: boolean }> }) => void) | null;
  onerror: ((event: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export function startSpeechRecognition(params: {
  lang?: 'fr' | 'en' | 'ln' | 'sw';
  onTranscript: (text: string, isFinal: boolean) => void;
  onError?: (msg: string) => void;
  onEnd?: () => void;
}): (() => void) | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: new () => SpeechRecInstance;
    webkitSpeechRecognition?: new () => SpeechRecInstance;
  };
  const Ctor = w.SpeechRecognition || w.webkitSpeechRecognition;
  if (!Ctor) {
    params.onError?.('La dictée vocale (STT) n’est pas prise en charge par ce navigateur.');
    return null;
  }

  try {
    const rec = new Ctor();
    rec.lang = params.lang === 'en' ? 'en-US' : params.lang === 'sw' ? 'sw-CD' : 'fr-FR';
    rec.continuous = false;
    rec.interimResults = true;

    rec.onresult = (event) => {
      let transcript = '';
      let finalFlag = false;
      for (let i = 0; i < event.results.length; i++) {
        transcript += event.results[i][0]?.transcript || '';
        if (event.results[i].isFinal) finalFlag = true;
      }
      if (transcript.trim()) {
        params.onTranscript(transcript.trim(), finalFlag);
      }
    };

    rec.onerror = (event) => {
      const code = event?.error || 'unknown';
      params.onError?.(
        code === 'not-allowed'
          ? 'Autorisez le microphone dans votre navigateur pour utiliser la dictée vocale.'
          : 'La dictée vocale s’est arrêtée ou n’a détecté aucune voix.'
      );
      params.onEnd?.();
    };

    rec.onend = () => {
      params.onEnd?.();
    };

    rec.start();
    return () => {
      try {
        rec.stop();
      } catch {}
    };
  } catch {
    params.onError?.('Impossible de démarrer le microphone.');
    return null;
  }
}
