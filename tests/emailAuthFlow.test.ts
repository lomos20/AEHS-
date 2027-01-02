import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const readFile = (rel: string) => fs.readFileSync(path.resolve(process.cwd(), rel), 'utf8');

describe('Email/Password Auth Flow & Error Handling', () => {
  const fbSrc = readFile('src/firebase.ts');
  const appSrc = readFile('src/App.tsx');
  const onboardingSrc = readFile('src/components/OnboardingScreen.tsx');

  it('handles disabled email provider and all key Firebase Auth error codes in src/firebase.ts', () => {
    for (const code of [
      'auth/email-already-in-use',
      'auth/invalid-email',
      'auth/missing-email',
      'auth/missing-password',
      'auth/weak-password',
      'auth/invalid-credential',
      'auth/invalid-login-credentials',
      'auth/wrong-password',
      'auth/user-not-found',
      'auth/user-disabled',
      'auth/too-many-requests',
      'auth/unauthorized-domain',
      'auth/operation-not-allowed',
      'auth/admin-restricted-operation',
      'auth/network-request-failed',
      'auth/internal-error',
    ]) {
      assert.ok(fbSrc.includes(code), `Missing Firebase Auth error handler for ${code}`);
    }

    assert.ok(
      fbSrc.includes('if (!code && err instanceof Error && err.message.trim())'),
      'parseEmailPasswordAuthError must preserve custom non-Firebase messages (e.g. resolve-identifier errors)'
    );
    assert.ok(
      fbSrc.includes('export function isEmailProviderDisabledError('),
      'Must export isEmailProviderDisabledError helper'
    );
    assert.ok(
      fbSrc.includes('export async function resendVerificationEmail('),
      'Must export resendVerificationEmail helper'
    );
    assert.ok(
      fbSrc.includes('export async function refreshCurrentUserVerification('),
      'Must export refreshCurrentUserVerification helper'
    );
  });

  it('does not rethrow unhandled errors inside handleEmailAuth and surfaces email verification banner in App.tsx', () => {
    const startIdx = appSrc.indexOf('const handleEmailAuth =');
    const endIdx = appSrc.indexOf('const handlePasswordReset =');
    assert.ok(startIdx > 0 && endIdx > startIdx, 'Could not locate handleEmailAuth block');
    const handleEmailAuthBlock = appSrc.slice(startIdx, endIdx);

    assert.ok(
      !handleEmailAuthBlock.includes('throw err;'),
      'handleEmailAuth must not rethrow errors into window.onunhandledrejection'
    );
    assert.ok(
      handleEmailAuthBlock.includes('setAuthProviderDisabled(isEmailProviderDisabledError(err))'),
      'handleEmailAuth must track disabled email provider state'
    );
    assert.ok(
      appSrc.includes('firebaseUser && !firebaseUser.emailVerified'),
      'App.tsx must display a verification reminder banner for unverified email/password accounts'
    );
    assert.ok(
      appSrc.includes('onClearAuthError={() => {'),
      'App.tsx must pass onClearAuthError to OnboardingScreen'
    );
    assert.ok(
      appSrc.includes('isEmailProviderDisabled={authProviderDisabled}'),
      'App.tsx must pass isEmailProviderDisabled to OnboardingScreen'
    );
    assert.ok(
      appSrc.includes('authProviderIsGoogle={Boolean('),
      'App.tsx must pass authProviderIsGoogle to OnboardingScreen'
    );
  });

  it('clears stale auth errors, provides Google fallback on disabled email provider, and avoids backdrop-blur in OnboardingScreen.tsx', () => {
    assert.ok(
      onboardingSrc.includes('onClearAuthError?.()'),
      'OnboardingScreen must clear stale authError when switching tabs or submitting'
    );
    assert.ok(
      onboardingSrc.includes('isEmailProviderDisabled && !localAuthMsg'),
      'OnboardingScreen must show immediate Google fallback button when Email/Password is disabled'
    );
    assert.ok(
      onboardingSrc.includes('autoComplete={authTab === \'register\' ? \'email\' : \'username\'}'),
      'OnboardingScreen must use email autocomplete during registration'
    );
    assert.ok(
      onboardingSrc.includes('authProviderIsGoogle ? \'ce compte Google\' : \'ce compte\''),
      'OnboardingScreen must not label email/password accounts as Google accounts'
    );
    assert.ok(
      onboardingSrc.includes('resetLoading'),
      'OnboardingScreen must guard password reset submission against double clicks'
    );
    assert.ok(
      !onboardingSrc.includes('backdrop-blur'),
      'OnboardingScreen must not introduce backdrop-blur'
    );
  });
});
