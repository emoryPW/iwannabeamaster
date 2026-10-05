// Placeholder page: replaced by the feature task that owns this route.
import { useTranslation } from 'react-i18next'

export default function StatsPage(): React.JSX.Element {
  const { t } = useTranslation('nav')
  return (
    <section data-testid="page-stats">
      <h2 className="text-xl font-semibold">{t('nav.stats')}</h2>
    </section>
  )
}
