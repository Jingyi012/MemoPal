import { expect, it, vi } from 'vitest';

it('uses API file storage for uploads and static paths for illustrations without a CDN', async () => {
  vi.stubEnv('VITE_MEDIA_BASE_URL', '');
  try {
    const { resolveMediaUrl } = await import('./mediaUrl');
    const path = '/content/course-cover/example.jpg';
    const api = 'http://localhost:5080';
    expect(resolveMediaUrl(path, api + '/')).toBe(api + '/files' + path);
    expect(resolveMediaUrl(path, api + '/files')).toBe(api + '/files' + path);
    expect(resolveMediaUrl('/assets/journey/garden.webp', api)).toBe(api + '/assets/journey/garden.webp');
  } finally {
    vi.unstubAllEnvs();
  }
});
