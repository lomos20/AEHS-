/**
 * Utilitaires de grammaire française (accords singulier/pluriel exacts)
 * et formatage du chronomètre Mode Focus.
 */

export function pluralizeFrench(
  value: number,
  singular: string,
  plural?: string
): string {
  const absVal = Math.abs(value);
  // En français, le singulier s'applique pour 0, 1 et les valeurs comprises strictement entre -2 et 2 (-1..1).
  if (absVal < 2) {
    return singular;
  }
  if (plural) {
    return plural;
  }
  return singular.endsWith('s') || singular.endsWith('x') || singular.endsWith('z')
    ? singular
    : `${singular}s`;
}

export function formatFrenchCount(
  value: number,
  singular: string,
  plural?: string,
  locale = 'fr-FR'
): string {
  const word = pluralizeFrench(value, singular, plural);
  return `${value.toLocaleString(locale)} ${word}`;
}

/**
 * Formate une durée en secondes en distinguant jours, heures, minutes et secondes (ex. "1h 23min 05s").
 */
export function formatFocusDuration(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(Number.isFinite(totalSeconds) ? totalSeconds : 0));
  const days = Math.floor(safe / 86400);
  const hours = Math.floor((safe % 86400) / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = safe % 60;
  const pad2 = (n: number) => String(n).padStart(2, '0');

  if (days > 0) {
    return `${days}j ${pad2(hours)}h ${pad2(minutes)}min ${pad2(seconds)}s`;
  }
  if (hours > 0) {
    return `${hours}h ${pad2(minutes)}min ${pad2(seconds)}s`;
  }
  return `${minutes}min ${pad2(seconds)}s`;
}
