import { acknowledgments, studentConsent } from './fixtures/templates';
import { guardians, students, users } from './fixtures/people';
import { offers } from './fixtures/offers';
import { institutionBySlug } from './fixtures/institutions';
import { term } from './fixtures/term';
import type { ClaimRec, EventRec, MockDb, NotificationRec } from './db.types';
import { addDays, addHours, newId, nowIso, toDate } from './ids';
import { regenerateTasks } from './rules/tasks';
import { nextClaimNumber, renderConfirmationEmail } from './rules/claims';

/**
 * The demo story Maya starts in. `claimed` is the finished journey; the rest stop earlier so each step of the product can be tried:
 * `new` (find my record), `profile` (finish my profile), `fresh` (ready to claim), `draft` (claim half done), `consent` (waiting for a parent), `locked`.
 */
export type MayaState = 'claimed' | 'fresh' | 'draft' | 'consent' | 'profile' | 'new' | 'locked';
export const DB_VERSION = 2;

const NOTIFICATION_TYPES = ['Deadline', 'Offer', 'Claim', 'Document', 'Message', 'Profile', 'System'] as const;
const defaultPrefs = () => NOTIFICATION_TYPES.map(type => ({ type, inApp: true, email: true, sms: false }));

const event = (studentId: string, eventType: EventRec['eventType'], summary: string, actorType: EventRec['actorType'], occurredAt: string): EventRec => ({
  id: newId(), studentId, eventType, summary, actorType, occurredAt,
});

/** Builds the whole mock database. Maya starts either "fresh" (no claim) or "claimed" (plan 10.2). */
export function buildSeed(mayaState: MayaState): MockDb {
  const now = nowIso();
  const db: MockDb = {
    version: DB_VERSION, users: structuredClone(users), students: students(), guardians: structuredClone(guardians), offers: offers(), claims: [], events: [],
    tasks: [], documents: [], documentRequests: [], threads: [], notifications: [], notificationPrefs: {}, guardianAccess: [], plans: [], corrections: [], emails: [],
    dev: { claimWindowClosed: false, deliveryFails: false, slowNetwork: false, failNextRequest: false }, claimSequence: 122, mayaState, linkSets: [],
  };
  for (const s of db.students) db.notificationPrefs[s.id] = defaultPrefs();

  // Ana (guardian) has active access to Maya: offers, claim status and reminders.
  db.guardianAccess.push({
    id: 'gac-ana', studentId: 'stu-maya', guardianId: 'gdn-ana', inviteEmail: 'ana.santos@example.org', relationshipCode: 'MOTHER', status: 'Active',
    canSeeOffers: true, canSeeClaimStatus: true, canGetReminders: true, invitedAt: addDays(now, -12), expiresAt: addDays(now, 2), token: 'ana-accepted-token',
  });

  // Documents DHE gave out and the college requests.
  for (const s of ['stu-maya', 'stu-jordan', 'stu-lin']) {
    for (const o of db.offers.filter(x => x.studentId === s)) {
      const inst = institutionBySlug(o.institutionSlug)!;
      db.documents.push({ id: newId(), studentId: s, category: 'OfferLetter', fileName: `Offer letter - ${inst.shortName}.pdf`, contentType: 'application/pdf', sizeBytes: 84_000, uploadedAt: addDays(now, -20), source: 'Staff', requestId: null, removed: false });
    }
  }
  db.documentRequests.push({
    id: 'req-uma-grades', studentId: 'stu-maya', requestedBy: 'UMass Amherst', title: 'First-semester senior grades',
    instructions: 'Upload a copy of your first-semester senior grades from your school counselor.', dueDate: toDate(addDays(now, 30)), status: 'Requested', returnReason: null,
  });

  // Maya's story so far.
  db.events.push(
    event('stu-maya', 'OfferSaved', 'You saved the Salem State offer.', 'Student', addDays(now, -3)),
    event('stu-maya', 'ProfileUpdated', 'You confirmed your profile.', 'Student', addDays(now, -10)),
  );
  const mayaNotes: Omit<NotificationRec, 'id' | 'studentId' | 'readAt'>[] = [
    { type: 'Offer', title: 'You have 5 offers', body: 'Five colleges offered you admission for Fall 2027. Review them in My Offers.', linkUrl: '/portal/offers', createdAt: addDays(now, -20) },
    { type: 'Deadline', title: '138 days left to claim your spot', body: 'The claim deadline is May 1, 2027.', linkUrl: '/portal/claim', createdAt: addDays(now, -1) },
    { type: 'Document', title: 'UMass Amherst asked for a document', body: 'Upload your first-semester senior grades.', linkUrl: '/portal/documents', createdAt: addDays(now, -2) },
  ];
  for (const n of mayaNotes) db.notifications.push({ id: newId(), studentId: 'stu-maya', readAt: null, ...n });

  db.threads.push({
    id: 'thr-welcome', studentId: 'stu-maya', subject: 'Welcome to MyMassFuture', withLabel: 'DHE', category: 'General', status: 'Open', lastMessageAt: addDays(now, -20),
    messages: [{ id: newId(), senderType: 'Staff', senderLabel: 'DHE', body: 'Welcome to MyMassFuture. If you have a question about your offers, send us a message here.', sentAt: addDays(now, -20), documentIds: [], readByStudent: true }],
  });

  db.threads.push(
    {
      id: 'thr-housing', studentId: 'stu-maya', subject: 'Housing deposit deadline', withLabel: 'Salem State', category: 'Question', status: 'Open', lastMessageAt: addDays(now, -3),
      messages: [
        { id: newId(), senderType: 'Student', senderLabel: 'You', body: 'Hi, is there a deadline for the housing deposit, and can it be paid after I claim my spot?', sentAt: addDays(now, -5), documentIds: [], readByStudent: true },
        { id: newId(), senderType: 'Staff', senderLabel: 'Salem State Admissions', body: 'Hello Maya. The housing deposit is due May 5, 2027. You can pay it any time after you claim your spot. We will send a reminder by email.', sentAt: addDays(now, -3), documentIds: [], readByStudent: false },
      ],
    },
    {
      id: 'thr-grades', studentId: 'stu-maya', subject: 'First-semester senior grades', withLabel: 'UMass Amherst', category: 'DocumentRequest', status: 'Open', lastMessageAt: addDays(now, -2),
      messages: [
        { id: newId(), senderType: 'Staff', senderLabel: 'UMass Amherst Admissions', body: 'Please upload a copy of your first-semester senior grades from your school counselor by January 13, 2027. You can upload it from the Documents page.', sentAt: addDays(now, -2), documentIds: [], readByStudent: false },
      ],
    },
  );

  if (mayaState === 'claimed') seedMayaClaim(db, now);
  else applyScenario(db, mayaState, now);
  for (const s of db.students.filter(x => x.linkStatus !== 'NotLinked' && x.linkStatus !== 'Locked')) regenerateTasks(db, s);
  return db;
}

/** Maya (claimed): DA-2027-000123 to Salem State, Biology (BS), on campus, delivered, Ana's consent given. */
function seedMayaClaim(db: MockDb, now: string): void {
  const submittedAt = addHours(now, -26);
  const claim: ClaimRec = {
    claimNumber: 'DA-2027-000123', studentId: 'stu-maya', offerSlug: 'salem-state', status: 'Delivered', currentStep: 6, createdAt: addHours(submittedAt, -1), lastSavedAt: submittedAt, submittedAt,
    withdrawnAt: null, programCode: 'BIO-BS', programUndecided: false, housingInterest: 'OnCampus', accommodationFlag: false, llcInterest: true, typedName: 'Maya Santos', profileConfirmed: true, contactConfirmed: true,
    contact: { email: 'maya.santos@example.org', mobilePhone: '+19785550142', smsOptIn: false, communicationLanguage: 'en' },
    acceptedAcknowledgmentCodes: acknowledgments.map(a => a.code), grantedConsentCodes: [studentConsent.code], requiresGuardianConsent: true,
    guardianConsent: { requestedAt: addHours(submittedAt, -2), givenAt: addHours(submittedAt, -1), guardianId: 'gdn-ana' },
    delivery: { status: 'Delivered', queuedAt: submittedAt, acknowledgedAt: null, failed: false },
  };
  db.claims.push(claim);
  db.offers.find(o => o.studentId === 'stu-maya' && o.institutionSlug === 'salem-state')!.status = 'Claimed';
  db.events.push(
    event('stu-maya', 'ClaimStarted', 'You started a claim for Salem State.', 'Student', claim.createdAt),
    event('stu-maya', 'ClaimSubmitted', 'You claimed your spot at Salem State. Claim DA-2027-000123.', 'Student', submittedAt),
    event('stu-maya', 'DeliveryQueued', 'Your claim was queued to send to Salem State.', 'System', addHours(submittedAt, 0.01)),
    event('stu-maya', 'Delivered', 'Salem State received your claim.', 'System', addHours(submittedAt, 0.02)),
  );
  db.documents.push({ id: newId(), studentId: 'stu-maya', category: 'ClaimReceipt', fileName: 'Claim receipt DA-2027-000123.pdf', contentType: 'application/pdf', sizeBytes: 42_000, uploadedAt: submittedAt, source: 'System', requestId: null, removed: false });
  db.emails.push(renderConfirmationEmail(db, claim));
  db.notifications.push({ id: newId(), studentId: 'stu-maya', type: 'Claim', title: 'You claimed your spot at Salem State', body: 'Claim DA-2027-000123 was submitted.', linkUrl: '/portal/claim/DA-2027-000123/confirmation', createdAt: submittedAt, readAt: null });
  db.documentRequests.push({
    id: 'req-ssu-transcript', studentId: 'stu-maya', requestedBy: 'Salem State', title: 'Final high school transcript',
    instructions: 'Ask your school counselor to send an official copy after graduation, or upload a copy here.', dueDate: toDate(addDays(`${term.startDate}T12:00:00Z`, -60)), status: 'Requested', returnReason: null,
  });
  db.claimSequence = 123;
}

/** Maya's earlier stories: the same person, stopped at a different point of the journey. */
function applyScenario(db: MockDb, scenario: MayaState, now: string): void {
  const maya = db.students.find(s => s.id === 'stu-maya')!;
  const user = db.users.find(u => u.id === 'usr-maya')!;

  if (scenario === 'new' || scenario === 'profile') {
    // A profile with only what the school record holds: no preferred name, phone or preferences yet.
    db.events = db.events.filter(e => e.studentId !== 'stu-maya');
    Object.assign(maya, { preferredName: null, mobilePhone: null, smsOptIn: false, priorities: [], interestAreaCodes: [], regionCodes: [], housingInterest: null, onboarding: { step: scenario === 'new' ? 0 : 1, completed: false, skipped: false } });
  }
  if (scenario === 'new') {
    // Signed up, but not yet connected to her school record: she finds it, answers three questions, then sets up her profile.
    Object.assign(maya, { linkStatus: 'NotLinked', linkedUserId: null });
    user.studentId = undefined;
    user.displayName = 'maya.santos';
    db.notifications = db.notifications.filter(n => n.studentId !== 'stu-maya');
  }
  if (scenario === 'locked') Object.assign(maya, { linkStatus: 'Locked', failedSets: 3 });

  if (scenario === 'draft' || scenario === 'consent') {
    const full = scenario === 'consent';
    const at = addHours(now, full ? -2 : -1);
    const claim: ClaimRec = {
      claimNumber: nextClaimNumber(db), studentId: 'stu-maya', offerSlug: 'salem-state', status: 'Draft', currentStep: full ? 5 : 3, createdAt: at, lastSavedAt: addHours(now, -1), submittedAt: null, withdrawnAt: null,
      programCode: 'BIO-BS', programUndecided: false, housingInterest: full ? 'OnCampus' : null, accommodationFlag: false, llcInterest: false, typedName: full ? 'Maya Santos' : null, profileConfirmed: true, contactConfirmed: full,
      contact: { email: maya.email, mobilePhone: maya.mobilePhone, smsOptIn: false, communicationLanguage: 'en' },
      acceptedAcknowledgmentCodes: full ? acknowledgments.map(a => a.code) : [], grantedConsentCodes: full ? [studentConsent.code] : [], requiresGuardianConsent: true,
      guardianConsent: { requestedAt: full ? addHours(now, -1) : null, givenAt: null, guardianId: null },
      delivery: { status: 'Queued', queuedAt: null, acknowledgedAt: null, failed: false },
    };
    db.claims.push(claim);
    db.events.push(event('stu-maya', 'ClaimStarted', 'You started a claim for Salem State.', 'Student', at));
  }
}
