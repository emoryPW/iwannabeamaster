// The planting animation: at most 2 s, skippable. Reduce Motion skips it entirely.
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@renderer/ui'
import { Bonsai } from '@renderer/visuals'

export const PLANTING_MS = 1800
const STEPS = 18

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
  useEffect(() => {
    if (reduced) {
      onDone()
      return undefined
    }
    const timer = setInterval(() => setStep((s) => s + 1), PLANTING_MS / STEPS)
    return () => clearInterval(timer)
  }, [reduced, onDone])
  useEffect(() => {
    if (step >= STEPS) onDone()
  }, [step, onDone])
  return (
    <div
      data-testid="onboarding-planting"
      className="flex flex-col items-center gap-4 py-10"
      role="status"
    >
      <Bonsai seed={seed} hours={Math.min(step, STEPS) * 25} size={160} />
      <p className="text-lg font-medium">{t('onboarding.planting')}</p>
      <Button variant="ghost" data-testid="onboarding-skip" onClick={onDone}>
        {t('onboarding.skip')}
      </Button>
    </div>
  )
}
