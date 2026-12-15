import type { CompareDto, InstitutionMapItemDto, InstitutionProfileDto, OfferListDto, PlanDto, PlanInputs } from '@shared';
import { mutate } from '../db';
import type { MockDb, OfferRec, StudentRec } from '../db.types';
import { contentBlock } from '../fixtures/content';
import { institutionBySlug, institutions, type InstitutionFixture } from '../fixtures/institutions';
import { programsFor } from '../fixtures/programs';
import { term } from '../fixtures/term';
import { newId, nowIso } from '../ids';
import { offerCard, offerDetail } from '../mappers';
import { fail, GET, POST, PUT } from './kit';
import { photoUrl } from '../fixtures/photos';

const visibleOffers = (db: MockDb, studentId: string) => db.offers.filter(o => o.studentId === studentId);
const findOffer = (db: MockDb, studentId: string, slug: string): OfferRec => visibleOffers(db, studentId).find(o => o.institutionSlug === slug) ?? fail(404, 'OFFER_NOT_FOUND');
const sameDay = (a: string, b: string) => a.slice(0, 10) === b.slice(0, 10);

/** "Sorted for you": the student's priorities in order. Sorting never hides an offer (plan 11). */
function sortForYou(offers: OfferRec[], s: StudentRec): OfferRec[] {
  const keys: Record<string, (o: OfferRec) => number> = {
    Cost: o => o.costs.estimatedNetCost,
    Housing: o => (institutionBySlug(o.institutionSlug)!.housingAvailable ? 0 : 1),
    ProgramFit: o => (programsFor(o.institutionSlug).some(p => s.interestAreaCodes.includes(p.interestArea)) ? 0 : 1),
    DistanceFromHome: o => (institutionBySlug(o.institutionSlug)!.city === s.city ? 0 : 1),
    Size: o => institutionBySlug(o.institutionSlug)!.undergraduateEnrollment ?? Number.MAX_SAFE_INTEGER,
    Transfer: o => (institutionBySlug(o.institutionSlug)!.segment === 'CommunityCollege' ? 0 : 1),
  };
  const order = s.priorities.map(p => keys[p]).filter(Boolean);
  return [...offers].sort((a, b) => {
    for (const k of order) { const d = k(a) - k(b); if (d) return d; }
    return a.costs.estimatedNetCost - b.costs.estimatedNetCost;
  });
}

const mapItem = (db: MockDb, studentId: string, i: InstitutionFixture): InstitutionMapItemDto => {
  const offer = db.offers.find(o => o.studentId === studentId && o.institutionSlug === i.slug);
  return {
    slug: i.slug, name: i.name, shortName: i.shortName, segment: i.segment, region: i.region, city: i.city, housingAvailable: i.housingAvailable, imageUrl: photoUrl(i.slug),
    latitude: i.latitude, longitude: i.longitude, hasOffer: !!offer, offerSlug: offer ? i.slug : null,
  };
};

function buildPlan(db: MockDb, s: StudentRec, offer: OfferRec): PlanDto {
  const rec = db.plans.find(p => p.studentId === s.id && p.offerSlug === offer.institutionSlug);
  const inputs: PlanInputs = rec?.inputs ?? { scholarshipsOutside: 0, familyContributionPerYear: 0, savingsPerYear: 0, workHoursPerWeek: 0, hourlyWage: 0, otherResources: 0 };
  const workEarnings = inputs.workHoursPerWeek * inputs.hourlyWage * 30;
  const covered = inputs.scholarshipsOutside + inputs.familyContributionPerYear + inputs.savingsPerYear + workEarnings + inputs.otherResources;
  const gapPerYear = Math.max(0, offer.costs.estimatedNetCost - covered);
  const inst = institutionBySlug(offer.institutionSlug)!;
  const programYears = offer.credential === 'Certificate' ? 1 : offer.credential === 'Associate' || inst.segment === 'CommunityCollege' ? 2 : 4;
  return {
    offer: offerCard(offer), costs: offer.costs, aid: offer.aid, inputs,
    computed: { workEarnings, covered, gapPerYear, gapPerMonth: Math.round(gapPerYear / 10), programYears, gapProgramLength: gapPerYear * programYears },
    disclaimer: contentBlock('planner_disclaimer', s.preferredLanguage)!, lastSavedAt: rec?.lastSavedAt ?? null,
  };
}

export const offerHandlers = [
  GET('/portal/offers', ctx => {
    const s = ctx.student();
    const type = ctx.query.get('type'); const segment = ctx.query.get('segment'); const housing = ctx.query.get('housing'); const sort = ctx.query.get('sort') ?? 'forYou';
    let list = visibleOffers(ctx.db, s.id);
    if (type) list = list.filter(o => o.offerType === type);
    if (segment) list = list.filter(o => institutionBySlug(o.institutionSlug)!.segment === segment);
    if (housing === 'true') list = list.filter(o => institutionBySlug(o.institutionSlug)!.housingAvailable);
    list = sort === 'cost' ? [...list].sort((a, b) => a.costs.estimatedNetCost - b.costs.estimatedNetCost)
      : sort === 'name' ? [...list].sort((a, b) => institutionBySlug(a.institutionSlug)!.name.localeCompare(institutionBySlug(b.institutionSlug)!.name))
      : sortForYou(list, s);
    const dto: OfferListDto = { term, items: list.map(offerCard) };
    return dto;
  }),

  GET('/portal/offers/:slug', ctx => {
    const { preview } = ctx.user();
    const s = ctx.student(); const slug = ctx.param('slug');
    const offer = findOffer(ctx.db, s.id, slug);
    // One OfferViewed event per day per offer, and never in staff preview (plan: also logs the view).
    if (!preview) {
      mutate(d => {
        const today = nowIso();
        const seen = d.events.some(e => e.studentId === s.id && e.eventType === 'OfferViewed' && e.summary.includes(institutionBySlug(slug)!.shortName) && sameDay(e.occurredAt, today));
        if (!seen) d.events.push({ id: newId(), studentId: s.id, eventType: 'OfferViewed', summary: `You viewed the ${institutionBySlug(slug)!.shortName} offer.`, actorType: 'Student', occurredAt: today });
      });
    }
    return offerDetail(ctx.db, offer);
  }),

  PUT('/portal/offers/:slug/saved', async ctx => {
    const s = ctx.student(); const { isSaved } = await ctx.body<{ isSaved: boolean }>();
    const slug = ctx.param('slug'); findOffer(ctx.db, s.id, slug);
    mutate(d => {
      d.offers.find(o => o.studentId === s.id && o.institutionSlug === slug)!.isSaved = isSaved;
      if (isSaved) d.events.push({ id: newId(), studentId: s.id, eventType: 'OfferSaved', summary: `You saved the ${institutionBySlug(slug)!.shortName} offer.`, actorType: 'Student', occurredAt: nowIso() });
    });
    return { isSaved };
  }),

  PUT('/portal/offers/:slug/note', async ctx => {
    const s = ctx.student(); const { note } = await ctx.body<{ note: string }>();
    if ((note ?? '').length > 1000) return fail(400, 'VALIDATION_FAILED', 'Notes can be up to 1,000 characters.', { errors: { note: ['Notes can be up to 1,000 characters.'] } });
    const slug = ctx.param('slug'); findOffer(ctx.db, s.id, slug);
    const clean = note?.trim() ? note.trim() : null;
    mutate(d => { d.offers.find(o => o.studentId === s.id && o.institutionSlug === slug)!.privateNote = clean; });
    return { note: clean };
  }),

  POST('/portal/offers/:slug/questions', async ctx => {
    const s = ctx.student(); const { subject, body } = await ctx.body<{ subject: string; body: string }>();
    const slug = ctx.param('slug'); findOffer(ctx.db, s.id, slug);
    if ((body ?? '').trim().length < 10 || body.length > 1000 || !subject?.trim()) return fail(400, 'VALIDATION_FAILED', 'Write your question in 10 to 1,000 characters.', { errors: { body: ['Write your question in 10 to 1,000 characters.'] } });
    const inst = institutionBySlug(slug)!; const now = nowIso(); const threadId = newId();
    mutate(d => d.threads.push({
      id: threadId, studentId: s.id, subject: `${subject.trim()}: ${inst.shortName}`, withLabel: inst.shortName, category: 'Question', status: 'Open', lastMessageAt: now,
      messages: [{ id: newId(), senderType: 'Student', senderLabel: 'You', body: body.trim(), sentAt: now, documentIds: [], readByStudent: true }],
    }));
    return { threadId };
  }),

  GET('/portal/compare', ctx => {
    const s = ctx.student();
    const slugs = [...new Set((ctx.query.get('o') ?? '').split(',').filter(Boolean))].slice(0, 3);
    const columns = slugs.map(slug => offerDetail(ctx.db, findOffer(ctx.db, s.id, slug)));
    const min = Math.min(...columns.map(c => c.costs.estimatedNetCost));
    const dto: CompareDto = { columns, lowestSlugs: columns.filter(c => c.costs.estimatedNetCost === min).map(c => c.slug) };
    return dto;
  }),

  GET('/portal/institutions', ctx => {
    const s = ctx.student();
    const segment = ctx.query.get('segment'); const region = ctx.query.get('region'); const housing = ctx.query.get('housing');
    const area = ctx.query.get('interestArea'); const q = ctx.query.get('q')?.trim().toLowerCase();
    return institutions
      .filter(i => (!segment || i.segment === segment) && (!region || i.region === region) && (housing !== 'true' || i.housingAvailable))
      .filter(i => !area || programsFor(i.slug).some(p => p.interestArea === area))
      .filter(i => !q || i.name.toLowerCase().includes(q) || i.city.toLowerCase().includes(q) || i.shortName.toLowerCase().includes(q))
      .map(i => mapItem(ctx.db, s.id, i));
  }),

  GET('/portal/institutions/:slug', ctx => {
    const s = ctx.student(); const i = institutionBySlug(ctx.param('slug')) ?? fail(404, 'NOT_FOUND');
    const dto: InstitutionProfileDto = { ...mapItem(ctx.db, s.id, i), overview: i.overview, highlights: i.highlights, programs: programsFor(i.slug), websiteUrl: i.websiteUrl, admissionsEmail: i.admissionsEmail, admissionsPhone: i.admissionsPhone, undergraduateEnrollment: i.undergraduateEnrollment };
    return dto;
  }),

  GET('/portal/plans/:slug', ctx => { const s = ctx.student(); return buildPlan(ctx.db, s, findOffer(ctx.db, s.id, ctx.param('slug'))); }),
  PUT('/portal/plans/:slug', async ctx => {
    const s = ctx.student(); const inputs = await ctx.body<PlanInputs>(); const slug = ctx.param('slug');
    const offer = findOffer(ctx.db, s.id, slug);
    const money = [inputs.scholarshipsOutside, inputs.familyContributionPerYear, inputs.savingsPerYear, inputs.otherResources];
    if (money.some(v => !Number.isInteger(v) || v < 0 || v > 100000)) return fail(400, 'VALIDATION_FAILED', 'Amounts must be whole dollars from 0 to 100,000.', { errors: { amount: ['Amounts must be whole dollars from 0 to 100,000.'] } });
    if (inputs.workHoursPerWeek < 0 || inputs.workHoursPerWeek > 40) return fail(400, 'VALIDATION_FAILED', 'Work hours must be from 0 to 40.', { errors: { workHoursPerWeek: ['Work hours must be from 0 to 40.'] } });
    if (inputs.hourlyWage < 0 || inputs.hourlyWage > 100) return fail(400, 'VALIDATION_FAILED', 'Hourly wage must be from 0 to 100 dollars.', { errors: { hourlyWage: ['Hourly wage must be from 0 to 100 dollars.'] } });
    mutate(d => {
      const rec = d.plans.find(p => p.studentId === s.id && p.offerSlug === slug);
      if (rec) { rec.inputs = inputs; rec.lastSavedAt = nowIso(); } else d.plans.push({ studentId: s.id, offerSlug: slug, inputs, lastSavedAt: nowIso() });
    });
    return buildPlan(ctx.db, s, offer);
  }),
];
