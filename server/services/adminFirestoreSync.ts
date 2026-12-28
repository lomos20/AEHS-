import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type express from 'express';
import type { AdminInviteRecord, AdminTeamMember, AdminTeamRole } from '../../src/config/aehsEconomy.ts';

interface FirebaseAppletCfg {
  projectId?: string;
  firestoreDatabaseId?: string;
}

function loadFirestoreConfig(): { projectId: string; databaseId: string } {
  let projectId = (process.env.FIREBASE_PROJECT_ID || '').trim();
  let databaseId = (process.env.FIRESTORE_DATABASE_ID || '').trim();
  try {
    const cfgPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
    const parsed = JSON.parse(fs.readFileSync(cfgPath, 'utf8')) as FirebaseAppletCfg;
    if (!projectId && typeof parsed.projectId === 'string') projectId = parsed.projectId.trim();
    if (!databaseId && typeof parsed.firestoreDatabaseId === 'string') {
      databaseId = parsed.firestoreDatabaseId.trim();
    }
  } catch {
    // Missing config in isolated unit-test environments
  }
  return { projectId, databaseId: databaseId || '(default)' };
}

const FIRESTORE_CFG = loadFirestoreConfig();

function getBaseUrl(): string | null {
  if (!FIRESTORE_CFG.projectId) return null;
  return `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(FIRESTORE_CFG.projectId)}/databases/${encodeURIComponent(FIRESTORE_CFG.databaseId)}/documents`;
}

export function hashEmailDocId(email: string): string {
  return crypto.createHash('sha256').update(email.trim().toLowerCase()).digest('hex');
}

export function extractBearerToken(req: express.Request): string | null {
  const authHeader = typeof req.headers.authorization === 'string' ? req.headers.authorization : '';
  if (!authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7).trim();
  // Real Firebase ID tokens are 3-segment JWTs; skip Firestore REST sync in unit tests using mock headers
  if (!token || token.split('.').length !== 3) return null;
  return token;
}

type FirestoreField =
  | { stringValue: string }
  | { booleanValue: boolean }
  | { integerValue: string };

interface FirestoreDocResponse {
  name?: string;
  fields?: Record<string, FirestoreField>;
}

function getStr(fields: Record<string, FirestoreField> | undefined, key: string): string {
  const f = fields?.[key];
  return f && 'stringValue' in f ? f.stringValue : '';
}

function getBool(fields: Record<string, FirestoreField> | undefined, key: string): boolean {
  const f = fields?.[key];
  return f && 'booleanValue' in f ? f.booleanValue : false;
}

function encodeInviteFields(inv: AdminInviteRecord): Record<string, FirestoreField> {
  const fields: Record<string, FirestoreField> = {
    id: { stringValue: inv.id },
    tokenHash: { stringValue: inv.tokenHash },
    invitedEmail: { stringValue: inv.invitedEmail.trim().toLowerCase() },
    displayName: { stringValue: (inv.displayName || '').slice(0, 80) },
    role: { stringValue: inv.role },
    createdByEmail: { stringValue: inv.createdByEmail.trim().toLowerCase() },
    createdAtIso: { stringValue: inv.createdAtIso },
    expiresAtIso: { stringValue: inv.expiresAtIso },
    status: { stringValue: inv.status },
  };
  if (inv.acceptedAtIso) {
    fields.acceptedAtIso = { stringValue: inv.acceptedAtIso };
  }
  return fields;
}

function decodeInviteDoc(doc: FirestoreDocResponse | null): AdminInviteRecord | null {
  const f = doc?.fields;
  if (!f) return null;
  const tokenHash = getStr(f, 'tokenHash');
  const invitedEmail = getStr(f, 'invitedEmail').toLowerCase();
  const role = getStr(f, 'role') as Exclude<AdminTeamRole, 'super_admin'>;
  const status = getStr(f, 'status') as AdminInviteRecord['status'];
  if (!tokenHash || !invitedEmail || !role || !status) return null;
  const acceptedAtIso = getStr(f, 'acceptedAtIso');
  return {
    id: getStr(f, 'id') || `INV-${tokenHash.slice(0, 8).toUpperCase()}`,
    tokenHash,
    invitedEmail,
    displayName: getStr(f, 'displayName') || invitedEmail.split('@')[0],
    role,
    createdByEmail: getStr(f, 'createdByEmail'),
    createdAtIso: getStr(f, 'createdAtIso'),
    expiresAtIso: getStr(f, 'expiresAtIso'),
    status,
    ...(acceptedAtIso ? { acceptedAtIso } : {}),
  };
}

function encodeTeamMemberFields(member: AdminTeamMember): Record<string, FirestoreField> {
  const fields: Record<string, FirestoreField> = {
    email: { stringValue: member.email.trim().toLowerCase() },
    displayName: { stringValue: (member.displayName || '').slice(0, 80) },
    role: { stringValue: member.role },
    assignedByEmail: { stringValue: (member.assignedByEmail || '').trim().toLowerCase() },
    assignedAtIso: { stringValue: member.assignedAtIso || new Date().toISOString() },
    active: { booleanValue: Boolean(member.active) },
    status: { stringValue: member.status || (member.active ? 'active' : 'pending_invite') },
    mfaEnrolled: { booleanValue: Boolean(member.mfaEnrolled) },
  };
  if (member.activatedByEmail) {
    fields.activatedByEmail = { stringValue: member.activatedByEmail.trim().toLowerCase() };
  }
  if (member.activatedAtIso) {
    fields.activatedAtIso = { stringValue: member.activatedAtIso };
  }
  return fields;
}

function decodeTeamMemberDoc(doc: FirestoreDocResponse | null): AdminTeamMember | null {
  const f = doc?.fields;
  if (!f) return null;
  const email = getStr(f, 'email').toLowerCase();
  const rawRole = getStr(f, 'role');
  if (!email || !rawRole || rawRole === 'super_admin') return null;
  const role = rawRole as Exclude<AdminTeamRole, 'super_admin'>;
  const status = getStr(f, 'status') as AdminTeamMember['status'];
  const activatedByEmail = getStr(f, 'activatedByEmail');
  const activatedAtIso = getStr(f, 'activatedAtIso');
  return {
    email,
    displayName: getStr(f, 'displayName') || email.split('@')[0],
    role,
    assignedByEmail: getStr(f, 'assignedByEmail'),
    assignedAtIso: getStr(f, 'assignedAtIso'),
    active: getBool(f, 'active'),
    status: status || (getBool(f, 'active') ? 'active' : 'pending_invite'),
    mfaEnrolled: getBool(f, 'mfaEnrolled'),
    ...(activatedByEmail ? { activatedByEmail } : {}),
    ...(activatedAtIso ? { activatedAtIso } : {}),
  };
}

async function firestoreFetch(
  url: string,
  bearerToken: string,
  init: RequestInit = {}
): Promise<Response | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 6000);
  try {
    return await fetch(url, {
      ...init,
      signal: controller.signal,
      headers: {
        Authorization: `Bearer ${bearerToken}`,
        'Content-Type': 'application/json',
        ...(init.headers || {}),
      },
    });
  } catch (err) {
    console.warn('Firestore REST sync warning:', err instanceof Error ? err.message : 'network');
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function saveInviteToFirestore(
  bearerToken: string | null,
  invite: AdminInviteRecord
): Promise<boolean> {
  const base = getBaseUrl();
  if (!base || !bearerToken) return false;
  const url = `${base}/adminInvites/${encodeURIComponent(invite.tokenHash)}`;
  const resp = await firestoreFetch(url, bearerToken, {
    method: 'PATCH',
    body: JSON.stringify({ fields: encodeInviteFields(invite) }),
  });
  return Boolean(resp?.ok);
}

export async function fetchInviteFromFirestore(
  bearerToken: string | null,
  tokenHash: string
): Promise<{ ok: boolean; invite: AdminInviteRecord | null; status: number }> {
  const base = getBaseUrl();
  if (!base || !bearerToken) return { ok: false, invite: null, status: 0 };
  const url = `${base}/adminInvites/${encodeURIComponent(tokenHash)}`;
  const resp = await firestoreFetch(url, bearerToken, { method: 'GET' });
  if (!resp) return { ok: false, invite: null, status: 0 };
  if (resp.status === 404) return { ok: true, invite: null, status: 404 };
  if (!resp.ok) return { ok: false, invite: null, status: resp.status };
  const data = (await resp.json()) as FirestoreDocResponse;
  return { ok: true, invite: decodeInviteDoc(data), status: 200 };
}

export async function listInvitesFromFirestore(
  bearerToken: string | null
): Promise<AdminInviteRecord[] | null> {
  const base = getBaseUrl();
  if (!base || !bearerToken) return null;
  const url = `${base}/adminInvites?pageSize=200`;
  const resp = await firestoreFetch(url, bearerToken, { method: 'GET' });
  if (!resp || !resp.ok) return null;
  const data = (await resp.json()) as { documents?: FirestoreDocResponse[] };
  if (!Array.isArray(data.documents)) return [];
  return data.documents.map((d) => decodeInviteDoc(d)).filter((x): x is AdminInviteRecord => Boolean(x));
}

export async function saveTeamMemberToFirestore(
  bearerToken: string | null,
  member: AdminTeamMember
): Promise<boolean> {
  const base = getBaseUrl();
  if (!base || !bearerToken) return false;
  const emailHash = hashEmailDocId(member.email);
  const url = `${base}/adminTeam/${encodeURIComponent(emailHash)}`;
  const resp = await firestoreFetch(url, bearerToken, {
    method: 'PATCH',
    body: JSON.stringify({ fields: encodeTeamMemberFields(member) }),
  });
  return Boolean(resp?.ok);
}

export async function fetchTeamMemberFromFirestore(
  bearerToken: string | null,
  email: string
): Promise<AdminTeamMember | null> {
  const base = getBaseUrl();
  if (!base || !bearerToken || !email) return null;
  const emailHash = hashEmailDocId(email);
  const url = `${base}/adminTeam/${encodeURIComponent(emailHash)}`;
  const resp = await firestoreFetch(url, bearerToken, { method: 'GET' });
  if (!resp || !resp.ok) return null;
  const data = (await resp.json()) as FirestoreDocResponse;
  return decodeTeamMemberDoc(data);
}

export async function listTeamMembersFromFirestore(
  bearerToken: string | null
): Promise<AdminTeamMember[] | null> {
  const base = getBaseUrl();
  if (!base || !bearerToken) return null;
  const url = `${base}/adminTeam?pageSize=200`;
  const resp = await firestoreFetch(url, bearerToken, { method: 'GET' });
  if (!resp || !resp.ok) return null;
  const data = (await resp.json()) as { documents?: FirestoreDocResponse[] };
  if (!Array.isArray(data.documents)) return [];
  return data.documents.map((d) => decodeTeamMemberDoc(d)).filter((x): x is AdminTeamMember => Boolean(x));
}

export async function deleteTeamMemberFromFirestore(
  bearerToken: string | null,
  email: string
): Promise<boolean> {
  const base = getBaseUrl();
  if (!base || !bearerToken || !email) return false;
  const emailHash = hashEmailDocId(email);
  const url = `${base}/adminTeam/${encodeURIComponent(emailHash)}`;
  const resp = await firestoreFetch(url, bearerToken, { method: 'DELETE' });
  return Boolean(resp?.ok || resp?.status === 404);
}
