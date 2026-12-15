import { useEffect, useId, useRef, useState, type ReactNode } from 'react';

interface Props { label: string; icon?: string; trigger?: ReactNode; badge?: number; align?: 'start' | 'end'; buttonClass?: string; children: (close: () => void) => ReactNode }

/** A small dropdown: closes on Escape and on an outside click, and returns focus to its button (plan 6). */
export function Menu({ label, icon, trigger, badge, align = 'end', buttonClass = 'mmf-iconbtn', children }: Props) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const id = useId();

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { setOpen(false); button.current?.focus(); } };
    const onClick = (e: MouseEvent) => { if (!root.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('keydown', onKey); document.addEventListener('mousedown', onClick);
    return () => { document.removeEventListener('keydown', onKey); document.removeEventListener('mousedown', onClick); };
  }, [open]);

  return (
    <div className="position-relative" ref={root}>
      <button ref={button} type="button" className={`${buttonClass} position-relative`} aria-expanded={open} aria-controls={id} aria-label={label} title={label} onClick={() => setOpen(o => !o)}>
        {trigger ?? <i className={`bi bi-${icon}`} aria-hidden="true" />}
        {!!badge && <span className="position-absolute top-0 start-100 translate-middle badge rounded-pill text-bg-danger">{badge}<span className="visually-hidden"> {label}</span></span>}
      </button>
      {open && <div id={id} className={`dropdown-menu show p-2 ${align === 'end' ? 'dropdown-menu-end' : ''}`} style={{ minWidth: 260 }}>{children(() => setOpen(false))}</div>}
    </div>
  );
}
