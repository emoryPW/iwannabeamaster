// One achievement: medal, name, description, earned date or progress, sync state and marks.
import { useTranslation } from 'react-i18next'
import { Medal } from '@renderer/visuals'
import { ProgressBar } from '@renderer/ui'
import type { Lang } from '@shared/types'
import type { MedalEntry } from './model'

const HOUR = 3600

export function useLang(): Lang {
  const { i18n } = useTranslation()
  return i18n.language === 'zh-CN' ? 'zh-CN' : 'en'
}

function ProgressLine({
  entry,
  lang
}: {
  entry: MedalEntry
  lang: Lang
}): React.JSX.Element | null {
  const { t } = useTranslation('achievements')
  const nf = new Intl.NumberFormat(lang)
  const { value, threshold } = entry.progress
  if (entry.masked || threshold <= 0) return null
  let text: string | null = null
  if (entry.family === 'HOURS' || entry.family === 'TOTAL_HOURS') {
    text = t('achievements.progress.hours', {
      value: nf.format(Math.floor(value / HOUR)),
      target: nf.format(Math.round(threshold / HOUR))
    })
  } else if (entry.family === 'STREAK') {
    text = t('achievements.progress.streak', {
      value: nf.format(value),
      target: nf.format(threshold)
    })
  } else if (entry.family === 'DAYS') {
    text = t('achievements.progress.days', {
      value: nf.format(value),
      target: nf.format(threshold)
    })
  }
  return (
    <div className="mt-2">
      {text ? <p className="text-sm text-ink-soft">{text}</p> : null}
      <ProgressBar
        value={value}
        max={threshold}
        label={t('achievements.progress.label', { name: entry.name[lang] })}
        height={6}
      />
    </div>
  )
}

export function MedalCard({ entry }: { entry: MedalEntry }): React.JSX.Element {
  const { t } = useTranslation('achievements')
  const lang = useLang()
  const date = entry.unlockedAt === null ? '' : new Date(entry.unlockedAt).toLocaleDateString(lang)
  return (
    <li
      data-testid={`achievement-${entry.key}`}
      className={`flex gap-3 rounded-lg border border-line bg-paper-raised p-3 ${entry.earned ? '' : 'opacity-90'}`}
    >
      <Medal tier={entry.tier} glyph={entry.glyph} locked={!entry.earned} size={56} />
      <div className="min-w-0 flex-1">
        <h4 className="font-medium">{entry.name[lang]}</h4>
        <p className="text-sm text-ink-soft">{entry.description[lang]}</p>
        {entry.earned ? (
          <p className="mt-1 text-sm" data-testid="earned-date">
            {t('achievements.earnedOn', { date })}
          </p>
        ) : (
          <ProgressLine entry={entry} lang={lang} />
        )}
        <div className="mt-2 flex flex-wrap gap-2 text-xs">
          {entry.edited ? (
            <span data-testid="edited" className="rounded border border-line px-1.5 py-0.5">
              {t('achievements.edited')}
            </span>
          ) : null}
          {entry.inGameOnly ? (
            <span data-testid="in-game-only" className="rounded border border-line px-1.5 py-0.5">
              {t('achievements.inGameOnly')}
            </span>
          ) : null}
          {entry.sync ? (
            <span
              data-testid={`sync-${entry.sync}`}
              className="rounded border border-line px-1.5 py-0.5"
            >
              {t(`achievements.sync.${entry.sync}`)}
            </span>
          ) : null}
        </div>
        {entry.inGameOnly ? (
          <p className="mt-1 text-xs text-ink-soft">{t('achievements.inGameOnlyNote')}</p>
        ) : null}
      </div>
    </li>
  )
}
