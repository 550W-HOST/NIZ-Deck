import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react'
import type { ReactNode } from 'react'
import en from './en'
import type { TranslationKey } from './en'
import zh from './zh'

export type Locale = 'en' | 'zh'

export const LOCALE_OPTIONS: { value: Locale; label: string }[] = [
  { value: 'en', label: 'English' },
  { value: 'zh', label: '中文' },
]

const LOCALES: Record<Locale, TranslationKey> = { en, zh }
const STORAGE_KEY = 'niz-deck-locale'

function resolveInitialLocale(): Locale {
  if (typeof window === 'undefined') return 'en'
  const stored = window.localStorage.getItem(STORAGE_KEY)
  if (stored === 'en' || stored === 'zh') return stored
  const nav = window.navigator.language.toLowerCase()
  return nav.startsWith('zh') ? 'zh' : 'en'
}

export function interpolate(
  template: string,
  vars?: Record<string, string | number>,
): string {
  if (!vars) return template
  return template.replace(/\{(\w+)\}/g, (match, key: string) =>
    key in vars ? String(vars[key]) : match,
  )
}

interface I18nContextValue {
  locale: Locale
  setLocale(locale: Locale): void
  t: TranslationKey
}

const I18nContext = createContext<I18nContextValue | null>(null)

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(resolveInitialLocale)

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEY, locale)
    document.documentElement.lang = locale
  }, [locale])

  const setLocale = useCallback((next: Locale) => setLocaleState(next), [])

  const value = useMemo<I18nContextValue>(
    () => ({ locale, setLocale, t: LOCALES[locale] }),
    [locale, setLocale],
  )

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
}

export function useI18n(): I18nContextValue {
  const context = useContext(I18nContext)
  if (!context) return { locale: 'en', setLocale: () => undefined, t: en }
  return context
}

export function useTranslation(): { t: TranslationKey; locale: Locale; setLocale: (locale: Locale) => void } {
  const { t, locale, setLocale } = useI18n()
  return { t, locale, setLocale }
}
