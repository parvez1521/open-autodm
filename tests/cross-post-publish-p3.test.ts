/**
 * P3 cross-post tests: LinkedIn fields, OAuth, and the three-step
 * video post (register upload → PUT bytes → create post). fetch is
 * mocked — no LinkedIn call leaves this file.
 */

import { describe, expect, it, vi, beforeEach } from 'vitest';
import {
  MAX_LINKEDIN_COMMENTARY_CHARS,
  MAX_LINKEDIN_HASHTAGS,
  buildLinkedInCommentary,
  validateLinkedInFields,
} from '../src/lib/publish/fields';
import {
  buildLinkedInOAuthUrl,
  exchangeLinkedInCodeForTokens,
  getLinkedInProfile,
  linkedinPersonUrn,
} from '../src/lib/linkedin/oauth';
import { publishLinkedInVideo, registerLinkedInVideoUpload } from '../src/lib/linkedin/publish';

beforeEach(() => {
  vi.stubGlobal('fetch', vi.fn());
});

const validFields = {
  title: 'How to automate your DMs',
  commentary: 'A quick guide.',
  hashtags: ['tech', 'automation'],
  visibility: 'PUBLIC',
};

describe('validateLinkedInFields', () => {
  it('accepts a valid set of fields', () => {
    expect(validateLinkedInFields(validFields)).toEqual({});
  });

  it('rejects a missing title', () => {
    expect(validateLinkedInFields({ ...validFields, title: '  ' }).title).toContain('required');
  });

  it(`rejects post text with hashtags over ${MAX_LINKEDIN_COMMENTARY_CHARS} chars`, () => {
    expect(
      validateLinkedInFields({ ...validFields, commentary: 'x'.repeat(3001) }).commentary
    ).toContain('3000');
  });

  it(`rejects more than ${MAX_LINKEDIN_HASHTAGS} hashtags`, () => {
    const tags = Array.from({ length: 31 }, (_, i) => `tag${i}`);
    expect(validateLinkedInFields({ ...validFields, hashtags: tags }).hashtags).toContain('30');
  });

  it('rejects an unknown visibility', () => {
    expect(validateLinkedInFields({ ...validFields, visibility: 'FRIENDS' }).visibility).toContain('Public');
  });
});

describe('buildLinkedInCommentary', () => {
  it('appends hashtags after a blank line', () => {
    expect(buildLinkedInCommentary('A guide.', ['tech'])).toBe('A guide.\n\n#tech');
  });

  it('returns the commentary alone when there are no hashtags', () => {
    expect(buildLinkedInCommentary('A guide.', [])).toBe('A guide.');
  });

  it('returns only the hashtags when the commentary is empty', () => {
    expect(buildLinkedInCommentary('', ['tech'])).toBe('#tech');
  });
});

describe('LinkedIn OAuth', () => {
  it('builds a consent URL with the member-social scope', () => {
    const url = new URL(buildLinkedInOAuthUrl('cid', 'https://opendm.in/api/linkedin/callback', 'state-1'));
    expect(url.hostname).toBe('www.linkedin.com');
    expect(url.searchParams.get('response_type')).toBe('code');
    expect(url.searchParams.get('client_id')).toBe('cid');
    expect(url.searchParams.get('scope')).toBe('openid profile w_member_social');
    expect(url.searchParams.get('redirect_uri')).toBe('https://opendm.in/api/linkedin/callback');
    expect(url.searchParams.get('state')).toBe('state-1');
  });

  it('exchanges a code for an access token', async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ access_token: 'li-at', expires_in: 5184000, scope: 'openid profile w_member_social' }),
    } as never);
    const tokens = await exchangeLinkedInCodeForTokens('code-1', 'cid', 'csecret', 'https://opendm.in/api/linkedin/callback');
    expect(tokens.access_token).toBe('li-at');
    expect(tokens.expires_in).toBe(5184000);
    const [, init] = fetchMock.mock.calls[0]!;
    expect(String(init?.body)).toContain('grant_type=authorization_code');
    expect(String(init?.body)).toContain('code=code-1');
  });

  it('throws when the token exchange fails', async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockResolvedValueOnce({ ok: false, status: 400, text: async () => 'invalid_grant' } as never);
    await expect(exchangeLinkedInCodeForTokens('bad', 'cid', 'csecret', 'https://x/cb')).rejects.toThrow('400');
  });

  it('fetches the member profile', async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ sub: 'person-123', name: 'Parvez Siddiqui', picture: 'https://x/p.jpg' }),
    } as never);
    const profile = await getLinkedInProfile('li-at');
    expect(profile).toEqual({ sub: 'person-123', name: 'Parvez Siddiqui', pictureUrl: 'https://x/p.jpg' });
    const [url] = fetchMock.mock.calls[0]!;
    expect(String(url)).toContain('/v2/userinfo');
  });

  it('builds the person URN from the member id', () => {
    expect(linkedinPersonUrn('person-123')).toBe('urn:li:person:person-123');
  });
});

describe('publishLinkedInVideo', () => {
  const baseParams = {
    accessToken: 'li-at',
    personUrn: 'urn:li:person:person-123',
    videoUrl: 'https://example.supabase.co/storage/v1/object/public/cross-post-videos/u1/d1.mp4',
    fileSizeBytes: 12345,
    mimeType: 'video/mp4',
    title: 'How to automate your DMs',
    commentary: 'A quick guide.\n\n#tech',
    visibility: 'PUBLIC' as const,
  };

  const registerResponse = {
    ok: true,
    json: async () => ({
      value: {
        asset: 'urn:li:digitalmediaAsset:C5610AQF123',
        uploadMechanism: {
          'com.linkedin.digitalmedia.uploading.MediaUploadHttpRequest': {
            uploadUrl: 'https://api.linkedin.com/v2/assets/C5610AQF123/feedshare-upload?x=1',
          },
        },
      },
    }),
  } as never;

  it('registers, PUTs the bytes, then creates the post', async () => {
    const fetchMock = vi.mocked(fetch);
    const videoStream = new ReadableStream();
    fetchMock
      .mockResolvedValueOnce(registerResponse)
      .mockResolvedValueOnce({ ok: true, body: videoStream } as never)
      .mockResolvedValueOnce({ ok: true } as never)
      .mockResolvedValueOnce({
        ok: true,
        headers: new Headers(),
        json: async () => ({ id: 'urn:li:share:987654321' }),
      } as never);

    const result = await publishLinkedInVideo(baseParams);
    expect(result).toEqual({
      shareUrn: 'urn:li:share:987654321',
      postUrl: 'https://www.linkedin.com/feed/update/urn:li:share:987654321',
    });

    const [registerUrl, registerInit] = fetchMock.mock.calls[0]!;
    expect(String(registerUrl)).toContain('/rest/assets?action=registerUpload');
    const registerHeaders = new Headers(registerInit?.headers as HeadersInit);
    expect(registerHeaders.get('LinkedIn-Version')).toBe('202401');
    const registerBody = JSON.parse(String(registerInit?.body));
    expect(registerBody.registerUploadRequest.owner).toBe('urn:li:person:person-123');
    expect(registerBody.registerUploadRequest.recipes).toEqual(['urn:li:digitalmediaRecipe:feedshare-video']);

    const [putUrl, put] = fetchMock.mock.calls[2]!;
    expect(putUrl).toBe('https://api.linkedin.com/v2/assets/C5610AQF123/feedshare-upload?x=1');
    expect(put?.method).toBe('PUT');

    const [postUrl, postInit] = fetchMock.mock.calls[3]!;
    expect(String(postUrl)).toBe('https://api.linkedin.com/rest/posts');
    const postBody = JSON.parse(String(postInit?.body));
    expect(postBody.author).toBe('urn:li:person:person-123');
    expect(postBody.commentary).toBe('A quick guide.\n\n#tech');
    expect(postBody.visibility).toBe('PUBLIC');
    expect(postBody.content.media.id).toBe('urn:li:digitalmediaAsset:C5610AQF123');
    expect(postBody.content.media.title).toBe('How to automate your DMs');
    expect(postBody.lifecycleState).toBe('PUBLISHED');
  });

  it('throws when the upload registration fails', async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockResolvedValueOnce({ ok: false, status: 403, text: async () => 'not_permitted' } as never);
    await expect(publishLinkedInVideo(baseParams)).rejects.toThrow('403');
  });

  it('throws when the registration returns no asset', async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockResolvedValueOnce({ ok: true, json: async () => ({ value: {} }) } as never);
    await expect(publishLinkedInVideo(baseParams)).rejects.toThrow('no asset');
  });

  it('throws when the byte PUT fails', async () => {
    const fetchMock = vi.mocked(fetch);
    const videoStream = new ReadableStream();
    fetchMock
      .mockResolvedValueOnce(registerResponse)
      .mockResolvedValueOnce({ ok: true, body: videoStream } as never)
      .mockResolvedValueOnce({ ok: false, status: 500, text: async () => 'backendError' } as never);
    await expect(publishLinkedInVideo(baseParams)).rejects.toThrow('500');
  });

  it('throws when the post creation fails', async () => {
    const fetchMock = vi.mocked(fetch);
    const videoStream = new ReadableStream();
    fetchMock
      .mockResolvedValueOnce(registerResponse)
      .mockResolvedValueOnce({ ok: true, body: videoStream } as never)
      .mockResolvedValueOnce({ ok: true } as never)
      .mockResolvedValueOnce({ ok: false, status: 401, text: async () => 'unauthorized' } as never);
    await expect(publishLinkedInVideo(baseParams)).rejects.toThrow('401');
  });

  it('registerLinkedInVideoUpload returns the asset + upload URL', async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockResolvedValueOnce(registerResponse);
    const reg = await registerLinkedInVideoUpload('li-at', 'urn:li:person:person-123');
    expect(reg).toEqual({
      assetUrn: 'urn:li:digitalmediaAsset:C5610AQF123',
      uploadUrl: 'https://api.linkedin.com/v2/assets/C5610AQF123/feedshare-upload?x=1',
    });
  });
});
