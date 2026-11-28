/**
 * Contacts channel tabs (owner request, 2026-11-28).
 *
 * "contacts me jo contacts hai wo sab ko categories karde — facebook ka
 * alag, instagram ka alag contacts dikhe": the Contacts page shows
 * Instagram and Facebook contacts on separate tabs. One `contacts`
 * table holds both — IG rows carry instagram_account_id, FB rows carry
 * facebook_page_id — so GET /api/contacts takes ?channel= (default
 * 'instagram', preserving the pre-tabs behaviour exactly) and each
 * returned row carries a `channel` field.
 *
 * Pins:
 *  - API: default (no channel) returns IG rows only; channel=instagram
 *    the same; channel=facebook returns FB rows only, each with
 *    channel 'facebook' and facebook_page_id set; a page/account id
 *    that is not the user's 404s on either channel.
 *  - FB "DM sent": FB dm_jobs rows carry facebook_page_id (never
 *    instagram_account_id), so the FB leg uses the FB twin lookup —
 *    latest sent_at wins, another Page never leaks in, a failing
 *    dm_jobs leg still returns the list with nulls.
 *  - Hook (source pins — the suite runs node-only with no DOM):
 *    useContacts takes a channel param (default 'instagram'), names
 *    it in the React Query key, and passes it as a query param, so a
 *    tab switch can never serve the other channel's cached list.
 *  - UI (source pins): ContactsList renders an Instagram | Facebook
 *    PillToggle (shared component, matched glyphs), persists the
 *    choice in localStorage 'opendm-contacts-channel', and passes the
 *    channel into useContacts.
 */
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { FakeSupabase } from './helpers/fakeSupabase';

const fake = new FakeSupabase();

vi.mock('@/lib/auth', () => ({
  getAuthenticatedUser: vi.fn(),
  unauthorized: () => Response.json({ error: 'Unauthorized' }, { status: 401 }),
}));
vi.mock('@/lib/supabase/service', () => ({ createServiceClient: vi.fn() }));

import { GET } from '@/app/api/contacts/route';
import { getAuthenticatedUser } from '@/lib/auth';
import { createServiceClient } from '@/lib/supabase/service';
import {
  attachLastFbDmSentAt,
  buildLastFbDmSentAtMap,
  fetchLatestFbDmSentAt,
} from '@/lib/automation/contacts';
import type { SupabaseClient } from '@supabase/supabase-js';

const mockAuth = vi.mocked(getAuthenticatedUser);

const OWNER = { id: 'user-owner', email: 'owner@example.com' };
const ACCT_A = 'acct-a';
const ACCT_B = 'acct-b';
const PAGE_A = 'page-a';
const PAGE_B = 'page-b';

function seedAll(): void {
  fake.replaceRows('instagram_accounts', [
    { id: ACCT_A, user_id: OWNER.id, username: 'acct-a', is_active: true },
    { id: ACCT_B, user_id: 'user-other', username: 'acct-b', is_active: true },
  ]);
  fake.replaceRows('facebook_pages', [
    { id: PAGE_A, user_id: OWNER.id, name: 'Tech Hacks AI', facebook_page_id: '348182738386266', is_active: true },
    { id: PAGE_B, user_id: 'user-other', name: 'Other Page', facebook_page_id: '999999999999999', is_active: true },
  ]);
  fake.replaceRows('contacts', [
    {
      id: 'ig-1', instagram_account_id: ACCT_A, facebook_page_id: null,
      username: 'ig-friend-one', audience_ig_user_id: '1001', follows_business: true,
      first_interaction_at: '2026-11-20T09:00:00Z', last_interaction_at: '2026-11-27T19:30:00Z',
      last_trigger_type: 'comment', total_triggers: 4,
    },
    {
      id: 'ig-2', instagram_account_id: ACCT_A, facebook_page_id: null,
      username: 'ig-friend-two', audience_ig_user_id: '1002', follows_business: false,
      first_interaction_at: '2026-11-25T09:00:00Z', last_interaction_at: '2026-11-26T10:00:00Z',
      last_trigger_type: 'dm', total_triggers: 1,
    },
    {
      id: 'fb-1', instagram_account_id: null, facebook_page_id: PAGE_A,
      username: 'fb-friend-one', audience_ig_user_id: '2001', follows_business: null,
      first_interaction_at: '2026-11-22T09:00:00Z', last_interaction_at: '2026-11-27T18:00:00Z',
      last_trigger_type: 'comment', total_triggers: 3,
    },
    {
      id: 'fb-2', instagram_account_id: null, facebook_page_id: PAGE_A,
      username: 'fb-friend-two', audience_ig_user_id: '2002', follows_business: null,
      first_interaction_at: '2026-11-24T09:00:00Z', last_interaction_at: '2026-11-25T08:00:00Z',
      last_trigger_type: 'comment', total_triggers: 1,
    },
  ]);
  fake.replaceRows('dm_jobs', [
    // IG leg still works: one sent DM for ig-1.
    { id: 'job-ig-1', automation_id: 'auto-ig', instagram_account_id: ACCT_A, facebook_page_id: null, trigger_user_id: '1001', trigger_type: 'comment', trigger_event_id: 'e-ig-1', trigger_timestamp: '2026-11-27T19:30:00Z', status: 'sent', sent_at: '2026-11-27T19:30:00Z' },
    // fb-1: two sent FB DMs — the latest must win.
    { id: 'job-fb-1a', automation_id: 'auto-fb', instagram_account_id: null, facebook_page_id: PAGE_A, trigger_user_id: '2001', trigger_type: 'comment', trigger_event_id: 'e-fb-1', trigger_timestamp: '2026-11-27T17:00:00Z', status: 'sent', sent_at: '2026-11-27T17:00:00Z' },
    { id: 'job-fb-1b', automation_id: 'auto-fb', instagram_account_id: null, facebook_page_id: PAGE_A, trigger_user_id: '2001', trigger_type: 'comment', trigger_event_id: 'e-fb-2', trigger_timestamp: '2026-11-27T18:00:00Z', status: 'sent', sent_at: '2026-11-27T18:00:00Z' },
    // Same audience ID (2001) on ANOTHER page, sent later — must not leak into fb-1.
    { id: 'job-fb-x', automation_id: 'auto-fb-2', instagram_account_id: null, facebook_page_id: PAGE_B, trigger_user_id: '2001', trigger_type: 'comment', trigger_event_id: 'e-fb-x', trigger_timestamp: '2026-11-28T00:00:00Z', status: 'sent', sent_at: '2026-11-28T00:00:00Z' },
    // fb-2: only a failed FB job — no sent_at, so null.
    { id: 'job-fb-2a', automation_id: 'auto-fb', instagram_account_id: null, facebook_page_id: PAGE_A, trigger_user_id: '2002', trigger_type: 'comment', trigger_event_id: 'e-fb-3', trigger_timestamp: '2026-11-25T08:00:00Z', status: 'failed', sent_at: null, error_message: 'boom' },
  ]);
}

let savedFlag: string | undefined;

beforeEach(() => {
  savedFlag = process.env['WORKSPACE_RUNTIME_ENABLED'];
  process.env['WORKSPACE_RUNTIME_ENABLED'] = '';
  fake.calls.length = 0;
  seedAll();
  vi.mocked(createServiceClient).mockImplementation(() => fake as unknown as SupabaseClient);
  mockAuth.mockReset();
  mockAuth.mockResolvedValue(OWNER as never);
});

afterEach(() => {
  if (savedFlag === undefined) delete process.env['WORKSPACE_RUNTIME_ENABLED'];
  else process.env['WORKSPACE_RUNTIME_ENABLED'] = savedFlag;
});

async function listContacts(query = ''): Promise<{ contacts: Record<string, unknown>[] }> {
  const res = await GET(new Request(`http://localhost/api/contacts${query}`));
  expect(res.status).toBe(200);
  return (await res.json()) as { contacts: Record<string, unknown>[] };
}

describe('GET /api/contacts channel tabs', () => {
  it('default (no channel) returns IG rows only, each channel instagram', async () => {
    const { contacts } = await listContacts();
    expect(contacts.map((c) => c['id']).sort()).toEqual(['ig-1', 'ig-2']);
    for (const c of contacts) {
      expect(c['channel']).toBe('instagram');
      expect(c['facebook_page_id']).toBeNull();
    }
  });

  it('channel=instagram returns the same IG rows', async () => {
    const { contacts } = await listContacts('?channel=instagram');
    expect(contacts.map((c) => c['id']).sort()).toEqual(['ig-1', 'ig-2']);
    for (const c of contacts) expect(c['channel']).toBe('instagram');
  });

  it('channel=facebook returns FB rows only, each channel facebook', async () => {
    const { contacts } = await listContacts('?channel=facebook');
    expect(contacts.map((c) => c['id']).sort()).toEqual(['fb-1', 'fb-2']);
    for (const c of contacts) {
      expect(c['channel']).toBe('facebook');
      expect(c['facebook_page_id']).toBe(PAGE_A);
      expect(c['instagram_account_id']).toBeNull();
    }
  });

  it('channel=facebook + a page that is not the user’s 404s', async () => {
    const res = await GET(new Request(`http://localhost/api/contacts?channel=facebook&accountId=${PAGE_B}`));
    expect(res.status).toBe(404);
    expect((await res.json() as { error?: string }).error).toBe('Facebook page not found');
  });

  it('channel=instagram + an account that is not the user’s 404s', async () => {
    const res = await GET(new Request(`http://localhost/api/contacts?channel=instagram&accountId=${ACCT_B}`));
    expect(res.status).toBe(404);
    expect((await res.json() as { error?: string }).error).toBe('Instagram account not found');
  });

  it('channel=facebook + accountId scopes to that page', async () => {
    const { contacts } = await listContacts(`?channel=facebook&accountId=${PAGE_A}`);
    expect(contacts.map((c) => c['id']).sort()).toEqual(['fb-1', 'fb-2']);
  });

  it('an unknown channel value falls back to Instagram', async () => {
    const { contacts } = await listContacts('?channel=tiktok');
    expect(contacts.map((c) => c['id']).sort()).toEqual(['ig-1', 'ig-2']);
  });
});

describe('GET /api/contacts FB "DM sent" enrichment', () => {
  it('FB contact with several sent DMs shows the latest sent_at', async () => {
    const { contacts } = await listContacts('?channel=facebook');
    const fb1 = contacts.find((c) => c['id'] === 'fb-1');
    expect(fb1?.['last_dm_sent_at']).toBe('2026-11-27T18:00:00Z');
  });

  it('FB contact with no sent DM shows null, and another Page never leaks in', async () => {
    const { contacts } = await listContacts('?channel=facebook');
    const fb2 = contacts.find((c) => c['id'] === 'fb-2');
    expect(fb2?.['last_dm_sent_at']).toBeNull();
    // The PAGE_B row for the same audience (2001) is newer, but the
    // merge is keyed by (Page, audience) — fb-1 keeps its own.
    const fb1 = contacts.find((c) => c['id'] === 'fb-1');
    expect(fb1?.['last_dm_sent_at']).toBe('2026-11-27T18:00:00Z');
  });

  it('a failing dm_jobs leg still returns the FB list, with nulls', async () => {
    fake.failNextQuery('dm_jobs', { message: 'boom', code: 'XX000' });
    const { contacts } = await listContacts('?channel=facebook');
    expect(contacts).toHaveLength(2);
    for (const c of contacts) expect(c['last_dm_sent_at']).toBeNull();
  });
});

describe('FB DM-sent merge helpers (pure)', () => {
  it('buildLastFbDmSentAtMap picks the latest sent_at regardless of row order and skips nulls', () => {
    const map = buildLastFbDmSentAtMap([
      { facebook_page_id: 'p', trigger_user_id: 'u', sent_at: '2026-11-27T18:00:00Z' },
      { facebook_page_id: 'p', trigger_user_id: 'u', sent_at: null },
      { facebook_page_id: 'p', trigger_user_id: 'u', sent_at: '2026-11-27T17:00:00Z' },
      { facebook_page_id: 'p', trigger_user_id: 'v', sent_at: '2026-11-25T08:15:00Z' },
    ]);
    expect(map.get('p\nu')).toBe('2026-11-27T18:00:00Z');
    expect(map.get('p\nv')).toBe('2026-11-25T08:15:00Z');
    expect(map.size).toBe(2);
  });

  it('attachLastFbDmSentAt leaves unknown keys out and defaults the rest to null', () => {
    const out = attachLastFbDmSentAt(
      [
        { facebook_page_id: 'p', audience_ig_user_id: 'u', username: 'u1' },
        { facebook_page_id: 'p', audience_ig_user_id: 'w', username: 'w1' },
      ],
      new Map([['p\nu', '2026-11-27T18:00:00Z']]),
    );
    expect(out[0]?.last_dm_sent_at).toBe('2026-11-27T18:00:00Z');
    expect(out[1]?.last_dm_sent_at).toBeNull();
    expect(out[0]?.username).toBe('u1');
  });

  it('fetchLatestFbDmSentAt reads facebook_page_id rows (not IG rows)', async () => {
    const map = await fetchLatestFbDmSentAt(fake as unknown as SupabaseClient, [PAGE_A], ['2001', '2002']);
    expect(map.get(`${PAGE_A}\n2001`)).toBe('2026-11-27T18:00:00Z');
    expect(map.has(`${PAGE_A}\n2002`)).toBe(false);
  });
});

describe('useContacts passes the channel through (source pins)', () => {
  const hook = readFileSync(
    path.resolve(process.cwd(), 'src', 'hooks', 'useContacts.ts'),
    'utf8',
  );

  it('takes a channel param defaulting to instagram', () => {
    expect(hook).toContain("channel: 'instagram' | 'facebook' = 'instagram'");
  });

  it('names the channel in the React Query key so tabs never share a cache entry', () => {
    expect(hook).toContain("'contacts', channel, accountId ?? 'all'");
  });

  it('passes the channel as a query param to the API', () => {
    expect(hook).toContain('`/contacts?channel=${channel}');
  });

  it('ContactFromDB carries channel + both parent ids', () => {
    expect(hook).toContain("channel: 'instagram' | 'facebook'");
    expect(hook).toContain('facebook_page_id: string | null');
    expect(hook).toContain('instagram_account_id: string | null');
  });
});

describe('ContactsList renders the channel toggle (source pins)', () => {
  const list = readFileSync(
    path.resolve(process.cwd(), 'src', 'components', 'automations', 'ContactsList.tsx'),
    'utf8',
  );

  it('has an Instagram | Facebook PillToggle with matched glyphs', () => {
    expect(list).toContain('InstagramGlyph');
    expect(list).toContain('FacebookGlyph');
    expect(list).toContain('ariaLabel="Instagram or Facebook contacts"');
    expect(list).toContain('{ value: "instagram", label: "Instagram", icon: InstagramGlyph }');
    expect(list).toContain('{ value: "facebook", label: "Facebook", icon: FacebookGlyph }');
  });

  it('persists the channel in localStorage and passes it into useContacts', () => {
    expect(list).toContain('opendm-contacts-channel');
    expect(list).toContain('useContacts(undefined, channelTab)');
  });

  it('the channel toggle sits above the Contacts / Leads tabs', () => {
    expect(list.indexOf('Instagram or Facebook contacts')).toBeLessThan(
      list.indexOf('ariaLabel="Contacts or leads"'),
    );
  });

  it('the DM sent column still renders on both tabs', () => {
    expect(list).toContain('<th className="px-5 py-3">DM sent</th>');
    expect(list).toContain('formatDateTime(contact.last_dm_sent_at)');
  });

  it('row labels are channel-aware (FB user / FB id, not IGSID)', () => {
    expect(list).toContain('"FB user"');
    expect(list).toContain('isFbRow ? "FB" : "IGSID"');
  });
});
