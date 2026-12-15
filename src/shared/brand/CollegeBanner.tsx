import { useMemo, useState } from 'react';

interface Props { slug: string; segment: string; imageUrl?: string | null; height?: number; className?: string }

const PALETTES: Record<string, [string, string, string]> = {
  UMass: ['#0b3358', '#14558f', '#8db6d9'],
  StateUniversity: ['#14558f', '#3a82bd', '#c3d9ec'],
  CommunityCollege: ['#0f4a7d', '#3a82bd', '#e4eff8'],
};

/** A small deterministic random generator so a college always draws the same campus. */
function rng(seed: string) {
  let h = 2166136261;
  for (const c of seed) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); }
  return () => { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; return ((h >>> 0) % 10000) / 10000; };
}

/**
 * The picture at the top of a college card. A real photo (`imageUrl`) is shown when DHE supplies one;
 * until then it draws a simple campus skyline in the college type's blues, the same every time for the same college.
 */
export function CollegeBanner({ slug, segment, imageUrl, height = 110, className = '' }: Props) {
  const [failed, setFailed] = useState(false);
  const art = useMemo(() => {
    const r = rng(slug);
    const [dark, mid, light] = PALETTES[segment] ?? PALETTES.StateUniversity;
    const buildings: { x: number; w: number; h: number; roof: number }[] = [];
    let x = 8;
    while (x < 330) {
      const w = 26 + Math.floor(r() * 34); const h = 34 + Math.floor(r() * 54);
      buildings.push({ x, w, h, roof: Math.floor(r() * 3) });
      x += w + 4 + Math.floor(r() * 10);
    }
    const hill = 70 + Math.floor(r() * 18);
    const sunX = 40 + Math.floor(r() * 240);
    return { dark, mid, light, buildings, hill, sunX, tower: Math.floor(r() * buildings.length) };
  }, [slug, segment]);

  // If the photo is missing or fails to load, fall back to the drawn campus.
  if (imageUrl && !failed) return <img className={`mmf-banner-img ${className}`} src={imageUrl} alt="" style={{ height }} loading="lazy" onError={() => setFailed(true)} />;
  const { dark, mid, light, buildings, hill, sunX, tower } = art;
  const id = `g-${slug}`;
  return (
    <svg className={`mmf-banner-img ${className}`} viewBox="0 0 340 120" preserveAspectRatio="xMidYMid slice" style={{ height }} aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={mid} /><stop offset="1" stopColor={dark} /></linearGradient>
      </defs>
      <rect width="340" height="120" fill={`url(#${id})`} />
      <circle cx={sunX} cy="34" r="16" fill={light} opacity="0.35" />
      <circle cx={sunX} cy="34" r="30" fill={light} opacity="0.12" />
      <path d={`M0 ${hill} Q 90 ${hill - 22} 180 ${hill - 4} T 340 ${hill - 10} V120 H0 Z`} fill={dark} opacity="0.55" />
      {buildings.map((b, i) => {
        const top = 112 - b.h;
        return (
          <g key={i}>
            <rect x={b.x} y={top} width={b.w} height={b.h + 8} fill={i % 2 ? '#ffffff' : light} opacity={i % 2 ? 0.88 : 0.95} />
            {b.roof === 1 && <path d={`M${b.x - 2} ${top} L${b.x + b.w / 2} ${top - 12} L${b.x + b.w + 2} ${top} Z`} fill={dark} opacity="0.8" />}
            {b.roof === 2 && <rect x={b.x + b.w / 2 - 3} y={top - 10} width="6" height="10" fill={dark} opacity="0.8" />}
            {Array.from({ length: Math.floor(b.h / 16) }).map((_, row) => Array.from({ length: Math.max(1, Math.floor(b.w / 12)) }).map((__, col) => (
              <rect key={`${row}-${col}`} x={b.x + 5 + col * 11} y={top + 8 + row * 14} width="5" height="7" fill={dark} opacity="0.35" />
            )))}
            {i === tower && <><rect x={b.x + b.w / 2 - 5} y={top - 30} width="10" height="30" fill={light} /><path d={`M${b.x + b.w / 2 - 7} ${top - 30} L${b.x + b.w / 2} ${top - 44} L${b.x + b.w / 2 + 7} ${top - 30} Z`} fill={dark} /><circle cx={b.x + b.w / 2} cy={top - 20} r="3" fill={dark} opacity="0.5" /></>}
          </g>
        );
      })}
      <rect y="108" width="340" height="12" fill={dark} opacity="0.9" />
    </svg>
  );
}
