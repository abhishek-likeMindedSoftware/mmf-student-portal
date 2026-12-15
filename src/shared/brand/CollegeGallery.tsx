import { useState } from 'react';
import { CollegeBanner } from './CollegeBanner';

interface Props { slug: string; segment: string; name: string; imageUrl?: string | null; extraImages?: string[]; height?: number; fill?: boolean }

/**
 * A swipeable picture carousel for a college's detail page. The first slide is the real photo when there is one,
 * followed by any extra photos; the drawn campus fills the remaining slides so there is always something to browse.
 */
export function CollegeGallery({ slug, segment, name, imageUrl, extraImages = [], height = 280, fill }: Props) {
  const photos = [imageUrl, ...extraImages].filter((x): x is string => !!x);
  const slides: { key: string; photo?: string; seed: string }[] = [
    ...photos.map((p, i) => ({ key: `p${i}`, photo: p, seed: `${slug}-${i}` })),
    ...Array.from({ length: Math.max(0, 3 - photos.length) }, (_, i) => ({ key: `d${i}`, seed: i === 0 ? slug : `${slug}-view-${i}` })),
  ];
  const [at, setAt] = useState(0);
  const go = (n: number) => setAt((n + slides.length) % slides.length);
  return (
    <section className={`mmf-gallery${fill ? ' fill' : ''}`} aria-roledescription="carousel" aria-label={`${name} pictures`}>
      <div className="mmf-gallery-track" style={{ transform: `translateX(-${at * 100}%)` }}>
        {slides.map((s, i) => (
          <div key={s.key} className="mmf-gallery-slide" role="group" aria-roledescription="slide" aria-label={`${i + 1} of ${slides.length}`} aria-hidden={i !== at}>
            <CollegeBanner slug={s.seed} segment={segment} imageUrl={s.photo} height={height} />
          </div>
        ))}
      </div>
      <button type="button" className="mmf-gallery-nav prev" aria-label="Previous picture" onClick={() => go(at - 1)}><i className="bi bi-chevron-left" aria-hidden="true" /></button>
      <button type="button" className="mmf-gallery-nav next" aria-label="Next picture" onClick={() => go(at + 1)}><i className="bi bi-chevron-right" aria-hidden="true" /></button>
      <div className="mmf-gallery-dots">
        {slides.map((s, i) => <button key={s.key} type="button" className={i === at ? 'on' : ''} aria-label={`Show picture ${i + 1}`} aria-current={i === at} onClick={() => setAt(i)} />)}
      </div>
      <span className="mmf-gallery-count" aria-hidden="true">{at + 1} / {slides.length}</span>
    </section>
  );
}
