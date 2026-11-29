/**
 * AES-256-GCM encryption for secrets at rest (Instagram tokens, Meta App Secret).
 *
 * Output format: iv_hex:ciphertext_hex:authtag_hex - self-contained.
 * Runs on the Node runtime (Vercel) and on Cloudflare Workers via the
 * `nodejs_compat` flag (node:crypto is supported by workerd).
 *
 * PURPOSE SEPARATION (security audit 2026-11-29, H-6): the single master
 * The master key is never used directly for new ciphertext.
 * HKDF-SHA256 derives one subkey per purpose (account-token, app-secret,
 * oauth-state). decryptWithPurpose() tries the subkey first, then the
 * legacy raw key, so ciphertext written before this change keeps
 * decrypting. Rotation: keep the previous master key available during a
 * re-encryption pass (decrypt with old, encrypt with new) — the fallback
 * covers the purpose-separation migration, NOT a master-key rotation.
 * The per-tenant envelope scheme in src/lib/crypto/envelope.ts is still
 * unwired (follow-up, not this change).
 */

import { createCipheriv, createDecipheriv, randomBytes, timingSafeEqual, createHmac } from 'node:crypto';

const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 12; // 96-bit IV - recommended for GCM
const AUTH_TAG_LENGTH = 16;

function keyFromHex(encryptionKeyHex: string): Buffer {
  // Validate the string itself, not just the decoded length: Buffer.from
  // with 'hex' silently stops at the first non-hex pair, so a valid 64-hex
  // prefix with trailing garbage used to decode to 32 bytes and be accepted,
  // and a missing (undefined) key surfaced as a raw TypeError instead of
  // this error. Fail closed with the one key error for every malformed key.
  if (typeof encryptionKeyHex !== 'string' || !/^[0-9a-fA-F]{64}$/.test(encryptionKeyHex)) {
    throw new Error('Encryption key must be exactly 32 bytes (64 hex characters)');
  }
  const key = Buffer.from(encryptionKeyHex, 'hex');
  if (key.length !== 32) {
    throw new Error('Encryption key must be exactly 32 bytes (64 hex characters)');
  }
  return key;
}

export function encrypt(plaintext: string, encryptionKeyHex: string): string {
  const key = keyFromHex(encryptionKeyHex);
  const iv = randomBytes(IV_LENGTH);
  const cipher = createCipheriv(ALGORITHM, key, iv, { authTagLength: AUTH_TAG_LENGTH });
  const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return `${iv.toString('hex')}:${encrypted.toString('hex')}:${authTag.toString('hex')}`;
}

export function decrypt(encryptedString: string, encryptionKeyHex: string): string {
  const key = keyFromHex(encryptionKeyHex);
  const parts = encryptedString.split(':');
  if (parts.length !== 3) {
    throw new Error('Invalid encrypted string format - expected iv:ciphertext:authTag');
  }
  const [ivHex, ciphertextHex, authTagHex] = parts as [string, string, string];
  const decipher = createDecipheriv(ALGORITHM, key, Buffer.from(ivHex, 'hex'), {
    authTagLength: AUTH_TAG_LENGTH,
  });
  decipher.setAuthTag(Buffer.from(authTagHex, 'hex'));
  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(ciphertextHex, 'hex')),
    decipher.final(), // throws if the auth tag is invalid (tampered data)
  ]);
  return decrypted.toString('utf8');
}

/**
 * Purpose-separated encryption keys (security audit 2026-11-29, H-6).
 *
 * One master key used to encrypt everything (account tokens AND the
 * Meta app secret) and to HMAC the OAuth state JWT. HKDF-SHA256 derives
 * a distinct 32-byte subkey per purpose, so compromise of one purpose
 * key can no longer decrypt another purpose's ciphertext or forge state
 * tokens. HKDF is implemented on createHmac (RFC 5869) so it works on
 * every runtime that supports node:crypto, including workerd.
 */
export type EncryptionPurpose = 'account-token' | 'app-secret' | 'oauth-state';

const KEY_DERIVATION_SALT = 'open-autodm-key-derivation-v1';
const KEY_DERIVATION_INFO_PREFIX = 'open-autodm/v1/';

function hkdfSha256(ikm: Buffer, salt: Buffer, info: Buffer, length: number): Buffer {
  const prk = createHmac('sha256', salt).update(ikm).digest();
  const blocks: Buffer[] = [];
  let prev = Buffer.alloc(0);
  let counter = 1;
  while (Buffer.concat(blocks).length < length) {
    const hmac = createHmac('sha256', prk);
    hmac.update(prev);
    hmac.update(info);
    hmac.update(Buffer.from([counter]));
    prev = hmac.digest();
    blocks.push(prev);
    counter += 1;
  }
  return Buffer.concat(blocks).subarray(0, length);
}

/** Derive a purpose-specific 32-byte subkey (hex) from the master key. */
export function deriveSubkey(masterKeyHex: string, purpose: EncryptionPurpose): string {
  const master = keyFromHex(masterKeyHex);
  const derived = hkdfSha256(
    master,
    Buffer.from(KEY_DERIVATION_SALT, 'utf8'),
    Buffer.from(`${KEY_DERIVATION_INFO_PREFIX}${purpose}`, 'utf8'),
    32,
  );
  return derived.toString('hex');
}

/** Encrypt with a purpose subkey (all new ciphertext uses this). */
export function encryptWithPurpose(plaintext: string, masterKeyHex: string, purpose: EncryptionPurpose): string {
  return encrypt(plaintext, deriveSubkey(masterKeyHex, purpose));
}

/**
 * Decrypt with a purpose subkey, falling back to the legacy raw master
 * key for ciphertext written before purpose separation — existing rows
 * are never orphaned. A failed legacy attempt rethrows, so genuinely
 * corrupt ciphertext still errors loudly.
 */
export function decryptWithPurpose(ciphertext: string, masterKeyHex: string, purpose: EncryptionPurpose): string {
  try {
    return decrypt(ciphertext, deriveSubkey(masterKeyHex, purpose));
  } catch {
    return decrypt(ciphertext, masterKeyHex);
  }
}

/** Instagram/Facebook account access tokens. */
export function encryptAccountToken(plaintext: string, masterKeyHex: string): string {
  return encryptWithPurpose(plaintext, masterKeyHex, 'account-token');
}
export function decryptAccountToken(ciphertext: string, masterKeyHex: string): string {
  return decryptWithPurpose(ciphertext, masterKeyHex, 'account-token');
}

/** Meta app secrets (Instagram / Facebook app secrets in app_settings). */
export function encryptAppSecret(plaintext: string, masterKeyHex: string): string {
  return encryptWithPurpose(plaintext, masterKeyHex, 'app-secret');
}
export function decryptAppSecret(ciphertext: string, masterKeyHex: string): string {
  return decryptWithPurpose(ciphertext, masterKeyHex, 'app-secret');
}

/**
 * HMAC key for the OAuth state JWT (replaces the old `state:<raw key>`
 * derivation in src/lib/instagram/oauth.ts). State JWTs minted before
 * this change stop verifying (10-minute lifetime) — expected.
 */
export function oauthStateHmacKey(masterKeyHex: string): Uint8Array {
  return Buffer.from(deriveSubkey(masterKeyHex, 'oauth-state'), 'hex');
}

/** Constant-time comparison - prevents timing attacks on webhook signatures. */
export function safeCompare(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}

/** HMAC-SHA256 hex digest - used for Meta webhook signature verification. */
export function hmacSha256Hex(secret: string, payload: Buffer | string): string {
  return createHmac('sha256', secret).update(payload).digest('hex');
}

/** Cryptographically-random hex token (verify tokens, state nonces). */
export function randomToken(bytes = 24): string {
  return randomBytes(bytes).toString('hex');
}
