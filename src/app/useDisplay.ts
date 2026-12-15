import { createContext, useContext } from 'react';
import type { Language } from '@shared';

/** Display preferences (plan 6): colour scheme, text size, contrast, link underline and reduced motion. `theme: 'system'` follows the device. */
export type Theme = 'light' | 'dark' | 'system';
export interface Display { theme: Theme; textSize: 0 | 1 | 2; contrast: boolean; underline: boolean; reduceMotion: boolean }
export interface DisplayCtx { display: Display; setDisplay: (p: Partial<Display>) => void; language: Language; setLanguage: (l: Language) => void }

export const DisplayContext = createContext<DisplayCtx>(null!);
export const useDisplay = () => useContext(DisplayContext);
