import type { Language } from '@shared';
import { useTranslation } from 'react-i18next';
import { useUpdateContactMutation } from '../api';
import { useAuth } from '../app/hooks';
import { useDisplay } from '../app/useDisplay';
import { Menu } from '../components/Menu';
import { LANGUAGES } from '../app/languages';

/** The language choices, used by the language menu and by the phone menu. */
export function LanguageList({ close }: { close: () => void }) {
  const { language, setLanguage } = useDisplay();
  const { user } = useAuth();
  const [updateContact] = useUpdateContactMutation();
  const choose = (l: Language) => {
    setLanguage(l); close();
    // When signed in as a student, the choice is saved to the profile too (plan 6).
    // Not for staff previewing or impersonating: their language is not the student's choice.
    if (user?.student?.studentId && !user.isPreview && !user.impersonation) void updateContact({ preferredLanguage: l });
  };
  return (
    <ul className="list-unstyled mb-0">
      {LANGUAGES.map(l => (
        <li key={l.code}>
          <button type="button" className="dropdown-item d-flex justify-content-between" lang={l.code} aria-current={language === l.code} onClick={() => choose(l.code)}>
            {l.label}{language === l.code && <i className="bi bi-check-lg" aria-hidden="true" />}
          </button>
        </li>
      ))}
    </ul>
  );
}

export function LanguageMenu() {
  const { t } = useTranslation();
  return <Menu label={t('a11y.language', 'Language')} icon="translate">{close => <LanguageList close={close} />}</Menu>;
}

/** The display settings (theme, text size, contrast), used by the display menu and by the phone menu. */
export function DisplaySettings() {
  const { t } = useTranslation();
  const { display, setDisplay } = useDisplay();
  return (
      <div className="px-2">
          <fieldset className="mb-2">
            <legend className="fs-6 fw-semibold">{t('a11y.appearance', 'Appearance')}</legend>
            {([['light', t('a11y.light', 'Light'), 'sun'], ['dark', t('a11y.dark', 'Dark'), 'moon-stars'], ['system', t('a11y.device', 'Device'), 'display']] as const).map(([k, l, ic]) => (
              <div className="form-check form-check-inline" key={k}>
                <input className="form-check-input" type="radio" name="theme" id={`th-${k}`} checked={display.theme === k} onChange={() => setDisplay({ theme: k })} />
                <label className="form-check-label" htmlFor={`th-${k}`}><i className={`bi bi-${ic} me-1`} aria-hidden="true" />{l}</label>
              </div>
            ))}
          </fieldset>
          <fieldset className="mb-2">
            <legend className="fs-6 fw-semibold">{t('a11y.textSize', 'Text size')}</legend>
            {[t('a11y.sizeDefault', 'Default'), t('a11y.sizeLarge', 'Large'), t('a11y.sizeLarger', 'Larger')].map((l, i) => (
              <div className="form-check form-check-inline" key={l}>
                <input className="form-check-input" type="radio" name="textSize" id={`ts${i}`} checked={display.textSize === i} onChange={() => setDisplay({ textSize: i as 0 | 1 | 2 })} />
                <label className="form-check-label" htmlFor={`ts${i}`}>{l}</label>
              </div>
            ))}
          </fieldset>
          {([['contrast', t('a11y.contrast', 'High contrast')]] as const).map(([k, l]) => (
            <div className="form-check form-switch" key={k}>
              <input className="form-check-input" type="checkbox" role="switch" id={`d-${k}`} checked={display[k]} onChange={e => setDisplay({ [k]: e.target.checked })} />
              <label className="form-check-label" htmlFor={`d-${k}`}>{l}</label>
            </div>
          ))}
        </div>
  );
}

export function AccessibilityMenu() {
  const { t } = useTranslation();
  return <Menu label={t('a11y.display', 'Display settings')} icon="universal-access-circle">{() => <DisplaySettings />}</Menu>;
}
