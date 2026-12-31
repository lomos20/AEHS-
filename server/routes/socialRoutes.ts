import crypto from 'node:crypto';
import express from 'express';
import { storeManager } from '../services/storeInstance.ts';
import { verifyFirebaseIdToken } from '../services/firebaseAuth.ts';
import { cleanString } from '../services/sharedUtils.ts';
import { createStrictIpRateLimit } from '../middleware/rateLimit.ts';
import type { SocialFeedItem, SocialUserSnapshot } from '../persistentStore.ts';
import { XP_PENALTY_RULES } from '../../src/engine/xpPenaltyEngine.ts';

export type SocialPeriodId = '12h' | '24h' | 'week' | 'month' | 'year';

const VALID_PERIODS: SocialPeriodId[] = ['12h', '24h', 'week', 'month', 'year'];

function normalizeUsername(raw: unknown): string {
  const s = cleanString(raw, 40, '')
    .toLowerCase()
    .replace(/^@+/, '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9._-]/g, '');
  return s.slice(0, 28);
}

function hashUid(uid: string): string {
  return crypto.createHash('sha256').update(`aehs-social:${uid}`).digest('hex').slice(0, 20);
}

function sanitizeSafePhoto(raw: unknown): string {
  const s = typeof raw === 'string' ? raw.trim() : '';
  if (!s) return '';
  if (/^data:image\/(jpeg|jpg|png|webp);base64,[a-zA-Z0-9+/=]+$/.test(s) && s.length <= 42000) {
    return s;
  }
  try {
    const u = new URL(s);
    if (u.protocol === 'https:') return u.toString().slice(0, 500);
  } catch {}
  return '';
}

function getBucketKeys(nowMs: number = Date.now()): Record<SocialPeriodId, string> {
  const d = new Date(nowMs);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  const half = d.getUTCHours() < 12 ? 'H1' : 'H2';
  const jan1 = Date.UTC(y, 0, 1);
  const weekNum = Math.ceil(((nowMs - jan1) / 86400000 + new Date(jan1).getUTCDay() + 1) / 7);
  return {
    '12h': `${y}-${m}-${day}-${half}`,
    '24h': `${y}-${m}-${day}`,
    week: `${y}-W${String(weekNum).padStart(2, '0')}`,
    month: `${y}-${m}`,
    year: `${y}`,
  };
}

function clampScore(raw: unknown, max = 100): number {
  const n = Number(raw);
  if (!Number.isFinite(n)) return 0;
  return Math.max(0, Math.min(max, Math.round(n)));
}

function computeCompositeScore(s: SocialUserSnapshot, period: SocialPeriodId): number {
  const pm = s.periodMetrics?.[period];
  const xpPart = Math.min(300, Math.round((pm?.xpDelta ?? s.xpTotal) / 10));
  const timePart = Math.min(180, Math.round((pm?.studySecondsDelta ?? s.studySecondsTotal) / 300));
  const iqPart = Math.min(200, Math.round((s.bestIqScore || 0) * 1.1));
  const refPart = Math.min(120, (s.referralCount || 0) * 15);
  const quadAvg = Math.round(
    ((s.masteryScore || 0) + (s.memoryScore || 0) + (s.applyScore || 0) + (s.perfectScore || 0)) / 4
  );
  return xpPart + timePart + iqPart + refPart + quadAvg;
}

function toPublicEntry(s: SocialUserSnapshot, period: SocialPeriodId, metricValue: number, metricLabel: string) {
  const pm = s.periodMetrics?.[period];
  return {
    id: s.key,
    displayName: s.displayName,
    username: s.username,
    photoUrl: s.photoUrl,
    stageOrder: s.stageOrder,
    stageTitle: s.stageTitle,
    registrationAgeYears: s.registrationAgeYears,
    xpTotal: s.xpTotal,
    xpPeriod: pm?.xpDelta ?? s.xpTotal,
    studySecondsTotal: s.studySecondsTotal,
    studySecondsPeriod: pm?.studySecondsDelta ?? s.studySecondsTotal,
    bestIqScore: s.bestIqScore,
    referralCount: s.referralCount,
    masteryScore: s.masteryScore,
    memoryScore: s.memoryScore,
    applyScore: s.applyScore,
    perfectScore: s.perfectScore,
    quadAverage: Math.round(
      ((s.masteryScore || 0) + (s.memoryScore || 0) + (s.applyScore || 0) + (s.perfectScore || 0)) / 4
    ),
    compositeScore: computeCompositeScore(s, period),
    metricValue,
    metricLabel,
    updatedAtIso: s.updatedAtIso,
  };
}

function formatDurationShort(sec: number): string {
  if (sec < 60) return `${sec}s`;
  const hrs = Math.floor(sec / 3600);
  const mins = Math.floor((sec % 3600) / 60);
  if (hrs <= 0) return `${mins} min`;
  return `${hrs}h ${String(mins).padStart(2, '0')}`;
}

export function buildNonFullDeadlinePolicy(registeredCount: number, maxCapacity: number, endsAtIso?: string) {
  const capacity = Math.max(1, maxCapacity);
  const minQuorum = Math.max(2, Math.min(5, Math.ceil(capacity * 0.25)));
  const remainingMs = endsAtIso ? Math.max(0, Date.parse(endsAtIso) - Date.now()) : 0;
  const expired = endsAtIso ? Date.parse(endsAtIso) <= Date.now() : false;
  const fillPct = Math.round((registeredCount / capacity) * 100);
  const isFull = registeredCount >= capacity;
  const quorumMet = registeredCount >= minQuorum;

  if (isFull) {
    return {
      minQuorum,
      fillPct,
      remainingMs,
      expired,
      status: 'complete' as const,
      whyStarts: `Capacité atteinte (${registeredCount}/${capacity} inscrits, 100 %). Le concours démarre immédiatement dans les conditions complètes.`,
      whatHappensNext: 'Les épreuves sont ouvertes avec la totalité de la cagnotte XP prévue.',
    };
  }

  if (quorumMet) {
    return {
      minQuorum,
      fillPct,
      remainingMs,
      expired,
      status: 'quorum_met' as const,
      whyStarts: `Même sans atteindre 100 % (${registeredCount}/${capacity} inscrits), le quorum équitable de ${minQuorum} participants est atteint. Nous démarrons à l’échéance pour respecter l’engagement des apprenants déjà prêts.`,
      whatHappensNext:
        'Le concours démarre automatiquement avec les inscrits présents : la cagnotte XP est ajustée proportionnellement au nombre réel de participants afin de préserver l’équité, sans aucune pénalité.',
    };
  }

  return {
    minQuorum,
    fillPct,
    remainingMs,
    expired,
    status: 'waiting_quorum' as const,
    whyStarts: `À ce stade (${registeredCount}/${capacity} inscrits), le seuil minimal de ${minQuorum} participants n’est pas encore atteint. Il n’est pas lancé prématurément pour garantir une vraie compétition équitable.`,
    whatHappensNext:
      'Si l’échéance expire sous le quorum, le système applique une prolongation unique de 24h et envoie une notification d’invitation. Si le quorum manque encore après 24h, l’édition est reportée au cycle suivant et aucune pénalité n’est appliquée aux inscrits.',
  };
}

export function createSocialRouter(): express.Router {
  const router = express.Router();

  const resolveRateLimit = createStrictIpRateLimit({
    windowMs: 10 * 60 * 1000,
    maxRequests: 25,
    errorMessage: 'Trop de tentatives d’identification. Patientez quelques minutes avant de réessayer.',
  });

  // Bind normalized @username -> caller email (never allows stealing another account's username)
  router.post('/api/auth/register-username', async (req, res) => {
    const claims = await verifyFirebaseIdToken(req);
    if (!claims || !claims.email) {
      return res.status(401).json({ success: false, error: 'Authentification requise.' });
    }
    const username = normalizeUsername(req.body?.username);
    if (username.length < 3) {
      return res.status(400).json({
        success: false,
        error: 'L’identifiant unique doit contenir au moins 3 caractères (lettres, chiffres, point ou tiret).',
      });
    }

    const store = storeManager.getState();
    const map = store.socialHub.usernameEmailMap;
    const existingOwner = map[username];
    if (existingOwner && existingOwner.toLowerCase() !== claims.email.toLowerCase()) {
      return res.status(409).json({
        success: false,
        error: `L’identifiant @${username} est déjà utilisé par un autre compte.`,
      });
    }

    // Free any previous username held by this same email
    for (const [k, v] of Object.entries(map)) {
      if (v.toLowerCase() === claims.email.toLowerCase() && k !== username) {
        delete map[k];
      }
    }
    map[username] = claims.email.toLowerCase();

    // Update caller's social snapshot username if already synced
    const snapKey = hashUid(claims.uid);
    if (store.socialHub.snapshotsByKey[snapKey]) {
      store.socialHub.snapshotsByKey[snapKey].username = username;
      store.socialHub.snapshotsByKey[snapKey].updatedAtIso = new Date().toISOString();
    }

    await storeManager.enqueueSave();
    return res.json({ success: true, username });
  });

  // Rate-limited identifier resolver so @identifiant login & password reset work with Firebase Auth
  router.post('/api/auth/resolve-identifier', resolveRateLimit, (req, res) => {
    const raw = cleanString(req.body?.identifier, 120, '').trim().toLowerCase();
    if (!raw) {
      return res.status(400).json({ success: false, error: 'Veuillez saisir une adresse e-mail ou un @identifiant.' });
    }
    if (raw.includes('@') && !raw.startsWith('@')) {
      const basicEmailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(raw);
      if (!basicEmailOk) {
        return res.status(400).json({ success: false, error: 'Format d’adresse e-mail invalide.' });
      }
      return res.json({ success: true, email: raw, resolvedFrom: 'email' });
    }

    const uname = normalizeUsername(raw);
    const store = storeManager.getState();
    const mapped = store.socialHub.usernameEmailMap[uname];
    if (!mapped) {
      return res.status(404).json({
        success: false,
        error: 'Identifiant introuvable. Essayez votre adresse e-mail ou vérifiez l’orthographe.',
      });
    }
    return res.json({ success: true, email: mapped, resolvedFrom: 'username' });
  });

  // Authenticated sync of safe public metrics for Social Media rankings & AI system feed
  router.post('/api/social/sync', async (req, res) => {
    const claims = await verifyFirebaseIdToken(req);
    if (!claims) {
      return res.status(401).json({ success: false, error: 'Authentification requise.' });
    }

    const body = req.body || {};
    const store = storeManager.getState();
    const key = hashUid(claims.uid);
    const prev = store.socialHub.snapshotsByKey[key];
    const nowIso = new Date().toISOString();
    const buckets = getBucketKeys(Date.now());

    // Keep registrationAgeYears strictly immutable once recorded at sign-up
    const incomingRegAge = Number(body.registrationAgeYears);
    const validIncomingAge =
      Number.isFinite(incomingRegAge) && incomingRegAge >= 2 && incomingRegAge <= 120
        ? Math.floor(incomingRegAge)
        : null;
    const lockedRegAge =
      prev?.registrationAgeYears !== undefined && prev?.registrationAgeYears !== null
        ? prev.registrationAgeYears
        : validIncomingAge;

    const xpTotal = Math.max(0, Math.min(10000000, Math.round(Number(body.xpTotal) || 0)));
    const studySecondsTotal = Math.max(
      prev?.studySecondsTotal || 0,
      Math.min(50000000, Math.round(Number(body.studySecondsTotal) || 0))
    );
    const bestIqScore = Math.max(prev?.bestIqScore || 0, clampScore(body.bestIqScore, 200));
    const referralCount = Math.max(0, Math.min(100000, Math.round(Number(body.referralCount) || 0)));
    const masteryScore = clampScore(body.masteryScore, 100);
    const memoryScore = clampScore(body.memoryScore, 100);
    const applyScore = clampScore(body.applyScore, 100);
    const perfectScore = clampScore(body.perfectScore, 100);
    const displayName = cleanString(body.displayName, 60, prev?.displayName || 'Apprenant AEHS');
    const username = normalizeUsername(body.username || prev?.username || '');
    const stageOrder = Math.max(1, Math.min(16, Math.round(Number(body.stageOrder) || 1)));
    const stageTitle = cleanString(body.stageTitle, 60, prev?.stageTitle || 'Maternelle');
    const photoUrl = sanitizeSafePhoto(body.photoUrl ?? prev?.photoUrl);
    const coverTheme = cleanString(body.coverTheme, 32, prev?.coverTheme || 'cobalt');
    const leaderboardOptIn = body.leaderboardOptIn !== false;

    const prevBaselines = prev?.baselineByBucket || {
      '12h': { bucket: buckets['12h'], xp: 0, studySeconds: 0 },
      '24h': { bucket: buckets['24h'], xp: 0, studySeconds: 0 },
      week: { bucket: buckets.week, xp: 0, studySeconds: 0 },
      month: { bucket: buckets.month, xp: 0, studySeconds: 0 },
      year: { bucket: buckets.year, xp: 0, studySeconds: 0 },
    };

    const nextBaselines = { ...prevBaselines };
    const nextPeriodMetrics = {} as SocialUserSnapshot['periodMetrics'];
    for (const p of VALID_PERIODS) {
      if (nextBaselines[p]?.bucket !== buckets[p]) {
        nextBaselines[p] = {
          bucket: buckets[p],
          xp: prev ? prev.xpTotal : 0,
          studySeconds: prev ? prev.studySecondsTotal : 0,
        };
      }
      const b = nextBaselines[p];
      nextPeriodMetrics[p] = {
        xpDelta: Math.max(0, xpTotal - b.xp),
        studySecondsDelta: Math.max(0, studySecondsTotal - b.studySeconds),
        iqScore: bestIqScore,
        referralCount,
        masteryScore,
        memoryScore,
        applyScore,
        perfectScore,
      };
    }

    // Check real-world global records ("Du jamais vu !") across opted-in users
    const others = Object.values(store.socialHub.snapshotsByKey).filter(
      (s) => s.key !== key && s.leaderboardOptIn
    );
    const highlights = store.socialHub.feedHighlights;
    const pushHighlight = (item: SocialFeedItem) => {
      const dup = highlights.some(
        (h) => h.kind === item.kind && h.actorUsername === item.actorUsername && h.title === item.title
      );
      if (!dup) {
        highlights.unshift(item);
        if (highlights.length > 80) highlights.length = 80;
      }
    };

    if (leaderboardOptIn && others.length > 0) {
      const prevMaxXp = Math.max(...others.map((o) => o.xpTotal));
      if (xpTotal > prevMaxXp && xpTotal >= 100 && (!prev || prev.xpTotal <= prevMaxXp)) {
        pushHighlight({
          id: `hl_xp_${Date.now()}_${key.slice(0, 5)}`,
          kind: 'record_unseen',
          badge: 'Du jamais vu',
          title: `Nouveau record absolu d’XP : ${xpTotal.toLocaleString('fr-FR')} XP`,
          body: `${displayName} (${stageTitle}) vient de battre le record global d’XP enregistré sur la plateforme réelle AEHS.`,
          actorName: displayName,
          actorUsername: username || undefined,
          actorStageTitle: stageTitle,
          metaLine: `Record précédent dépassé (${prevMaxXp.toLocaleString('fr-FR')} XP)`,
          createdAtIso: nowIso,
        });
      }

      const prevMaxIq = Math.max(...others.map((o) => o.bestIqScore));
      if (bestIqScore > prevMaxIq && bestIqScore >= 85 && (!prev || prev.bestIqScore <= prevMaxIq)) {
        pushHighlight({
          id: `hl_iq_${Date.now()}_${key.slice(0, 5)}`,
          kind: 'record_unseen',
          badge: 'Du jamais vu',
          title: `Nouveau sommet QI AEHS : ${bestIqScore}`,
          body: `${displayName} établit la meilleure performance cognitive vérifiée sur l’ensemble des utilisateurs réels.`,
          actorName: displayName,
          actorUsername: username || undefined,
          actorStageTitle: stageTitle,
          metaLine: `Précédent sommet : ${prevMaxIq}`,
          createdAtIso: nowIso,
        });
      }
    }

    const updated: SocialUserSnapshot = {
      key,
      displayName,
      username,
      photoUrl,
      coverTheme,
      stageOrder,
      stageTitle,
      registrationAgeYears: lockedRegAge,
      xpTotal,
      studySecondsTotal,
      bestIqScore,
      referralCount,
      masteryScore,
      memoryScore,
      applyScore,
      perfectScore,
      completedCoursesCount: Math.max(0, Math.round(Number(body.completedCoursesCount) || 0)),
      completedSessionsCount: Math.max(0, Math.round(Number(body.completedSessionsCount) || 0)),
      passedJuriesCount: Math.max(0, Math.round(Number(body.passedJuriesCount) || 0)),
      leaderboardOptIn,
      periodMetrics: nextPeriodMetrics,
      baselineByBucket: nextBaselines,
      updatedAtIso: nowIso,
    };

    store.socialHub.snapshotsByKey[key] = updated;
    await storeManager.enqueueSave();

    return res.json({
      success: true,
      registrationAgeYearsLocked: lockedRegAge,
      snapshotKey: key,
    });
  });

  // Public read-only Social Media overview: ONLY real opted-in users + real competitions + XP rules
  router.get('/api/social/overview', (req, res) => {
    const rawPeriod = String(req.query.period || 'week').toLowerCase() as SocialPeriodId;
    const period: SocialPeriodId = VALID_PERIODS.includes(rawPeriod) ? rawPeriod : 'week';

    const store = storeManager.getState();
    const optedIn = Object.values(store.socialHub.snapshotsByKey).filter((s) => s.leaderboardOptIn);

    const sortBy = (fn: (a: SocialUserSnapshot) => number) =>
      [...optedIn].sort((a, b) => fn(b) - fn(a)).slice(0, 25);

    const rankings = {
      general: sortBy((s) => computeCompositeScore(s, period)).map((s) =>
        toPublicEntry(s, period, computeCompositeScore(s, period), `${computeCompositeScore(s, period)} pts`)
      ),
      xp: sortBy((s) => s.periodMetrics?.[period]?.xpDelta ?? s.xpTotal).map((s) => {
        const val = s.periodMetrics?.[period]?.xpDelta ?? s.xpTotal;
        return toPublicEntry(s, period, val, `${val.toLocaleString('fr-FR')} XP`);
      }),
      studyTime: sortBy((s) => s.periodMetrics?.[period]?.studySecondsDelta ?? s.studySecondsTotal).map((s) => {
        const val = s.periodMetrics?.[period]?.studySecondsDelta ?? s.studySecondsTotal;
        return toPublicEntry(s, period, val, formatDurationShort(val));
      }),
      iq: sortBy((s) => s.bestIqScore).map((s) =>
        toPublicEntry(s, period, s.bestIqScore, s.bestIqScore > 0 ? `QI ${s.bestIqScore}` : 'Non évalué')
      ),
      referrals: sortBy((s) => s.referralCount).map((s) =>
        toPublicEntry(s, period, s.referralCount, `${s.referralCount} invité${s.referralCount > 1 ? 's' : ''}`)
      ),
      masteryApplied: sortBy(
        (s) => s.masteryScore + s.memoryScore + s.applyScore + s.perfectScore
      ).map((s) => {
        const avg = Math.round((s.masteryScore + s.memoryScore + s.applyScore + s.perfectScore) / 4);
        return toPublicEntry(s, period, avg, `${avg}% moyen`);
      }),
      youngestTop: optedIn
        .filter((s) => typeof s.registrationAgeYears === 'number')
        .sort((a, b) => {
          const ageDiff = (a.registrationAgeYears ?? 999) - (b.registrationAgeYears ?? 999);
          if (ageDiff !== 0) return ageDiff;
          return computeCompositeScore(b, period) - computeCompositeScore(a, period);
        })
        .slice(0, 25)
        .map((s) =>
          toPublicEntry(
            s,
            period,
            computeCompositeScore(s, period),
            `${s.registrationAgeYears} ans · ${computeCompositeScore(s, period)} pts`
          )
        ),
      oldestTop: optedIn
        .filter((s) => typeof s.registrationAgeYears === 'number')
        .sort((a, b) => {
          const ageDiff = (b.registrationAgeYears ?? -1) - (a.registrationAgeYears ?? -1);
          if (ageDiff !== 0) return ageDiff;
          return computeCompositeScore(b, period) - computeCompositeScore(a, period);
        })
        .slice(0, 25)
        .map((s) =>
          toPublicEntry(
            s,
            period,
            computeCompositeScore(s, period),
            `${s.registrationAgeYears} ans · ${computeCompositeScore(s, period)} pts`
          )
        ),
    };

    const competitions = store.competitions.editions.map((ed) => {
      const registeredCount = store.competitions.registrations.filter((r) => r.editionId === ed.id).length;
      const deadlinePolicy = buildNonFullDeadlinePolicy(registeredCount, ed.maxCapacity, ed.endsAtIso);
      return {
        id: ed.id,
        title: ed.title,
        frequency: ed.frequency,
        category: ed.category,
        specialty: ed.specialty,
        periodLabel: ed.periodLabel,
        minStageOrder: ed.minStageOrder,
        minMasteryPct: ed.minMasteryPct,
        registeredCount,
        maxCapacity: ed.maxCapacity,
        xpTotalPool: ed.xpTotalPool || 0,
        startsAtIso: ed.startsAtIso || null,
        endsAtIso: ed.endsAtIso || null,
        status: ed.status,
        rulesSummary: ed.rulesSummary,
        deadlinePolicy,
      };
    });

    const periodLabels: Record<SocialPeriodId, string> = {
      '12h': 'Demi-journée (12h)',
      '24h': 'Quotidien (24h)',
      week: 'Semaine',
      month: 'Mois',
      year: 'Année',
    };

    const autoFeed: SocialFeedItem[] = [];

    // 1) Stored real "Du jamais vu !" highlights
    autoFeed.push(...store.socialHub.feedHighlights.slice(0, 15));

    // 2) Live ranking spotlights generated strictly from real users
    if (rankings.general.length > 0) {
      const leader = rankings.general[0];
      autoFeed.push({
        id: `spot_gen_${period}_${leader.id}`,
        kind: 'ranking_spotlight',
        badge: `Top Général · ${periodLabels[period]}`,
        title: `${leader.displayName} mène le classement général`,
        body: `Score composite réel de ${leader.compositeScore} pts (${leader.xpTotal.toLocaleString('fr-FR')} XP, QI ${leader.bestIqScore || '—'}, ${formatDurationShort(leader.studySecondsTotal)} d’étude).`,
        actorName: leader.displayName,
        actorUsername: leader.username || undefined,
        actorStageTitle: leader.stageTitle,
        metaLine: `${optedIn.length} apprenant${optedIn.length > 1 ? 's' : ''} réel${optedIn.length > 1 ? 's' : ''} classé${optedIn.length > 1 ? 's' : ''}`,
        createdAtIso: leader.updatedAtIso,
      });
    }

    if (rankings.youngestTop.length > 0) {
      const y = rankings.youngestTop[0];
      autoFeed.push({
        id: `spot_young_${period}_${y.id}`,
        kind: 'performance',
        badge: 'Plus jeune actif',
        title: `Performance remarquable dès ${y.registrationAgeYears} ans`,
        body: `${y.displayName} (âge d’inscription vérifié : ${y.registrationAgeYears} ans) atteint le palier ${y.stageTitle} avec ${y.xpTotal.toLocaleString('fr-FR')} XP.`,
        actorName: y.displayName,
        actorUsername: y.username || undefined,
        actorStageTitle: y.stageTitle,
        metaLine: 'Âge d’inscription figé (non modifiable)',
        createdAtIso: y.updatedAtIso,
      });
    }

    if (rankings.oldestTop.length > 0 && rankings.oldestTop[0].id !== rankings.youngestTop[0]?.id) {
      const o = rankings.oldestTop[0];
      autoFeed.push({
        id: `spot_old_${period}_${o.id}`,
        kind: 'performance',
        badge: 'Doyen persévérant',
        title: `Apprentissage continu à ${o.registrationAgeYears} ans`,
        body: `${o.displayName} (inscrit à ${o.registrationAgeYears} ans) progresse au palier ${o.stageTitle} avec ${o.quadAverage}% de maîtrise moyenne.`,
        actorName: o.displayName,
        actorUsername: o.username || undefined,
        actorStageTitle: o.stageTitle,
        metaLine: 'Âge d’inscription figé (non modifiable)',
        createdAtIso: o.updatedAtIso,
      });
    }

    // 3) Live competition posts with explicit non-100% deadline rule
    for (const c of competitions.slice(0, 5)) {
      autoFeed.push({
        id: `comp_${c.id}`,
        kind: 'competition',
        badge: `${c.category} · ${c.registeredCount}/${c.maxCapacity}`,
        title: c.title,
        body: `${c.deadlinePolicy.whyStarts} ${c.deadlinePolicy.whatHappensNext}`,
        metaLine: `${c.periodLabel} · Cagnotte ${c.xpTotalPool.toLocaleString('fr-FR')} XP`,
        createdAtIso: c.startsAtIso || new Date().toISOString(),
      });
    }

    // 4) Transparent XP loss reminder from system
    autoFeed.push({
      id: 'sys_xp_rules_notice',
      kind: 'xp_rule',
      badge: 'Équité & Discipline',
      title: 'Règles de perte d’XP actives pour tous les comptes',
      body: 'Afin d’éviter toute accumulation passive, l’inactivité prolongée (3+ jours hors pause justifiée), les révisions espacées ignorées, les abandons d’épreuve et les échecs sous 65 % entraînent des déductions d’XP transparentes. L’XP ne descend jamais sous 0 et aucun diplôme acquis n’est retiré.',
      metaLine: `${XP_PENALTY_RULES.length} règles publiques consultables dans l’onglet Concours & Règles XP`,
      createdAtIso: new Date().toISOString(),
    });

    autoFeed.sort((a, b) => Date.parse(b.createdAtIso) - Date.parse(a.createdAtIso));

    return res.json({
      success: true,
      period,
      readOnlyForUsers: true,
      totalOptedInUsers: optedIn.length,
      rankings,
      competitions,
      feed: autoFeed.slice(0, 30),
      xpPenaltyRules: XP_PENALTY_RULES,
      generatedAtIso: new Date().toISOString(),
    });
  });

  return router;
}
