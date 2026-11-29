/**
 * Security audit 2026-11-29 — HIGH fixes regression pins (H-2, H-3, H-4,
 * H-6, H-7). H-1 is pinned in tests/setup-route.test.ts and the H-7
 * route behaviour in tests/link-click-tracking.test.ts.
 *
 * Migration assertions are source-scan pins in the style of
 * tests/security-regression.test.ts: they fail if the migration is ever
 * edited to drop a REVOKE, a composite FK, or the last-owner guard.
 * Crypto assertions run the real HKDF/AES code against a synthetic
 * 64-hex master key (NOT a real credential).
 */

import { describe, it, expect } from 'vitest';
import * as fs from 'node:fs';
import * as path from 'node:path';
import {
  decrypt,
  decryptAccountToken,
  decryptAppSecret,
  decryptWithPurpose,
  deriveSubkey,
  encrypt,
  encryptAccountToken,
  encryptAppSecret,
  encryptWithPurpose,
  oauthStateHmacKey,
} from '@/lib/crypto';
import { getRegistrableDomain } from '@/app/r/[code]/route';

const MIGRATIONS_ROOT = path.resolve(__dirname, '..', 'supabase', 'migrations');

function readMigration(name: string): string {
  return fs.readFileSync(path.join(MIGRATIONS_ROOT, name), 'utf8');
}

const H2 = '20261129000001_restrict_november_service_rpcs.sql';
const H3 = '20261129000002_facebook_tenant_isolation.sql';
const H4 = '20261129000003_membership_last_owner_guard.sql';

// Synthetic master key for tests only (64 hex chars, NOT a real secret).
const MASTER = '0123456789abcdef'.repeat(4);

describe('H-2 — November SECURITY DEFINER RPCs are revoked from PUBLIC/anon/authenticated', () => {
  const SIGNATURES = [
    'increment_tracked_link_clicks(UUID)',
    'check_and_record_fb_dm_rate_limit(UUID, INTEGER)',
    'record_fb_contact_interaction(UUID, TEXT, TEXT, TEXT, UUID)',
    'update_fb_contact_profile(UUID, TEXT, TEXT)',
  ];

  it('the migration file exists', () => {
    expect(fs.existsSync(path.join(MIGRATIONS_ROOT, H2))).toBe(true);
  });

  it.each(SIGNATURES)('revokes EXECUTE on %s from PUBLIC, anon, authenticated', (sig) => {
    const sql = readMigration(H2);
    expect(sql).toContain(
      `REVOKE ALL ON FUNCTION public.${sig} FROM PUBLIC, anon, authenticated;`
    );
  });

  it.each(SIGNATURES)('grants EXECUTE on %s to service_role only', (sig) => {
    const sql = readMigration(H2);
    expect(sql).toContain(`GRANT EXECUTE ON FUNCTION public.${sig} TO service_role;`);
  });
});

describe('H-3 — Facebook channel tenant isolation migration', () => {
  it('the migration file exists', () => {
    expect(fs.existsSync(path.join(MIGRATIONS_ROOT, H3))).toBe(true);
  });

  it('adds UNIQUE (workspace_id, id) on facebook_pages', () => {
    const sql = readMigration(H3);
    expect(sql).toContain('uq_facebook_pages_workspace_id_id');
    expect(sql).toContain('ON public.facebook_pages (workspace_id, id)');
  });

  it.each([
    'fk_automations_workspace_facebook_page',
    'fk_contacts_workspace_facebook_page',
    'fk_dm_jobs_workspace_facebook_page',
    'fk_dm_sent_log_workspace_facebook_page',
    'fk_automation_sessions_workspace_facebook_page',
    'fk_dm_rate_events_workspace_facebook_page',
    'fk_recipient_opt_outs_workspace_facebook_page',
  ])('adds composite FK %s', (name) => {
    const sql = readMigration(H3);
    expect(sql).toContain(name);
    expect(sql).toContain('REFERENCES public.facebook_pages (workspace_id, id)');
  });

  it('adds the FKs NOT VALID (existing rows are checked by a follow-up, not by the deploy)', () => {
    const sql = readMigration(H3);
    expect(sql).toContain('ON DELETE CASCADE NOT VALID');
    expect(sql).toContain('VALIDATE CONSTRAINT');
  });

  it('adds workspace-arm policies on facebook_pages (SELECT member / DELETE owner-admin-member)', () => {
    const sql = readMigration(H3);
    expect(sql).toContain('"Users can view own facebook pages"');
    expect(sql).toContain('"Users can delete own facebook pages"');
    expect(sql).toContain('public.is_workspace_member(workspace_id)');
    expect(sql).toContain("public.has_workspace_role(workspace_id, ARRAY['owner','admin','member']");
  });

  it('adds a workspace arm to the FB contacts and opt-outs SELECT policies', () => {
    const sql = readMigration(H3);
    expect(sql).toContain('"Users can view own facebook contacts"');
    expect(sql).toContain('"Users can view own facebook recipient opt outs"');
  });

  it('backfills facebook_pages.workspace_id only for single-workspace owners', () => {
    const sql = readMigration(H3);
    expect(sql).toContain('HAVING COUNT(*) = 1');
  });
});

describe('H-4 — workspace_memberships privilege-escalation guard', () => {
  it('the migration file exists', () => {
    expect(fs.existsSync(path.join(MIGRATIONS_ROOT, H4))).toBe(true);
  });

  it('tightens INSERT/UPDATE WITH CHECK so non-owners can never grant owner', () => {
    const sql = readMigration(H4);
    expect(sql).toContain("(role <> 'owner' OR public.workspace_role(workspace_id) = 'owner')");
  });

  it('adds the last-owner trigger and function', () => {
    const sql = readMigration(H4);
    expect(sql).toContain('prevent_workspace_last_owner_loss');
    expect(sql).toContain('trg_workspace_memberships_last_owner');
    expect(sql).toContain('cannot demote the last owner of a workspace');
    expect(sql).toContain('cannot remove the last owner of a workspace');
  });
});

describe('H-6 — purpose-separated encryption subkeys (HKDF)', () => {
  it('deriveSubkey is deterministic for the same purpose', () => {
    expect(deriveSubkey(MASTER, 'account-token')).toBe(deriveSubkey(MASTER, 'account-token'));
  });

  it('each purpose gets a different 32-byte subkey, distinct from the master key', () => {
    const token = deriveSubkey(MASTER, 'account-token');
    const secret = deriveSubkey(MASTER, 'app-secret');
    const state = deriveSubkey(MASTER, 'oauth-state');
    expect(token).toMatch(/^[0-9a-f]{64}$/);
    expect(new Set([token, secret, state]).size).toBe(3);
    expect(token).not.toBe(MASTER);
  });

  it('encryptWithPurpose/decryptWithPurpose round-trips per purpose', () => {
    for (const purpose of ['account-token', 'app-secret', 'oauth-state'] as const) {
      const ct = encryptWithPurpose('s3cr3t-value', MASTER, purpose);
      expect(decryptWithPurpose(ct, MASTER, purpose)).toBe('s3cr3t-value');
    }
  });

  it('decryptWithPurpose falls back to legacy ciphertext (never orphans old rows)', () => {
    const legacy = encrypt('legacy-token-value', MASTER);
    expect(decryptWithPurpose(legacy, MASTER, 'account-token')).toBe('legacy-token-value');
    expect(decryptWithPurpose(legacy, MASTER, 'app-secret')).toBe('legacy-token-value');
  });

  it('new purpose ciphertext does NOT decrypt with the raw master key', () => {
    const ct = encryptAccountToken('new-token-value', MASTER);
    expect(() => decrypt(ct, MASTER)).toThrow();
  });

  it('account-token and app-secret helpers round-trip independently', () => {
    const tokenCt = encryptAccountToken('ig-token', MASTER);
    const secretCt = encryptAppSecret('fb-secret', MASTER);
    expect(decryptAccountToken(tokenCt, MASTER)).toBe('ig-token');
    expect(decryptAppSecret(secretCt, MASTER)).toBe('fb-secret');
    // Cross-purpose decryption must fail (different subkeys).
    expect(() => decryptAppSecret(tokenCt, MASTER)).toThrow();
    expect(() => decryptAccountToken(secretCt, MASTER)).toThrow();
  });

  it('oauthStateHmacKey is 32 bytes and differs from the raw master key', () => {
    const key = oauthStateHmacKey(MASTER);
    expect(key.length).toBe(32);
    expect(Buffer.from(key).toString('hex')).not.toBe(MASTER);
    expect(Buffer.from(key).toString('hex')).toBe(deriveSubkey(MASTER, 'oauth-state'));
  });
});

describe('H-7 — registrable domain for the redirect interstitial', () => {
  it.each([
    ['example.com', 'example.com'],
    ['sub.example.com', 'example.com'],
    ['www.example.co.uk', 'example.co.uk'],
    ['a.b.example.com.au', 'example.com.au'],
    ['localhost', 'localhost'],
    ['Sub.EXAMPLE.COM', 'example.com'],
  ])('getRegistrableDomain(%s) is %s', (input, expected) => {
    expect(getRegistrableDomain(input)).toBe(expected);
  });
});
