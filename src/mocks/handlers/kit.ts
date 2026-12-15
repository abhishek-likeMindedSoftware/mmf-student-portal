import { delay, http, HttpResponse, type PathParams } from 'msw';
import type { ApiResponse, ErrorCode } from '@shared';
import { ERROR_MESSAGES, messageForCode } from '@shared';
import { API_BASE, LATENCY_MS } from '../config';
import { db, mutate } from '../db';
import type { GuardianRec, MockDb, StudentRec, UserRec } from '../db.types';
import { advanceDeliveries } from '../rules/claims';

/** Thrown by handlers; the kit turns it into the contract's error envelope. */
export class ApiFail extends Error {
  constructor(public status: number, public errorCode: ErrorCode, message?: string, public data: unknown = null) {
    super(message ?? messageForCode(errorCode));
  }
}
export const fail = (status: number, errorCode: ErrorCode, message?: string, data?: unknown): never => {
  throw new ApiFail(status, errorCode, message, data);
};
export const notFound = (code: ErrorCode = 'NOT_FOUND'): never => fail(404, code);

const STATUS_TEXT: Record<number, string> = { 200: 'OK', 400: 'BadRequest', 401: 'Unauthorized', 403: 'Forbidden', 404: 'NotFound', 409: 'Conflict', 429: 'TooManyRequests', 500: 'InternalServerError' };
const envelope = <T>(status: number, data: T | null, message = 'OK', errorCode: ErrorCode | null = null): ApiResponse<T> => ({
  timestamp: new Date().toISOString(), status, statusText: STATUS_TEXT[status] ?? 'Error', message, data, errorCode,
});

export interface Ctx {
  params: PathParams;
  query: URLSearchParams;
  request: Request;
  db: MockDb;
  body<T>(): Promise<T>;
  form(): Promise<FormData>;
  /** The signed-in account, or a 401. In preview mode every write is refused. */
  user(): { user: UserRec; preview: boolean };
  /** The signed-in student. With `linked: false` an unlinked student is allowed (linking pages). */
  student(opts?: { linked?: boolean }): StudentRec;
  guardian(): GuardianRec;
  param(name: string): string;
}

function userFromRequest(request: Request, d: MockDb): { user: UserRec; preview: boolean } {
  const token = request.headers.get('Authorization')?.replace(/^Bearer\s+/i, '');
  if (!token?.startsWith('mock.')) return fail(401, 'UNAUTHORIZED');
  const raw = token.slice(5);
  const preview = raw.startsWith('preview.');
  const user = preview ? d.users.find(u => u.studentId === raw.slice(8)) : d.users.find(u => u.id === raw);
  if (!user) return fail(401, 'UNAUTHORIZED');
  if (preview && request.method !== 'GET') return fail(403, 'PREVIEW_READ_ONLY');
  return { user, preview };
}

function makeCtx(request: Request, params: PathParams): Ctx {
  const d = db();
  const auth = () => userFromRequest(request, d);
  return {
    params, request, db: d, query: new URL(request.url).searchParams,
    body: async <T,>() => ((await request.json().catch(() => ({}))) as T),
    form: () => request.formData(),
    param: name => String(params[name]),
    user: auth,
    student({ linked = true } = {}) {
      const { user } = auth();
      const s = user.studentId ? d.students.find(x => x.id === user.studentId) : undefined;
      if (!s) return fail(403, 'FORBIDDEN');
      if (linked && s.linkStatus !== 'LinkedByVerification' && s.linkStatus !== 'LinkedByDhe') return fail(403, 'FORBIDDEN');
      return s;
    },
    guardian() {
      const { user } = auth();
      const g = user.guardianId ? d.guardians.find(x => x.id === user.guardianId) : undefined;
      return g ?? fail(403, 'FORBIDDEN');
    },
  };
}

type Resolver = (ctx: Ctx) => unknown | Promise<unknown>;
type Method = 'get' | 'post' | 'put' | 'delete';

function define(method: Method, path: string, resolver: Resolver) {
  return http[method](`${API_BASE}${path}`, async ({ request, params }) => {
    const d = db();
    await delay(d.dev.slowNetwork ? 2000 : LATENCY_MS);
    if (d.dev.failNextRequest) {
      mutate(x => { x.dev.failNextRequest = false; });
      return HttpResponse.json(envelope(500, null, ERROR_MESSAGES.SERVER_ERROR, 'SERVER_ERROR'), { status: 500 });
    }
    try {
      mutate(x => advanceDeliveries(x));
      const data = await resolver(makeCtx(request, params));
      if (data instanceof Response) return data;
      return HttpResponse.json(envelope(200, data ?? null));
    } catch (e) {
      if (e instanceof ApiFail) return HttpResponse.json(envelope(e.status, e.data, e.message, e.errorCode), { status: e.status });
      console.error('[mock] unexpected error', e);
      return HttpResponse.json(envelope(500, null, ERROR_MESSAGES.SERVER_ERROR, 'SERVER_ERROR'), { status: 500 });
    }
  });
}

export const GET = (path: string, r: Resolver) => define('get', path, r);
export const POST = (path: string, r: Resolver) => define('post', path, r);
export const PUT = (path: string, r: Resolver) => define('put', path, r);
export const DELETE = (path: string, r: Resolver) => define('delete', path, r);
