// Onboarding route (PLAN 8.1): the first-run wizard; on completion Home shows "Start your first 15 minutes".
import { useCallback } from 'react'
import { buildHash, navigate } from '@renderer/app/router'
import { Wizard, type Created } from './Wizard'

export default function OnboardingPage(): React.JSX.Element {
  const onCreated = useCallback(
    ({ leafId }: Created) => navigate(buildHash('home', { first: leafId }), { replace: true }),
    []
  )
  return (
    <section data-testid="page-onboarding" data-slot="onboarding-page" className="pq-onb-page">
      <Wizard mode="route" onCreated={onCreated} />
    </section>
  )
}
