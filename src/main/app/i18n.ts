// Main-process strings (dialogs, notifications): src/shared/locales/<lng>/main.json, en and zh-CN.
import enMain from '@shared/locales/en/main.json'
import zhMain from '@shared/locales/zh-CN/main.json'
import { DEFAULT_LANG } from '@shared/i18n/resolveLanguage'
import type { Lang } from '@shared/types'
import type { NotificationPort, TimerNotification } from '../timer'

export type MainResources = Record<Lang, unknown>
export const MAIN_RESOURCES: MainResources = { en: enMain, 'zh-CN': zhMain }

export interface MainI18n {
  readonly lang: Lang
  setLang(lang: Lang): void
  /** The text for a dotted key with `{{name}}` placeholders replaced; the key itself when missing. */
  t(key: string, params?: Record<string, string | number>): string
  has(key: string): boolean
}

function lookup(tree: unknown, key: string): string | null {
  let cur: unknown = tree
  for (const part of key.split('.')) {
    if (typeof cur !== 'object' || cur === null || !Object.hasOwn(cur, part)) return null
    cur = (cur as Record<string, unknown>)[part]
  }
  return typeof cur === 'string' ? cur : null
}

export function createMainI18n(
  lang: Lang = DEFAULT_LANG,
  resources: MainResources = MAIN_RESOURCES
): MainI18n {
  let current = lang
  const find = (key: string): string | null =>
    lookup(resources[current], key) ?? lookup(resources[DEFAULT_LANG], key)
  return {
    get lang() {
      return current
    },
    setLang(next) {
      current = next
    },
    has: (key) => find(key) !== null,
    t(key, params = {}) {
      const text = find(key)
      if (text === null) return key
      return text.replace(/\{\{\s*([^}\s]+)\s*\}\}/g, (m, name: string) =>
        Object.hasOwn(params, name) ? String(params[name]) : m
      )
    }
  }
}

export interface NotifierDeps {
  i18n: MainI18n
  /** Shows a native notification. */
  show(title: string, body: string): void
  /** Title of a node for the `{{node}}` placeholder; null when unknown. */
  nodeTitle(nodeId: string): string | null
  /** The player turned notifications off (quiet mode). */
  muted?: () => boolean
  /** Called first, so the language follows the latest setting. */
  refresh?: () => void
}

/** The T12 NotificationPort: keys in, localized native notifications out. */
export function createNotificationPort(d: NotifierDeps): NotificationPort {
  return {
    notify(n: TimerNotification): void {
      if (d.muted?.()) return
      d.refresh?.()
      const nodeId = typeof n.params['nodeId'] === 'string' ? n.params['nodeId'] : ''
      const sec = typeof n.params['sec'] === 'number' ? n.params['sec'] : 0
      const params = {
        ...n.params,
        node: d.nodeTitle(nodeId) ?? '',
        minutes: Math.max(1, Math.round(sec / 60))
      }
      // Under a minute: the "less than a minute" variant, as the in-app dialog says (never a rounded "1 min").
      const shortKey = `${n.bodyKey}Short`
      const bodyKey = sec < 60 && d.i18n.has(shortKey) ? shortKey : n.bodyKey
      d.show(d.i18n.t(n.titleKey, params), d.i18n.t(bodyKey, params))
    }
  }
}
