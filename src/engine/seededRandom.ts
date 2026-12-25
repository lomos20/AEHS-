export function hashSeed(input: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function mulberry32(a: number): () => number {
  let state = a | 0;
  return () => {
    state |= 0;
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function seededShuffle<T>(arr: readonly T[], seed: number): T[] {
  const rnd = mulberry32(seed);
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Balanced position bag guaranteeing uniform distribution over 0..n-1
 * and enforcing that no position repeats more than twice consecutively.
 */
export class PositionBag {
  private bags = new Map<number, number[]>();
  private lastPos1: number | null = null;
  private lastPos2: number | null = null;
  private drawCount = 0;

  next(n: number, seed: number): number {
    if (n <= 1) return 0;
    let bag = this.bags.get(n);
    if (!bag || bag.length === 0) {
      bag = seededShuffle(
        Array.from({ length: n }, (_, idx) => idx),
        seed ^ (this.drawCount * 2654435761)
      );
      this.bags.set(n, bag);
    }

    // Prevent > 2 consecutive identical positions
    if (this.lastPos1 !== null && this.lastPos1 === this.lastPos2 && bag.length > 1) {
      const forbidden = this.lastPos1;
      const top = bag[bag.length - 1];
      if (top === forbidden) {
        const altIdx = bag.findIndex((p) => p !== forbidden);
        if (altIdx !== -1) {
          const lastIdx = bag.length - 1;
          [bag[altIdx], bag[lastIdx]] = [bag[lastIdx], bag[altIdx]];
        }
      }
    }

    const pos = bag.pop()!;
    this.lastPos2 = this.lastPos1;
    this.lastPos1 = pos;
    this.drawCount++;
    return pos;
  }

  reset() {
    this.bags.clear();
    this.lastPos1 = null;
    this.lastPos2 = null;
    this.drawCount = 0;
  }
}

export function isTerminalSpecialOption(text: string): boolean {
  const lower = text.trim().toLowerCase();
  return (
    lower.startsWith('toutes les réponses') ||
    lower.startsWith('toutes ces réponses') ||
    lower.startsWith('aucune de ces réponses') ||
    lower.startsWith('aucune des réponses') ||
    lower.startsWith('aucune bonne réponse') ||
    lower === 'toutes ces réponses' ||
    lower === 'aucune réponse'
  );
}

/**
 * Places `correct` at `pos` among shuffled `distractors`, while keeping any special
 * terminal option ("Toutes les réponses", "Aucune de ces réponses") at the final index.
 */
export function placeCorrect<T>(
  correct: T,
  distractors: readonly T[],
  pos: number,
  seed: number,
  getText?: (item: T) => string
): { options: T[]; correctIndex: number } {
  const terminalDistractors: T[] = [];
  const regularDistractors: T[] = [];

  for (const d of distractors) {
    const label = getText ? getText(d) : String(d);
    if (isTerminalSpecialOption(label)) {
      terminalDistractors.push(d);
    } else {
      regularDistractors.push(d);
    }
  }

  const shuffledRegular = seededShuffle(regularDistractors, seed);
  const correctIsTerminal = getText
    ? isTerminalSpecialOption(getText(correct))
    : isTerminalSpecialOption(String(correct));

  if (correctIsTerminal) {
    const result = [...shuffledRegular, ...terminalDistractors, correct];
    return { options: result, correctIndex: result.length - 1 };
  }

  const maxPos = shuffledRegular.length;
  const clampedPos = Math.max(0, Math.min(pos, maxPos));
  shuffledRegular.splice(clampedPos, 0, correct);
  const result = [...shuffledRegular, ...terminalDistractors];
  return { options: result, correctIndex: clampedPos };
}
