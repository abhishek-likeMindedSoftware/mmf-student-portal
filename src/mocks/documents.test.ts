// @vitest-environment node
// Node has a real FormData and File, so upload rules are tested here instead of in jsdom.
import axios from 'axios';
import { setupServer } from 'msw/node';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

const store = new Map<string, string>();
Object.defineProperty(globalThis, 'localStorage', {
  value: { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), removeItem: (k: string) => void store.delete(k), clear: () => store.clear() },
});

// In Node there is no page origin, so the handlers need an absolute base URL.
vi.stubEnv('VITE_API_BASE_URL', 'http://localhost/api');
const { handlers } = await import('./handlers');
const { resetDb } = await import('./db');

const BASE = 'http://localhost/api';
const server = setupServer(...handlers);
const http = axios.create({ baseURL: BASE, validateStatus: () => true });
let auth = {};

beforeAll(async () => {
  server.listen({ onUnhandledRequest: 'error' });
});
afterAll(() => server.close());
beforeEach(async () => {
  store.clear(); resetDb('claimed');
  const r = await http.post('/auth/demo/maya');
  auth = { headers: { Authorization: `Bearer ${r.data.data.accessToken}` } };
});

const upload = (name: string, bytes: number[] | string, requestId?: string) => {
  const form = new FormData();
  form.append('file', new File([typeof bytes === 'string' ? bytes : new Uint8Array(bytes)], name));
  if (requestId) form.append('requestId', requestId);
  return http.post('/portal/documents', form, auth);
};

describe('document upload rules (plan 9.4)', () => {
  it('rejects file types other than pdf, jpg, jpeg and png', async () => {
    expect((await upload('notes.exe', 'x')).data.errorCode).toBe('DOC_TYPE_NOT_ALLOWED');
  });
  it('rejects a renamed file whose contents do not match its type', async () => {
    expect((await upload('grades.pdf', 'this is not a pdf')).data.errorCode).toBe('DOC_SIGNATURE_MISMATCH');
  });
  it('accepts a real PDF for a request and moves the request to Uploaded', async () => {
    const r = await upload('grades.pdf', [0x25, 0x50, 0x44, 0x46, 0x2d], 'req-uma-grades');
    expect(r.status).toBe(200);
    const docs = (await http.get('/portal/documents', auth)).data.data;
    expect(docs.requested.find((x: { id: string }) => x.id === 'req-uma-grades').status).toBe('Uploaded');
  });
});
