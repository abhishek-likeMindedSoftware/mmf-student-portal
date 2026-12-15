import { useId } from 'react';
import { Markdown } from './Markdown';

/** Turns DHE content written as "### Question\nAnswer" blocks into a Bootstrap accordion. */
export function FaqAccordion({ text }: { text: string }) {
  const id = useId();
  const items = text.split(/\n{2,}(?=###)/).map(b => { const [q, ...a] = b.trim().split('\n'); return { q: q.replace(/^###\s*/, ''), a: a.join('\n') }; }).filter(i => i.q);
  return (
    <div className="accordion" id={id}>
      {items.map((it, i) => (
        <div className="accordion-item" key={it.q}>
          <h3 className="accordion-header"><button className="accordion-button collapsed" type="button" data-bs-toggle="collapse" data-bs-target={`#${id}-${i}`} aria-expanded="false" aria-controls={`${id}-${i}`}>{it.q}</button></h3>
          <div id={`${id}-${i}`} className="accordion-collapse collapse" data-bs-parent={`#${id}`}><div className="accordion-body"><Markdown text={it.a} /></div></div>
        </div>
      ))}
    </div>
  );
}
