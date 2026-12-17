import { DEFAULT_API_BASE_URL, env } from './env';

describe('portal settings', () => {
  it('has an API base URL without a trailing slash', () => {
    expect(env.apiBaseUrl.length).toBeGreaterThan(0);
    expect(env.apiBaseUrl.endsWith('/')).toBe(false);
  });
  it('falls back to the proxied /api path', () => {
    expect(DEFAULT_API_BASE_URL).toBe('/api');
  });
  it('shows demo features only when VITE_DEMO is exactly "true"', () => {
    expect(env.demo).toBe(import.meta.env.VITE_DEMO === 'true');
  });
});
