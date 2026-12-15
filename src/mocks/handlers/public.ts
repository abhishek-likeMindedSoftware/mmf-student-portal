import { photoUrl } from '../fixtures/photos';
import type { Language, LandingDto, Segment } from '@shared';
import { contentBlock, support } from '../fixtures/content';
import { institutions } from '../fixtures/institutions';
import { term } from '../fixtures/term';
import { fail, GET } from './kit';

const SEGMENTS: Segment[] = ['UMass', 'StateUniversity', 'CommunityCollege'];

export const publicHandlers = [
  GET('/public/landing', ctx => {
    const lang = (ctx.query.get('lang') ?? 'en') as Language;
    const dto: LandingDto = {
      term, faq: contentBlock('landing_faq', lang)!,
      segments: SEGMENTS.map(segment => ({
        segment, institutions: institutions.filter(i => i.segment === segment).map(i => ({ slug: i.slug, shortName: i.shortName, city: i.city, latitude: i.latitude, longitude: i.longitude, imageUrl: photoUrl(i.slug) })),
      })),
    };
    return dto;
  }),
  GET('/public/support', () => support),
  GET('/content/:key', ctx => contentBlock(ctx.param('key'), (ctx.query.get('lang') ?? 'en') as Language) ?? fail(404, 'NOT_FOUND')),
];
