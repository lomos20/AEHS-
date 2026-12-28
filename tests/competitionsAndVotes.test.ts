import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  assignSeatMetadataForInvite,
  computeDynamicCompetitionCapacity,
  computeWeightedVoteTally,
  evaluateCompetitionAttemptImpact,
  finalizeVoteIfDue,
  verifyCompetitionEligibilityServer,
} from '../server/securityAndEngines.ts';
import { buildDefaultCompetitions, migrateStoreData } from '../server/persistentStore.ts';
import { selectCompetitionQuestionsForEdition } from '../src/data/competitionQuestionBank.ts';
import { QPUC_QUESTIONS } from '../src/data/qpucQuestions.ts';
import type { AdminTeamMember, GovernanceVoteRecord } from '../src/config/aehsEconomy.ts';

function makeMember(overrides: Partial<AdminTeamMember> & { email: string; role: AdminTeamMember['role'] }): AdminTeamMember {
  return {
    displayName: overrides.email.split('@')[0],
    assignedByEmail: 'hetek326@gmail.com',
    assignedAtIso: '2026-12-01T00:00:00.000Z',
    active: true,
    status: 'active',
    seatType: 'permanent',
    seatOrder: 1,
    voteWeight: 10,
    ...overrides,
  };
}

describe('Governance Seats & Weighted Voting Engine', () => {
  it('assigns permanent seat to the first invite of a role and non_permanent to subsequent ones', () => {
    const first = assignSeatMetadataForInvite([], 'pedagogical_director');
    assert.equal(first.seatType, 'permanent');
    assert.equal(first.seatOrder, 1);
    assert.equal(first.defaultVoteWeight, 10);

    const existing = [
      makeMember({
        email: 'dir1@aehs.cd',
        role: 'pedagogical_director',
        seatType: 'permanent',
        seatOrder: 1,
        voteWeight: 10,
      }),
    ];
    const second = assignSeatMetadataForInvite(existing, 'pedagogical_director');
    assert.equal(second.seatType, 'non_permanent');
    assert.equal(second.seatOrder, 2);
    assert.equal(second.defaultVoteWeight, 5);

    // Different role starts fresh as permanent
    const firstOps = assignSeatMetadataForInvite(existing, 'operations_director');
    assert.equal(firstOps.seatType, 'permanent');
    assert.equal(firstOps.seatOrder, 1);
  });

  it('computes weighted percentages strictly over cast ballots (partial participation)', () => {
    const voters = [
      makeMember({ email: 'a@aehs.cd', role: 'operations_director', voteWeight: 30 }),
      makeMember({ email: 'b@aehs.cd', role: 'pedagogical_director', voteWeight: 10 }),
      makeMember({ email: 'c@aehs.cd', role: 'finance_manager', voteWeight: 20 }),
      makeMember({ email: 'd@aehs.cd', role: 'security_it', voteWeight: 15 }),
    ];
    const vote: GovernanceVoteRecord = {
      id: 'V-1',
      voteType: 'policy_proposal',
      title: 'Test partial',
      description: 'Test partial weighted participation',
      proposedByEmail: 'hetek326@gmail.com',
      proposedByRole: 'super_admin',
      createdAtIso: '2026-12-01T00:00:00.000Z',
      deadlineIso: '2026-12-10T00:00:00.000Z',
      status: 'open',
      ballots: [
        {
          voterEmail: 'a@aehs.cd',
          voterName: 'A',
          voterRole: 'operations_director',
          seatType: 'permanent',
          weightSnapshot: 30,
          choice: 'pour',
          castAtIso: '2026-12-01T01:00:00.000Z',
        },
        {
          voterEmail: 'b@aehs.cd',
          voterName: 'B',
          voterRole: 'pedagogical_director',
          seatType: 'permanent',
          weightSnapshot: 10,
          choice: 'contre',
          castAtIso: '2026-12-01T01:10:00.000Z',
        },
      ],
    };

    const tally = computeWeightedVoteTally(vote, voters, Date.parse('2026-12-02T00:00:00.000Z'));
    assert.equal(tally.eligibleCount, 4);
    assert.equal(tally.ballotsCastCount, 2);
    assert.equal(tally.totalCastWeight, 40);
    assert.equal(tally.pourPct, 75);
    assert.equal(tally.contrePct, 25);
    assert.equal(tally.neutrePct, 0);
    assert.equal(tally.majorityOutcome, 'pour');
    assert.equal(tally.allEligibleVoted, false);
  });

  it('auto-closes to neutre when deadline expires with zero ballots cast', () => {
    const voters = [makeMember({ email: 'a@aehs.cd', role: 'operations_director', voteWeight: 10 })];
    const vote: GovernanceVoteRecord = {
      id: 'V-ZERO',
      voteType: 'policy_proposal',
      title: 'Zero vote test',
      description: 'Should close to neutre',
      proposedByEmail: 'hetek326@gmail.com',
      proposedByRole: 'super_admin',
      createdAtIso: '2026-12-01T00:00:00.000Z',
      deadlineIso: '2026-12-01T12:00:00.000Z',
      status: 'open',
      ballots: [],
    };
    const res = finalizeVoteIfDue(vote, voters, Date.parse('2026-12-02T00:00:00.000Z'));
    assert.equal(res.changed, true);
    assert.equal(vote.status, 'closed');
    assert.equal(vote.closedReason, 'deadline_expired');
    assert.equal(vote.majorityOutcome, 'neutre');
    assert.equal(vote.neutrePct, 100);
  });

  it('auto-closes early when all eligible voting admins have cast ballots', () => {
    const voters = [
      makeMember({ email: 'a@aehs.cd', role: 'operations_director', voteWeight: 10 }),
      makeMember({ email: 'b@aehs.cd', role: 'pedagogical_director', voteWeight: 5 }),
    ];
    const vote: GovernanceVoteRecord = {
      id: 'V-ALL',
      voteType: 'novel_competition_launch',
      title: 'No deadline novel competition vote',
      description: 'Closes early on unanimous participation',
      proposedByEmail: 'hetek326@gmail.com',
      proposedByRole: 'super_admin',
      createdAtIso: '2026-12-01T00:00:00.000Z',
      deadlineIso: null, // sans délai
      status: 'open',
      ballots: [
        {
          voterEmail: 'a@aehs.cd',
          voterName: 'A',
          voterRole: 'operations_director',
          seatType: 'permanent',
          weightSnapshot: 10,
          choice: 'pour',
          castAtIso: '2026-12-01T01:00:00.000Z',
        },
      ],
    };

    // Not yet expired (null deadline) and not all voted
    assert.equal(finalizeVoteIfDue(vote, voters, Date.parse('2028-01-01T00:00:00.000Z')).changed, false);

    // Second voter casts => immediate early close
    vote.ballots.push({
      voterEmail: 'b@aehs.cd',
      voterName: 'B',
      voterRole: 'pedagogical_director',
      seatType: 'non_permanent',
      weightSnapshot: 5,
      choice: 'contre',
      castAtIso: '2026-12-01T02:00:00.000Z',
    });
    const closed = finalizeVoteIfDue(vote, voters, Date.parse('2026-12-01T02:01:00.000Z'));
    assert.equal(closed.changed, true);
    assert.equal(vote.status, 'closed');
    assert.equal(vote.closedReason, 'all_voted');
    assert.equal(vote.majorityOutcome, 'pour');
  });
});

describe('Competitions: All Frequencies, Strict Admission, Dynamic Capacity & Skill Impact', () => {
  it('seeds all required competition frequencies with XP prizes and zero financial cash claims', () => {
    const editions = buildDefaultCompetitions();
    const freqs = new Set(editions.map((e) => e.frequency));
    for (const reqFreq of ['journalier', 'j3', 'hebdomadaire', 'mensuel', 'trimestriel', 'semestriel', 'annuel']) {
      assert.ok(freqs.has(reqFreq as any), `Missing competition frequency: ${reqFreq}`);
    }
    for (const ed of editions) {
      assert.ok((ed.xpTotalPool ?? 0) > 0, `Edition ${ed.id} should define XP prize pool`);
      assert.ok((ed.winnersCount ?? 0) > 0, `Edition ${ed.id} should define winnersCount`);
      assert.equal(ed.financiallyFunded, false);
      assert.ok((ed.questionDurationSec ?? 0) >= 35, `Edition ${ed.id} should provide reflective timing >= 35s`);
    }
  });

  it('blocks inactive learners when active cohort reservation applies and enforces real skill thresholds', () => {
    const ed = buildDefaultCompetitions().find((e) => e.id === 'hebdo_polyvalent_2026')!;
    const blockedInactive = verifyCompetitionEligibilityServer({
      edition: ed,
      currentRegistrationsCount: 50,
      learnerStageOrder: 6,
      learnerMasteryPct: 75,
      isMinor: false,
      parentalConsentConfirmed: true,
      hasConfirmedFraud: false,
      learnerActiveDays7d: 0,
      learnerDomainScores: { langage: 75, logique: 75, economie: 75, social: 75 },
    });
    assert.equal(blockedInactive.eligible, false);
    assert.ok(blockedInactive.reasons.some((r) => r.includes('actifs')));

    const allowedActive = verifyCompetitionEligibilityServer({
      edition: ed,
      currentRegistrationsCount: 50,
      learnerStageOrder: 6,
      learnerMasteryPct: 75,
      isMinor: false,
      parentalConsentConfirmed: true,
      hasConfirmedFraud: false,
      learnerActiveDays7d: 4,
      learnerDomainScores: { langage: 75, logique: 75, economie: 75, social: 75 },
    });
    assert.equal(allowedActive.eligible, true);
  });

  it('serves balanced 4-domain questions and produces real bounded skill impact deltas', () => {
    const qs = selectCompetitionQuestionsForEdition({
      editionId: 'hebdo_polyvalent_2026',
      category: 'Intermédiaire',
      count: 8,
    });
    assert.equal(qs.length, 8);
    const domains = new Set(qs.map((q) => q.domain));
    assert.deepEqual(domains, new Set(['langage', 'logique', 'economie', 'social']));

    // QPUC bank also covers all 4 skill domains
    const qpucDomains = new Set(QPUC_QUESTIONS.map((q) => q.skillDomain));
    assert.deepEqual(qpucDomains, new Set(['langage', 'logique', 'economie', 'social']));

    const evalRes = evaluateCompetitionAttemptImpact({
      items: [
        { domain: 'langage', isCorrect: true },
        { domain: 'langage', isCorrect: true },
        { domain: 'logique', isCorrect: false },
        { domain: 'economie', isCorrect: true },
        { domain: 'social', isCorrect: false },
      ],
      participationXp: 25,
      maxBonusXp: 90,
    });
    assert.equal(evalRes.scorePct, 60);
    assert.equal(evalRes.skillDeltas.langage, 3);
    assert.equal(evalRes.skillDeltas.logique, -1);
    assert.ok(evalRes.xpAwarded > 25);
  });

  it('varies dynamic competition capacity with active cohort and seed cycle', () => {
    const c1 = computeDynamicCompetitionCapacity('journalier', 20, 'day-1');
    const c2 = computeDynamicCompetitionCapacity('journalier', 150, 'day-1');
    assert.ok(c2.maxCapacity > c1.maxCapacity);
  });

  it('migrates legacy qpuc_champion_2026 to enforce non-zero admission criteria and backfills team seats', () => {
    const { migrated } = migrateStoreData({
      schemaVersion: 2,
      adminGovernance: {
        teamMembers: [
          {
            email: 'p1@aehs.cd',
            displayName: 'P1',
            role: 'pedagogical_director',
            assignedByEmail: 'hetek326@gmail.com',
            assignedAtIso: '2026-12-01T00:00:00.000Z',
            active: true,
          },
          {
            email: 'p2@aehs.cd',
            displayName: 'P2',
            role: 'pedagogical_director',
            assignedByEmail: 'hetek326@gmail.com',
            assignedAtIso: '2026-12-02T00:00:00.000Z',
            active: true,
          },
        ],
      },
      competitions: {
        editions: [
          {
            id: 'qpuc_champion_2026',
            title: 'Questions pour un Champion AEHS',
            frequency: 'mensuel',
            category: 'Initiation',
            specialty: 'RDC',
            minStageOrder: 1,
            minMasteryPct: 0,
            requireMinorConsentIfUnder18: true,
            requireIntegrityClean: true,
            maxCapacity: 1000,
            periodLabel: 'Old',
            rulesSummary: 'Old',
            gradingMethod: 'Old',
            juryLabel: 'Old',
            rewardType: 'Old',
            financiallyFunded: false,
            sponsorIsolatedFromJury: true,
            status: 'ouvert',
          },
        ],
        registrations: [],
      },
    } as any);

    assert.equal(migrated.adminGovernance.teamMembers[0].seatType, 'permanent');
    assert.equal(migrated.adminGovernance.teamMembers[1].seatType, 'non_permanent');
    const qpuc = migrated.competitions.editions.find((e) => e.id === 'qpuc_champion_2026')!;
    assert.ok(qpuc.minStageOrder >= 2);
    assert.ok(qpuc.minMasteryPct >= 50);
    assert.ok((qpuc.xpTotalPool ?? 0) > 0);
  });
});
