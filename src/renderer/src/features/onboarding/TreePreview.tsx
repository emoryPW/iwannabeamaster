// Window B parts: the template buttons and the tree preview; window A's hero preview.
import { useTranslation } from 'react-i18next'
import { levelProgress } from '@core/progress/levels'
import { formatHours } from '@shared/i18n'
import type { DurationUnits } from '@shared/i18n'
import { outfitTier } from '@shared/regions'
import type { HeroView } from '@shared/questViews'
import { TEMPLATES } from '@shared/templates'
import type { Lang, Template } from '@shared/types'
import type { IconName } from '@shared/iconNames'
import { BranchMark, Icon, MasteryPortrait } from '@renderer/skins/parts'
import { previewOf } from './templates'
import { startLevel, startRankName } from './startLevel'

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
    <div data-testid="onboarding-preview" className="pq-onb-pit">
      <h4 className="mb-2 text-sm font-semibold">{t('onboarding.preview.heading')}</h4>
      <ul className="flex flex-col gap-1 text-sm">
        <li data-testid="preview-root" className="flex justify-between gap-3 font-medium">
          <span className="pq-onb-ell">{preview.rootTitle}</span>
          <span className="pq-figs tabular-nums">{hours(preview.rootTargetMin)}</span>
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
              <span className="pq-onb-ell">
                {row.title}
                {row.subgoals > 0 ? (
                  <span className="text-ink-soft">
                    {' '}
                    · {t('onboarding.preview.subgoals', { count: row.subgoals })}
                  </span>
                ) : null}
              </span>
              <span className="pq-figs tabular-nums text-ink-soft">{hours(row.targetMin)}</span>
            </li>
          ))
        )}
      </ul>
    </div>
  )
}

/** The six template buttons: class icon, name, branch count; `aria-pressed` carries the selection. */
export function TemplateGrid({
  labelledBy,
  templateId,
  lang,
  onPick
}: {
  labelledBy: string
  templateId: string
  lang: Lang
  onPick: (id: string) => void
}): React.JSX.Element {
  const { t } = useTranslation('onboarding')
  return (
    <div
      role="group"
      aria-labelledby={labelledBy}
      className="pq-onb-templates grid grid-cols-2 gap-2 md:grid-cols-3"
    >
      {TEMPLATES.map((tpl) => {
        const branches = tpl.nodes.filter((n) => n.parentKey === null).length
        return (
          <button
            key={tpl.id}
            type="button"
            data-testid={`onboarding-template-${tpl.id}`}
            aria-pressed={tpl.id === templateId}
            aria-label={t('onboarding.templates.pick', {
              name: tpl.id === 'blank' ? t('onboarding.templates.blank') : tpl.title[lang]
            })}
            onClick={() => onPick(tpl.id)}
            className="pq-onb-tpl flex items-center gap-2 p-2 text-left"
          >
            <span aria-hidden="true" className="pq-onb-tpl-icon">
              <Icon name={`class.${tpl.id}` as IconName} size={20} />
            </span>
            <span className="flex min-w-0 flex-col">
              <span className="pq-onb-ell font-medium">
                {tpl.id === 'blank' ? t('onboarding.templates.blank') : tpl.title[lang]}
              </span>
              <span className="pq-onb-ell text-sm text-ink-soft">
                {tpl.id === 'blank'
                  ? t('onboarding.templates.blankHint')
                  : t('onboarding.templates.branches', { count: branches })}
              </span>
            </span>
          </button>
        )
      })}
    </div>
  )
}

/** What the player is creating: portrait, typed name, Lv and rank of the prior experience (decorative). */
export function HeroPreview({
  name,
  placeholder,
  color,
  priorHours,
  lang
}: {
  name: string
  placeholder: string
  color: string | null
  priorHours: number
  lang: Lang
}): React.JSX.Element {
  const { t: tc } = useTranslation('common')
  const start = startLevel(priorHours)
  const sec = priorHours * 3600
  const rankName = startRankName(start, lang)
  const hero: HeroView = {
    masteryId: 'onboarding-preview',
    title: name || placeholder,
    color,
    archived: false,
    rankIndex: start.rank,
    rankName: start.rankName,
    nextRankName: null,
    rankFraction: 0,
    rankIntoSec: 0,
    rankSpanSec: 0,
    remainingToRankSec: 0,
    level: levelProgress(sec),
    outfit: { tier: outfitTier(start.rank), nextTier: null, nextAtHours: null },
    position: start.rank,
    rolledSec: sec,
    creditedSec: 0,
    masteryPct: 0
  }
  return (
    <div data-testid="onboarding-hero-preview" aria-hidden="true" className="pq-onb-hero">
      <div className="pq-onb-hero-portrait">
        <MasteryPortrait hero={hero} size="hud" preview />
      </div>
      <div className="pq-onb-hero-lines">
        <div className="pq-onb-hero-name">
          {color ? <BranchMark branch={{ index: 0, title: '', color }} size="chip" /> : null}
          <span className={`pq-onb-ell${name ? '' : ' pq-onb-hero-ghost'}`}>
            {name || placeholder}
          </span>
        </div>
        <div className="pq-onb-hero-facts">
          <span className="pq-figs" data-testid="onboarding-hero-level">
            {tc('level.short', { level: start.level })}
          </span>
          <span data-testid="onboarding-hero-rank">{rankName}</span>
        </div>
      </div>
    </div>
  )
}
