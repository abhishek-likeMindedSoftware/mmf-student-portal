import { useEffect, useMemo, useState, type ReactNode } from 'react';
import type { Language } from '@shared';
import i18n from './i18n';
import { DisplayContext, type Display, type DisplayCtx } from './useDisplay';

/** Display preferences (plan 6): kept per device in the `mmf_display` cookie, applied as classes on <html>. */
const prefers = (q: string) => typeof matchMedia === 'function' && matchMedia(q).matches;
/** First visit: follow the device (dark mode, more contrast, reduced motion) until the person chooses. */
const DEFAULT: Display = { theme: 'system', textSize: 0, contrast: prefers('(prefers-contrast: more)'), underline: false, reduceMotion: prefers('(prefers-reduced-motion: reduce)') };
const COOKIE = 'mmf_display';
const FONT_SIZES = ['100%', '112.5%', '125%'];

const LANG_KEY = 'mmf_lang';
const readLang = (): Language => { try { const l = localStorage.getItem(LANG_KEY); return l === 'es' ? 'es' : 'en'; } catch { return 'en'; } };

const readCookie = (): Display => {
  try {
    const raw = document.cookie.split('; ').find(c => c.startsWith(`${COOKIE}=`))?.slice(COOKIE.length + 1);
    return raw ? { ...DEFAULT, ...JSON.parse(decodeURIComponent(raw)) } : DEFAULT;
  } catch { return DEFAULT; }
};


export function DisplayProvider({ children }: { children: ReactNode }) {
  const [display, setState] = useState<Display>(readCookie);
  const [language, setLang] = useState<Language>(readLang);
  const [deviceDark, setDeviceDark] = useState(() => prefers('(prefers-color-scheme: dark)'));
  useEffect(() => {
    if (typeof matchMedia !== 'function') return;
    const m = matchMedia('(prefers-color-scheme: dark)');
    const on = (e: MediaQueryListEvent) => setDeviceDark(e.matches);
    m.addEventListener('change', on);
    return () => m.removeEventListener('change', on);
  }, []);

  useEffect(() => {
    document.cookie = `${COOKIE}=${encodeURIComponent(JSON.stringify(display))}; path=/; max-age=31536000; samesite=lax`;
    const h = document.documentElement;
    h.style.fontSize = FONT_SIZES[display.textSize];
    const dark = display.theme === 'dark' || (display.theme === 'system' && deviceDark);
    h.dataset.theme = dark ? 'dark' : 'light';
    h.dataset.bsTheme = dark ? 'dark' : 'light';
    h.classList.toggle('hc', display.contrast);
    h.classList.toggle('underline-links', display.underline);
    h.classList.toggle('reduce-motion', display.reduceMotion);
  }, [display, deviceDark]);

  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr';
    void i18n.changeLanguage(language);
    try { localStorage.setItem(LANG_KEY, language); } catch { /* private mode */ }
  }, [language]);

  const value = useMemo<DisplayCtx>(() => ({ display, setDisplay: p => setState(d => ({ ...d, ...p })), language, setLanguage: setLang }), [display, language]);
  return <DisplayContext.Provider value={value}>{children}</DisplayContext.Provider>;
}
