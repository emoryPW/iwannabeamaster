// Test support for the tabletop wall and item tests: the S4 parts inside a skin context over the fallback parts
// (the other tabletop parts are built by sibling tasks, so the provider is assembled here, not loaded lazily).
import { I18nextProvider } from 'react-i18next'
import { createI18n } from '@renderer/app/i18n'
import { baseParts } from '../../_fallback'
import { SkinContext } from '../../context'
import { part as item } from '../parts/AchievementItem'
import { part as wall } from '../parts/AchievementWall'
import { part as material } from '../parts/MaterialBadge'
import type { SkinContextValue } from '../../types'

const value: SkinContextValue = {
  id: 'tabletop',
  def: { id: 'tabletop', paletteVars: [], parts: {} },
  parts: {
    ...baseParts,
    AchievementItem: item.component,
    AchievementWall: wall.component,
    MaterialBadge: material.component
  },
  version: 1,
  cosmetics: null
}

export const wrapTabletop = (
  node: React.ReactNode,
  lang: 'en' | 'zh-CN' = 'en'
): React.JSX.Element => (
  <I18nextProvider i18n={createI18n(lang)}>
    <SkinContext.Provider value={value}>{node}</SkinContext.Provider>
  </I18nextProvider>
)
