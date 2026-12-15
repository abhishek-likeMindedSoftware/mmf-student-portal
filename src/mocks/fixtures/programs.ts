import type { Credential, ProgramDto } from '@shared';
import { institutions } from './institutions';

const P = (code: string, name: string, credential: Credential, interestArea: string, directAdmissionEligible = true): ProgramDto => ({
  code, name, credential, interestArea, directAdmissionEligible,
});

/** Salem State's list is fixed by the plan (10.5). Nursing is never offered in claim step 2. */
const SALEM: ProgramDto[] = [
  P('BIO-BS', 'Biology (BS)', 'Bachelor', 'Sciences'),
  P('BUS-BS', 'Business Administration (BS)', 'Bachelor', 'Business'),
  P('PSY-BA', 'Psychology (BA)', 'Bachelor', 'SocialSciences'),
  P('CS-BS', 'Computer Science (BS)', 'Bachelor', 'Engineering'),
  P('EDU-BS', 'Elementary Education (BS)', 'Bachelor', 'Education'),
  P('ART-BFA', 'Art and Design (BFA)', 'Bachelor', 'Arts'),
  P('NUR-BSN', 'Nursing (BSN)', 'Bachelor', 'Health', false),
];

const BACHELOR_POOL: ProgramDto[] = [
  P('BIO-BS', 'Biology (BS)', 'Bachelor', 'Sciences'),
  P('BUS-BS', 'Business Administration (BS)', 'Bachelor', 'Business'),
  P('PSY-BA', 'Psychology (BA)', 'Bachelor', 'SocialSciences'),
  P('CS-BS', 'Computer Science (BS)', 'Bachelor', 'Engineering'),
  P('EDU-BS', 'Elementary Education (BS)', 'Bachelor', 'Education'),
  P('CJ-BA', 'Criminal Justice (BA)', 'Bachelor', 'SocialSciences'),
  P('ENV-BS', 'Environmental Science (BS)', 'Bachelor', 'Sciences'),
  P('COM-BA', 'Communication (BA)', 'Bachelor', 'Arts'),
  P('ENG-BS', 'Mechanical Engineering (BS)', 'Bachelor', 'Engineering'),
  P('NUR-BSN', 'Nursing (BSN)', 'Bachelor', 'Health', false),
];

const COMMUNITY_POOL: ProgramDto[] = [
  P('BUS-AS', 'Business Administration (AS)', 'Associate', 'Business'),
  P('LA-AA', 'Liberal Arts (AA)', 'Associate', 'Arts'),
  P('CS-AS', 'Computer Science (AS)', 'Associate', 'Engineering'),
  P('HLTH-AS', 'Health Sciences (AS)', 'Associate', 'Health'),
  P('EDU-AA', 'Early Childhood Education (AA)', 'Associate', 'Education'),
  P('CJ-AS', 'Criminal Justice (AS)', 'Associate', 'SocialSciences'),
  P('MFG-CERT', 'Advanced Manufacturing (Certificate)', 'Certificate', 'Trades'),
  P('NUR-AS', 'Nursing (AS)', 'Associate', 'Health', false),
];

const pick = (pool: ProgramDto[], seed: number, count: number): ProgramDto[] => {
  const start = seed % pool.length;
  return Array.from({ length: count }, (_, i) => pool[(start + i * 3) % pool.length]).filter((p, i, a) => a.findIndex(q => q.code === p.code) === i);
};

/** 4 to 6 programs for every other college, chosen by a stable hash of its code. */
export const programsFor = (slug: string): ProgramDto[] => {
  if (slug === 'salem-state') return SALEM;
  const inst = institutions.find(i => i.slug === slug);
  if (!inst) return [];
  const seed = [...inst.code].reduce((a, c) => a + c.charCodeAt(0), 0);
  const list = inst.segment === 'CommunityCollege' ? pick(COMMUNITY_POOL, seed, 5) : pick(BACHELOR_POOL, seed, 6);
  return list.some(p => p.directAdmissionEligible) ? list : [...list, BACHELOR_POOL[0]];
};
