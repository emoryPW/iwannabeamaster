import { useTranslation } from 'react-i18next'
import { formatDate, formatTime } from '@shared/i18n/format'
import type { Lang } from '@shared/types'
import { isRelease } from '@shared/buildInfo'
import { Button } from '@renderer/ui'
import { useCore, useDispatch, useSteamStatus } from '@renderer/data'

export function SteamSection(): React.JSX.Element {
  const { t, i18n } = useTranslation('settings')
  const lang: Lang = i18n.language === 'zh-CN' ? 'zh-CN' : 'en'
  const steam = useSteamStatus()
  const { ctx } = useCore()
  const dispatch = useDispatch()
  const down = !steam.available || steam.kind === 'offline'
  const stamp = (at: number): string =>
    `${formatDate(lang, at, ctx.tzOffsetMin(at))} ${formatTime(lang, at, ctx.tzOffsetMin(at))}`
  const rows: [string, string, string][] = [
    ['kind', t('settings.steam.kind'), t(`settings.steam.kind${cap(steam.kind)}`)],
    [
      'status',
      t('settings.steam.status'),
      t(down ? 'settings.steam.statusDown' : 'settings.steam.statusOk')
    ],
    ['app-id', t('settings.steam.appId'), String(steam.appId)],
    ['pending', t('settings.steam.pending'), String(steam.pendingUnlocks)],
    [
      'last-sync',
      t('settings.steam.lastSync'),
      steam.lastSyncAt === null ? t('settings.steam.never') : stamp(steam.lastSyncAt)
    ]
  ]
  if (steam.reason) rows.push(['reason', t('settings.steam.reason'), steam.reason])
  return (
    <section aria-labelledby="settings-steam-h" data-testid="settings-steam" className="space-y-4">
      <h3 id="settings-steam-h" className="text-lg font-semibold">
        {t('settings.steam.heading')}
      </h3>
      <dl className="grid grid-cols-[max-content_1fr] gap-x-6 gap-y-1 text-sm">
        {rows.map(([id, label, value]) => (
          <div key={id} className="contents">
            <dt className="text-ink-soft">{label}</dt>
            <dd data-testid={`steam-${id}`}>{value}</dd>
          </div>
        ))}
      </dl>
      <Button
        data-testid="steam-retry"
        onClick={() => void dispatch({ t: 'steam.retry' }, { noUndo: true })}
      >
        {t('settings.steam.retry')}
      </Button>
      {isRelease() ? null : (
        <div data-testid="steam-dev" className="rounded-lg border border-line p-3 text-sm">
          <p className="font-medium">{t('settings.steam.dev')}</p>
          <p className="text-ink-soft">
            {t('settings.steam.devLanguage', {
              lang: steam.language ?? t('settings.steam.devNone')
            })}
          </p>
        </div>
      )}
    </section>
  )
}

function cap(kind: string): string {
  return kind.charAt(0).toUpperCase() + kind.slice(1)
}
