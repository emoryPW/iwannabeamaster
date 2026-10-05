// Placeholder page: replaced by the feature task that owns this route.
import { useTranslation } from 'react-i18next'

export default function PlanPage(): React.JSX.Element {
  const { t } = useTranslation('nav')
  return (
    <section data-testid="page-plan">
      <h2 className="text-xl font-semibold">{t('nav.plan')}</h2>
    </section>
  )
}
