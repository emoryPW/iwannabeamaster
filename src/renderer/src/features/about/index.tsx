// Placeholder page: replaced by the feature task that owns this route.
import { useTranslation } from 'react-i18next'

export default function AboutPage(): React.JSX.Element {
  const { t } = useTranslation('nav')
  return (
    <section data-testid="page-about">
      <h2 className="text-xl font-semibold">{t('nav.about')}</h2>
    </section>
  )
}
