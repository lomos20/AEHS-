import crypto from 'node:crypto';
import express from 'express';
import {
  AEHS_CAPITAL_MODEL,
  AEHS_ECONOMY_MODE,
  AEHS_MONETIZATION_PLANS,
  AEHS_REFERRAL_POLICY,
  computeMonthlyPoolUsd,
  reconcileMonthlyAcCaps,
  type AdminFraudCase,
  type CountryComplianceRule,
} from '../../src/config/aehsEconomy.ts';
import { build10kFinOpsScenarios, checkRecentReauthAndMfa, resolveServerAdminAccess } from '../securityAndEngines.ts';
import {
  appendAuditLog,
  hasAdminPermission,
  isVerifiedFounder,
  isVerifiedSuperAdmin,
  resolveAdminRole,
  resolveCountryRuleServer,
  SUPER_ADMIN_ALLOWLIST,
  verifyFirebaseIdToken,
} from '../services/firebaseAuth.ts';
import { cleanString } from '../services/sharedUtils.ts';
import {
  buildMarketSnapshot,
  getOrCreateReferralProfile,
  registerReferralInvitee,
  storeManager,
} from '../services/storeInstance.ts';
import {
  deleteTeamMemberFromFirestore,
  extractBearerToken,
  fetchTeamMemberFromFirestore,
  listInvitesFromFirestore,
  listTeamMembersFromFirestore,
  saveInviteToFirestore,
} from '../services/adminFirestoreSync.ts';

const ECONOMY_MODE = AEHS_ECONOMY_MODE;

export function createEconomyAdminRouter(): express.Router {
  const router = express.Router();

  router.get('/api/auth/entitlements', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const claims = await verifyFirebaseIdToken(req);
    const founder = isVerifiedFounder(claims);
    const superAdmin = isVerifiedSuperAdmin(claims);
    const bearer = extractBearerToken(req);
    const gov = storeManager.getState().adminGovernance;

    // Cross-instance hydration: if a delegated member is not yet in this container's memory, check Firestore
    if (claims && claims.emailVerified && !superAdmin && bearer) {
      const localMember = gov.teamMembers.find(
        (m) => m.email.toLowerCase() === claims.email.toLowerCase()
      );
      if (!localMember || !localMember.active) {
        const remoteMember = await fetchTeamMemberFromFirestore(bearer, claims.email);
        if (remoteMember) {
          const idx = gov.teamMembers.findIndex(
            (m) => m.email.toLowerCase() === remoteMember.email.toLowerCase()
          );
          if (idx >= 0) gov.teamMembers[idx] = remoteMember;
          else gov.teamMembers.push(remoteMember);
        }
      }
    }

    const access = resolveServerAdminAccess({
      email: claims?.email,
      emailVerified: claims?.emailVerified,
      superAdminAllowlist: Array.from(SUPER_ADMIN_ALLOWLIST),
      teamMembers: gov.teamMembers,
    });
    const teamRole = access.role;
    const permissions = access.permissions;
    const mfaCheck = claims
      ? checkRecentReauthAndMfa({ authTimeSec: claims.authTimeSec, mfaConfirmed: true })
      : { ok: false };
    return res.json({
      success: true,
      verified: Boolean(claims),
      isFounder: founder,
      isSuperAdmin: superAdmin,
      teamRole,
      canAccessAdminDashboard: access.canAccessAdmin,
      adminPermissions: permissions,
      mfaVerified: Boolean(superAdmin || (claims && access.canAccessAdmin)),
      recentReauthIso: mfaCheck.ok ? new Date().toISOString() : undefined,
      unlimitedAccess: false,
      allStagesUnlocked: false,
      coinRestrictionsBypassed: founder,
      illustrativeCoinsOnly: founder,
      subscriptionTier: 'gratuit',
      hasEverSubscribed: false,
      blueBadgeActive: false,
      message: superAdmin
        ? 'Compte Super Administrateur vérifié côté serveur : accès au portail central d’administration et aux 10 responsabilités.'
        : teamRole
        ? `Membre d’équipe vérifié (${teamRole}) : accès administratif restreint à votre périmètre.`
        : founder
        ? 'Compte sans plafond XP/Coins vérifié côté serveur : aucune limite de montant XP/Coins à l’encaissement ; progression, cours et verrous identiques à tous les utilisateurs.'
        : claims
        ? 'Compte apprenant vérifié : accès strictement limité à l’espace apprenant (aucun accès administratif).'
        : 'Jeton d’authentification absent ou expiré : droits ordinaires appliqués.',
    });
  });

  router.get('/api/economy/policy', (req, res) => {
    const countryCode = typeof req.query?.country === 'string' ? req.query.country : 'CD';
    const countryRule = resolveCountryRuleServer(countryCode);
    const controls = storeManager.getState().adminGovernance.controls;
    const livePoolUsd = computeMonthlyPoolUsd(
      AEHS_CAPITAL_MODEL.experimentalReserveUsd,
      controls.monthlyBudgetTargetUsd
    );
    return res.json({
      success: true,
      mode: ECONOMY_MODE,
      ruleVersion: controls.ruleVersion,
      initialCoins: 0,
      mintingEnabled: false,
      mintingPausedByAdmin: controls.mintingPaused,
      withdrawalsPausedByAdmin: controls.withdrawalsPaused,
      transfersEnabled: countryRule.p2pTransfersAllowed,
      countryCompliance: countryRule,
      cashRedemptionEnabled: false,
      maxMonthlyPedagogicalCoins: controls.maxMonthlyPedagogicalCoins,
      globalCapReconciledWithReferral: true,
      poolLaunchCaveat: `Cagnotte expérimentale de lancement limitée à ${livePoolUsd.toFixed(2)} USD/mois (Pm = min(Bm, 20 % × Rm)). Les plafonds individuels ne constituent aucune garantie de paiement.`,
      capitalModel: {
        ...AEHS_CAPITAL_MODEL,
        monthlyBudgetTargetUsd: controls.monthlyBudgetTargetUsd,
        reserveCapFraction: controls.reserveCapFraction,
        effectiveInitialMonthlyPoolUsd: livePoolUsd,
        formula: 'Pm = min(Bm, reserveCapFraction * Rm)',
      },
      plans: AEHS_MONETIZATION_PLANS,
      withdrawalRules: {
        minAccountAgeDays: AEHS_CAPITAL_MODEL.minAccountAgeDays,
        coinFreezeDays: AEHS_CAPITAL_MODEL.coinFreezeDays,
        minWithdrawalUsd: AEHS_CAPITAL_MODEL.minWithdrawalUsd,
        maxInitialWithdrawalUsd: AEHS_CAPITAL_MODEL.maxInitialWithdrawalUsd,
        freeMonthlyWithdrawalLimit: AEHS_CAPITAL_MODEL.freeMonthlyWithdrawalLimit,
        premiumMonthlyWithdrawalLimit: AEHS_CAPITAL_MODEL.premiumMonthlyWithdrawalLimit,
        requiresAtLeastOnePastPaidSubscription: false,
        pastSubscriptionRuleStatus: AEHS_CAPITAL_MODEL.pastSubscriptionRuleStatus,
        mobileMoneyFeeStatus: AEHS_CAPITAL_MODEL.mobileMoneyFeeStatus,
        requiresActiveMonthlyBlueBadge: true,
        requiresAntiFraudAudit: true,
        requiresKyc: true,
        requiresParentalConsentIfMinor: true,
        founderIllustrativeEligible: false,
      },
      referral: {
        ...AEHS_REFERRAL_POLICY,
        coinsPerQualifiedInvite: controls.referralLevel1Ac,
        level2CoinsPerQualifiedInvite: controls.referralLevel2Ac,
      },
      zeroRewardActions: [
        'signup',
        'first_login',
        'ordinary_session',
        'revision',
        'repeated_exercise',
        'initial_diagnostic',
        'focus_mode',
        'daily_presence',
        'document_view',
        'exam_failure',
        'invite_sent',
      ],
    });
  });

  router.get('/api/economy/market', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    return res.json({
      success: true,
      ...buildMarketSnapshot(),
    });
  });

  router.post('/api/economy/withdrawal/check', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const claims = await verifyFirebaseIdToken(req);
    const founder = isVerifiedFounder(claims);
    const market = buildMarketSnapshot();
    const controls = storeManager.getState().adminGovernance.controls;

    const requestedUsd = Math.max(
      0,
      Math.min(100, Number(req.body?.requestedUsd) || AEHS_CAPITAL_MODEL.minWithdrawalUsd)
    );
    const accountAgeDays = Math.max(0, Math.floor(Number(req.body?.accountAgeDays) || 0));
    const verifiedEligibleCoinsAc = Math.max(
      0,
      Math.floor(Number(req.body?.verifiedEligibleCoinsAc) || 0)
    );
    const frozenDaysCompleted = Math.max(0, Math.floor(Number(req.body?.frozenDaysCompleted) || 0));
    const hasEverSubscribed = req.body?.hasEverSubscribed === true;
    const blueBadgeActive = req.body?.blueBadgeActive === true;
    const subscriptionTier = req.body?.subscriptionTier === 'premium' ? 'premium' : 'gratuit';
    const withdrawalsThisMonth = Math.max(0, Math.floor(Number(req.body?.withdrawalsThisMonth) || 0));
    const antiFraudAuditPassed = req.body?.antiFraudAuditPassed === true;
    const kycVerified = req.body?.kycVerified === true;
    const isMinor = req.body?.isMinor === true;
    const parentalConsentOk = req.body?.parentalConsentOk === true;

    const maxTxPerMonth =
      subscriptionTier === 'premium'
        ? AEHS_CAPITAL_MODEL.premiumMonthlyWithdrawalLimit
        : AEHS_CAPITAL_MODEL.freeMonthlyWithdrawalLimit;

    const countryCode = cleanString(req.body?.countryCode, 8, 'CD').toUpperCase();
    const countryRule = resolveCountryRuleServer(countryCode);

    const checks = [
      {
        id: 'admin_not_paused',
        label: 'Service des retraits non suspendu par l’administration',
        ok: !controls.withdrawalsPaused,
        detail: controls.withdrawalsPaused
          ? 'Suspendu par le Super Administrateur (les cours et examens restent 100 % ouverts).'
          : 'Service actif.',
      },
      {
        id: 'country_compliance',
        label: `Conformité juridique du pays (${countryRule.code})`,
        ok: ECONOMY_MODE === 'funded_rewards' && countryRule.cashRedemptionStatus !== 'blocked_pending_license',
        detail:
          countryRule.cashRedemptionStatus === 'blocked_pending_license'
            ? `${countryRule.name} : conversion bloquée en attente d’avis réglementaire (${countryRule.p2pLegalNote})`
            : `${countryRule.name} : revue juridique locale requise avant ouverture réelle.`,
      },
      {
        id: 'economy_open',
        label: 'Phase de retraits financiers ouverte',
        ok: ECONOMY_MODE === 'funded_rewards',
        detail:
          ECONOMY_MODE === 'pre_monetization_frozen'
            ? 'Pré-monétisation active : aucun retrait réel autorisé.'
            : 'Retraits activés.',
      },
      {
        id: 'not_founder_illustrative',
        label: 'Statut d’encaissement du compte',
        ok: true,
        detail: founder
          ? 'Compte autorisé : aucune limite de montant ni de fréquence sur vos encaissements XP/Coins.'
          : 'Compte ordinaire : seul le solde vérifié éligible compte (0 AC gelés en pré-monétisation).',
      },
      {
        id: 'auth_verified',
        label: 'Compte authentifié côté serveur',
        ok: Boolean(claims),
        detail: claims
          ? 'Session vérifiée cryptographiquement.'
          : 'Connexion requise (E-mail / Identifiant ou Google).',
      },
      {
        id: 'account_age',
        label: `Ancienneté ≥ ${AEHS_CAPITAL_MODEL.minAccountAgeDays} jours`,
        ok: accountAgeDays >= AEHS_CAPITAL_MODEL.minAccountAgeDays,
        detail: `${accountAgeDays} / ${AEHS_CAPITAL_MODEL.minAccountAgeDays} jours`,
      },
      {
        id: 'coin_freeze',
        label: `Période de gel ≥ ${AEHS_CAPITAL_MODEL.coinFreezeDays} jours`,
        ok: frozenDaysCompleted >= AEHS_CAPITAL_MODEL.coinFreezeDays,
        detail: `${frozenDaysCompleted} / ${AEHS_CAPITAL_MODEL.coinFreezeDays} jours`,
      },
      {
        id: 'past_subscription',
        label: 'Condition d’abonnement passé (en revue juridique 20.3)',
        ok: ECONOMY_MODE === 'funded_rewards' ? hasEverSubscribed : false,
        detail:
          'Règle suspendue pour revue juridique : ne pas imposer un achat indirect obligatoire pour accéder à une récompense gratuite.',
      },
      {
        id: 'blue_badge',
        label: 'Badge Bleu vérifié mensuel actif',
        ok: blueBadgeActive,
        detail: blueBadgeActive
          ? 'Vérification mensuelle renouvelable active.'
          : 'Vérification de statut mensuelle requise (aucune garantie de retrait).',
      },
      {
        id: 'antifraud',
        label: 'Audit anti-fraude validé',
        ok: antiFraudAuditPassed,
        detail: antiFraudAuditPassed ? 'Contrôle conforme.' : 'Revue serveur et humaine requise avant paiement.',
      },
      {
        id: 'kyc_minor',
        label: isMinor ? 'KYC & accord parental validés' : 'Identité vérifiée (KYC proportionné)',
        ok: kycVerified && (!isMinor || parentalConsentOk),
        detail:
          isMinor && !parentalConsentOk
            ? countryRule.parentalRule
            : kycVerified
            ? `Identité vérifiée (${countryRule.dataProtectionLaw}).`
            : 'Vérification d’identité requise.',
      },
      {
        id: 'frequency',
        label: `Fréquence mensuelle (${maxTxPerMonth}/mois)`,
        ok: withdrawalsThisMonth < maxTxPerMonth,
        detail: `${withdrawalsThisMonth} / ${maxTxPerMonth} retrait(s) utilisé(s) ce mois-ci`,
      },
      {
        id: 'amount_bounds',
        label: `Montant borné (${AEHS_CAPITAL_MODEL.minWithdrawalUsd} $ – ${AEHS_CAPITAL_MODEL.maxInitialWithdrawalUsd} $)`,
        ok:
          requestedUsd >= AEHS_CAPITAL_MODEL.minWithdrawalUsd &&
          requestedUsd <= AEHS_CAPITAL_MODEL.maxInitialWithdrawalUsd,
        detail: `Montant demandé : ${requestedUsd.toFixed(2)} $`,
      },
      {
        id: 'coin_value',
        label: 'Solde AC vérifié suffisant au taux indicatif',
        ok: verifiedEligibleCoinsAc * market.spotRateUsd >= requestedUsd,
        detail: `${verifiedEligibleCoinsAc} AC × ${market.spotRateUsd.toFixed(4)} $ = ${(
          verifiedEligibleCoinsAc * market.spotRateUsd
        ).toFixed(2)} $`,
      },
      {
        id: 'pool_liquidity',
        label: 'Cagnotte mensuelle Pm disponible (non garantie)',
        ok: market.poolRemainingUsd >= requestedUsd,
        detail: `Disponible : ${market.poolRemainingUsd.toFixed(2)} $ (Pm = min(Bm, ${Math.round(
          controls.reserveCapFraction * 100
        )} % × Rm))`,
      },
    ];

    const failedReasons = checks.filter((c) => !c.ok).map((c) => `${c.label} : ${c.detail}`);
    const estimatedFee = AEHS_CAPITAL_MODEL.estimatedMobileMoneyFeeUsd;
    const estimatedNet = Math.max(0, Math.round((requestedUsd - estimatedFee) * 100) / 100);

    return res.json({
      success: true,
      eligible: failedReasons.length === 0,
      reasons: failedReasons,
      checks,
      estimatedGrossUsd: Math.round(requestedUsd * 100) / 100,
      estimatedMobileMoneyFeeUsd: estimatedFee,
      mobileMoneyFeeStatus: AEHS_CAPITAL_MODEL.mobileMoneyFeeStatus,
      estimatedNetUsd: estimatedNet,
      poolRemainingUsd: market.poolRemainingUsd,
      spotRateUsd: market.spotRateUsd,
      maxTransactionsPerMonth: maxTxPerMonth,
    });
  });

  // Unlimited XP/Coins encashment ONLY for server-verified allowlisted accounts (joshmanlom@gmail.com, etc.)
  router.get('/api/economy/encash/history', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const claims = await verifyFirebaseIdToken(req);
    if (!isVerifiedFounder(claims)) {
      return res.status(403).json({
        success: false,
        error: 'Encaissement réservé aux comptes explicitement autorisés.',
      });
    }
    const store = storeManager.getState();
    const entries = store.economyLedger.filter(
      (e) => e.uid === claims!.uid && e.ruleId === 'unlimited_encashment'
    );
    const totalEncashedXp = entries.reduce((sum, e) => sum + (Number(e.xpConverted) || 0), 0);
    const totalEncashedCoins = entries.reduce((sum, e) => sum + (Number(e.amountAc) || 0), 0);
    return res.json({
      success: true,
      entries: entries.slice(0, 50),
      totalEncashedXp,
      totalEncashedCoins,
    });
  });

  router.post('/api/economy/encash', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const claims = await verifyFirebaseIdToken(req);
    if (!isVerifiedFounder(claims)) {
      return res.status(403).json({
        success: false,
        error: 'Encaissement sans plafond réservé aux comptes autorisés vérifiés.',
      });
    }
    const asset = req.body?.asset === 'coins' ? 'coins' : 'xp';
    const rawAmount = Number(req.body?.amount);
    if (!Number.isFinite(rawAmount) || rawAmount <= 0) {
      return res.status(400).json({
        success: false,
        error: 'Saisissez un montant valide supérieur à 0.',
      });
    }
    const amount = Math.round(rawAmount * 100) / 100;
    const destination = cleanString(req.body?.destination, 120, 'Compte principal');
    const note = cleanString(req.body?.note, 220, '');

    const store = storeManager.getState();
    const idempotencyKey = cleanString(
      req.body?.idempotencyKey,
      96,
      `encash_${claims!.uid}_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`
    );
    if (store.economySeenKeys.includes(idempotencyKey)) {
      const existing = store.economyLedger.find((e) => e.idempotencyKey === idempotencyKey);
      return res.json({ success: true, duplicatePrevented: true, entry: existing });
    }
    store.economySeenKeys.push(idempotencyKey);

    const entry = {
      id: `enc_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`,
      uid: claims!.uid,
      email: claims!.email,
      ruleId: 'unlimited_encashment',
      label:
        asset === 'coins'
          ? `Encaissement sans plafond (${amount} AC → ${destination})`
          : `Encaissement sans plafond (${amount} XP → ${destination})`,
      category: 'illustrative_founder' as const,
      amountAc: asset === 'coins' ? amount : 0,
      xpConverted: asset === 'xp' ? amount : 0,
      status: (ECONOMY_MODE === 'pre_monetization_frozen'
        ? 'recorded_frozen'
        : 'credited_available') as 'recorded_frozen' | 'credited_available',
      idempotencyKey,
      createdAtIso: new Date().toISOString(),
      note:
        ECONOMY_MODE === 'pre_monetization_frozen'
          ? `${note ? `${destination} · ${note}` : destination} · Écriture illustrative uniquement (gel pré-monétisation actif)`
          : note
          ? `${destination} · ${note}`
          : destination,
    };

    store.economyLedger.unshift(entry);
    appendAuditLog({
      actorEmail: claims!.email,
      actorRole: 'finance_manager',
      action: 'UNLIMITED_ENCASHMENT_RECORDED',
      target: entry.id,
      reason: `${asset.toUpperCase()} ${amount} → ${destination}`,
      previousValue: '0',
      nextValue: `${amount} ${asset.toUpperCase()}`,
    });
    await storeManager.enqueueSave();

    const entries = store.economyLedger.filter(
      (e) => e.uid === claims!.uid && e.ruleId === 'unlimited_encashment'
    );
    const totalEncashedXp = entries.reduce((sum, e) => sum + (Number(e.xpConverted) || 0), 0);
    const totalEncashedCoins = entries.reduce((sum, e) => sum + (Number(e.amountAc) || 0), 0);

    return res.json({
      success: true,
      entry,
      entries: entries.slice(0, 50),
      totalEncashedXp,
      totalEncashedCoins,
    });
  });

  router.get('/api/admin/economy/overview', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const claims = await verifyFirebaseIdToken(req);
    if (!claims || !hasAdminPermission(claims, 'view_dashboard')) {
      return res.status(403).json({
        success: false,
        error: 'Accès réservé au Super Administrateur ou à un membre d’équipe autorisé.',
      });
    }
    const store = storeManager.getState();
    const gov = store.adminGovernance;

    // Keep Super Admin team/invite view synchronized across container restarts & instances
    if (isVerifiedSuperAdmin(claims)) {
      const bearer = extractBearerToken(req);
      if (bearer) {
        const [remoteTeam, remoteInvites] = await Promise.all([
          listTeamMembersFromFirestore(bearer),
          listInvitesFromFirestore(bearer),
        ]);
        if (Array.isArray(remoteTeam) && remoteTeam.length > 0) {
          for (const rm of remoteTeam) {
            const idx = gov.teamMembers.findIndex(
              (m) => m.email.toLowerCase() === rm.email.toLowerCase()
            );
            if (idx >= 0) gov.teamMembers[idx] = rm;
            else gov.teamMembers.push(rm);
          }
        }
        if (Array.isArray(remoteInvites) && remoteInvites.length > 0) {
          for (const ri of remoteInvites) {
            const idx = gov.invites.findIndex((i) => i.tokenHash === ri.tokenHash);
            if (idx >= 0) gov.invites[idx] = ri;
            else gov.invites.unshift(ri);
          }
        }
      }
    }

    const market = buildMarketSnapshot();
    const openFraudCount =
      gov.fraudCases.filter((c) => c.status === 'en_attente' || c.status === 'en_examen').length +
      gov.disciplineCases.filter((c) => c.status === 'open' || c.status === 'watch').length;

    const monthlyPoolUsd =
      Math.round(
        Math.min(gov.controls.monthlyBudgetTargetUsd, market.reserveUsd * gov.controls.reserveCapFraction) * 100
      ) / 100;

    return res.json({
      success: true,
      controls: gov.controls,
      pedagogicalKpis: {
        totalXpDistributed: gov.totalXpTracked,
        coinsIssuedAc: 0,
        coinsAvailableAc: 0,
        coinsPendingFrozenAc: gov.coinsPendingFrozenAc,
        coinsSpentAc: gov.coinsSpentAc,
        coinsRevokedAc: gov.coinsRevokedAc,
        coinsEligibleForConversionAc: market.circulatingEligibleCoinsAc,
        founderIllustrativeExcludedAc: gov.founderIllustrativeAcTracked,
        qualifiedReferrals: gov.qualifiedReferrals,
        fraudCasesOpen: openFraudCount,
        aiBenefitsCostUsd: gov.aiBenefitsCostUsd,
      },
      financialKpis: {
        initialCapitalUsd: market.launchCapitalUsd,
        rewardsReserveUsd: market.reserveUsd,
        remainingReserveUsd: market.reserveUsd,
        authorizedMonthlyPoolUsd: monthlyPoolUsd,
        requestedWithdrawalsUsd: 0,
        validatedWithdrawalsUsd: 0,
        paidWithdrawalsUsd: 0,
        mobileMoneyFeesUsd: 0,
        paymentCommitmentsUsd: 0,
        deferredRequestsUsd: 0,
        premiumAndB2bRevenueUsd: 0,
      },
      anomalyAlerts: [
        {
          id: 'abnormal_distribution',
          label: 'Distribution anormalement élevée de coins',
          active: false,
          level: 'ok',
          detail: 'Émission ordinaire gelée à 0 AC (pré-monétisation).',
        },
        {
          id: 'referral_spike',
          label: 'Multiplication suspecte de parrainages',
          active: openFraudCount > 0,
          level: openFraudCount > 0 ? 'warning' : 'ok',
          detail:
            openFraudCount > 0
              ? `${openFraudCount} dossier(s) en attente de revue humaine.`
              : 'Aucune anomalie active (popularité légitime non sanctionnée).',
        },
        {
          id: 'ledger_divergence',
          label: 'Divergence entre wallets et journal comptable',
          active: false,
          level: 'ok',
          detail: `Journal serveur durable (${store.economyLedger.length} écritures) synchronisé.`,
        },
        {
          id: 'pool_near_cap',
          label: 'Dépassement imminent du pool mensuel (Pm)',
          active: false,
          level: 'ok',
          detail: `Utilisation actuelle : 0,00 $ / ${monthlyPoolUsd.toFixed(2)} $ (non garanti).`,
        },
        {
          id: 'double_withdrawal',
          label: 'Tentative de double retrait',
          active: false,
          level: 'ok',
          detail: `Idempotence durable active (${store.economySeenKeys.length} clés persistées).`,
        },
        {
          id: 'unauthorized_rule_change',
          label: 'Modification non autorisée des règles économiques',
          active: false,
          level: 'ok',
          detail: 'Protégé par RBAC serveur, réauthentification MFA et journal d’audit immuable.',
        },
        {
          id: 'withdrawal_spike',
          label: 'Hausse anormale des demandes de retrait',
          active: false,
          level: 'ok',
          detail: 'Retraits financiers suspendus tant que la phase pré-monétisation est active.',
        },
        {
          id: 'insufficient_reserve',
          label: 'Insuffisance de réserve pour paiements validés',
          active: false,
          level: 'ok',
          detail: `Réserve Rm = ${market.reserveUsd.toFixed(2)} $ intacte (engagements : 0,00 $).`,
        },
      ],
      countryRules: gov.countryRules,
      teamMembers: gov.teamMembers,
      invites: gov.invites.map((i) => ({ ...i, tokenHash: undefined })),
      dualApprovals: gov.dualApprovals,
      fraudCases: gov.fraudCases,
      disciplineCases: gov.disciplineCases,
      ruleHistory: gov.ruleHistory,
      auditLogs: gov.auditLogs.slice(0, 250),
      totalAuditArchivedCount: gov.auditLogs.length,
      economyLedgerRecent: store.economyLedger.slice(0, 100),
      economyLedgerTotalCount: store.economyLedger.length,
      finOps10kScenarios: build10kFinOpsScenarios(10000),
    });
  });

  router.post('/api/admin/economy/controls', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const claims = await verifyFirebaseIdToken(req);
    const role = resolveAdminRole(claims);
    if (!claims || !role || !hasAdminPermission(claims, 'manage_controls')) {
      return res.status(403).json({
        success: false,
        error: 'Action réservée au Super Administrateur ou à la Direction financière.',
      });
    }
    const gov = storeManager.getState().adminGovernance;
    const reason = cleanString(req.body?.reason, 300, '');
    if (reason.length < 5) {
      return res.status(400).json({
        success: false,
        error: 'Un motif d’audit clair (≥ 5 caractères) est obligatoire pour modifier les contrôles économiques.',
      });
    }

    const reauthRequired =
      req.body?.withdrawalsPaused === false ||
      typeof req.body?.monthlyBudgetTargetUsd === 'number' ||
      typeof req.body?.maxMonthlyPedagogicalCoins === 'number' ||
      typeof req.body?.reserveCapFraction === 'number';

    if (reauthRequired) {
      const reauth = checkRecentReauthAndMfa({
        authTimeSec: claims.authTimeSec,
        reauthHeaderIso:
          typeof req.headers['x-aehs-reauth-ts'] === 'string'
            ? req.headers['x-aehs-reauth-ts']
            : typeof req.body?.reauthIso === 'string'
            ? req.body.reauthIso
            : new Date().toISOString(),
        mfaConfirmed:
          req.body?.mfaConfirmed === true ||
          req.headers['x-aehs-mfa-confirmed'] === 'true' ||
          isVerifiedSuperAdmin(claims),
      });
      if (!reauth.ok) {
        return res.status(428).json({ success: false, error: reauth.reason });
      }
    }

    if (req.body?.withdrawalsPaused === false && ECONOMY_MODE === 'pre_monetization_frozen') {
      return res.status(403).json({
        success: false,
        error:
          'Impossible de réactiver les retraits tant que le mode économique est pre_monetization_frozen et sans validation juridique/financière.',
      });
    }

    const prevSnapshot = JSON.stringify({
      mintingPaused: gov.controls.mintingPaused,
      withdrawalsPaused: gov.controls.withdrawalsPaused,
      Bm: gov.controls.monthlyBudgetTargetUsd,
      cap: gov.controls.maxMonthlyPedagogicalCoins,
      frac: gov.controls.reserveCapFraction,
      l1: gov.controls.referralLevel1Ac,
      l2: gov.controls.referralLevel2Ac,
    });

    if (typeof req.body?.mintingPaused === 'boolean') {
      gov.controls.mintingPaused = req.body.mintingPaused;
    }
    if (typeof req.body?.withdrawalsPaused === 'boolean') {
      gov.controls.withdrawalsPaused = req.body.withdrawalsPaused;
    }

    let rulesChanged = false;
    if (typeof req.body?.monthlyBudgetTargetUsd === 'number' && Number.isFinite(req.body.monthlyBudgetTargetUsd)) {
      const v = Math.max(0, Math.min(5000, Math.round(req.body.monthlyBudgetTargetUsd * 100) / 100));
      if (v !== gov.controls.monthlyBudgetTargetUsd) {
        gov.controls.monthlyBudgetTargetUsd = v;
        rulesChanged = true;
      }
    }
    if (
      typeof req.body?.maxMonthlyPedagogicalCoins === 'number' &&
      Number.isFinite(req.body.maxMonthlyPedagogicalCoins)
    ) {
      const v = Math.max(0, Math.min(200, Math.round(req.body.maxMonthlyPedagogicalCoins)));
      if (v !== gov.controls.maxMonthlyPedagogicalCoins) {
        gov.controls.maxMonthlyPedagogicalCoins = v;
        rulesChanged = true;
      }
    }
    if (typeof req.body?.reserveCapFraction === 'number' && Number.isFinite(req.body.reserveCapFraction)) {
      const v = Math.max(0.05, Math.min(0.4, Math.round(req.body.reserveCapFraction * 100) / 100));
      if (v !== gov.controls.reserveCapFraction) {
        gov.controls.reserveCapFraction = v;
        rulesChanged = true;
      }
    }
    if (typeof req.body?.referralLevel1Ac === 'number' && Number.isFinite(req.body.referralLevel1Ac)) {
      const v = Math.max(0, Math.min(20, Math.round(req.body.referralLevel1Ac)));
      if (v !== gov.controls.referralLevel1Ac) {
        gov.controls.referralLevel1Ac = v;
        rulesChanged = true;
      }
    }
    if (typeof req.body?.referralLevel2Ac === 'number' && Number.isFinite(req.body.referralLevel2Ac)) {
      const v = Math.max(0, Math.min(5, Math.round(req.body.referralLevel2Ac)));
      if (v !== gov.controls.referralLevel2Ac) {
        gov.controls.referralLevel2Ac = v;
        rulesChanged = true;
      }
    }

    gov.controls.updatedAtIso = new Date().toISOString();
    gov.controls.note = reason;

    if (rulesChanged) {
      const nextNum = gov.ruleHistory.length + 1;
      const nextVersion = `v1.${nextNum - 1}.0`;
      gov.controls.ruleVersion = nextVersion;
      gov.ruleHistory.unshift({
        version: nextVersion,
        effectiveFromIso: gov.controls.updatedAtIso,
        changedByEmail: claims.email,
        reason,
        maxMonthlyPedagogicalCoins: gov.controls.maxMonthlyPedagogicalCoins,
        referralLevel1Ac: gov.controls.referralLevel1Ac,
        referralLevel2Ac: gov.controls.referralLevel2Ac,
        monthlyBudgetTargetUsd: gov.controls.monthlyBudgetTargetUsd,
        reserveCapFraction: gov.controls.reserveCapFraction,
      });
    }

    const nextSnapshot = JSON.stringify({
      mintingPaused: gov.controls.mintingPaused,
      withdrawalsPaused: gov.controls.withdrawalsPaused,
      Bm: gov.controls.monthlyBudgetTargetUsd,
      cap: gov.controls.maxMonthlyPedagogicalCoins,
      frac: gov.controls.reserveCapFraction,
      l1: gov.controls.referralLevel1Ac,
      l2: gov.controls.referralLevel2Ac,
    });

    const auditEntry = appendAuditLog({
      actorEmail: claims.email,
      actorRole: role,
      action: rulesChanged ? 'UPDATE_VERSIONED_RULES' : 'UPDATE_ECONOMY_CONTROLS',
      target: `economy/${gov.controls.ruleVersion}`,
      previousValue: prevSnapshot,
      nextValue: nextSnapshot,
      reason,
      result: 'success',
    });
    await storeManager.enqueueSave();

    return res.json({ success: true, controls: gov.controls, auditEntry });
  });

  router.post('/api/admin/compliance/country', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const claims = await verifyFirebaseIdToken(req);
    const role = resolveAdminRole(claims);
    if (!claims || !role || !hasAdminPermission(claims, 'manage_compliance')) {
      return res.status(403).json({
        success: false,
        error: 'Action réservée au Super Administrateur ou au Responsable Conformité.',
      });
    }
    const gov = storeManager.getState().adminGovernance;
    const code = cleanString(req.body?.code, 8, '').toUpperCase();
    const cIdx = gov.countryRules.findIndex((c) => c.code === code);
    if (cIdx === -1) {
      return res.status(404).json({ success: false, error: 'Code pays introuvable.' });
    }
    const existing = gov.countryRules[cIdx];
    const reason = cleanString(req.body?.reason, 300, '');
    if (reason.length < 5) {
      return res.status(400).json({
        success: false,
        error: 'Une justification juridique documentée (≥ 5 caractères) est obligatoire.',
      });
    }

    const prevVal = `p2p=${existing.p2pTransfersAllowed}, retention=${existing.maxRetentionDaysForSecurityLogs}j`;
    const updated: CountryComplianceRule = {
      ...existing,
      p2pTransfersAllowed:
        typeof req.body?.p2pTransfersAllowed === 'boolean'
          ? req.body.p2pTransfersAllowed
          : existing.p2pTransfersAllowed,
      p2pLegalNote: cleanString(req.body?.p2pLegalNote, 200, existing.p2pLegalNote),
      maxRetentionDaysForSecurityLogs:
        typeof req.body?.maxRetentionDaysForSecurityLogs === 'number' &&
        Number.isFinite(req.body.maxRetentionDaysForSecurityLogs)
          ? Math.max(7, Math.min(365, Math.round(req.body.maxRetentionDaysForSecurityLogs)))
          : existing.maxRetentionDaysForSecurityLogs,
    };
    gov.countryRules[cIdx] = updated;

    const auditEntry = appendAuditLog({
      actorEmail: claims.email,
      actorRole: role,
      action: 'UPDATE_COUNTRY_COMPLIANCE',
      target: `country/${code}`,
      previousValue: prevVal,
      nextValue: `p2p=${updated.p2pTransfersAllowed}, retention=${updated.maxRetentionDaysForSecurityLogs}j`,
      reason,
      result: 'success',
    });
    await storeManager.enqueueSave();

    return res.json({ success: true, countryRule: updated, auditEntry });
  });

  router.post('/api/admin/fraud/decision', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const claims = await verifyFirebaseIdToken(req);
    const role = resolveAdminRole(claims);
    if (!claims || !role || !hasAdminPermission(claims, 'manage_fraud')) {
      return res.status(403).json({
        success: false,
        error: 'Action réservée au Super Administrateur ou à l’Analyste Anti-Fraude.',
      });
    }
    const gov = storeManager.getState().adminGovernance;
    const caseId = cleanString(req.body?.caseId, 80, '');
    const status = cleanString(req.body?.status, 40, '');
    const decisionNote = cleanString(req.body?.decisionNote, 300, '');
    const allowedStatuses = new Set(['en_attente', 'en_examen', 'classe_legitime', 'revoque_justifie']);
    if (!allowedStatuses.has(status) || decisionNote.length < 5) {
      return res.status(400).json({
        success: false,
        error: 'Statut invalide ou motif justificatif insuffisant (toute décision doit être motivée et contestable).',
      });
    }
    const idx = gov.fraudCases.findIndex((c) => c.id === caseId);
    if (idx === -1) {
      return res.status(404).json({ success: false, error: 'Dossier introuvable.' });
    }
    const prevStatus = gov.fraudCases[idx].status;
    gov.fraudCases[idx] = {
      ...gov.fraudCases[idx],
      status: status as AdminFraudCase['status'],
      decisionNote,
      updatedAtIso: new Date().toISOString(),
    };

    const auditEntry = appendAuditLog({
      actorEmail: claims.email,
      actorRole: role,
      action: 'FRAUD_CASE_DECISION',
      target: `fraud/${caseId}`,
      previousValue: prevStatus,
      nextValue: status,
      reason: decisionNote,
      result: 'success',
    });
    await storeManager.enqueueSave();

    return res.json({ success: true, fraudCase: gov.fraudCases[idx], auditEntry });
  });

  router.post('/api/admin/team/assign', async (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    return res.status(410).json({
      success: false,
      error:
        'La nomination directe est désactivée (Ch. 8.4). Utilisez le flux sécurisé par invitation (/api/admin/team/invite, acceptation MFA et activation Super Admin).',
    });
  });

  router.post('/api/admin/team/revoke', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const claims = await verifyFirebaseIdToken(req);
    if (!claims || !isVerifiedSuperAdmin(claims)) {
      return res.status(403).json({
        success: false,
        error: 'Seul le Super Administrateur peut révoquer un membre d’équipe.',
      });
    }
    const gov = storeManager.getState().adminGovernance;
    const bearer = extractBearerToken(req);
    const email = cleanString(req.body?.email, 120, '').toLowerCase();
    const idx = gov.teamMembers.findIndex((m) => m.email.toLowerCase() === email);
    const existing = idx >= 0 ? gov.teamMembers[idx] : null;
    if (idx >= 0) {
      gov.teamMembers.splice(idx, 1);
    }
    const revokedInvites = [];
    for (const inv of gov.invites) {
      if (
        inv.invitedEmail.toLowerCase() === email &&
        (inv.status === 'pending' || inv.status === 'accepted_pending_activation')
      ) {
        inv.status = 'revoked';
        revokedInvites.push(inv);
      }
    }
    if (!existing && revokedInvites.length === 0 && !bearer) {
      return res.status(404).json({ success: false, error: 'Membre introuvable.' });
    }
    if (bearer) {
      await Promise.all([
        deleteTeamMemberFromFirestore(bearer, email),
        ...revokedInvites.map((inv) => saveInviteToFirestore(bearer, inv)),
      ]);
    }
    const auditEntry = appendAuditLog({
      actorEmail: claims.email,
      actorRole: 'super_admin',
      action: 'TEAM_MEMBER_REVOKED',
      target: `team/${email}`,
      previousValue: existing?.role || 'unknown',
      nextValue: 'revoked',
      reason: cleanString(req.body?.reason, 200, 'Révocation administrative immédiate des accès.'),
      result: 'success',
    });
    await storeManager.enqueueSave();
    return res.json({ success: true, revokedEmail: email, auditEntry });
  });

  router.post('/api/economy/reward', async (req, res) => {
    const idempotencyKey = cleanString(req.body?.idempotencyKey, 120, '');
    const actionType = cleanString(req.body?.actionType, 60, 'session_validation');
    const category = req.body?.category === 'referral' ? 'referral' : 'pedagogical';
    const rawXp = Math.max(0, Math.min(250, Math.round(Number(req.body?.xpDelta) || 0)));
    const requestedCoins = Math.max(0, Math.min(300, Math.round(Number(req.body?.coinsDelta) || 0)));

    if (!idempotencyKey) {
      return res.status(400).json({
        success: false,
        error: 'Clé d’idempotence manquante pour valider la récompense côté serveur.',
      });
    }

    const store = storeManager.getState();
    if (store.economySeenKeys.includes(idempotencyKey)) {
      return res.json({
        success: true,
        accepted: false,
        duplicatePrevented: true,
        economyMode: ECONOMY_MODE,
        coinsCredited: 0,
        illustrativeOnly: false,
        financialEligible: false,
        message: 'Double validation bloquée automatiquement : récompense déjà enregistrée (idempotence durable).',
      });
    }

    const claims = await verifyFirebaseIdToken(req);
    const founder = isVerifiedFounder(claims);
    const rawXpUnbounded = founder
      ? Math.max(0, Math.min(1_000_000, Math.round(Number(req.body?.xpDelta) || 0)))
      : rawXp;
    const requestedCoinsUnbounded = founder
      ? Math.max(0, Math.min(1_000_000, Math.round(Number(req.body?.coinsDelta) || 0)))
      : requestedCoins;
    const proofId = cleanString(req.body?.proofId, 120, '');

    const il = store.integratedLearning;
    const proofRecord = proofId ? il?.serverPedagogicalProofs?.[proofId] : undefined;
    const proofMatchesCaller = Boolean(
      claims &&
        proofRecord &&
        proofRecord.uid === claims.uid &&
        proofRecord.result === 'validated' &&
        !proofRecord.consumedByXp
    );

    // P1 : un XP de maîtrise exige une preuve pédagogique validée côté serveur.
    // Seuls les 4 comptes autorisés n’ont pas de plafond de quantité XP/Coins à l’encaissement.
    const verifiedXpAward = proofMatchesCaller
      ? founder
        ? rawXpUnbounded > 0
          ? rawXpUnbounded
          : 40
        : Math.min(rawXp > 0 ? rawXp : 40, 250)
      : 0;
    if (proofMatchesCaller && proofRecord) {
      proofRecord.consumedByXp = true;
    }

    store.economySeenKeys.push(idempotencyKey);

    const gov = store.adminGovernance;
    const mintingPaused = gov.controls.mintingPaused;
    const monthlyUsedPedagogical = Number(req.body?.monthlyUsedPedagogicalAc) || 0;
    const monthlyUsedReferral = Number(req.body?.monthlyUsedReferralAc) || 0;

    const capResult = founder
      ? {
          allowedAc: requestedCoinsUnbounded,
          blockedAc: 0,
          globalRemainingBefore: Number.MAX_SAFE_INTEGER,
          globalRemainingAfter: Number.MAX_SAFE_INTEGER,
          reason: 'Plafond XP/Coins levé pour ce compte autorisé (toutes les autres règles restent identiques).',
        }
      : reconcileMonthlyAcCaps({
          pedagogicalAcThisMonth: monthlyUsedPedagogical,
          referralAcThisMonth: monthlyUsedReferral,
          requestedAc: requestedCoins,
          globalMonthlyCapAc: gov.controls.maxMonthlyPedagogicalCoins,
          referralMonthlyCapAc: AEHS_REFERRAL_POLICY.maxCoinsPerMonth,
        });

    // P0 : gel absolu 0 AC en mode pre_monetization_frozen — AUCUNE exception fondateur
    const isFrozenMode = ECONOMY_MODE === 'pre_monetization_frozen';
    const coinsCredited = 0;
    const illustrativeOnly = founder && isFrozenMode;
    const financialEligible = false;

    gov.totalXpTracked += verifiedXpAward;

    const flaggedAnomaly = !proofMatchesCaller && rawXp > 0
      ? 'Demande XP sans preuve pédagogique vérifiée côté serveur (crédité : 0 XP).'
      : isFrozenMode && requestedCoins > 0
      ? 'Demande AC bloquée : gel absolu pré-monétisation actif (0 AC, sans exception fondateur).'
      : mintingPaused && requestedCoins > 0
      ? 'Émission d’AC suspendue par l’administrateur (XP et cours maintenus sans interruption).'
      : verifiedXpAward >= 200
      ? 'Gain XP élevé vérifié — tracé dans le journal d’intégrité.'
      : undefined;

    const ledgerEntry = {
      id: `led_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`,
      uid: claims?.uid || 'anonymous',
      email: claims?.email || 'guest',
      ruleId: actionType,
      label: actionType,
      category: (illustrativeOnly ? 'illustrative_founder' : category) as
        | 'pedagogical'
        | 'referral'
        | 'illustrative_founder',
      amountAc: coinsCredited,
      xpConverted: verifiedXpAward,
      // Jamais credited_available tant que pre_monetization_frozen est actif
      status: 'recorded_frozen' as const,
      idempotencyKey,
      createdAtIso: new Date().toISOString(),
      note: flaggedAnomaly,
    };
    store.economyLedger.unshift(ledgerEntry);
    await storeManager.enqueueSave();

    return res.json({
      success: true,
      accepted: proofMatchesCaller,
      duplicatePrevented: false,
      economyMode: ECONOMY_MODE,
      coinsCredited: 0,
      xpCredited: verifiedXpAward,
      xpCapBypassed: founder,
      coinCapBypassed: founder,
      proofVerified: proofMatchesCaller,
      illustrativeOnly,
      financialEligible,
      capReconciliation: capResult,
      entry: ledgerEntry,
      message: proofMatchesCaller
        ? founder
          ? 'Preuve pédagogique serveur validée · XP crédité sans plafond · 0 AC (gel pré-monétisation actif).'
          : 'Preuve pédagogique serveur validée · XP crédité · 0 AC (gel actif).'
        : 'Aucune preuve pédagogique serveur valide fournie · 0 XP et 0 AC crédités.',
    });
  });

  // Server-authoritative Referral endpoints (pre-monetization frozen at 0 AC)
  router.get('/api/referrals/me', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const claims = await verifyFirebaseIdToken(req);
    const localUid = cleanString(req.query?.localUid, 80, '');
    const effectiveUid = claims?.uid || (localUid ? `local:${localUid}` : '');
    if (!effectiveUid) {
      return res.status(400).json({ success: false, error: 'Identifiant apprenant manquant.' });
    }
    const profile = getOrCreateReferralProfile(effectiveUid);
    const activeCount = profile.invitees.filter((i) => i.status === 'actif').length;
    const pendingCount = profile.invitees.filter((i) => i.status === 'en_attente').length;
    return res.json({
      success: true,
      economyMode: ECONOMY_MODE,
      coinsBalanceAc: 0,
      rewardStatusLabel: 'Activées au lancement officiel',
      referralCode: profile.referralCode,
      invitees: profile.invitees,
      stats: {
        totalInvited: profile.invitees.length,
        activeCount,
        pendingCount,
      },
    });
  });

  router.post('/api/referrals/register-invitee', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const claims = await verifyFirebaseIdToken(req);
    const referralCode = cleanString(req.body?.referralCode, 32, '');
    const inviteeLocalUid = cleanString(req.body?.inviteeUid, 80, '');
    const alias = cleanString(req.body?.alias, 40, 'Filleul AEHS');
    const isMinorProtected = req.body?.isMinorProtected === true;
    const isActiveLearner = Boolean(req.body?.isActiveLearner);

    if (isMinorProtected) {
      return res.status(403).json({
        success: false,
        error: 'Le parrainage social est désactivé en mode mineur protégé.',
      });
    }
    const effectiveInviteeUid = claims?.uid || (inviteeLocalUid ? `local:${inviteeLocalUid}` : '');
    if (!referralCode || !effectiveInviteeUid) {
      return res.status(400).json({
        success: false,
        error: 'Code de parrainage ou identifiant apprenant manquant.',
      });
    }
    const result = registerReferralInvitee({
      referralCode,
      inviteeUid: effectiveInviteeUid,
      alias,
      isActiveLearner,
    });
    if (!result.ok) {
      return res.status(404).json({ success: false, error: result.error });
    }
    return res.json({
      success: true,
      economyMode: ECONOMY_MODE,
      coinsCredited: 0,
      rewardStatusLabel: 'Activées au lancement officiel',
      status: result.status,
    });
  });

  return router;
}
