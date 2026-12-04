/**
 * PKCE (RFC 7636, S256) for the new OAuth flows (TikTok, Threads)
 * — P1-5 fix 2026-12-01. (Pinterest used it too until the platform
 * was removed 2026-12-05.) State was a signed JWT
 * only, so an intercepted authorization code could be exchanged by
 * anyone who saw the redirect. With PKCE, the token exchange also
 * needs the code_verifier, which only the server that started the
 * flow holds.
 *
 * Storage: no new table. The verifier is AES-256-GCM encrypted with
 * TOKEN_ENCRYPTION_KEY and carried as a 'pkce' claim inside the
 * already-signed state JWT (10-minute expiry). The ciphertext is
 * opaque to anyone reading the redirect URL — the raw verifier never
 * leaves the server — and the callback decrypts it after verifying
 * the JWT signature. Legacy states without a pkce claim still work
 * (the exchange simply omits code_verifier).
 */

import { createHash, randomBytes } from 'node:crypto';
import { decrypt, encrypt } from '@/lib/crypto';
import { getEnv } from '@/lib/env';
import { signOAuthState } from '@/lib/instagram/oauth';

/** 64 unreserved characters (RFC 7636: 43–128 chars). */
export function generateCodeVerifier(): string {
  return randomBytes(48).toString('base64url');
}

/** S256 code_challenge = BASE64URL(SHA256(verifier)). */
export function codeChallengeS256(verifier: string): string {
  return createHash('sha256').update(verifier, 'utf8').digest('base64url');
}

/**
 * Starts a PKCE flow: returns the signed state JWT (carrying the
 * encrypted verifier) and the code_challenge for the authorize URL.
 */
export async function signOAuthStateWithPkce(
  userId: string,
  workspaceId?: string
): Promise<{ state: string; codeChallenge: string }> {
  const verifier = generateCodeVerifier();
  const state = await signOAuthState(userId, workspaceId, {
    pkce: encrypt(verifier, getEnv().TOKEN_ENCRYPTION_KEY),
  });
  return { state, codeChallenge: codeChallengeS256(verifier) };
}

/** Recovers the verifier from a verified state result (null when the state predates PKCE). */
export function codeVerifierFromState(state: { pkce?: string }): string | null {
  if (!state.pkce) return null;
  try {
    return decrypt(state.pkce, getEnv().TOKEN_ENCRYPTION_KEY);
  } catch {
    return null;
  }
}
