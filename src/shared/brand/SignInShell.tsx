import type { ReactNode } from 'react';
import { BrandLockup } from './Brand';

interface Props { title: string; intro?: string; headline: string; blurb: string; points?: string[]; children: ReactNode; note?: ReactNode }

/** Sign-in layout: a navy brand panel on the left and the form on the right, as on the Axcces Grants portals. */
export function SignInShell({ title, intro, headline, blurb, points = [], children, note }: Props) {
  return (
    <div className="mmf-login">
      <section className="mmf-login-brand" aria-label="MyMassFuture">
        <BrandLockup light size={48} />
        <div>
          <h2>{headline}</h2>
          <p>{blurb}</p>
        </div>
        <ul className="mmf-login-points">
          {points.map(p => <li key={p}><i className="bi bi-check2-circle" aria-hidden="true" /><span>{p}</span></li>)}
        </ul>
      </section>
      <div className="mmf-login-form-side">
        <div className="mmf-login-wrap">
          <div className="mmf-login-card">
            <div className="mmf-login-head"><h1>{title}</h1>{intro && <p>{intro}</p>}</div>
            <div className="mmf-login-body">{children}</div>
          </div>
          {note && <p className="mmf-login-note">{note}</p>}
        </div>
      </div>
    </div>
  );
}
