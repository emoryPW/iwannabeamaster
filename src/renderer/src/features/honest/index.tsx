// Placeholder page: replaced by the feature task that owns this route.
import { useTranslation } from 'react-i18next'

export default function HonestPage(): React.JSX.Element {
  const { t } = useTranslation('nav')
  return (
    <section data-testid="page-honest">
      <h2 className="text-xl font-semibold">{t('nav.honest')}</h2>
    </section>
  )
}
