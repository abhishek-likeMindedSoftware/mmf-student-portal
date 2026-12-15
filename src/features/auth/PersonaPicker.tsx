import { LoadingPlaceholder } from '@shared';
import { useDemoLoginMutation, useDemoPersonasQuery } from '../../api';
import { ErrorState } from '../../components';
import { landingPathFor } from '../../app/hooks';

/** Demo only: sign in as a sample person with one click (plan 10). */
export function PersonaPicker() {
  const personas = useDemoPersonasQuery();
  const [demoLogin, { isLoading, error }] = useDemoLoginMutation();

  const go = async (key: string) => window.location.assign(landingPathFor((await demoLogin(key).unwrap()).user)); // reload: starts the story with nothing left over
  return (
    <section className="mmf-demo-picker" aria-labelledby="demo-heading">
      <div>
        <h2 id="demo-heading">MyMassGov (simulated): choose an account</h2>
        {personas.isLoading && <LoadingPlaceholder lines={3} />}
        {error && <ErrorState error={error} />}
        <ul className="list-unstyled mb-0 d-grid gap-2">
          {personas.data?.map(p => (
            <li key={p.key}>
              <button type="button" className="mmf-persona" data-key={p.key} disabled={isLoading} onClick={() => void go(p.key)}>
                <span className="mmf-persona-avatar" aria-hidden="true">{p.displayName.split(/\s+/).map(w => w[0]).slice(0, 2).join('')}</span><span className="mmf-persona-text"><span className="fw-semibold">{p.displayName}</span>
                <span className="d-block small text-secondary text-wrap">{p.description}</span></span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
