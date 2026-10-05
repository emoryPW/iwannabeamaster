import { useTranslation } from 'react-i18next'
import { formatHours } from '@shared/i18n'
import type { DurationUnits } from '@shared/i18n'
import type { Lang, Template } from '@shared/types'
import { previewOf } from './templates'

export function TreePreview({
  template,
  rootTitle,
  lang,
  units
}: {
  template: Template
  rootTitle: string
  lang: Lang
  units: DurationUnits
}): React.JSX.Element {
  const { t } = useTranslation('onboarding')
  const preview = previewOf(template, lang, rootTitle || template.title[lang])
  const hours = (min: number): string => formatHours(lang, min, units, 0)
  return (
    <div
      data-testid="onboarding-preview"
      className="rounded-xl border border-line bg-paper-raised p-3"
    >
      <h4 className="mb-2 text-sm font-semibold">{t('onboarding.preview.heading')}</h4>
      <ul className="flex flex-col gap-1 text-sm">
        <li data-testid="preview-root" className="flex justify-between gap-3 font-medium">
          <span>{preview.rootTitle}</span>
          <span className="tabular-nums">{hours(preview.rootTargetMin)}</span>
        </li>
        {preview.rows.length === 0 ? (
          <li className="pl-4 text-ink-soft">{t('onboarding.preview.blank')}</li>
        ) : (
          preview.rows.map((row) => (
            <li
              key={row.key}
              data-testid={`preview-${row.key}`}
              className="flex justify-between gap-3 pl-4"
            >
              <span>
                {row.title}
                {row.subgoals > 0 ? (
                  <span className="text-ink-soft">
                    {' '}
                    · {t('onboarding.preview.subgoals', { count: row.subgoals })}
                  </span>
                ) : null}
              </span>
              <span className="tabular-nums text-ink-soft">{hours(row.targetMin)}</span>
            </li>
          ))
        )}
      </ul>
    </div>
  )
}
