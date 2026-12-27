export interface DocumentSectionChunk {
  index: number;
  heading: string;
  text: string;
  wordCount: number;
  charCount: number;
}

export interface SectionEvaluationResult {
  index: number;
  heading: string;
  wordCount: number;
  scorePct: number;
  strengths: string[];
  gaps: string[];
  source: 'openai' | 'deepseek' | 'openrouter' | 'gemini' | 'groq' | 'deepinfra' | 'deterministic';
}

export interface LongDocConsistencyReport {
  totalSections: number;
  totalWords: number;
  estimatedPages: number;
  duplicateHeadings: string[];
  missingKeySections: string[];
  numericMentionsCount: number;
  consistencyScorePct: number;
  notes: string[];
}

export const LONG_DOC_MAX_CHARS = 2_400_000; // ~600-800 dense pages of plain text (explicit technical bound)
export const SECTION_CHUNK_TARGET_CHARS = 6_000;

/**
 * Extract structured sections from a plain text or markdown document of arbitrary size
 * (up to LONG_DOC_MAX_CHARS) without silent truncation at 12,000 characters.
 */
export function extractDocumentSections(
  rawText: string,
  expectedSections: string[] = []
): {
  sections: DocumentSectionChunk[];
  wasCapped: boolean;
  originalLength: number;
  totalWords: number;
  estimatedPages: number;
} {
  const safeRaw = String(rawText || '').replace(/\r\n/g, '\n');
  const originalLength = safeRaw.length;
  const wasCapped = originalLength > LONG_DOC_MAX_CHARS;
  const text = wasCapped ? safeRaw.slice(0, LONG_DOC_MAX_CHARS) : safeRaw;

  const lines = text.split('\n');
  const rawSections: Array<{ heading: string; buffer: string[] }> = [];
  let currentHeading = 'Introduction / Corps initial';
  let currentBuffer: string[] = [];

  const headingRegex = /^(?:#{1,4}\s+.+|(?:CHAPITRE|SECTION|PARTIE|ANNEXE|CONCLUSION|INTRODUCTION|\d+(?:\.\d+){0,2}[.)])\s+.+)$/i;

  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed.length >= 4 && trimmed.length <= 140 && headingRegex.test(trimmed)) {
      if (currentBuffer.join('\n').trim().length > 0) {
        rawSections.push({ heading: currentHeading, buffer: currentBuffer });
      }
      currentHeading = trimmed.replace(/^#{1,4}\s+/, '').trim();
      currentBuffer = [];
    } else {
      currentBuffer.push(line);
    }
  }
  if (currentBuffer.join('\n').trim().length > 0 || rawSections.length === 0) {
    rawSections.push({ heading: currentHeading, buffer: currentBuffer });
  }

  // Split oversized sections into deterministic sub-chunks so every page is read and scored
  const sections: DocumentSectionChunk[] = [];
  let idx = 0;
  for (const sec of rawSections) {
    const body = sec.buffer.join('\n').trim();
    if (!body && rawSections.length > 1) continue;
    if (body.length <= SECTION_CHUNK_TARGET_CHARS) {
      const words = body.split(/\s+/).filter(Boolean).length;
      sections.push({
        index: idx++,
        heading: sec.heading,
        text: body,
        wordCount: words,
        charCount: body.length,
      });
    } else {
      let offset = 0;
      let part = 1;
      while (offset < body.length) {
        let end = Math.min(body.length, offset + SECTION_CHUNK_TARGET_CHARS);
        if (end < body.length) {
          const nextBreak = body.lastIndexOf('\n', end);
          if (nextBreak > offset + SECTION_CHUNK_TARGET_CHARS * 0.6) {
            end = nextBreak;
          }
        }
        const slice = body.slice(offset, end).trim();
        const words = slice.split(/\s+/).filter(Boolean).length;
        sections.push({
          index: idx++,
          heading: `${sec.heading} (Partie ${part})`,
          text: slice,
          wordCount: words,
          charCount: slice.length,
        });
        offset = end;
        part += 1;
      }
    }
  }

  const totalWords = sections.reduce((sum, s) => sum + s.wordCount, 0);
  const estimatedPages = Math.max(1, Math.ceil(totalWords / 350));

  // Suppress unused param warning while documenting expectedSections usage in checkGlobalConsistency
  void expectedSections;

  return { sections, wasCapped, originalLength, totalWords, estimatedPages };
}

/**
 * Deterministic global consistency pass checking structure, duplicates, numeric traceability,
 * and coverage of expected academic sections.
 */
export function runGlobalConsistencyCheck(
  sections: DocumentSectionChunk[],
  expectedSections: string[] = []
): LongDocConsistencyReport {
  const totalWords = sections.reduce((sum, s) => sum + s.wordCount, 0);
  const estimatedPages = Math.max(1, Math.ceil(totalWords / 350));
  const headingSeen = new Map<string, number>();
  const duplicateHeadings: string[] = [];

  for (const s of sections) {
    const base = s.heading.replace(/\s*\(Partie\s+\d+\)$/i, '').toLowerCase().trim();
    const prev = headingSeen.get(base) || 0;
    headingSeen.set(base, prev + 1);
    if (prev === 1) duplicateHeadings.push(base);
  }

  const fullLower = sections
    .map((s) => `${s.heading}\n${s.text}`)
    .join('\n')
    .toLowerCase();

  const missingKeySections = expectedSections.filter((req) => {
    const norm = req
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .trim();
    const hay = fullLower
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');
    return norm.length >= 3 && !hay.includes(norm);
  });

  const numericMentionsCount = (
    fullLower.match(/\b\d[\d\s.,]*(?:%|cdf|fc|usd|\$|€|ans?|mois|jours?)\b/gi) || []
  ).length;

  let consistencyScorePct = 100;
  const notes: string[] = [];

  if (missingKeySections.length > 0) {
    consistencyScorePct -= Math.min(35, missingKeySections.length * 10);
    notes.push(`Sections attendues non détectées : ${missingKeySections.join(', ')}.`);
  }
  if (duplicateHeadings.length > 0) {
    consistencyScorePct -= Math.min(15, duplicateHeadings.length * 5);
    notes.push(`Titres dupliqués repérés : ${duplicateHeadings.join(', ')}.`);
  }
  if (totalWords < 120) {
    consistencyScorePct -= 20;
    notes.push('Volume rédactionnel très faible pour une analyse approfondie.');
  }
  if (numericMentionsCount === 0 && totalWords > 250) {
    consistencyScorePct -= 10;
    notes.push('Aucune référence chiffrée (montant, %, durée) détectée dans l’ensemble du document.');
  }
  if (notes.length === 0) {
    notes.push('Structure globale cohérente, progression logique et éléments chiffrés présents.');
  }

  return {
    totalSections: sections.length,
    totalWords,
    estimatedPages,
    duplicateHeadings,
    missingKeySections,
    numericMentionsCount,
    consistencyScorePct: Math.max(0, Math.min(100, consistencyScorePct)),
    notes,
  };
}
