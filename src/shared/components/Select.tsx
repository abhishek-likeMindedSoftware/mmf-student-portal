import {
  Children, isValidElement, useEffect, useId, useRef, useState,
  type ChangeEvent, type KeyboardEvent, type ReactNode, type SelectHTMLAttributes,
} from 'react';

/* A custom dropdown with the same props and onChange shape as a native select, ported from the Axcces Grants manager.
   Full keyboard support (arrows, Home, End, type-ahead, Escape) and a listbox that flips above the field near the bottom of the screen. */
interface SelOption { value: string; label: string; disabled: boolean }
function textOf(n: ReactNode): string {
  if (n == null || typeof n === 'boolean') return '';
  if (typeof n === 'string' || typeof n === 'number') return String(n);
  if (Array.isArray(n)) return n.map(textOf).join('');
  if (isValidElement(n)) return textOf((n.props as { children?: ReactNode }).children);
  return '';
}
function readOptions(children: ReactNode, out: SelOption[] = []): SelOption[] {
  Children.forEach(children, c => {
    if (!isValidElement(c)) return;
    const p = c.props as { value?: string | number; disabled?: boolean; children?: ReactNode };
    if (c.type === 'option') { const label = textOf(p.children); out.push({ value: String(p.value ?? label), label, disabled: !!p.disabled }); }
    else readOptions(p.children, out);
  });
  return out;
}

const stripBootstrap = (c: string) => c.split(/\s+/).filter(x => x && !x.startsWith('form-select')).join(' ');

export function Select({ children, value, defaultValue, onChange, disabled, id, name, className = '', style, required, placeholder = 'Choose…', ...aria }: SelectHTMLAttributes<HTMLSelectElement> & { placeholder?: string }) {
  const opts = readOptions(children);
  const auto = useId();
  const btnId = id ?? `${auto}-b`;
  const listId = `${auto}-l`;
  const [inner, setInner] = useState(String(defaultValue ?? ''));
  const current = value === undefined ? inner : String(value);
  const selected = opts.findIndex(o => o.value === current);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [box, setBox] = useState<{ left: number; width: number; top?: number; bottom?: number; maxH: number }>({ left: 0, width: 0, maxH: 260 });
  const wrap = useRef<HTMLDivElement>(null);
  const btn = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const typed = useRef({ text: '', at: 0 });

  const step = (from: number, dir: 1 | -1) => {
    for (let i = from + dir; i >= 0 && i < opts.length; i += dir) if (!opts[i].disabled) return i;
    return from;
  };
  const edge = (dir: 1 | -1) => (dir === 1 ? step(-1, 1) : step(opts.length, -1));

  function show() {
    if (disabled || !btn.current) return;
    const r = btn.current.getBoundingClientRect();
    const below = window.innerHeight - r.bottom - 12, above = r.top - 12;
    const up = below < 180 && above > below;
    setBox(up ? { left: r.left, width: r.width, bottom: window.innerHeight - r.top + 4, maxH: Math.min(260, above) }
      : { left: r.left, width: r.width, top: r.bottom + 4, maxH: Math.min(260, below) });
    setActive(selected >= 0 ? selected : edge(1));
    setOpen(true);
  }
  function hide(refocus = true) { setOpen(false); if (refocus) btn.current?.focus(); }
  function pick(i: number) {
    const o = opts[i];
    if (!o || o.disabled) return;
    if (value === undefined) setInner(o.value);
    if (o.value !== current && onChange) {
      const target = { value: o.value, id: btnId, name: name ?? '' };
      onChange({ target, currentTarget: target } as unknown as ChangeEvent<HTMLSelectElement>);
    }
    hide();
  }

  useEffect(() => {
    if (!open) return;
    const away = (e: Event) => { if (!wrap.current?.contains(e.target as Node)) setOpen(false); };
    const scrolled = (e: Event) => { if (!list.current?.contains(e.target as Node)) setOpen(false); };
    const close = () => setOpen(false);
    document.addEventListener('pointerdown', away);
    window.addEventListener('scroll', scrolled, true);
    window.addEventListener('resize', close);
    return () => { document.removeEventListener('pointerdown', away); window.removeEventListener('scroll', scrolled, true); window.removeEventListener('resize', close); };
  }, [open]);

  useEffect(() => { if (open) list.current?.querySelector('[data-active="true"]')?.scrollIntoView({ block: 'nearest' }); }, [open, active]);

  function onKey(e: KeyboardEvent<HTMLButtonElement>) {
    const k = e.key;
    if (!open) {
      if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(k)) { e.preventDefault(); show(); }
      return;
    }
    if (k === 'ArrowDown') { e.preventDefault(); setActive(a => step(a, 1)); }
    else if (k === 'ArrowUp') { e.preventDefault(); setActive(a => step(a, -1)); }
    else if (k === 'Home') { e.preventDefault(); setActive(edge(1)); }
    else if (k === 'End') { e.preventDefault(); setActive(edge(-1)); }
    else if (k === 'Enter' || k === ' ') { e.preventDefault(); pick(active); }
    else if (k === 'Escape') { e.preventDefault(); e.stopPropagation(); hide(); }
    else if (k === 'Tab') setOpen(false);
    else if (k.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
      const t = typed.current, now = Date.now();
      t.text = (now - t.at > 700 ? '' : t.text) + k.toLowerCase(); t.at = now;
      const from = t.text.length === 1 ? active + 1 : active;
      const hit = [...opts.keys()].map(i => (i + from) % opts.length).find(i => !opts[i].disabled && opts[i].label.toLowerCase().startsWith(t.text));
      if (hit !== undefined) setActive(hit);
    }
  }

  const shown = selected >= 0 ? opts[selected].label : '';
  return (
    <div className="cselect" ref={wrap} style={style}>
      <button ref={btn} type="button" id={btnId} role="combobox" aria-haspopup="listbox" aria-expanded={open} aria-controls={listId}
        aria-activedescendant={open && active >= 0 ? `${listId}-${active}` : undefined} aria-required={required || undefined}
        aria-label={aria['aria-label']} aria-describedby={aria['aria-describedby']} aria-invalid={aria['aria-invalid']}
        disabled={disabled} className={`mmf-select cselect-btn ${stripBootstrap(className)}`} onClick={() => (open ? hide(false) : show())} onKeyDown={onKey}>
        <span className={`cselect-val ${shown ? '' : 'is-empty'}`}>{shown || placeholder}</span>
        <i className="bi bi-chevron-down cselect-chev" aria-hidden="true" />
      </button>
      {name && <input type="hidden" name={name} value={current} />}
      {open && (
        <ul ref={list} id={listId} role="listbox" aria-labelledby={btnId} className="cselect-list"
          style={{ left: box.left, width: box.width, top: box.top, bottom: box.bottom, maxHeight: box.maxH }}>
          {opts.map((o, i) => (
            // Keyboard use is handled on the combobox button (aria-activedescendant), so options need no key handler of their own.
            // eslint-disable-next-line jsx-a11y/click-events-have-key-events
            <li key={`${o.value}-${i}`} id={`${listId}-${i}`} role="option" aria-selected={i === selected} aria-disabled={o.disabled || undefined}
              data-active={i === active} className={`cselect-opt ${i === selected ? 'is-selected' : ''}`}
              onPointerDown={e => e.preventDefault()} onClick={() => pick(i)} onMouseMove={() => !o.disabled && setActive(i)}>
              <span>{o.label || '\u00a0'}</span>{i === selected && <i className="bi bi-check2" aria-hidden="true" />}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
