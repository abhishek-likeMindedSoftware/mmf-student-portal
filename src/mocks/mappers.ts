import { photoUrl } from './fixtures/photos';
import type {
  ClaimDto, ClaimEventDto, InstitutionSummaryDto, OfferCardDto, OfferDetailDto, StudentDocumentDto, TaskDto, TemplateItemDto,
} from '@shared';
import type { ClaimRec, DocumentRec, EventRec, MockDb, OfferRec, TaskRec } from './db.types';
import { institutionBySlug, type InstitutionFixture } from './fixtures/institutions';
import { programsFor } from './fixtures/programs';
import { acknowledgments, guardianConsent as guardianTemplate, studentConsent } from './fixtures/templates';
import { term } from './fixtures/term';
import { merge, claimability } from './rules/claims';
import { displayName } from './rules/student';


export const institutionSummary = (i: InstitutionFixture): InstitutionSummaryDto => ({
  slug: i.slug, name: i.name, shortName: i.shortName, segment: i.segment, region: i.region, city: i.city, housingAvailable: i.housingAvailable, imageUrl: photoUrl(i.slug),
});

export const offerCard = (offer: OfferRec): OfferCardDto => ({
  slug: offer.institutionSlug, institution: institutionSummary(institutionBySlug(offer.institutionSlug)!), programName: offer.programName,
  offerType: offer.offerType, status: offer.status, estimatedNetCost: offer.costs.estimatedNetCost, isSaved: offer.isSaved, isSampleFigure: true,
});

export const offerDetail = (db: MockDb, offer: OfferRec): OfferDetailDto => ({
  ...offerCard(offer), term, costs: offer.costs, aid: [...offer.aid].sort((a, b) => b.amount - a.amount), additionalStepNote: offer.additionalStepNote,
  claimability: claimability(db, offer), privateNote: offer.privateNote, credential: offer.credential ?? programsFor(offer.institutionSlug)[0]?.credential ?? null,
});

const templateItem = (t: { code: string; version: number; text: string; isRequired: boolean }, accepted: boolean, vars: Record<string, string>): TemplateItemDto => ({
  code: t.code, version: t.version, text: merge(t.text, vars), isRequired: t.isRequired, accepted,
});

export function claimDto(db: MockDb, claim: ClaimRec): ClaimDto {
  const offer = db.offers.find(o => o.studentId === claim.studentId && o.institutionSlug === claim.offerSlug)!;
  const inst = institutionBySlug(claim.offerSlug)!;
  const student = db.students.find(s => s.id === claim.studentId)!;
  const vars = { institution: inst.shortName, term: term.name, student: displayName(student), graduation_year: String(student.graduationYear) };
  const hasGuardian = db.guardianAccess.some(a => a.studentId === student.id && a.status === 'Active');
  const guardian = claim.guardianConsent.guardianId ? db.guardians.find(g => g.id === claim.guardianConsent.guardianId) : null;
  const gStatus = !claim.requiresGuardianConsent ? 'NotNeeded' : claim.guardianConsent.givenAt ? 'Given' : claim.guardianConsent.requestedAt ? 'Requested' : 'NeedGuardian';
  void hasGuardian;
  return {
    claimNumber: claim.claimNumber, status: claim.status, currentStep: claim.currentStep, lastSavedAt: claim.lastSavedAt, submittedAt: claim.submittedAt,
    offer: offerCard(offer), term, programs: programsFor(claim.offerSlug).filter(p => p.directAdmissionEligible), programCode: claim.programCode,
    programUndecided: claim.programUndecided, housingInterest: claim.housingInterest, housingAllowed: inst.housingAvailable, accommodationFlag: claim.accommodationFlag, llcInterest: claim.llcInterest, typedName: claim.typedName, profileConfirmed: claim.profileConfirmed,
    contact: claim.contact, acknowledgments: acknowledgments.map(a => templateItem(a, claim.acceptedAcknowledgmentCodes.includes(a.code), vars)),
    consents: [templateItem(studentConsent, claim.grantedConsentCodes.includes(studentConsent.code), vars)], requiresGuardianConsent: claim.requiresGuardianConsent,
    guardianConsent: { status: gStatus, guardianName: guardian ? `${guardian.firstName} ${guardian.lastName}` : null, givenAt: claim.guardianConsent.givenAt },
  };
}

export const guardianConsentText = (db: MockDb, claim: ClaimRec): string => {
  const inst = institutionBySlug(claim.offerSlug)!;
  const student = db.students.find(s => s.id === claim.studentId)!;
  return merge(guardianTemplate.text, { institution: inst.name, term: term.name, student: displayName(student) });
};

export const eventDto = (e: EventRec): ClaimEventDto => ({ id: e.id, eventType: e.eventType, summary: e.summary, actorType: e.actorType, occurredAt: e.occurredAt });

export const taskDto = (t: TaskRec, today = new Date().toISOString().slice(0, 10)): TaskDto => ({
  id: t.id, title: t.title, stage: t.stage, dueDate: t.dueDate, status: t.status, isOverdue: t.status !== 'Done' && !!t.dueDate && t.dueDate < today,
  completionMode: t.completionMode, institutionShortName: t.institutionShortName, linkUrl: t.linkUrl,
});

export const documentDto = (d: DocumentRec, db: MockDb): StudentDocumentDto => {
  const request = d.requestId ? db.documentRequests.find(r => r.id === d.requestId) : null;
  return {
    id: d.id, category: d.category, fileName: d.fileName, contentType: d.contentType, sizeBytes: d.sizeBytes, uploadedAt: d.uploadedAt, source: d.source,
    canRemove: d.source === 'Student' && request?.status !== 'Accepted',
  };
};
