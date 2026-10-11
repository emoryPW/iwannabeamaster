// Table alternative of the badge cards (rule 6).
import { useTranslation } from 'react-i18next'
import type { BadgesView } from '@shared/questViews'
import { remainingText, type TFn } from './badgeText'

export function BadgesTable({ view, tt }: { view: BadgesView; tt: TFn }): React.JSX.Element {
  const { t } = useTranslation('materials')
  return (
    <div className="pq-bdg-table">
      <table id="badges-table" data-testid="badges-table" aria-label={t('table.label')}>
        <thead>
          <tr>
            <th scope="col">{t('table.badge')}</th>
            <th scope="col">{t('table.count')}</th>
            <th scope="col">{t('table.material')}</th>
            <th scope="col">{t('table.next')}</th>
            <th scope="col">{t('table.remaining')}</th>
          </tr>
        </thead>
        <tbody>
          {view.badges.map((b) => (
            <tr key={b.id}>
              <th scope="row">{t(`badge.${b.id}.name`)}</th>
              <td>{b.count}</td>
              <td>{b.material ? t(`material.${b.material}`) : t('none')}</td>
              <td>{b.nextMaterial ? t(`material.${b.nextMaterial}`) : '-'}</td>
              <td>{b.nextMaterial ? b.remaining : remainingText(tt, b)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
