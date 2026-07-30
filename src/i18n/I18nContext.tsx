import { createContext, useContext, useMemo, useEffect, type ReactNode } from 'react';
import type { Locale } from '../types';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { STORAGE_KEYS } from '../lib/storage';
import { es } from './locales/es';
import { en } from './locales/en';
import type { TranslationDict } from './locales/es';

const DICTS: Record<Locale, TranslationDict> = { es, en };

type Vars = Record<string, string | number>;
export type T = (key: string, vars?: Vars) => string;

function resolve(dict: unknown, path: string): unknown {
  return path.split('.').reduce<unknown>((acc, seg) =>
    (acc && typeof acc === 'object') ? (acc as Record<string, unknown>)[seg] : undefined, dict);
}

function interpolate(str: string, vars?: Vars): string {
  if (!vars) return str;
  return str.replace(/\{\{(\w+)\}\}/g, (_, k) => String(vars[k] ?? `{{${k}}}`));
}

// Construye la función t() para un locale dado. Se usa tanto en el Provider
// como en cualquier lugar que necesite un t "congelado" (ej. pasarlo a una
// función pura como parámetro).
export function makeT(locale: Locale): T {
  return function t(key, vars) {
    const primary = resolve(DICTS[locale], key);
    const value = typeof primary === 'string' ? primary : resolve(DICTS.es, key);
    if (typeof value !== 'string') {
      console.warn(`[i18n] clave faltante: ${key}`);
      return key;
    }
    return interpolate(value, vars);
  };
}

interface I18nContextValue {
  locale: Locale;
  setLocale: (l: Locale) => void;
  t: T;
}

const Ctx = createContext<I18nContextValue | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocale] = useLocalStorage<Locale>(STORAGE_KEYS.locale, 'es');
  const t = useMemo(() => makeT(locale), [locale]);

  useEffect(() => {
    document.documentElement.lang = locale;
    document.title = t('common.appTitle');
  }, [locale, t]);

  const value = useMemo<I18nContextValue>(() => ({ locale, setLocale, t }), [locale, setLocale, t]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useT(): T {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useT debe usarse dentro de <I18nProvider>');
  return ctx.t;
}

export function useLocale(): { locale: Locale; setLocale: (l: Locale) => void } {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useLocale debe usarse dentro de <I18nProvider>');
  return { locale: ctx.locale, setLocale: ctx.setLocale };
}

// Devuelve el objeto `common` completo del locale activo (no solo strings vía
// t()). Útil para arrays de datos como `common.months` / `common.days` que se
// consumen por índice en vez de por key de traducción.
export function useCommon(): TranslationDict['common'] {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useCommon debe usarse dentro de <I18nProvider>');
  return DICTS[ctx.locale].common;
}
