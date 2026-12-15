/** Colleges that have a photo in public/campus/. The mock API sends imageUrl only for these; the rest get the drawn campus picture. */
export const COLLEGES_WITH_PHOTO = new Set([
  'bridgewater-state', 'umass-amherst', 'salem-state', 'quinsigamond', 'worcester-state', 'massbay', 'massart', 'springfield-tech', 'holyoke', 'mount-wachusett', 'umass-dartmouth', 'middlesex',
]);
export const photoUrl = (slug: string): string | null => (COLLEGES_WITH_PHOTO.has(slug) ? `/campus/${slug}.jpg` : null);
