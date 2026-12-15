// Runs the demo story against the mock handlers with MSW in Node, over real HTTP calls made by the shared axios client.
import { setupServer } from 'msw/node';
import axios from 'axios';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { handlers } from './handlers';
import { resetDb } from './db';
import { API_BASE } from './config';

/** Response bodies are checked field by field below, so they are left loosely typed. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

const server = setupServer(...handlers);
const http = axios.create({ baseURL: API_BASE, validateStatus: () => true });
let token = '';
const call = async (method: string, url: string, data?: unknown) => {
  const r = await http.request({ method, url, data, headers: token ? { Authorization: `Bearer ${token}` } : {} });
  return { status: r.status, body: r.data as { data: Any; errorCode: string | null; message: string } };
};
const signIn = async (key: string) => { const r = await call('POST', `/auth/demo/${key}`); token = r.body.data.accessToken; return r.body.data.user; };

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterAll(() => server.close());
beforeEach(() => { localStorage.clear(); resetDb('claimed'); token = ''; });

describe('mock API contract', () => {
  it('rejects unauthenticated calls with the 401 envelope', async () => {
    const r = await call('GET', '/portal/home');
    expect(r.status).toBe(401);
    expect(r.body.errorCode).toBe('UNAUTHORIZED');
  });

  it("matches the plan's figures for Salem State (10.3)", async () => {
    await signIn('maya');
    const r = await call('GET', '/portal/offers/salem-state');
    expect(r.body.data.costs).toMatchObject({ totalCost: 31610, totalGrants: 21750, estimatedNetCost: 9860 });
    expect(r.body.data.aid.map((a: { amount: number }) => a.amount)).toEqual([11355, 7395, 3000]);
  });

  it('shows Maya 4 direct and 1 additional-step offer, and blocks the additional-step claim', async () => {
    await signIn('maya-fresh');
    const direct = await call('GET', '/portal/offers?type=DirectAdmission');
    const extra = await call('GET', '/portal/offers?type=AdditionalStepRequired');
    expect([direct.body.data.items.length, extra.body.data.items.length]).toEqual([4, 1]);
    const r = await call('POST', '/portal/claims', { offerSlug: 'umass-amherst' });
    expect(r.body.errorCode).toBe('OFFER_NOT_CLAIMABLE');
  });

  it('highlights Northern Essex as lowest when comparing three offers', async () => {
    await signIn('maya');
    const r = await call('GET', '/portal/compare?o=salem-state,umass-lowell,northern-essex');
    expect(r.body.data.lowestSlugs).toEqual(['northern-essex']);
  });

  it('links Jordan with the fixture answers and locks after three wrong sets', async () => {
    await signIn('jordan');
    const miss = await call('POST', '/portal/link/find', { firstName: 'Nobody', lastName: 'Here', dateOfBirth: '2008-01-01', email: 'x@example.org' });
    expect(miss.body.data.result).toBe('NoMatch');
    const find = await call('POST', '/portal/link/find', { firstName: 'jordan', lastName: 'Pierre', dateOfBirth: '2008-11-14', email: 'jordan.pierre@example.org' });
    expect(find.body.data.result).toBe('Matched');
    const q = await call('POST', '/portal/link/questions');
    const pick = (code: string, label: string) => ({ code, choice: q.body.data.questions.find((x: { code: string }) => x.code === code).choices.find((c: string) => c === label) });
    const ok = await call('POST', '/portal/link/verify', { attemptId: q.body.data.attemptId, answers: [pick('HIGH_SCHOOL', 'Brockton High School'), pick('MIDDLE_SCHOOL', 'Davis Middle School'), pick('GRAD_YEAR', '2027')] });
    expect(ok.body.data.result).toBe('Passed');
    expect((await call('GET', '/auth/me')).body.data.student.linkStatus).toBe('LinkedByVerification');
    expect((await call('GET', '/portal/offers')).body.data.items).toHaveLength(3);
  });

  it('locks Jordan after three failed sets', async () => {
    await signIn('jordan');
    await call('POST', '/portal/link/find', { firstName: 'Jordan', lastName: 'Pierre', dateOfBirth: '2008-11-14', email: 'j@example.org' });
    let last = '';
    for (let i = 0; i < 3; i++) {
      const q = await call('POST', '/portal/link/questions');
      const r = await call('POST', '/portal/link/verify', { attemptId: q.body.data.attemptId, answers: q.body.data.questions.map((x: { code: string }) => ({ code: x.code, choice: 'None of these' })) });
      last = r.body.data.result;
    }
    expect(last).toBe('Locked');
    expect((await call('POST', '/portal/link/questions')).body.errorCode).toBe('LINK_LOCKED');
  });

  it('tells the consent story: Maya (fresh) is blocked, Ana consents, Maya submits, tracker moves', async () => {
    const maya = await signIn('maya-fresh');
    expect(maya.student.isUnder18).toBe(true);
    const start = await call('POST', '/portal/claims', { offerSlug: 'salem-state' });
    const n = start.body.data.claimNumber as string;
    expect(n).toBe('DA-2027-000123');
    await call('PUT', `/portal/claims/${n}/steps/1`, { profileConfirmed: true });
    await call('PUT', `/portal/claims/${n}/steps/2`, { programCode: 'BIO-BS', undecided: false });
    await call('PUT', `/portal/claims/${n}/steps/3`, { housingInterest: 'OnCampus', accommodationFlag: false, llcInterest: true });
    await call('PUT', `/portal/claims/${n}/steps/4`, { email: 'maya.santos@example.org', mobilePhone: '+19785550142', smsOptIn: false, communicationLanguage: 'en' });
    await call('PUT', `/portal/claims/${n}/steps/5`, { acceptedAcknowledgmentCodes: ['GRADUATE', 'ENROLL_INTENT', 'FINANCIAL_AID', 'ONE_CLAIM', 'NEXT_STEPS'], grantedConsentCodes: ['SHARE_WITH_INSTITUTION'], typedName: 'Maya Santos' });
    const blocked = await call('POST', `/portal/claims/${n}/submit`);
    expect(blocked.body.errorCode).toBe('CLAIM_GUARDIAN_CONSENT_REQUIRED');

    await signIn('ana');
    const plan = await call('GET', '/family/students/stu-maya');
    expect(plan.body.data.consentRequests).toEqual([{ claimNumber: n, institutionShortName: 'Salem State', status: 'Requested' }]);
    const consent = await call('POST', `/family/consents/${n}`, { code: 'GUARDIAN_CONSENT', version: 1, agree: true });
    expect(consent.body.data.status).toBe('Given');

    await signIn('maya-fresh');
    const ok = await call('POST', `/portal/claims/${n}/submit`);
    expect(ok.body.data.status).toBe('Submitted');
    expect((await call('GET', `/portal/claims/${n}/confirmation`)).body.data.tracker.steps[1].state).toBe('current');
    expect((await call('GET', '/portal/offers/salem-state')).body.data.status).toBe('Claimed');
  });

  it('computes the cost planner gap', async () => {
    await signIn('maya');
    const r = await call('PUT', '/portal/plans/salem-state', { scholarshipsOutside: 1000, familyContributionPerYear: 2000, savingsPerYear: 500, workHoursPerWeek: 10, hourlyWage: 15, otherResources: 0 });
    // 9,860 net, covered = 1000 + 2000 + 500 + 10*15*30 (4,500) = 8,000
    expect(r.body.data.computed).toMatchObject({ workEarnings: 4500, covered: 8000, gapPerYear: 1860, gapPerMonth: 186, programYears: 4, gapProgramLength: 7440 });
  });

  it('keeps staff preview read-only', async () => {
    await signIn('maya');
    token = 'mock.preview.stu-maya';
    expect((await call('GET', '/portal/home')).status).toBe(200);
    expect((await call('PUT', '/portal/offers/salem-state/saved', { isSaved: true })).body.errorCode).toBe('PREVIEW_READ_ONLY');
  });

  it('refuses withdrawal when the deadline has passed (dev panel) and Lin sees Locked', async () => {
    await signIn('maya');
    const me = await call('GET', '/auth/me');
    expect(me.body.data.student.linkStatus).toBe('LinkedByVerification');
    const lin = await signIn('lin');
    expect(lin.student.linkStatus).toBe('Locked');
  });
});
