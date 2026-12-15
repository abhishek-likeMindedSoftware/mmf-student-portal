import { useId, useState } from 'react';
import { english, type Translate } from './Translate';

/** "An official website of the Commonwealth" strip with the expandable "how you know" panel. */
export function OfficialBanner({ t = english }: { t?: Translate }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <section className="mmf-banner" aria-label={t('banner.label', 'Official website banner')}>
      <div className="mmf-banner-bar">
        <i className="bi bi-shield-check" aria-hidden="true" />
        <span>{t('banner.official', 'An official website of the')} <strong>{t('banner.commonwealth', 'Commonwealth of Massachusetts')}</strong></span>
        <button type="button" className="mmf-banner-toggle" aria-expanded={open} aria-controls={id} onClick={() => setOpen(o => !o)}>
          {t('banner.how', 'Here is how you know')} <i className={`bi bi-chevron-${open ? 'up' : 'down'}`} aria-hidden="true" />
        </button>
      </div>
      {open && (
        <div id={id} className="mmf-banner-panel">
          <p><i className="bi bi-building" aria-hidden="true" /><span><strong>{t('banner.gov', 'Official websites use .gov or .org')}</strong><br />{t('banner.govText', 'A .gov or .org website belongs to an official government organization in the United States.')}</span></p>
          <p><i className="bi bi-lock" aria-hidden="true" /><span><strong>{t('banner.https', 'Secure websites use HTTPS')}</strong><br />{t('banner.httpsText', 'A lock or https:// means you have safely connected to the website. Share sensitive information only on official, secure websites.')}</span></p>
        </div>
      )}
    </section>
  );
}
