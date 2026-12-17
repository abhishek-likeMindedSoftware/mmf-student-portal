import type { MeDto } from '@shared';
import { isLinked, landingPathFor } from './hooks';
import { paths } from './paths';

type Student = NonNullable<MeDto['student']>;

const me = (roles: MeDto['roles'], student?: Partial<Student>): MeDto => ({
  userId: 'u1', email: 'a@example.test', displayName: 'A', roles, emailVerified: true, isPreview: false,
  student: student ? ({ studentId: 's1', linkStatus: 'NotLinked', preferredName: null, isUnder18: null, onboardingCompleted: true, onboardingSkipped: false, preferredLanguage: 'en', ...student } as Student) : undefined,
});

describe('landingPathFor', () => {
  it('sends a guardian to the family view', () => {
    expect(landingPathFor(me(['Guardian']))).toBe(paths.family);
  });
  it('sends a student with no record link to /link', () => {
    expect(landingPathFor(me(['Student'], { linkStatus: 'NotLinked' }))).toBe(paths.link);
    expect(landingPathFor(me(['Student']))).toBe(paths.link);
  });
  it('sends a locked student to /link/locked', () => {
    expect(landingPathFor(me(['Student'], { linkStatus: 'Locked' }))).toBe(paths.linkLocked);
  });
  it('sends a linked student who has not onboarded to the welcome flow', () => {
    const s = { linkStatus: 'LinkedByVerification', onboardingCompleted: false, onboardingSkipped: false } as const;
    expect(landingPathFor(me(['Student'], s))).toBe(paths.welcome);
  });
  it('sends a linked student who skipped or finished onboarding to the portal', () => {
    expect(landingPathFor(me(['Student'], { linkStatus: 'LinkedByDhe', onboardingCompleted: true }))).toBe(paths.portal);
    expect(landingPathFor(me(['Student'], { linkStatus: 'LinkedByDhe', onboardingCompleted: false, onboardingSkipped: true }))).toBe(paths.portal);
  });
  it('treats a user with both roles as a student', () => {
    expect(landingPathFor(me(['Student', 'Guardian'], { linkStatus: 'NotLinked' }))).toBe(paths.link);
  });
});

describe('isLinked', () => {
  it('is true only for a record linked by verification or by DHE', () => {
    expect(isLinked(me(['Student'], { linkStatus: 'LinkedByVerification' }))).toBe(true);
    expect(isLinked(me(['Student'], { linkStatus: 'LinkedByDhe' }))).toBe(true);
    expect(isLinked(me(['Student'], { linkStatus: 'NotLinked' }))).toBe(false);
    expect(isLinked(me(['Student'], { linkStatus: 'Locked' }))).toBe(false);
    expect(isLinked(null)).toBe(false);
  });
});
