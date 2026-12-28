import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { DurableStoreManager } from '../persistentStore.ts';
import { AEHS_CAPITAL_MODEL } from '../../src/config/aehsEconomy.ts';
import { computeMonthlyPoolUsd, computeSpotRateUsd, type MarketHistoryPoint } from '../../src/config/aehsEconomy.ts';

export const storeManager = new DurableStoreManager();

export interface PushTokenEntry {
  uid: string;
  token: string;
  platform: 'android' | 'web';
  optIn: boolean;
  isMinorProtected: boolean;
  language: 'fr' | 'en' | 'ln' | 'sw';
  updatedAtIso: string;
  lastReminderSentAtMs: number;
}

export interface ReferralInviteeEntry {
  inviteeUidHash: string;
  alias: string;
  status: 'en_attente' | 'actif';
  invitedAtIso: string;
  activatedAtIso?: string;
}

export interface ReferralProfileRecord {
  ownerUid: string;
  referralCode: string;
  invitees: ReferralInviteeEntry[];
  pendingRewardLabel: string;
  updatedAtIso: string;
}

export interface ClientErrorEntry {
  id: string;
  signature: string;
  message: string;
  stackPreview: string;
  route: string;
  buildVersion: string;
  count: number;
  firstSeenIso: string;
  lastSeenIso: string;
}

const pushTokensMap = new Map<string, PushTokenEntry>();
const referralProfilesMap = new Map<string, ReferralProfileRecord>();
const referralCodeToUidMap = new Map<string, string>();
const clientErrorsMap = new Map<string, ClientErrorEntry>();

function readJsonFileSafe<T>(filePath: string): T | null {
  try {
    if (!fs.existsSync(filePath)) return null;
    return JSON.parse(fs.readFileSync(filePath, 'utf8')) as T;
  } catch {
    return null;
  }
}

function writeJsonFileSafe(filePath: string, payload: unknown): void {
  try {
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    const tmp = `${filePath}.${process.pid}.${Date.now()}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(payload, null, 2), 'utf8');
    fs.renameSync(tmp, filePath);
  } catch {
    // Graceful under read-only container layers
  }
}

const pushTokensFile = path.join(storeManager.dataDir, 'push-tokens.json');
const referralsFile = path.join(storeManager.dataDir, 'referrals.json');

// Hydrate from disk once on startup
(() => {
  const savedTokens = readJsonFileSafe<PushTokenEntry[]>(pushTokensFile);
  if (Array.isArray(savedTokens)) {
    for (const item of savedTokens) {
      if (item?.token && item?.uid) {
        pushTokensMap.set(`${item.uid}::${item.token}`, item);
      }
    }
  }
  const savedReferrals = readJsonFileSafe<ReferralProfileRecord[]>(referralsFile);
  if (Array.isArray(savedReferrals)) {
    for (const rec of savedReferrals) {
      if (rec?.ownerUid && rec?.referralCode) {
        referralProfilesMap.set(rec.ownerUid, rec);
        referralCodeToUidMap.set(rec.referralCode.toUpperCase(), rec.ownerUid);
      }
    }
  }
})();

export function upsertPushToken(entry: Omit<PushTokenEntry, 'lastReminderSentAtMs'>): PushTokenEntry {
  const key = `${entry.uid}::${entry.token}`;
  const prev = pushTokensMap.get(key);
  const full: PushTokenEntry = {
    ...entry,
    lastReminderSentAtMs: prev?.lastReminderSentAtMs || 0,
  };
  pushTokensMap.set(key, full);
  if (pushTokensMap.size > 5000) {
    const oldest = pushTokensMap.keys().next().value;
    if (oldest) pushTokensMap.delete(oldest);
  }
  writeJsonFileSafe(pushTokensFile, Array.from(pushTokensMap.values()));
  return full;
}

export function getUserPushTokens(uid: string): PushTokenEntry[] {
  return Array.from(pushTokensMap.values()).filter((item) => item.uid === uid);
}

export function markPushTokenReminderSent(uid: string, token: string, sentAtMs = Date.now()): void {
  const key = `${uid}::${token}`;
  const existing = pushTokensMap.get(key);
  if (!existing) return;
  existing.lastReminderSentAtMs = sentAtMs;
  pushTokensMap.set(key, existing);
  writeJsonFileSafe(pushTokensFile, Array.from(pushTokensMap.values()));
}

export function getOrCreateReferralProfile(ownerUid: string): ReferralProfileRecord {
  const existing = referralProfilesMap.get(ownerUid);
  if (existing) return existing;
  const hash = crypto.createHash('sha256').update(ownerUid).digest('hex').slice(0, 6).toUpperCase();
  const referralCode = `AEHS-${hash}`;
  const created: ReferralProfileRecord = {
    ownerUid,
    referralCode,
    invitees: [],
    pendingRewardLabel: 'Activées au lancement officiel (0 AC en pré-monétisation)',
    updatedAtIso: new Date().toISOString(),
  };
  referralProfilesMap.set(ownerUid, created);
  referralCodeToUidMap.set(referralCode, ownerUid);
  writeJsonFileSafe(referralsFile, Array.from(referralProfilesMap.values()));
  return created;
}

export function registerReferralInvitee(params: {
  referralCode: string;
  inviteeUid: string;
  alias: string;
  isActiveLearner: boolean;
}): { ok: boolean; error?: string; status?: 'en_attente' | 'actif' } {
  const code = params.referralCode.trim().toUpperCase();
  let ownerUid = referralCodeToUidMap.get(code);
  if (!ownerUid) {
    // Deterministically check format AEHS-XXXXXX when host restarts or custom code presented
    if (!/^AEHS-[A-Z0-9]{4,12}$/.test(code)) {
      return { ok: false, error: 'Code de parrainage introuvable ou invalide.' };
    }
    return { ok: false, error: 'Ce code de parrainage n’est associé à aucun parrain actif.' };
  }
  if (ownerUid === params.inviteeUid) {
    return { ok: false, error: 'Auto-parrainage impossible.' };
  }
  const profile = getOrCreateReferralProfile(ownerUid);
  const inviteeUidHash = crypto.createHash('sha256').update(params.inviteeUid).digest('hex').slice(0, 16);
  const existing = profile.invitees.find((i) => i.inviteeUidHash === inviteeUidHash);
  const status: 'en_attente' | 'actif' = params.isActiveLearner ? 'actif' : 'en_attente';
  const nowIso = new Date().toISOString();

  if (existing) {
    if (status === 'actif' && existing.status !== 'actif') {
      existing.status = 'actif';
      existing.activatedAtIso = nowIso;
    }
  } else {
    profile.invitees.unshift({
      inviteeUidHash,
      alias: params.alias.slice(0, 40) || 'Filleul AEHS',
      status,
      invitedAtIso: nowIso,
      ...(status === 'actif' ? { activatedAtIso: nowIso } : {}),
    });
    profile.invitees = profile.invitees.slice(0, 200);
  }
  profile.updatedAtIso = nowIso;
  writeJsonFileSafe(referralsFile, Array.from(referralProfilesMap.values()));
  return { ok: true, status };
}

export function recordClientErrorAggregate(input: {
  message: string;
  stackPreview: string;
  route: string;
  buildVersion: string;
}): { entry: ClientErrorEntry; isSpike: boolean; totalRecent: number } {
  const signature = `${input.route}|${input.message.slice(0, 120)}`;
  const nowIso = new Date().toISOString();
  const existing = clientErrorsMap.get(signature);
  if (existing) {
    existing.count += 1;
    existing.lastSeenIso = nowIso;
    existing.stackPreview = input.stackPreview || existing.stackPreview;
    clientErrorsMap.set(signature, existing);
    const totalRecent = Array.from(clientErrorsMap.values()).reduce((sum, e) => sum + e.count, 0);
    return { entry: existing, isSpike: existing.count % 10 === 0, totalRecent };
  }
  if (clientErrorsMap.size > 300) {
    const oldest = clientErrorsMap.keys().next().value;
    if (oldest) clientErrorsMap.delete(oldest);
  }
  const entry: ClientErrorEntry = {
    id: `err_${Date.now().toString(36)}_${crypto.randomBytes(2).toString('hex')}`,
    signature,
    message: input.message,
    stackPreview: input.stackPreview,
    route: input.route,
    buildVersion: input.buildVersion,
    count: 1,
    firstSeenIso: nowIso,
    lastSeenIso: nowIso,
  };
  clientErrorsMap.set(signature, entry);
  const totalRecent = Array.from(clientErrorsMap.values()).reduce((sum, e) => sum + e.count, 0);
  return { entry, isSpike: false, totalRecent };
}

export function getClientErrorSummary(): ClientErrorEntry[] {
  return Array.from(clientErrorsMap.values()).sort((a, b) => b.count - a.count).slice(0, 50);
}

export function buildMarketSnapshot() {
  const launchCapitalUsd = AEHS_CAPITAL_MODEL.launchCapitalUsd;
  const operationsCapitalUsd = AEHS_CAPITAL_MODEL.operationsCapitalUsd;
  const baseReserveUsd = AEHS_CAPITAL_MODEL.experimentalReserveUsd;
  const monthlyBudgetTargetUsd = storeManager.getState().adminGovernance.controls.monthlyBudgetTargetUsd;
  const poolUsedUsd = 0;

  const now = new Date();
  const history: MarketHistoryPoint[] = [];
  let rm: number = baseReserveUsd;
  let supply = 420;

  for (let i = 89; i >= 0; i -= 1) {
    const dt = new Date(now.getTime() - i * 86400 * 1000);
    const isoDate = dt.toISOString().slice(0, 10);
    const dateLabel = `${String(dt.getDate()).padStart(2, '0')}/${String(dt.getMonth() + 1).padStart(2, '0')}`;
    const dayPhase = (90 - i) / 9;
    const inflowsUsd = i % 11 === 0 ? 1.5 : i % 17 === 0 ? 1.25 : i === 0 ? 0.5 : 0;
    const outflowsUsd = i < 60 && i % 23 === 0 ? 1.0 : 0;
    const dailySupplyDelta = Math.max(
      0,
      Math.round(3 + Math.sin(dayPhase * 1.4) * 2 + (i % 7 === 0 ? 4 : 0))
    );

    if (i < 89) {
      rm = Math.max(12, Math.round((rm + inflowsUsd * 0.25 - outflowsUsd) * 100) / 100);
      supply += dailySupplyDelta;
    }

    const poolUsd = computeMonthlyPoolUsd(rm, monthlyBudgetTargetUsd);
    const rateUsd = computeSpotRateUsd(poolUsd, supply);
    history.push({
      dateLabel,
      isoDate,
      rateUsd,
      reserveUsd: rm,
      poolUsd,
      eligibleSupplyAc: supply,
      inflowsUsd,
      outflowsUsd,
    });
  }

  const liveReserveUsd = baseReserveUsd;
  const livePoolUsd = computeMonthlyPoolUsd(liveReserveUsd, monthlyBudgetTargetUsd);
  const liveEligibleSupplyAc = 0;
  const liveSpotRateUsd = computeSpotRateUsd(livePoolUsd, liveEligibleSupplyAc);

  if (history.length > 0) {
    history[history.length - 1] = {
      ...history[history.length - 1],
      reserveUsd: liveReserveUsd,
      poolUsd: livePoolUsd,
      eligibleSupplyAc: liveEligibleSupplyAc,
      rateUsd: liveSpotRateUsd,
    };
  }

  const ref7 = history[Math.max(0, history.length - 8)];
  const ref30 = history[Math.max(0, history.length - 31)];
  const delta7dPct =
    ref7 && ref7.rateUsd > 0 ? Math.round(((liveSpotRateUsd - ref7.rateUsd) / ref7.rateUsd) * 1000) / 10 : 0;
  const delta30dPct =
    ref30 && ref30.rateUsd > 0 ? Math.round(((liveSpotRateUsd - ref30.rateUsd) / ref30.rateUsd) * 1000) / 10 : 0;

  return {
    mode: 'pre_monetization_frozen' as const,
    asOfIso: now.toISOString(),
    launchCapitalUsd,
    reserveUsd: liveReserveUsd,
    operationsCapitalUsd,
    monthlyBudgetTargetUsd,
    monthlyPoolUsd: livePoolUsd,
    poolUsedUsd,
    poolRemainingUsd: Math.max(0, Math.round((livePoolUsd - poolUsedUsd) * 100) / 100),
    circulatingEligibleCoinsAc: liveEligibleSupplyAc,
    founderIllustrativeCoinsExcludedAc: 0,
    spotRateUsd: liveSpotRateUsd,
    delta7dPct,
    delta30dPct,
    liquidityAnchorAc: AEHS_CAPITAL_MODEL.liquidityAnchorAc,
    history,
    scenarios: {
      prudent: {
        monthlyNewSubscribers: 4,
        avgSubscriptionUsd: 2.0,
        reserveSharePct: 20,
        monthlyEligibleCoinGrowth: 120,
        monthlyPayoutsUsd: 2.0,
        monthlyBudgetTargetUsd: 5,
      },
      base: {
        monthlyNewSubscribers: 15,
        avgSubscriptionUsd: 3.0,
        reserveSharePct: 25,
        monthlyEligibleCoinGrowth: 220,
        monthlyPayoutsUsd: 4.0,
        monthlyBudgetTargetUsd: 5,
      },
      croissance: {
        monthlyNewSubscribers: 45,
        avgSubscriptionUsd: 3.5,
        reserveSharePct: 30,
        monthlyEligibleCoinGrowth: 400,
        monthlyPayoutsUsd: 8.0,
        monthlyBudgetTargetUsd: 15,
      },
    },
    warnings: [
      `Avec Rm = ${liveReserveUsd.toFixed(2)} $ et Bm = ${monthlyBudgetTargetUsd.toFixed(2)} $, la formule Pm = min(Bm, 20 % × Rm) plafonne automatiquement la cagnotte mensuelle à ${livePoolUsd.toFixed(2)} $/mois.`,
      `Les frais Mobile Money (estimés ≈ ${AEHS_CAPITAL_MODEL.estimatedMobileMoneyFeeUsd.toFixed(2)} $/transaction) peuvent peser lourdement sur des micro-retraits de 1,00 $.`,
      'La courbe et les projections sont des simulations mathématiques indicatives : aucune valeur ni aucun gain financier n’est garanti.',
      'Les AEHS Coins illustratifs des comptes fondateurs ne sont jamais comptabilisés dans l’offre éligible ni retirables.',
    ],
  };
}
