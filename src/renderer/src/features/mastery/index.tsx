// Placeholder page: replaced by the feature task that owns this route.
import { useTranslation } from 'react-i18next'

export default function MasteryPage(): React.JSX.Element {
  const { t } = useTranslation('nav')
  return (
    <section data-testid="page-mastery">
      <h2 className="text-xl font-semibold">{t('nav.mastery')}</h2>
    </section>
  )
}
