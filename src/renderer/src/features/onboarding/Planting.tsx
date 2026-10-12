// The camp setup phase: 18 steps in at most 2 s, drawn by CelebrationArt `planted`; skippable.
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@renderer/ui'
import { CelebrationArt, Panel } from '@renderer/skins/parts'

export const PLANTING_MS = 1800
export const STEPS = 18

/** Stable camp seed of a typed name (the stars and hills differ per name). */
export function seedOf(name: string): number {
  let h = 7
  for (const ch of name) h = (h * 31 + ch.codePointAt(0)!) % 100_003
  return h
}

export function Planting({
  seed,
  reduced,
  onDone
}: {
  seed: string
  reduced: boolean
  onDone: () => void
}): React.JSX.Element {
  const { t } = useTranslation('onboarding')
  const [step, setStep] = useState(0)
  const skip = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (reduced) {
      onDone()
      return undefined
    }
    skip.current?.querySelector<HTMLElement>('[data-testid="onboarding-skip"]')?.focus()
    const timer = setInterval(() => setStep((s) => s + 1), PLANTING_MS / STEPS)
    return () => clearInterval(timer)
  }, [reduced, onDone])
  useEffect(() => {
    if (step >= STEPS) onDone()
  }, [step, onDone])
  const shown = Math.min(step, STEPS)
  return (
    <Panel
      level={2}
      title={t('onboarding.title')}
      testId="onboarding-planting-window"
      win="onboarding"
      className="pq-onb-plant-win"
    >
      <div
        ref={skip}
        data-testid="onboarding-planting"
        className="pq-onb-planting flex flex-col items-center gap-4"
        role="status"
      >
        <div data-testid="onboarding-scene" className="pq-onb-scene">
          <CelebrationArt
            kind="planted"
            tier={1}
            label={t('onboarding.scene.label')}
            progress={shown / STEPS}
            seed={seedOf(seed)}
            reduceMotion={reduced}
            quiet={false}
          />
        </div>
        <p className="pq-head text-lg font-medium">{t('onboarding.planting')}</p>
        <div aria-hidden="true" className="pq-onb-strip" data-step={shown}>
          {Array.from({ length: 10 }, (_, i) => (
            <span key={i} data-on={shown * 10 >= (i + 1) * STEPS ? '' : undefined} />
          ))}
        </div>
        <Button variant="ghost" data-testid="onboarding-skip" onClick={onDone}>
          {t('onboarding.skip')}
        </Button>
      </div>
    </Panel>
  )
}
