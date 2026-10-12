// Gallery: the HUD windows with the demo goldens (dev and capture only: scripts/shot-kit.mjs).
import { I18nextProvider } from 'react-i18next'
import { createI18n } from '@renderer/app/i18n'
import { levelProgress, practiceRings } from '@core/progress/levels'
import type { HeroView, HudView } from '@shared/questViews'
import { SkinProvider } from '../../SkinProvider'
import { HudRow } from './HudRow'
import { TodayWindow } from './TodayWindow'
import { MasterySlots } from './MasterySlots'

const H = 3600
const hero = (sec: number): HeroView =>
  ({
    masteryId: 'ai',
    title: 'AI',
    color: null,
    archived: false,
    rankName: { en: 'Practitioner', 'zh-CN': '实践者' },
    level: levelProgress(sec),
    outfit: { tier: 1, nextTier: 2, nextAtHours: 1000 }
  }) as unknown as HeroView
const other = (id: string, title: string, level: number, h: number, archived: boolean) => ({
  id,
  title,
  color: null,
  level,
  rolledSec: h * H,
  rankName: { en: archived ? 'Explorer' : 'Apprentice', 'zh-CN': archived ? '探索者' : '学徒' },
  nextRankName: archived ? null : { en: 'Practitioner', 'zh-CN': '实践者' },
  archived,
  toNextRankSec: archived ? null : 43.25 * H
})
const practice = levelProgress(Math.round(492.2833 * H))
const hud = (sec: number, others: HudView['others']): HudView => ({
  hero: hero(sec),
  practice: { level: practice, allSec: Math.round(492.2833 * H), rings: practiceRings(22) },
  others,
  today: { sec: 2700, targetSec: 1800, met: true, bonusSec: 900 },
  goals: { nextLevelSec: null, nextRankSec: null, nextItem: null },
  streak: { days: 7, best: 24 },
  tokens: null
})
const two = [other('gt', 'Guitar', 14, 206.75, false), other('jp', 'Japanese', 3, 12.5, true)]

export function HudGallery({ lang = 'en' }: { lang?: 'en' | 'zh-CN' }): React.JSX.Element {
  const row: React.CSSProperties = { display: 'flex', gap: 'calc(4 * var(--px))', marginBottom: 8 }
  return (
    <I18nextProvider i18n={createI18n(lang)}>
      <SkinProvider skin="pixel">
        <div style={{ background: 'var(--pq-navy)', padding: 8 }}>
          <div style={row}>
            <HudRow hud={hud(982920, two)} />
          </div>
          <div style={row}>
            <HudRow hud={hud(400 * H, two)} />
          </div>
          <div style={row}>
            <HudRow hud={hud(982920, [...two, other('c', 'Chess', 5, 30, false)])} />
          </div>
          <div style={row}>
            <HudRow hud={hud(982920, two)} tier="medium" compact />
            <MasterySlots others={two} tier="medium" />
          </div>
          <div style={row}>
            <TodayWindow today={hud(0, []).today} day="2026-10-05" />
            <TodayWindow
              today={{ sec: 600, targetSec: 1800, met: false, bonusSec: 0 }}
              day="2026-10-05"
            />
          </div>
        </div>
      </SkinProvider>
    </I18nextProvider>
  )
}
