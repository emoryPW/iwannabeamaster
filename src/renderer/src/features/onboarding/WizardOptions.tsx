// Window D body: colour swatches with shapes, prior hours with the start-level line, why, pace buttons.
import { useTranslation } from 'react-i18next'
import { WHY_MAX } from '@shared/constants'
import type { Lang } from '@shared/types'
import { Button, Field } from '@renderer/ui'
import { PAPER_PALETTE } from '@renderer/visuals'
import { BranchMark } from '@renderer/skins/parts'
import { startLevel, startRankName } from './startLevel'

export const PACES = [15, 30, 60] as const

export interface OptionsProps {
  id: string
  mode: 'route' | 'dialog'
  lang: Lang
  color: string | null
  onColor: (hex: string | null) => void
  prior: string
  onPrior: (v: string) => void
  /** Parsed prior hours: a number, null when empty, 'invalid' outside 0 to 10,000. */
  priorValue: number | null | 'invalid'
  why: string
  onWhy: (v: string) => void
  pace: number
  onPace: (p: number) => void
}

export function WizardOptions(p: OptionsProps): React.JSX.Element {
  const { t } = useTranslation('onboarding')
  const { t: tc } = useTranslation('common')
  const start =
    typeof p.priorValue === 'number' && p.priorValue > 0 ? startLevel(p.priorValue) : null
  return (
    <div id={p.id} data-testid="onboarding-options" className="pq-onb-options flex flex-col gap-4">
      <div role="group" aria-label={t('onboarding.more.color')} className="flex flex-col gap-1">
        <span className="text-sm font-medium">{t('onboarding.more.color')}</span>
        <div className="pq-onb-swatches flex flex-wrap gap-2">
          {PAPER_PALETTE.goals.map((hex, i) => (
            <button
              key={hex}
              type="button"
              aria-pressed={p.color === hex}
              aria-label={t('onboarding.more.colorOption', { n: i + 1 })}
              className="pq-onb-swatch"
              onClick={() => p.onColor(p.color === hex ? null : hex)}
            >
              <BranchMark branch={{ index: i, title: '', color: hex }} size="chip" />
            </button>
          ))}
        </div>
      </div>
      <div className="flex flex-col gap-1">
        <Field
          label={t('onboarding.more.prior')}
          value={p.prior}
          onChange={p.onPrior}
          testId="onboarding-prior"
          hint={t('onboarding.more.priorHelp')}
          {...(p.priorValue === 'invalid' ? { error: t('onboarding.more.priorInvalid') } : {})}
        />
        {start ? (
          <p className="pq-onb-start text-sm text-ink-soft" data-testid="onboarding-start-level">
            {t('onboarding.more.priorStart', {
              level: tc('level.short', { level: start.level }),
              rank: startRankName(start, p.lang)
            })}
          </p>
        ) : null}
      </div>
      <Field
        label={t('onboarding.more.why')}
        value={p.why}
        onChange={p.onWhy}
        multiline
        maxLength={WHY_MAX}
        testId="onboarding-why"
        hint={t('onboarding.more.whyHint')}
      />
      {p.mode === 'route' ? (
        <div role="group" aria-label={t('onboarding.more.pace')} className="flex flex-col gap-1">
          <span className="text-sm font-medium">{t('onboarding.more.pace')}</span>
          <div className="flex flex-wrap gap-2">
            {PACES.map((n) => (
              <Button
                key={n}
                size="sm"
                variant={p.pace === n ? 'primary' : 'secondary'}
                aria-pressed={p.pace === n}
                data-testid={`onboarding-pace-${n}`}
                onClick={() => p.onPace(n)}
              >
                {t('onboarding.more.paceOption', { count: n })}
              </Button>
            ))}
          </div>
          <p className="text-sm text-ink-soft">{t('onboarding.more.paceHelp')}</p>
        </div>
      ) : null}
    </div>
  )
}
