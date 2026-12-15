import { useEffect, useRef, useState } from 'react';
import { baseApi, TAGS, useDemoLoginMutation } from '../api';
import { landingPathFor, useAppDispatch } from '../app/hooks';
import { db, mutate, resetDb } from './db';
import type { DevSettings, MockDb } from './db.types';

/** Demo controls for the mock API (plan 10.3). Only loaded when `VITE_API_MODE=mock`. */
export default function DevPanel({ placement = 'header' }: { placement?: 'header' | 'corner' }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const away = (e: MouseEvent) => { if (box.current && !box.current.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', away); document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('mousedown', away); document.removeEventListener('keydown', esc); };
  }, [open]);
  const [, force] = useState(0);
  const dispatch = useAppDispatch();
  const d = db();
  const refresh = () => { force(n => n + 1); dispatch(baseApi.util.invalidateTags([...TAGS])); };

  const [demoLogin] = useDemoLoginMutation();
  // Restart Maya at the chosen point and sign her straight in, on a clean reload.
  const STORY_KEY: Record<MockDb['mayaState'], string> = { new: 'maya-new', profile: 'maya-profile', fresh: 'maya-fresh', draft: 'maya-draft', consent: 'maya-consent', claimed: 'maya', locked: 'maya-locked' };
  const reset = async (state: MockDb['mayaState']) => {
    resetDb(state);
    try { window.location.assign(landingPathFor((await demoLogin(STORY_KEY[state]).unwrap()).user)); } catch { window.location.assign('/login'); }
  };
  const toggle = (key: keyof DevSettings) => { mutate(x => { x.dev[key] = !x.dev[key]; }); refresh(); };
  const acknowledge = () => {
    mutate(x => { for (const c of x.claims) if (c.delivery.queuedAt && !c.delivery.acknowledgedAt && c.status !== 'Withdrawn') c.delivery.acknowledgedAt = new Date().toISOString(); });
    refresh();
  };
  const pending = d.guardianAccess.filter(a => a.status === 'Invited');
  const rows: [keyof DevSettings, string][] = [
    ['claimWindowClosed', 'Close the claim window'], ['deliveryFails', 'Make claim delivery fail'], ['slowNetwork', 'Slow network (2 s)'], ['failNextRequest', 'Fail the next request'],
  ];

  return (
    <div ref={box} className={placement === 'corner' ? 'position-fixed' : 'position-relative'} style={placement === 'corner' ? { right: 12, top: 12, zIndex: 1080 } : undefined}>
      <button type="button" className="mmf-demobtn" aria-expanded={open} onClick={() => setOpen(o => !o)} title="Demo controls"><i className="bi bi-sliders" aria-hidden="true" /><span className="d-none d-sm-inline">Demo</span></button>
      {open && (
        <div className="card shadow position-absolute end-0 mt-2" style={{ width: 300, maxWidth: 'calc(100vw - 24px)', zIndex: 1080, top: '100%' }} role="region" aria-label="Demo controls">
          <div className="card-body">
            <h2 className="h6">Demo controls</h2>
            <div className="d-grid gap-2 mb-3">
              <label className="small fw-semibold" htmlFor="dev-story">Restart Maya's story</label>
              <select id="dev-story" className="form-select form-select-sm" value="" onChange={e => { if (e.target.value) void reset(e.target.value as MockDb['mayaState']); }}>
                <option value="">Choose where she starts…</option>
                <option value="new">New account (find my record)</option>
                <option value="profile">Finish her profile</option>
                <option value="fresh">Ready to claim</option>
                <option value="draft">Claim in progress</option>
                <option value="consent">Waiting for parent</option>
                <option value="claimed">Claim sent and received</option>
                <option value="locked">Locked out</option>
              </select>
              <button type="button" className="btn btn-sm btn-outline-primary" onClick={acknowledge}>College acknowledges the claim</button>
            </div>
            {rows.map(([k, label]) => (
              <div className="form-check form-switch" key={k}>
                <input className="form-check-input" type="checkbox" role="switch" id={`dev-${k}`} checked={d.dev[k]} onChange={() => toggle(k)} />
                <label className="form-check-label small" htmlFor={`dev-${k}`}>{label}</label>
              </div>
            ))}
            <div className="mt-3 small">
              <div className="fw-semibold">Pending guardian invites</div>
              {pending.length === 0 && <div className="text-secondary">None.</div>}
              {pending.map(a => <div key={a.id}><a href={`/family/invite/${a.token}`}>{a.inviteEmail}</a></div>)}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
