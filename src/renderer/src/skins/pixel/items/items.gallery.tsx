// Gallery: 12 slots (5 earned, 1 next, 6 locked) and the three sizes (dev and capture only).
import { I18nextProvider } from 'react-i18next'
import { createI18n } from '@renderer/app/i18n'
import { AchievementItem } from '../../parts'
import { SkinProvider } from '../../SkinProvider'
import type { AchievementItemView } from '@shared/questViews'

const H = 3600
function item(n: number, over: Partial<AchievementItemView>): AchievementItemView {
  return {
    key: `G_${n}`,
    name: ['Rain or Shine', 'Three Hundred Strong', 'Every Hour Accounted For', 'First Step'][
      n % 4
    ],
    description: 'Practice for 300 credited hours on a single mastery.',
    family: 'HOURS',
    n: n + 1,
    tier: ((n % 4) + 1) as 1 | 2 | 3 | 4,
    glyph: (['clock', 'hourglass', 'flame', 'star', 'sun', 'tree'] as const)[n % 6],
    state: 'locked',
    progress: { value: 234 * H, threshold: (n + 1) * 100 * H, ratio: 0.78 },
    earnedOn: null,
    isNew: false,
    sync: null,
    inGameOnly: false,
    edited: false,
    ...over
  }
}

export const GALLERY_ITEMS: AchievementItemView[] = Array.from({ length: 12 }, (_, n) =>
  n < 5
    ? item(n, { state: 'earned', earnedOn: '10/5/2026', sync: 'sent' })
    : n === 5
      ? item(n, {
          state: 'next',
          tier: 2,
          progress: { value: 234 * H, threshold: 300 * H, ratio: 0.78 }
        })
      : item(n, { state: n === 11 ? 'hidden' : 'locked', inGameOnly: n === 8 })
)

const px = (n: number): string => `calc(${n} * var(--px))`

export function ItemsGallery({ lang = 'en' }: { lang?: 'en' | 'zh-CN' }): React.JSX.Element {
  return (
    <I18nextProvider i18n={createI18n(lang)}>
      <SkinProvider skin="pixel">
        <ItemsSheet />
      </SkinProvider>
    </I18nextProvider>
  )
}

function ItemsSheet(): React.JSX.Element {
  return (
    <div style={{ padding: 16, background: 'var(--paper, #14213d)', color: 'var(--ink, #fff)' }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: px(4), width: px(380) }}>
        {GALLERY_ITEMS.map((i) => (
          <AchievementItem key={i.key} item={i} size="slot" />
        ))}
      </div>
      <div style={{ display: 'flex', gap: px(8), marginTop: px(8) }}>
        <div style={{ width: px(120) }}>
          <AchievementItem item={GALLERY_ITEMS[2]} size="detail" />
        </div>
        <div style={{ width: px(120) }}>
          <AchievementItem item={GALLERY_ITEMS[5]} size="detail" />
        </div>
        {GALLERY_ITEMS.filter((_, n) => n % 3 === 0 || n === 11).map((i) => (
          <AchievementItem key={i.key} item={i} size="mini" />
        ))}
      </div>
    </div>
  )
}
