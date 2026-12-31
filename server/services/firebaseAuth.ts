import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import type express from 'express';
import {
  getCountryComplianceRule,
  type AdminAuditEntry,
  type AdminTeamRole,
  type CountryComplianceRule,
} from '../../src/config/aehsEconomy.ts';
import { resolveServerAdminAccess } from '../securityAndEngines.ts';
import { storeManager } from './storeInstance.ts';

function loadFirebaseProjectId(): string {
  if (process.env.FIREBASE_PROJECT_ID) return process.env.FIREBASE_PROJECT_ID.trim();
  try {
    const cfgPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
    const raw = fs.readFileSync(cfgPath, 'utf8');
    const parsed = JSON.parse(raw) as { projectId?: string };
    return typeof parsed.projectId === 'string' ? parsed.projectId.trim() : '';
  } catch {
    return '';
  }
}

export const FIREBASE_PROJECT_ID = loadFirebaseProjectId();

const DEFAULT_FOUNDER_EMAILS = [
  'joshmanlom@gmail.com',
  'misterjois6@gmail.com',
  'josephlomoyo33@gmail.com',
  'j62894600@gmail.com',
];
export const FOUNDER_ALLOWLIST = new Set(
  (process.env.FOUNDER_ALLOWLIST_EMAILS
    ? process.env.FOUNDER_ALLOWLIST_EMAILS.split(',')
    : DEFAULT_FOUNDER_EMAILS
  )
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean)
);

const DEFAULT_SUPER_ADMIN_EMAILS = ['hetek326@gmail.com'];
export const SUPER_ADMIN_ALLOWLIST = new Set(
  (process.env.SUPER_ADMIN_ALLOWLIST_EMAILS
    ? process.env.SUPER_ADMIN_ALLOWLIST_EMAILS.split(',')
    : DEFAULT_SUPER_ADMIN_EMAILS
  )
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean)
);

export const VALID_TEAM_ROLES = new Set<Exclude<AdminTeamRole, 'super_admin'>>([
  'operations_director',
  'pedagogical_director',
  'exams_certifications',
  'fraud_analyst',
  'finance_manager',
  'compliance_officer',
  'security_it',
  'research_knowledge',
  'partnerships_dev',
  'support_moderator',
]);

export function appendAuditLog(entry: Omit<AdminAuditEntry, 'id' | 'createdAtIso'>): AdminAuditEntry {
  const full: AdminAuditEntry = {
    id: `aud_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`,
    createdAtIso: new Date().toISOString(),
    result: entry.result || 'success',
    correlationId: entry.correlationId || `cor_${crypto.randomBytes(4).toString('hex')}`,
    ...entry,
  };
  const gov = storeManager.getState().adminGovernance;
  gov.auditLogs.unshift(full);
  void storeManager.enqueueSave();
  return full;
}

export function resolveCountryRuleServer(code?: string): CountryComplianceRule {
  const norm = (code || 'CD').trim().toUpperCase();
  const found = storeManager.getState().adminGovernance.countryRules.find((c) => c.code === norm);
  return found || getCountryComplianceRule(norm);
}

const GOOGLE_SECURETOKEN_CERTS_URL =
  'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com';
let cachedCerts: { certs: Record<string, string>; expiresAtMs: number } | null = null;
let certsFetchInFlight: Promise<Record<string, string>> | null = null;

async function getFirebasePublicCerts(forceRefresh = false): Promise<Record<string, string>> {
  if (!forceRefresh && cachedCerts && Date.now() < cachedCerts.expiresAtMs) {
    return cachedCerts.certs;
  }
  if (certsFetchInFlight) {
    return certsFetchInFlight;
  }

  certsFetchInFlight = (async () => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    try {
      const resp = await fetch(GOOGLE_SECURETOKEN_CERTS_URL, { signal: controller.signal });
      if (!resp.ok) throw new Error(`CERTS_HTTP_${resp.status}`);
      const certs = (await resp.json()) as Record<string, string>;
      const cc = resp.headers.get('cache-control') || '';
      const maxAgeMatch = cc.match(/max-age=(\d+)/i);
      const ttlMs = maxAgeMatch ? Math.min(Number(maxAgeMatch[1]) * 1000, 6 * 3600 * 1000) : 3600 * 1000;
      cachedCerts = { certs, expiresAtMs: Date.now() + Math.max(60_000, ttlMs) };
      return certs;
    } catch (err) {
      // Stale-if-error fallback to avoid transient outages blocking valid logins
      if (cachedCerts && Object.keys(cachedCerts.certs).length > 0) {
        return cachedCerts.certs;
      }
      throw err;
    } finally {
      clearTimeout(timer);
      certsFetchInFlight = null;
    }
  })();

  return certsFetchInFlight;
}

export interface VerifiedFirebaseClaims {
  uid: string;
  email: string;
  emailVerified: boolean;
  authTimeSec: number;
}

function decodeBase64UrlJson<T>(segment: string): T | null {
  try {
    const normalized = segment.replace(/-/g, '+').replace(/_/g, '/');
    const pad = normalized.length % 4 === 0 ? '' : '='.repeat(4 - (normalized.length % 4));
    const text = Buffer.from(normalized + pad, 'base64').toString('utf8');
    return JSON.parse(text) as T;
  } catch {
    return null;
  }
}

export async function verifyFirebaseIdToken(req: express.Request): Promise<VerifiedFirebaseClaims | null> {
  const authHeader = typeof req.headers.authorization === 'string' ? req.headers.authorization : '';
  if (!authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7).trim();
  if (!token || !FIREBASE_PROJECT_ID) return null;

  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [headerB64, payloadB64, sigB64] = parts;

  const header = decodeBase64UrlJson<{ alg?: string; kid?: string }>(headerB64);
  const payload = decodeBase64UrlJson<{
    aud?: string;
    iss?: string;
    sub?: string;
    exp?: number;
    iat?: number;
    auth_time?: number;
    email?: string;
    email_verified?: boolean;
  }>(payloadB64);
  if (!header || !payload) return null;
  if (header.alg !== 'RS256' || typeof header.kid !== 'string' || !header.kid) return null;

  const nowSec = Math.floor(Date.now() / 1000);
  if (
    payload.aud !== FIREBASE_PROJECT_ID ||
    payload.iss !== `https://securetoken.google.com/${FIREBASE_PROJECT_ID}` ||
    typeof payload.sub !== 'string' ||
    !payload.sub ||
    typeof payload.exp !== 'number' ||
    payload.exp <= nowSec ||
    typeof payload.iat !== 'number' ||
    payload.iat > nowSec + 120
  ) {
    return null;
  }

  try {
    let certs = await getFirebasePublicCerts(false);
    let pem = certs[header.kid];
    if (!pem) {
      // Google rotates signing keys periodically; force a single refresh on unknown kid
      certs = await getFirebasePublicCerts(true);
      pem = certs[header.kid];
    }
    if (!pem) return null;

    const verifier = crypto.createVerify('RSA-SHA256');
    verifier.update(`${headerB64}.${payloadB64}`);
    verifier.end();

    const sigNorm = sigB64.replace(/-/g, '+').replace(/_/g, '/');
    const sigPad = sigNorm.length % 4 === 0 ? '' : '='.repeat(4 - (sigNorm.length % 4));
    const sigBuf = Buffer.from(sigNorm + sigPad, 'base64');
    const valid = verifier.verify(pem, sigBuf);
    if (!valid) return null;

    return {
      uid: payload.sub,
      email: typeof payload.email === 'string' ? payload.email.trim().toLowerCase() : '',
      emailVerified: payload.email_verified === true,
      authTimeSec: typeof payload.auth_time === 'number' ? payload.auth_time : payload.iat,
    };
  } catch {
    return null;
  }
}

export function isVerifiedFounder(claims: VerifiedFirebaseClaims | null): boolean {
  if (!claims || !claims.emailVerified || !claims.email) return false;
  return FOUNDER_ALLOWLIST.has(claims.email);
}

export function isVerifiedSuperAdmin(claims: VerifiedFirebaseClaims | null): boolean {
  if (!claims || !claims.emailVerified || !claims.email) return false;
  return SUPER_ADMIN_ALLOWLIST.has(claims.email);
}

export function resolveAdminRole(claims: VerifiedFirebaseClaims | null): AdminTeamRole | null {
  const access = resolveServerAdminAccess({
    email: claims?.email,
    emailVerified: claims?.emailVerified,
    superAdminAllowlist: Array.from(SUPER_ADMIN_ALLOWLIST),
    teamMembers: storeManager.getState().adminGovernance.teamMembers,
  });
  return access.role;
}

export function hasAdminPermission(claims: VerifiedFirebaseClaims | null, permission: string): boolean {
  const access = resolveServerAdminAccess({
    email: claims?.email,
    emailVerified: claims?.emailVerified,
    superAdminAllowlist: Array.from(SUPER_ADMIN_ALLOWLIST),
    teamMembers: storeManager.getState().adminGovernance.teamMembers,
  });
  if (!access.canAccessAdmin) return false;
  if (permission === 'view_dashboard') return access.permissions.includes('view_overview');
  if (permission === 'view_audit') return access.permissions.includes('view_overview');
  return access.permissions.includes(permission);
}
