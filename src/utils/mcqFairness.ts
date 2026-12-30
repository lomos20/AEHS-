// Utilitaire partagé anti-biais QCM (zéro dépendance Node, utilisable partout)
// Permet un mélange déterministe des options afin d'éliminer les biais de position
// et signale tout biais de longueur (> 35 % où la bonne réponse est l'option la plus longue).

export interface BalancedOptionItem {
  originalIndex: number;
  label: string;
}

export function getBalancedOptionOrder(optionCount: number, seed: string): number[] {
  const count = Math.max(0, Math.floor(optionCount));
  const order = Array.from({ length: count }, (_, idx) => idx);
  let hash = 2166136261 >>> 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619) >>> 0;
  }
  for (let i = order.length - 1; i > 0; i -= 1) {
    hash = (Math.imul(hash, 1664525) + 1013904223) >>> 0;
    const j = hash % (i + 1);
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order;
}

export function buildBalancedOptions(
  options: string[],
  seed: string
): BalancedOptionItem[] {
  const order = getBalancedOptionOrder(options.length, seed);
  return order.map((originalIndex) => ({
    originalIndex,
    label: options[originalIndex],
  }));
}

export function computeLongestOptionBiasPct(
  items: Array<{ options: string[]; correctIndex: number }>
): number {
  const valid = items.filter((it) => Array.isArray(it.options) && it.options.length >= 2);
  if (valid.length === 0) return 0;
  let hits = 0;
  for (const item of valid) {
    const lengths = item.options.map((o) => String(o || '').trim().length);
    const maxLen = Math.max(...lengths);
    const correctLen = lengths[item.correctIndex] ?? -1;
    if (correctLen === maxLen && lengths.filter((l) => l === maxLen).length === 1) {
      hits += 1;
    }
  }
  return Math.round((hits / valid.length) * 1000) / 10;
}
