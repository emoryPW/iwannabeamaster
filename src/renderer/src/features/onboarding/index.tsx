// Onboarding route (PLAN 8.1): the first-run wizard; on completion Home shows "Start your first 15 minutes".
import { useCallback } from 'react'
import { useTranslation } from 'react-i18next'
import { buildHash, navigate } from '@renderer/app/router'
import { Wizard, type Created } from './Wizard'

export default function OnboardingPage(): React.JSX.Element {
  const { t } = useTranslation('onboarding')
  const onCreated = useCallback(
    ({ leafId }: Created) => navigate(buildHash('home', { first: leafId }), { replace: true }),
    []
  )
  return (
    <section data-testid="page-onboarding" className="mx-auto flex max-w-2xl flex-col gap-5">
      <h2 className="text-xl font-semibold">{t('onboarding.title')}</h2>
      <Wizard mode="route" onCreated={onCreated} />
    </section>
  )
}
