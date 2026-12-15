import seal from '../assets/mass-seal.png';
import { english, type Translate } from './Translate';

/** The Commonwealth seal. Decorative when beside the product name, so it has empty alt text by default. */
export function MassSeal({ size = 40, alt = '', invert = false }: { size?: number; alt?: string; invert?: boolean }) {
  return <img src={seal} alt={alt} width={size} height={size} className={`mmf-seal ${invert ? 'mmf-seal-invert' : ''}`} style={{ width: size, height: size }} />;
}

/** Commonwealth seal, wordmark ("Future" in green) and agency, as in the header and on sign-in. */
export function BrandLockup({ product = 'MyMassFuture', agency = 'Department of Higher Education', size = 40, light = false }: { product?: string; agency?: string; size?: number; light?: boolean }) {
  const split = product.endsWith('Future') ? [product.slice(0, -6), 'Future'] : [product, ''];
  return (
    <span className={`mmf-lockup ${light ? 'light' : ''}`}>
      <MassSeal size={size} invert={light} />
      <span className="mmf-lockup-text"><strong>{split[0]}{split[1] && <span className="fut">{split[1]}</span>}</strong><span>{agency}</span></span>
    </span>
  );
}

/** The footer used on every page: seal, the usual Mass.gov policy links and a plain "sample program" note. */
export function SiteFooter({ t = english, supportEmail = 'support@mymassfuture.example' }: { t?: Translate; supportEmail?: string }) {
  return (
    <footer className="mmf-footer">
      <div className="mmf-footer-in">
        <div className="mmf-footer-top">
          <div className="mmf-footer-brand">
            <MassSeal size={48} alt={t('footer.sealAlt', 'Seal of the Commonwealth of Massachusetts')} />
            <div><strong>MyMassFuture</strong><span>{t('brand.agency', 'Department of Higher Education')}</span></div>
          </div>
          <ul className="mmf-footer-links">
            <li><a href="https://www.mass.gov/info-details/enterprise-digital-accessibility-policy" target="_blank" rel="noopener noreferrer">{t('footer.accessibility', 'Accessibility')}<span className="visually-hidden"> {t('common.newTab', '(opens in a new tab)')}</span></a></li>
            <li><a href="https://www.mass.gov/massgov-site-policies" target="_blank" rel="noopener noreferrer">{t('footer.policies', 'Site policies')}<span className="visually-hidden"> {t('common.newTab', '(opens in a new tab)')}</span></a></li>
            <li><a href="https://www.mass.gov/policy-advisory/massgov-privacy-policy" target="_blank" rel="noopener noreferrer">{t('footer.privacy', 'Privacy policy')}<span className="visually-hidden"> {t('common.newTab', '(opens in a new tab)')}</span></a></li>
          </ul>
        </div>
        <div className="mmf-footer-bottom">
          <p>{t('footer.copyright', '© {{year}} Commonwealth of Massachusetts. Department of Higher Education.', { year: new Date().getFullYear() })}</p>
          <p className="mmf-footer-note">{t('footer.line', 'MyMassFuture is a sample program for demonstration. All data is invented.')}</p>
          <p className="mmf-footer-help">{t('footer.help', 'Questions?')} <a href={`mailto:${supportEmail}`}>{supportEmail}</a></p>
        </div>
      </div>
    </footer>
  );
}
