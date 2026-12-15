import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import ar from '../i18n/ar.json';
import en from '../i18n/en.json';
import es from '../i18n/es.json';
import ru from '../i18n/ru.json';
import zh from '../i18n/zh.json';

/**
 * Keys live in src/i18n/*.json. English is generated from the source by `npm run i18n:extract`, because each call site
 * carries its English default: t('offers.title', 'My Offers'). Spanish ships first (plan P11); the rest fall back to English.
 */
void i18n.use(initReactI18next).init({
  resources: { en: { translation: en }, es: { translation: es }, zh: { translation: zh }, ar: { translation: ar }, ru: { translation: ru } },
  lng: 'en', fallbackLng: 'en', keySeparator: false, nsSeparator: false, interpolation: { escapeValue: false },
});

export default i18n;
