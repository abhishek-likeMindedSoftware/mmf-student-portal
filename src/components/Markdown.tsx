import { useMemo } from 'react';

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');

/** Tiny markdown for DHE content: ### headings, **bold**, numbered and bullet lists. Text is escaped first, so it is safe to render. */
export function Markdown({ text }: { text?: string | null }) {
  const html = useMemo(() => (text ?? '').split(/\n{2,}|\n(?=###)/).map(raw => {
    const b = raw.trim();
    if (!b) return '';
    if (b.startsWith('###')) { const [h, ...rest] = b.split('\n'); return `<h3 class="h6 fw-semibold mt-3">${esc(h.replace(/^###\s*/, ''))}</h3>${rest.length ? `<p>${esc(rest.join(' '))}</p>` : ''}`; }
    if (/^\d+\./.test(b)) return `<ol>${b.split('\n').map(l => `<li>${esc(l.replace(/^\d+\.\s*/, ''))}</li>`).join('')}</ol>`;
    if (/^[-*]\s/.test(b)) return `<ul>${b.split('\n').map(l => `<li>${esc(l.replace(/^[-*]\s*/, ''))}</li>`).join('')}</ul>`;
    return `<p>${esc(b.replace(/\n/g, ' '))}</p>`;
  }).join(''), [text]);
  if (!text) return null;
  return <div dangerouslySetInnerHTML={{ __html: html }} />;
}
