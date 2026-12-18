import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useDemoLoginMutation, useDemoPersonasQuery, useLogoutMutation } from '../api';
import { landingPathFor, useAuth, useEndImpersonation } from '../app/hooks';
import { Menu } from '../components/Menu';
import { env } from '../config/env';

const DEMO = env.demo;

export function AvatarMenu() {
  const { t } = useTranslation();
  const nav = useNavigate();
  const { user, isPreview, isImpersonating, endSession } = useAuth();
  const { end: endImpersonation } = useEndImpersonation();
  const [logout] = useLogoutMutation();
  const [demoLogin] = useDemoLoginMutation();
  const personas = useDemoPersonasQuery(undefined, { skip: !DEMO || isPreview || isImpersonating });

  const signOut = async () => { await logout(); endSession(); nav('/login'); };
  const switchTo = async (key: string, close: () => void) => {
    close();
    // A clean reload, so nothing from the previous person (open pages, cached data, in-flight requests) can collide with the new story.
    const res = await demoLogin(key).unwrap();
    window.location.assign(landingPathFor(res.user));
  };
  if (!user) return null;
  const initials = user.displayName.split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]?.toUpperCase()).join('');
  const roleLabel = isPreview ? t('preview.role', 'Staff preview') : isImpersonating ? t('impersonation.role', 'Staff signed in as student') : user.roles.includes('Guardian') && !user.roles.includes('Student') ? t('role.guardian', 'Parent or guardian') : t('role.student', 'Student');
  return (
    <Menu label={t('nav.account', 'Account menu')} buttonClass="mmf-userbtn"
      trigger={<><span className="mmf-avatar" aria-hidden="true">{initials}</span><span className="mmf-usermeta d-none d-lg-flex"><strong>{user.displayName}</strong><span>{roleLabel}</span></span><i className="bi bi-chevron-down small d-none d-lg-inline" aria-hidden="true" /></>}>
      {close => (
        <div className="mmf-acct">
          <div className="head">
            <span className="av" aria-hidden="true">{initials}</span>
            <div className="who"><strong>{user.displayName}</strong><span>{user.email}</span><em>{roleLabel}</em></div>
          </div>
          {isPreview ? (
            <div className="list"><button type="button" onClick={() => { close(); endSession(); window.close(); nav('/login'); }}><i className="bi bi-x-circle" aria-hidden="true" />{t('preview.close', 'Close preview')}</button></div>
          ) : (
            <>
              <div className="list">
                {user.roles.includes('Student') && <button type="button" onClick={() => { close(); nav('/portal/profile'); }}><i className="bi bi-person-circle" aria-hidden="true" />{t('nav.profile', 'My Profile')}</button>}
                {isImpersonating
                  ? <button type="button" onClick={() => { close(); void endImpersonation(); }}><i className="bi bi-x-circle" aria-hidden="true" />{t('impersonation.end', 'End session')}</button>
                  : <button type="button" onClick={() => { close(); void signOut(); }}><i className="bi bi-box-arrow-right" aria-hidden="true" />{t('nav.signOut', 'Sign out')}</button>}
              </div>
              {DEMO && !isImpersonating && personas.data && (
                <div className="demo">
                  <div className="ttl"><i className="bi bi-collection-play" aria-hidden="true" />{t('demo.view', 'Demo scenarios')}</div>
                  <div className="scroll">
                    {personas.data.map(p => {
                      const [who, scenario] = p.displayName.split(': ');
                      return (
                        <button type="button" key={p.key} className="row-btn" title={p.description} onClick={() => void switchTo(p.key, close)}>
                          <span className="dot" aria-hidden="true">{who.split(/\s+/).map(w => w[0]).slice(0, 2).join('')}</span>
                          <span className="txt"><strong>{scenario ?? who}</strong><span>{scenario ? who : p.role}</span></span>
                          <i className="bi bi-chevron-right" aria-hidden="true" />
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </Menu>
  );
}
