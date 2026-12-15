import type { MeDto } from '@shared';
import type { GuardianRec, MockDb, StudentRec, UserRec } from '../db.types';

export const isUnder18 = (s: StudentRec, now: Date = new Date()): boolean => {
  const dob = new Date(`${s.dateOfBirth}T12:00:00Z`);
  const eighteen = new Date(Date.UTC(dob.getUTCFullYear() + 18, dob.getUTCMonth(), dob.getUTCDate()));
  return now < eighteen;
};

export const displayName = (s: StudentRec): string => s.preferredName || s.firstName;

export function toMe(db: MockDb, user: UserRec, opts: { preview?: boolean } = {}): MeDto {
  const student = user.studentId ? db.students.find(s => s.id === user.studentId) : undefined;
  const guardian: GuardianRec | undefined = user.guardianId ? db.guardians.find(g => g.id === user.guardianId) : undefined;
  return {
    userId: user.id, email: user.email, displayName: user.displayName, roles: user.roles, emailVerified: user.emailVerified, isPreview: !!opts.preview,
    student: student ? {
      studentId: student.id, linkStatus: student.linkStatus, preferredName: student.preferredName, isUnder18: isUnder18(student),
      onboardingCompleted: student.onboarding.completed, onboardingSkipped: student.onboarding.skipped, preferredLanguage: student.preferredLanguage,
    } : user.roles.includes('Student') ? {
      // A new account that has not linked a record yet.
      studentId: null, linkStatus: 'NotLinked', preferredName: null, isUnder18: null, onboardingCompleted: false, onboardingSkipped: false, preferredLanguage: 'en',
    } : undefined,
    guardian: guardian && {
      guardianId: guardian.id,
      students: db.guardianAccess
        .filter(a => a.guardianId === guardian.id && a.status === 'Active')
        .map(a => ({ studentId: a.studentId, displayName: displayName(db.students.find(s => s.id === a.studentId)!) })),
    },
  };
}
