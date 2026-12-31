import assert from 'node:assert/strict';
import test from 'node:test';
import {
  AEHS_DOMAIN_META,
  AEHS_DOMAINS_ORDER,
  getSpatialAccentHex,
} from '../src/utils/spatialTheme.ts';
import {
  normalizeDomainMastery,
  sanitizeArcadePseudo,
} from '../src/utils/arcadeLeaderboard.ts';

test('spatialTheme exposes all 4 AEHS domains with complete visual metadata', () => {
  assert.equal(AEHS_DOMAINS_ORDER.length, 4);
  for (const domain of AEHS_DOMAINS_ORDER) {
    const meta = AEHS_DOMAIN_META[domain];
    assert.ok(meta.label.length > 0);
    assert.ok(meta.shortLabel.length > 0);
    assert.match(meta.color, /^#[0-9A-Fa-f]{6}$/);
    assert.match(meta.lightInk, /^#[0-9A-Fa-f]{6}$/);
    assert.ok(meta.symbol.length >= 1);
    assert.ok(meta.bgTint.startsWith('rgba('));
  }
});

test('getSpatialAccentHex maps every AEHS section to a valid hex accent color', () => {
  const sections = ['landing', 'onboarding', 'accueil', 'etudier', 'ressources', 'defis', 'plus', 'unknown'];
  for (const section of sections) {
    assert.match(getSpatialAccentHex(section), /^#[0-9A-Fa-f]{6}$/);
  }
  assert.notEqual(getSpatialAccentHex('etudier'), getSpatialAccentHex('defis'));
});

test('sanitizeArcadePseudo strips emails and unsafe chars for zero-PII leaderboards', () => {
  assert.equal(sanitizeArcadePseudo('joshmanlom@gmail.com'), 'joshmanlom');
  assert.equal(sanitizeArcadePseudo('A'), 'Apprenant');
  assert.equal(sanitizeArcadePseudo('  Élève_RD-C 2026!  '), 'Élève_RD-C 2026');
  assert.ok(sanitizeArcadePseudo('X'.repeat(60)).length <= 28);
});

test('normalizeDomainMastery clamps values cleanly into [0, 100]', () => {
  assert.deepEqual(
    normalizeDomainMastery({ langage: 140, logique: -12, economie: 55.6, social: NaN }),
    { langage: 100, logique: 0, economie: 56, social: 0 }
  );
});
