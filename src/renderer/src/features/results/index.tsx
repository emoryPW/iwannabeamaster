// Placeholder page: replaced by the feature task that owns this route.
import { useTranslation } from 'react-i18next'

export default function ResultsPage(): React.JSX.Element {
  const { t } = useTranslation('nav')
  return (
    <section data-testid="page-results">
      <h2 className="text-xl font-semibold">{t('nav.results')}</h2>
    </section>
  )
}
