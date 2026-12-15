import { CollegeBanner, spaced } from '@shared';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

interface Campus { slug: string; shortName: string; city: string; imageUrl?: string | null }
interface Props { segments: { segment: string; institutions: Campus[] }[] }

const EVERY_MS = 4500;

/**
 * The landing page's campus photo: a panel on the right edge of the hero, cut on a diagonal. It moves to the next college by itself, fades between photos, and stops
 * while the pointer is on it, and never moves if the visitor prefers reduced motion.
 * Colleges with a real photo come first.
 */
export function CampusMosaic({ segments }: Props) {
  const { t } = useTranslation();
  const all = segments.flatMap(s => s.institutions.map(i => ({ ...i, segment: s.segment })));
  const slides = [...all.filter(c => c.imageUrl), ...all.filter(c => !c.imageUrl).slice(0, 2)];
  const [at, setAt] = useState(0);
  const [hover, setHover] = useState(false);
  const reduce = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const running = !hover && !reduce && slides.length > 1;

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => setAt(n => (n + 1) % slides.length), EVERY_MS);
    return () => window.clearInterval(id);
  }, [running, slides.length]);

  if (slides.length === 0) return <div className="mmf-show placeholder" aria-hidden="true" />;
  const current = slides[at];
  return (
    <div className="mmf-show" onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)}
      role="img" aria-label={t('landing.showLabel', 'Photos of Massachusetts public colleges')}>
      {slides.map((c, n) => (
        <div key={c.slug} className={`slide${n === at ? ' on' : ''}`} aria-hidden="true">
          <CollegeBanner slug={c.slug} segment={c.segment} imageUrl={c.imageUrl} height={600} />
        </div>
      ))}
      <div className="tag" aria-live="off">
        <strong>{current.shortName}</strong>
        <span>{current.city} · {t(`segment.${current.segment}`, spaced(current.segment))}</span>
        <em>{t('landing.mosaicMore', 'and {{count}} more public colleges across the Commonwealth', { count: Math.max(all.length - 1, 0) })}</em>
      </div>
    </div>
  );
}
