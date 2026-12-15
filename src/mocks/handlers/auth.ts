import type { DemoPersonaDto, LoginResponse } from '@shared';
import { db, resetDb, session } from '../db';
import type { MockDb, UserRec } from '../db.types';
import { addHours, nowIso } from '../ids';
import { toMe } from '../rules/student';
import { fail, GET, POST } from './kit';

const PERSONAS: DemoPersonaDto[] = [
  { key: 'maya-new', displayName: 'Maya Santos: new account', description: 'Just signed up. Find her record with Maya Santos, born June 2, 2009. Her record: Lawrence High School, Arlington Middle School, class of 2027, house number 12, phone ends 0142. Then set up the profile and claim a spot.', role: 'Student' },
  { key: 'maya-profile', displayName: 'Maya Santos: finish profile', description: 'Linked, but her profile is bare. Fills it in, then picks a college.', role: 'Student' },
  { key: 'maya-fresh', displayName: 'Maya Santos: ready to claim', description: 'Profile done, five offers, no claim yet. Under 18, so a parent must consent.', role: 'Student' },
  { key: 'maya-draft', displayName: 'Maya Santos: claim in progress', description: 'Started a claim for Salem State and is on step 3 of 6.', role: 'Student' },
  { key: 'maya-consent', displayName: 'Maya Santos: waiting for parent', description: 'Claim filled in; needs her mother to give consent before she can send it.', role: 'Student' },
  { key: 'maya', displayName: 'Maya Santos: claimed', description: 'Her claim to Salem State is sent and received. Checklist, documents and messages are active.', role: 'Student' },
  { key: 'maya-locked', displayName: 'Maya Santos: locked out', description: 'Failed the identity questions three times and needs DHE help.', role: 'Student' },
  { key: 'ana', displayName: 'Ana Santos', description: "Maya's mother. Family view and consent.", role: 'Guardian' },
];

/** Kept for the tests and for anyone who types the address by hand; the picker shows Maya's stories instead. */
const HIDDEN_KEYS = ['jordan', 'lin'];

function loginResponse(d: MockDb, user: UserRec): LoginResponse {
  session.set(user.id);
  return { accessToken: `mock.${user.id}`, accessTokenExpiresAt: addHours(nowIso(), 1), user: toMe(d, user) };
}

export const authHandlers = [
  POST('/auth/refresh', ctx => {
    const user = ctx.db.users.find(u => u.id === session.get());
    return user ? loginResponse(ctx.db, user) : fail(401, 'UNAUTHORIZED');
  }),
  POST('/auth/logout', () => { session.set(null); return {}; }),
  GET('/auth/me', ctx => {
    const { user, preview } = ctx.user();
    return toMe(ctx.db, user, { preview });
  }),

  GET('/auth/demo/personas', () => PERSONAS),
  POST('/auth/demo/:key', ctx => {
    const key = ctx.param('key');
    if (!PERSONAS.some(p => p.key === key) && !HIDDEN_KEYS.includes(key)) return fail(404, 'NOT_FOUND');
    // A Maya story always starts from a clean slate, except when you come back to it from Ana (after she gives consent), which keeps Maya's progress.
    const STORY: Record<string, MockDb['mayaState']> = { maya: 'claimed', 'maya-fresh': 'fresh', 'maya-new': 'new', 'maya-profile': 'profile', 'maya-draft': 'draft', 'maya-consent': 'consent', 'maya-locked': 'locked' };
    const fromAna = session.get() === 'usr-ana' && db().mayaState === STORY[key];
    if (STORY[key] && !fromAna) resetDb(STORY[key]);
    const d = db();
    const user = d.users.find(u => u.persona === (key.startsWith('maya') ? 'maya' : key))!;
    return loginResponse(d, user);
  }),
];
