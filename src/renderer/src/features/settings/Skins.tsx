// Skin picker: the native select is the control of record; the cards are the showcase.
import { useTranslation } from 'react-i18next'
import { PICKER_SKINS, SKIN_PREVIEW, resolveSkin, zoomFor, type Skin } from '@shared/skins'
import { Select } from '@renderer/ui'
import { useCore, usePrefs } from '@renderer/data'
import { Icon, availableSkins } from '@renderer/skins'
import { showSkinHint } from './model'

type Listed = Exclude<Skin, 'classic'>
const LISTED = PICKER_SKINS.filter((s): s is Listed => s !== 'classic')
export const SKIN_NAME_KEY: Record<Skin, string> = {
  pixel: 'skinPixel',
  ukiyoe: 'skinUkiyoe',
  danqing: 'skinDanqing',
  tabletop: 'skinTabletop',
  summit: 'skinSummit',
  'card-album': 'skinCardAlbum',
  'guild-forge': 'skinGuildForge',
  classic: 'skinClassic'
}

export function SkinPicker(): React.JSX.Element {
  const { t } = useTranslation('settings')
  const core = useCore()
  const [prefs, update] = usePrefs()
  const built = availableSkins()
  const active = resolveSkin(prefs.skin, built)
  const name = (s: Skin): string => t(`settings.general.${SKIN_NAME_KEY[s]}`)
  const choose = (next: Skin): void => {
    if (next === active || !built.includes(next)) return
    void update({ skin: next })
    // The zoom depends on the skin: a pixel skin pins it to 1, a smooth one follows the scale.
    void core.transport.invoke('system:setZoom', { factor: zoomFor(next, prefs.uiScale, built) })
  }
  return (
    <div className="pq-set-skin">
      <Select
        label={t('settings.general.skin')}
        testId="settings-skin"
        value={active}
        onChange={(v) => choose(v as Skin)}
        options={built.map((s) => ({ value: s, label: name(s) }))}
      />
      {showSkinHint(LISTED, built) ? (
        <p className="pq-set-hint pq-read">{t('settings.general.skinHint')}</p>
      ) : null}
      <ul className="pq-set-cards" aria-label={t('settings.general.skinList')}>
        {LISTED.map((id) => {
          const state = id === active ? 'in-use' : built.includes(id) ? 'available' : 'soon'
          const [a, b, c] = SKIN_PREVIEW[id]
          const body = (
            <>
              <span
                className="pq-set-thumb"
                aria-hidden="true"
                style={{ '--sw-a': a, '--sw-b': b, '--sw-c': c } as React.CSSProperties}
              >
                {state === 'soon' ? <Icon name="ui.padlock" size={8} /> : null}
              </span>
              <span className="pq-set-card-name">{name(id)}</span>
              <span className="pq-set-card-state" data-tone={state}>
                {state === 'in-use'
                  ? t('settings.general.skinInUse')
                  : state === 'soon'
                    ? t('settings.general.skinSoon')
                    : ''}
              </span>
            </>
          )
          return (
            <li
              key={id}
              data-testid={`settings-skin-${id}`}
              data-state={state}
              aria-current={state === 'in-use' ? 'true' : undefined}
              aria-disabled={state === 'soon' ? 'true' : undefined}
            >
              {state === 'available' ? (
                <button type="button" aria-pressed="false" onClick={() => choose(id)}>
                  {body}
                </button>
              ) : (
                <div className="pq-set-card-body">{body}</div>
              )}
            </li>
          )
        })}
      </ul>
    </div>
  )
}
