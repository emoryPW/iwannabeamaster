// Badge copy shared by the cards and the table; keys live in the `materials` namespace.
import type { BadgeView } from '@shared/questViews'

export type TFn = (key: string, opts?: Record<string, unknown>) => string

export function remainingText(t: TFn, b: BadgeView): string {
  if (b.nextMaterial === null) return b.over ? t('over', { count: b.count }) : t('top')
  return t('remaining', { remaining: b.remaining, material: t(`material.${b.nextMaterial}`) })
}
