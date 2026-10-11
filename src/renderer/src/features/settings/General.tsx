import { useTranslation } from 'react-i18next'
import { SKIN_META, resolveSkin, themeSelectable, zoomFor } from '@shared/skins'
import type { DevicePrefs } from '@shared/types'
import { Select, Switch } from '@renderer/ui'
import { useCore, usePrefs } from '@renderer/data'
import { Panel } from '@renderer/skins/parts'
import { CharacterSection } from './newCharacter'
import { scaleOptions, showReadableHint } from './model'
import { SkinPicker, SKIN_NAME_KEY } from './Skins'

export function GeneralSection(): React.JSX.Element {
  const { t } = useTranslation('settings')
  const core = useCore()
  const [prefs, update] = usePrefs()
  const set = (patch: Partial<DevicePrefs>): void => void update(patch)
  const setScale = (value: string): void => {
    const factor = Number(value) / 100
    void update({ uiScale: factor })
    void core.transport.invoke('system:setZoom', { factor: zoomFor(prefs.skin, factor) })
  }
  const skin = resolveSkin(prefs.skin)
  const themeLocked = !themeSelectable(skin)
  const grainPixel = SKIN_META[skin].grain === 'pixel'
  const smallText = showReadableHint(skin, window.devicePixelRatio, prefs.uiScale)
  return (
    <Panel
      level={3}
      title={t('settings.general.heading')}
      testId="settings-general"
      win="settings-general"
    >
      <SkinPicker />
      <div className="pq-set-grid">
        <Select
          label={t('settings.general.language')}
          testId="settings-language"
          value={prefs.language}
          onChange={(v) => set({ language: v as DevicePrefs['language'] })}
          options={[
            { value: 'auto', label: t('settings.general.languageAuto') },
            { value: 'en', label: t('settings.general.languageEn') },
            { value: 'zh-CN', label: t('settings.general.languageZh') }
          ]}
        />
        <div className="pq-set-field">
          <Select
            label={t('settings.general.theme')}
            testId="settings-theme"
            disabled={themeLocked}
            {...(themeLocked ? { 'aria-describedby': 'settings-theme-hint' } : {})}
            value={prefs.theme}
            onChange={(v) => set({ theme: v as DevicePrefs['theme'] })}
            options={[
              { value: 'system', label: t('settings.general.themeSystem') },
              { value: 'light', label: t('settings.general.themeLight') },
              { value: 'dark', label: t('settings.general.themeDark') }
            ]}
          />
          {themeLocked ? (
            <p
              id="settings-theme-hint"
              data-testid="settings-theme-hint"
              className="pq-set-hint pq-read"
            >
              {t('settings.general.themeLocked', {
                skin: t(`settings.general.${SKIN_NAME_KEY[skin]}`)
              })}
            </p>
          ) : null}
        </div>
        <div className="pq-set-field">
          <Select
            label={t('settings.general.scale')}
            testId="settings-scale"
            value={String(Math.round(prefs.uiScale * 100))}
            onChange={setScale}
            options={scaleOptions(prefs.uiScale).map((p) => ({
              value: String(p),
              label: t('settings.general.scaleOption', { percent: p })
            }))}
          />
          <p data-testid="settings-scale-hint" className="pq-set-hint pq-read">
            {t(grainPixel ? 'settings.general.scaleHint' : 'settings.general.scaleHintSmooth')}{' '}
            {t('settings.general.scaleCompact')}
          </p>
          {smallText ? (
            <div data-testid="settings-scale-small" className="pq-set-small">
              <p className="pq-set-hint pq-read">{t('settings.general.scaleSmall')}</p>
              <Switch
                label={t('settings.general.readable')}
                testId="settings-readable-scale"
                checked={prefs.readableText}
                onChange={(v) => set({ readableText: v })}
              />
            </div>
          ) : null}
        </div>
        <Select
          label={t('settings.general.reduceMotion')}
          testId="settings-motion"
          value={prefs.reduceMotion}
          onChange={(v) => set({ reduceMotion: v as DevicePrefs['reduceMotion'] })}
          options={[
            { value: 'system', label: t('settings.general.motionSystem') },
            { value: 'on', label: t('settings.general.motionOn') },
            { value: 'off', label: t('settings.general.motionOff') }
          ]}
        />
        <Select
          label={t('settings.general.resultsMode')}
          testId="settings-results-mode"
          value={prefs.resultsMode}
          onChange={(v) => set({ resultsMode: v as DevicePrefs['resultsMode'] })}
          options={[
            { value: 'events', label: t('settings.general.resultsEvents') },
            { value: 'always', label: t('settings.general.resultsAlways') },
            { value: 'never', label: t('settings.general.resultsNever') }
          ]}
        />
      </div>
      <div className="pq-set-switches">
        <label className="pq-set-switch">
          <Switch
            label={t('settings.general.quiet')}
            testId="settings-quiet"
            checked={prefs.quiet}
            onChange={(v) => set({ quiet: v })}
          />
          <span aria-hidden="true">{t('settings.general.quiet')}</span>
        </label>
        <label className="pq-set-switch">
          <Switch
            label={t('settings.general.sound')}
            testId="settings-sound"
            checked={prefs.sound}
            onChange={(v) => set({ sound: v })}
          />
          <span aria-hidden="true">{t('settings.general.sound')}</span>
        </label>
        <label className="pq-set-switch">
          <Switch
            label={t('settings.general.readable')}
            testId="settings-readable"
            checked={prefs.readableText}
            onChange={(v) => set({ readableText: v })}
          />
          <span aria-hidden="true">{t('settings.general.readable')}</span>
        </label>
        <p className="pq-set-hint pq-read">{t('settings.general.readableHint')}</p>
        <label className="pq-set-switch">
          <Switch
            label={t('settings.general.flashy')}
            testId="settings-flashy"
            checked={prefs.flashyOutline}
            onChange={(v) => set({ flashyOutline: v })}
          />
          <span aria-hidden="true">{t('settings.general.flashy')}</span>
        </label>
        <p className="pq-set-hint pq-read">{t('settings.general.flashyHint')}</p>
      </div>
      <CharacterSection />
    </Panel>
  )
}
