import i18next, { type i18n as I18n } from 'i18next'
import { initReactI18next } from 'react-i18next'
import type { Lang } from '@shared/types'
import { loadResources, type Resources } from './i18n-glob'

/** A synchronous i18next instance for `lng` with every namespace file loaded. Resources are injectable for tests. */
export function createI18n(lng: Lang, resources: Resources = loadResources()): I18n {
  const ns = [...new Set(Object.values(resources).flatMap((byNs) => Object.keys(byNs)))]
  const instance = i18next.createInstance()
  void instance.use(initReactI18next).init({
    lng,
    fallbackLng: 'en',
    supportedLngs: ['en', 'zh-CN'],
    ns,
    defaultNS: 'common',
    resources,
    interpolation: { escapeValue: false },
    initAsync: false,
    returnNull: false
  })
  return instance
}
