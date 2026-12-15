import { formatMoney, spaced } from '@shared';
import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useLocation } from 'react-router-dom';
import { NAV_GROUPS } from '../../layout/navConfig';
import './assistant.css';
import { answer, CHIP_LABELS, detectIntent, STARTERS, type Intent, type Reply, type Translate } from './engine';
import { useAssistantContext } from './useAssistantContext';

interface Msg { id: number; role: 'me' | 'bot'; text: string; reply?: Reply; fresh?: boolean; rating?: 'up' | 'down'; whyOpen?: boolean }

const ICONS: Record<Intent, string> = { hello: 'chat-heart', next: 'signpost-split', best: 'trophy', cost: 'calculator', grants: 'piggy-bank', claim: 'flag', deadline: 'calendar-event', documents: 'folder2-open', consent: 'people', change: 'arrow-repeat', housing: 'house-door', compare: 'columns-gap', direct: 'mortarboard', privacy: 'shield-lock', page: 'window-sidebar', human: 'headset', thanks: 'emoji-smile', fallback: 'chat-heart' };
const CARD_SUB: Partial<Record<Intent, [string, string]>> = {
  next: ['assistant.s.next', 'Your next move, in plain words'],
  best: ['assistant.s.best', 'Top picks for what matters to you'],
  cost: ['assistant.s.cost', 'What you may really pay'],
  claim: ['assistant.s.claim', 'How claiming works, step by step'],
};

const reduced = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Reveals text a few words at a time, like a model streaming its answer. Shows it all at once when motion is reduced. */
function Streamed({ text, instant, onDone }: { text: string; instant: boolean; onDone: () => void }) {
  const words = useMemo(() => text.split(' '), [text]);
  const [n, setN] = useState(instant ? words.length : 0);
  const doneRef = useRef(false);
  const cb = useRef(onDone);
  cb.current = onDone;
  useEffect(() => {
    if (n >= words.length) { if (!doneRef.current) { doneRef.current = true; cb.current(); } return; }
    const id = window.setTimeout(() => setN(c => Math.min(words.length, c + 2)), 28);
    return () => window.clearTimeout(id);
  }, [n, words.length]);
  return <>{words.slice(0, n).join(' ')}{n < words.length && <span className="caret" aria-hidden="true" />}</>;
}

/** Three four-point sparkles that twinkle one after another, slowly. The icon itself stays still. */
function AiMark() {
  const star = 'M0 -10C.5 -4 4 -.5 10 0C4 .5 .5 4 0 10C-.5 4 -4 .5 -10 0C-4 -.5 -.5 -4 0 -10Z';
  return (
    <svg className="mmf-ai-mark" viewBox="0.7 -0.3 24 24" width="1em" height="1em" aria-hidden="true" focusable="false">
      <g transform="translate(9.5 14.2) scale(0.66)"><path className="st s1" d={star} /></g>
      <g transform="translate(18.2 6.2) scale(0.4)"><path className="st s2" d={star} /></g>
      <g transform="translate(18.6 18.6) scale(0.27)"><path className="st s3" d={star} /></g>
    </svg>
  );
}

/** The student's assistant: a drawer that docks to the right so the page stays visible beside it. */
export function AssistantWidget() {
  const { t, i18n } = useTranslation();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const [closing, setClosing] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [typing, setTyping] = useState(false);
  const [busy, setBusy] = useState(false);
  const [draft, setDraft] = useState('');
  const ctx = useAssistantContext(open);
  const seq = useRef(0);
  const greeted = useRef(false);
  const launcher = useRef<HTMLButtonElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const log = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const follow = useRef(true);
  const tr: Translate = useCallback((k, d, v) => t(k, d, v) as string, [t]);
  const instant = reduced();

  const push = (m: Omit<Msg, 'id'>) => setMsgs(a => [...a, { ...m, id: ++seq.current }]);

  useEffect(() => {
    if (open && ctx && msgs.length === 0 && !greeted.current) { greeted.current = true; push({ role: 'bot', text: '', reply: answer('hello', ctx, tr), fresh: true }); }
  }, [open, ctx, msgs.length, tr]);

  // Stay at the bottom: when the drawer opens, and while an answer types out. If an answer is taller than the panel, keep its
  // first line in view so reading can start at the top. Scrolling up by hand stops the following until the next question.
  useEffect(() => {
    const box = log.current; const inner = track.current;
    if (!open || !box || !inner) return;
    follow.current = true;
    const place = () => {
      if (!follow.current) return;
      const last = inner.querySelectorAll<HTMLElement>('.mmf-ai-msg'); const el = last[last.length - 1];
      const bottom = box.scrollHeight - box.clientHeight;
      box.scrollTop = el ? Math.max(0, Math.min(bottom, el.offsetTop - 14)) : bottom;
    };
    const stop = () => { follow.current = false; };
    const ro = new ResizeObserver(place);
    ro.observe(inner); place();
    box.addEventListener('wheel', stop, { passive: true }); box.addEventListener('touchmove', stop, { passive: true });
    return () => { ro.disconnect(); box.removeEventListener('wheel', stop); box.removeEventListener('touchmove', stop); };
  }, [open]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') close(); };
    window.addEventListener('keydown', onKey);
    const id = window.setTimeout(() => input.current?.focus(), 300);
    return () => { window.removeEventListener('keydown', onKey); window.clearTimeout(id); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const close = () => { if (instant) { setOpen(false); launcher.current?.focus(); } else setClosing(true); };
  const finishClose = () => { if (closing) { setClosing(false); setOpen(false); window.setTimeout(() => launcher.current?.focus(), 0); } };

  const ask = (text: string, intent?: Intent) => {
    if (!ctx || typing || busy) return;
    follow.current = true;
    push({ role: 'me', text });
    setTyping(true); setBusy(true);
    const found = intent ?? detectIntent(text);
    window.setTimeout(() => { setTyping(false); push({ role: 'bot', text: '', reply: answer(found, ctx, tr), fresh: true }); }, 650 + Math.random() * 450);
  };
  const submit = (e: FormEvent) => { e.preventDefault(); const q = draft.trim(); if (!q) return; setDraft(''); ask(q); };
  const chip = (i: Intent) => ask(tr(...CHIP_LABELS[i]), i);
  const patch = (id: number, f: (m: Msg) => Msg) => setMsgs(a => a.map(m => (m.id === id ? f(m) : m)));
  const reset = () => { greeted.current = false; setMsgs([]); setTyping(false); setBusy(false); };
  const spot = (e: React.MouseEvent<HTMLElement>) => { const r = e.currentTarget.getBoundingClientRect(); e.currentTarget.style.setProperty('--mx', `${e.clientX - r.left}px`); e.currentTarget.style.setProperty('--my', `${e.clientY - r.top}px`); };
  const lastBot = [...msgs].reverse().find(m => m.role === 'bot');
  const onlyGreeting = msgs.length === 1 && msgs[0].role === 'bot';
  const pageName = useMemo(() => {
    const item = NAV_GROUPS.flatMap(g => g.items).filter(i => pathname === i.to || (i.to !== '/portal' && pathname.startsWith(i.to))).sort((a, b) => b.to.length - a.to.length)[0];
    return item ? t(item.key, item.label) : null;
  }, [pathname, t]);
  const spoken = lastBot?.reply ? [lastBot.reply.text, ...(lastBot.reply.bullets ?? [])].join('. ') : '';

  return (
    <>
      {!open && (
        <button ref={launcher} type="button" className="mmf-ai-launch" onClick={() => setOpen(true)} aria-haspopup="dialog" aria-label={t('assistant.launch', 'Ask the assistant')} title={t('assistant.launch', 'Ask the assistant')}>
          <span className="pulse" aria-hidden="true" /><AiMark /><span className="lbl">{t('assistant.launch', 'Ask the assistant')}</span>
        </button>
      )}
      {open && (
        <>
        <div className={`mmf-ai-scrim ${closing ? 'closing' : ''}`} onClick={close} aria-hidden="true" />
        <aside data-busy={typing || busy ? 'true' : 'false'} className={`mmf-ai ${closing ? 'closing' : ''}`} role="dialog" aria-label={t('assistant.title', 'MyMassFuture assistant')} lang={i18n.language} onAnimationEnd={e => { if (e.target === e.currentTarget && (e.animationName === 'mmf-ai-out' || e.animationName === 'mmf-ai-down')) finishClose(); }}>
          <header className="mmf-ai-head">
            <span className="mark" aria-hidden="true"><span className="orbit" /><AiMark /></span>
            <div className="ttl">
              <h2>{t('assistant.title', 'MyMassFuture assistant')}</h2>
              <small><span className="live" aria-hidden="true" />{t('assistant.tagline', 'Plain answers about your offers')}</small>
            </div>
            <button type="button" className="btn-icon" onClick={reset} aria-label={t('assistant.reset', 'Start over')} title={t('assistant.reset', 'Start over')}><i className="bi bi-arrow-counterclockwise" aria-hidden="true" /></button>
            <button type="button" className="btn-icon" onClick={close} aria-label={t('common.close', 'Close')}><i className="bi bi-x-lg" aria-hidden="true" /></button>
            <span className="thinking" aria-hidden="true" />
          </header>
          {pageName && <div className="mmf-ai-ctx"><i className="bi bi-eye" aria-hidden="true" />{t('assistant.looking', 'Looking at')} <strong>{pageName}</strong></div>}

          <div className="mmf-ai-log" ref={log}><div className="mmf-ai-track" ref={track}>
            <p className="visually-hidden" role="status" aria-live="polite">{spoken}</p>
            {!ctx && <div className="mmf-ai-skel" aria-label={t('common.loading', 'Loading')}><span /><span /><span /></div>}
            {msgs.map(m => (m.role === 'me'
              ? <div key={m.id} className="mmf-ai-msg me"><p className="bubble">{m.text}</p></div>
              : m.reply && (
                <BotMessage key={m.id} msg={m} instant={instant || !m.fresh} t={t}
                  onDone={() => { patch(m.id, x => ({ ...x, fresh: false })); setBusy(false); }}
                  onRate={r => patch(m.id, x => ({ ...x, rating: x.rating === r ? undefined : r }))}
                  onWhy={() => patch(m.id, x => ({ ...x, whyOpen: !x.whyOpen }))}
                  onNavigate={close} />
              )))}
            {typing && <div className="mmf-ai-msg bot"><span className="av thinking" aria-hidden="true"><AiMark /></span><p className="bubble typing" aria-label={t('assistant.typing', 'The assistant is typing')}><span /><span /><span /></p></div>}

            {onlyGreeting && !typing && (
              <div className="mmf-ai-starters" aria-label={t('assistant.suggested', 'Suggested questions')}>
                {STARTERS.filter(i => CARD_SUB[i]).map((i, n) => (
                  <button key={i} type="button" className="mmf-ai-card" style={{ ['--i' as string]: n }} onClick={() => chip(i)} disabled={!ctx} onMouseMove={spot}>
                    <i className={`bi bi-${ICONS[i]}`} aria-hidden="true" />
                    <strong>{tr(...CHIP_LABELS[i])}</strong>
                    <span>{tr(...(CARD_SUB[i] as [string, string]))}</span>
                  </button>
                ))}
              </div>
            )}
          </div></div>

          {!onlyGreeting && (
            <div className="mmf-ai-chips" aria-label={t('assistant.suggested', 'Suggested questions')}>
              {(lastBot?.reply?.follow?.length ? lastBot.reply.follow : STARTERS).map((i, n) => (
                <button key={`${lastBot?.id}-${i}`} type="button" className="mmf-ai-chip" style={{ ['--i' as string]: n }} disabled={typing || busy || !ctx} onClick={() => chip(i)}><i className={`bi bi-${ICONS[i]}`} aria-hidden="true" />{tr(...CHIP_LABELS[i])}</button>
              ))}
            </div>
          )}

          <form className="mmf-ai-form" onSubmit={submit}>
            <label className="visually-hidden" htmlFor="ai-q">{t('assistant.ask', 'Ask a question')}</label>
            <input id="ai-q" ref={input} className="form-control" value={draft} onChange={e => setDraft(e.target.value)} placeholder={t('assistant.placeholder', 'Ask about your offers, costs or claiming…')} autoComplete="off" maxLength={300} />
            <button type="submit" className="send" disabled={!draft.trim() || typing || busy || !ctx} aria-label={t('assistant.send', 'Send')}><i className="bi bi-arrow-up" aria-hidden="true" /></button>
          </form>
          <p className="mmf-ai-foot">{t('assistant.disclaimer', 'Answers use your own offers and are estimates. Check details with DHE before you decide.')}</p>
        </aside>
        </>
      )}
    </>
  );
}

interface BotProps { msg: Msg; instant: boolean; t: ReturnType<typeof useTranslation>['t']; onDone: () => void; onRate: (r: 'up' | 'down') => void; onWhy: () => void; onNavigate: () => void }

function BotMessage({ msg, instant, t, onDone, onRate, onWhy, onNavigate }: BotProps) {
  const r = msg.reply as Reply;
  const [done, setDone] = useState(instant);
  const finish = useCallback(() => { setDone(true); onDone(); }, [onDone]);
  return (
    <div className="mmf-ai-msg bot">
      <span className="av" aria-hidden="true"><AiMark /></span>
      <div className="bubble" aria-hidden={!done ? true : undefined}>
        <p><Streamed text={r.text} instant={instant} onDone={finish} /></p>
        {done && (
          <div className="reveal">
            {r.bullets && r.bullets.length > 0 && <ul className="bl">{r.bullets.map((b, i) => <li key={b} style={{ ['--i' as string]: i }}>{b}</li>)}</ul>}
            {r.picks?.map((p, i) => (
              <div className={`mmf-ai-pick ${p.rank === 1 ? 'top' : ''}`} key={p.offer.slug} style={{ ['--i' as string]: i }}>
                <span className="rank" aria-label={t('assistant.rank', 'Pick {{n}}', { n: p.rank })}>{p.rank}</span>
                <div>
                  {p.rank === 1 && <span className="tag"><i className="bi bi-patch-check-fill" aria-hidden="true" /> {t('assistant.bestMatch', 'Best match')}</span>}
                  <strong>{p.offer.institution.name}</strong>
                  <span className="meta">{p.offer.institution.city} · {t(`segment.${p.offer.institution.segment}`, spaced(p.offer.institution.segment))}</span>
                  <span className="cost">{formatMoney(p.offer.estimatedNetCost)} <small>{t('assistant.perYear', 'a year')}</small></span>
                  <ul className="why">{p.reasons.map(x => <li key={x}>{x}</li>)}</ul>
                  <Link to={`/portal/offers/${p.offer.slug}`} className="go" onClick={onNavigate}>{t('assistant.viewOffer', 'View offer')} <i className="bi bi-arrow-right" aria-hidden="true" /></Link>
                </div>
              </div>
            ))}
            {r.links && <div className="mmf-ai-links">{r.links.map(l => <Link key={l.to} to={l.to} className="btn btn-sm btn-primary" onClick={onNavigate}>{l.label} <i className="bi bi-arrow-right" aria-hidden="true" /></Link>)}</div>}
            {r.why && (
              <div className="mmf-ai-why">
                <button type="button" onClick={onWhy} aria-expanded={!!msg.whyOpen}><i className={`bi bi-chevron-right ${msg.whyOpen ? 'open' : ''}`} aria-hidden="true" /> {t('assistant.why', 'How I worked this out')}</button>
                {msg.whyOpen && <ul>{r.why.map(w => <li key={w}>{w}</li>)}</ul>}
              </div>
            )}
            <div className="mmf-ai-rate">
              <button type="button" aria-pressed={msg.rating === 'up'} onClick={() => onRate('up')} aria-label={t('assistant.helpful', 'This was helpful')}><i className={`bi bi-hand-thumbs-up${msg.rating === 'up' ? '-fill' : ''}`} aria-hidden="true" /></button>
              <button type="button" aria-pressed={msg.rating === 'down'} onClick={() => onRate('down')} aria-label={t('assistant.notHelpful', 'This was not helpful')}><i className={`bi bi-hand-thumbs-down${msg.rating === 'down' ? '-fill' : ''}`} aria-hidden="true" /></button>
              {msg.rating && <span>{t('assistant.thanksFeedback', 'Thanks for the feedback')}</span>}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
