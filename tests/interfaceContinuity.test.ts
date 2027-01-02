import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  DEFAULT_INTERFACE_PREFERENCES,
  applyInterfacePreferencesToDom,
  mapFontScaleToTextScale,
  mapTextScaleToFontScale,
  mergeInterfaceProfiles,
  migrateInterfacePreferences,
} from '../src/utils/interfacePreferences.ts';

const ROOT = process.cwd();

describe('Interface Continuity, Economy Freeze & Streak Honesty', () => {
  it('migrates legacy or partial interface preference payloads safely', () => {
    const empty = migrateInterfacePreferences(null);
    assert.deepEqual(empty, DEFAULT_INTERFACE_PREFERENCES);

    const partial = migrateInterfacePreferences({
      textScale: 'extra-large',
      navigationLayout: 'bottom',
      preferredView: 'list',
      reducedMotion: 1,
    });
    assert.equal(partial.textScale, 'extra-large');
    assert.equal(partial.navigationLayout, 'bottom');
    assert.equal(partial.preferredView, 'list');
    assert.equal(partial.reducedMotion, true);
    assert.equal(partial.contentDensity, 'comfortable');
    assert.equal(partial.profileVersion, 1);
  });

  it('merges multi-device profiles deterministically by updatedAt and preserves previous for restore', () => {
    const local = {
      current: { ...DEFAULT_INTERFACE_PREFERENCES, textScale: 'normal' as const },
      updatedAt: 1000,
    };
    const remoteNewer = {
      current: {
        ...DEFAULT_INTERFACE_PREFERENCES,
        textScale: 'large' as const,
        preferredView: 'list' as const,
        reducedMotion: true,
      },
      updatedAt: 2000,
    };
    const mergedRemoteWins = mergeInterfaceProfiles(local, remoteNewer);
    assert.equal(mergedRemoteWins.updatedAt, 2000);
    assert.equal(mergedRemoteWins.current.textScale, 'large');
    assert.equal(mergedRemoteWins.current.preferredView, 'list');
    assert.equal(mergedRemoteWins.current.reducedMotion, true);
    assert.equal(mergedRemoteWins.previous?.textScale, 'normal');

    const localNewer = {
      current: { ...DEFAULT_INTERFACE_PREFERENCES, contentDensity: 'compact' as const },
      updatedAt: 3000,
    };
    const mergedLocalWins = mergeInterfaceProfiles(localNewer, remoteNewer);
    assert.equal(mergedLocalWins.updatedAt, 3000);
    assert.equal(mergedLocalWins.current.contentDensity, 'compact');
    assert.equal(mergedLocalWins.previous?.textScale, 'large');
  });

  it('maps AccessibilityDrawer fontScale and InterfacePreferences textScale bijectively', () => {
    assert.equal(mapFontScaleToTextScale('normal'), 'normal');
    assert.equal(mapFontScaleToTextScale('large'), 'large');
    assert.equal(mapFontScaleToTextScale('xlarge'), 'extra-large');
    assert.equal(mapTextScaleToFontScale('normal'), 'normal');
    assert.equal(mapTextScaleToFontScale('large'), 'large');
    assert.equal(mapTextScaleToFontScale('extra-large'), 'xlarge');
  });

  it('applyInterfacePreferencesToDom is safe in non-DOM environments', () => {
    assert.doesNotThrow(() => applyInterfacePreferencesToDom(DEFAULT_INTERFACE_PREFERENCES));
  });

  it('economyAdminRoutes enforces recorded_frozen status during pre_monetization_frozen across reward and encashment routes', () => {
    const src = fs.readFileSync(path.join(ROOT, 'server/routes/economyAdminRoutes.ts'), 'utf8');
    assert.match(src, /const coinsCredited = 0;/);
    const encashIdx = src.indexOf("ruleId: 'unlimited_encashment'");
    assert.ok(encashIdx > 0);
    const encashBlock = src.slice(encashIdx, encashIdx + 900);
    assert.match(encashBlock, /ECONOMY_MODE === 'pre_monetization_frozen'/);
    assert.match(encashBlock, /recorded_frozen/);
  });

  it('StreakCard communicates regularity milestones without advertising XP multipliers', () => {
    const src = fs.readFileSync(path.join(ROOT, 'src/components/StreakCard.tsx'), 'utf8');
    assert.doesNotMatch(src, /1\.1x XP|1\.25x XP|1\.5x XP/);
    assert.match(src, /Régularité/);
    assert.match(src, /Constance/);
    assert.match(src, /Discipline/);
    assert.match(src, /coef\. preuve = 1,0×/);
  });

  it('InterfaceContinuityPanel exposes preferredView selector, profile sync callback, and 4-dimension anti-illusion card', () => {
    const src = fs.readFileSync(path.join(ROOT, 'src/components/InterfaceContinuityPanel.tsx'), 'utf8');
    assert.match(src, /preferredView/);
    assert.match(src, /onProfileChange/);
    assert.match(src, /Anti-illusion de maîtrise/);
    assert.match(src, /1\. Acquisition/);
    assert.match(src, /2\. Rétention/);
    assert.match(src, /3\. Transfert/);
    assert.match(src, /4\. Autonomie/);
  });

  it('keeps src/ free of backdrop-blur classes and visually wires navigationLayout & preferredView', () => {
    const walk = (dir: string, out: string[] = []): string[] => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) walk(full, out);
        else if (/\.(ts|tsx)$/.test(entry.name)) out.push(full);
      }
      return out;
    };
    const blurFiles = walk(path.join(ROOT, 'src')).filter((f) =>
      /backdrop-blur/.test(fs.readFileSync(f, 'utf8'))
    );
    assert.deepEqual(blurFiles, []);

    const studySrc = fs.readFileSync(path.join(ROOT, 'src/components/StudyHubView.tsx'), 'utf8');
    assert.match(studySrc, /preferredView === 'list'/);
    const libSrc = fs.readFileSync(path.join(ROOT, 'src/components/LibraryAndDocsHub.tsx'), 'utf8');
    assert.match(libSrc, /preferredView === 'list'/);
    const appSrc = fs.readFileSync(path.join(ROOT, 'src/App.tsx'), 'utf8');
    assert.match(appSrc, /navigationLayout !== 'bottom'/);
    assert.match(appSrc, /forceVisible=\{life\.interfaceProfile\?\.current\?\.navigationLayout === 'bottom'\}/);
  });

  it('wires uid-scoped mentor chat + transfer check prompt and AdminStudioIntegrityTab', () => {
    const classroomSrc = fs.readFileSync(path.join(ROOT, 'src/components/ClassroomStudio.tsx'), 'utf8');
    assert.match(classroomSrc, /uid \|\| learnerName \|\| 'guest'/);
    assert.match(classroomSrc, /Vérification de transfert/);

    const studioSrc = fs.readFileSync(path.join(ROOT, 'src/components/AdminStudioPanel.tsx'), 'utf8');
    assert.match(studioSrc, /integrity_evidence/);
    assert.match(studioSrc, /AdminStudioIntegrityTab/);

    const integritySrc = fs.readFileSync(path.join(ROOT, 'src/components/AdminStudioIntegrityTab.tsx'), 'utf8');
    assert.match(integritySrc, /computeCognitiveSimilarity/);
    assert.match(integritySrc, /canSelectQuestionForAssessment/);
    assert.match(integritySrc, /EvidenceSufficiencyEngine\.reconcile/);
  });
});
