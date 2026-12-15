import type { AidItemDto, AidType, OfferCostDto } from '@shared';
import type { OfferRec } from '../db.types';
import { institutionBySlug } from './institutions';

interface Row {
  student: string; slug: string; additional?: string;
  tuition: number; fees: number; housing: number | null; meals: number | null; books: number; transport: number; personal: number;
  pell: number; massGrant: number; institutional: number;
}

/** Offer lines from seed/offer_file_FA2027_v1.csv (plan 10.3). */
const ROWS: Row[] = [
  { student: 'stu-maya', slug: 'salem-state', tuition: 910, fees: 11500, housing: 10200, meals: 5600, books: 1000, transport: 900, personal: 1500, pell: 7395, massGrant: 11355, institutional: 3000 },
  { student: 'stu-maya', slug: 'umass-lowell', tuition: 15450, fees: 2100, housing: 11300, meals: 6100, books: 1000, transport: 900, personal: 1500, pell: 7395, massGrant: 10155, institutional: 6480 },
  { student: 'stu-maya', slug: 'northern-essex', tuition: 720, fees: 6500, housing: null, meals: null, books: 1200, transport: 1500, personal: 1500, pell: 7395, massGrant: 1885, institutional: 0 },
  { student: 'stu-maya', slug: 'middlesex', tuition: 720, fees: 6840, housing: null, meals: null, books: 1200, transport: 1500, personal: 1500, pell: 7395, massGrant: 1885, institutional: 0 },
  { student: 'stu-maya', slug: 'umass-amherst', additional: 'The admissions office needs your first-semester senior grades before you can claim this offer. Upload them in Documents.', tuition: 16600, fees: 1500, housing: 10900, meals: 7000, books: 1000, transport: 900, personal: 1600, pell: 7395, massGrant: 9355, institutional: 4000 },
  { student: 'stu-jordan', slug: 'bridgewater-state', tuition: 970, fees: 11200, housing: 10600, meals: 5400, books: 1000, transport: 900, personal: 1500, pell: 5800, massGrant: 9500, institutional: 2500 },
  { student: 'stu-jordan', slug: 'massasoit', tuition: 720, fees: 6300, housing: null, meals: null, books: 1200, transport: 1500, personal: 1500, pell: 5800, massGrant: 1900, institutional: 0 },
  { student: 'stu-jordan', slug: 'umass-dartmouth', tuition: 14600, fees: 1900, housing: 10900, meals: 5800, books: 1000, transport: 900, personal: 1500, pell: 5800, massGrant: 8200, institutional: 5000 },
  { student: 'stu-lin', slug: 'umass-boston', tuition: 15100, fees: 1800, housing: 12800, meals: 5500, books: 1000, transport: 1500, personal: 1500, pell: 7395, massGrant: 9800, institutional: 3000 },
  { student: 'stu-lin', slug: 'quinsigamond', tuition: 720, fees: 6200, housing: null, meals: null, books: 1200, transport: 1500, personal: 1500, pell: 7395, massGrant: 1900, institutional: 0 },
];

const sum = (...n: (number | null)[]) => n.reduce<number>((a, b) => a + (b ?? 0), 0);

const costsOf = (r: Row): OfferCostDto => {
  const totalCost = sum(r.tuition, r.fees, r.housing, r.meals, r.books, r.transport, r.personal);
  const totalGrants = sum(r.pell, r.massGrant, r.institutional);
  return {
    tuition: r.tuition, mandatoryFees: r.fees, housing: r.housing, meals: r.meals, booksAndSupplies: r.books, transportation: r.transport,
    personal: r.personal, totalCost, totalGrants, estimatedNetCost: totalCost - totalGrants, isSampleFigure: true,
  };
};

const aidOf = (r: Row, shortName: string): AidItemDto[] => {
  const line = (aidType: AidType, name: string, amount: number): AidItemDto[] =>
    amount > 0 ? [{ aidType, name, amount, isGrant: true, isEstimate: true }] : [];
  return [...line('FederalPell', 'Federal Pell Grant', r.pell), ...line('MassGrantPlus', 'MASSGrant Plus', r.massGrant), ...line('Institutional', `${shortName} grant`, r.institutional)];
};

export const offers = (): OfferRec[] =>
  ROWS.map(r => {
    const inst = institutionBySlug(r.slug)!;
    return {
      id: `off-${r.student}-${r.slug}`, studentId: r.student, institutionSlug: r.slug, programName: null, credential: null,
      offerType: r.additional ? 'AdditionalStepRequired' : 'DirectAdmission', status: 'Available', additionalStepNote: r.additional ?? null,
      costs: costsOf(r), aid: aidOf(r, inst.shortName), isSaved: r.student === 'stu-maya' && r.slug === 'salem-state', privateNote: null,
    };
  });
