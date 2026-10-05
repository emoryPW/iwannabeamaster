// Placeholder page: replaced by the feature task that owns this route.
import { useTranslation } from 'react-i18next'

export default function BenchmarksPage(): React.JSX.Element {
  const { t } = useTranslation('nav')
  return (
    <section data-testid="page-benchmarks">
      <h2 className="text-xl font-semibold">{t('nav.benchmarks')}</h2>
    </section>
  )
}
