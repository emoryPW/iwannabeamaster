import { useTranslation } from 'react-i18next'
import { zoomFor } from '@shared/skins'
import type { DevicePrefs } from '@shared/types'
import { Select, Switch } from '@renderer/ui'
import { useCore, usePrefs } from '@renderer/data'
import { CharacterSection } from './newCharacter'
import { scaleOptions } from './model'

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
  return (
    <section
      aria-labelledby="settings-general-h"
      data-testid="settings-general"
      className="space-y-4"
    >
      <h3 id="settings-general-h" className="text-lg font-semibold">
        {t('settings.general.heading')}
      </h3>
      <div className="grid gap-4 md:grid-cols-2">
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
        <Select
          label={t('settings.general.theme')}
          testId="settings-theme"
          value={prefs.theme}
          onChange={(v) => set({ theme: v as DevicePrefs['theme'] })}
          options={[
            { value: 'system', label: t('settings.general.themeSystem') },
            { value: 'light', label: t('settings.general.themeLight') },
            { value: 'dark', label: t('settings.general.themeDark') }
          ]}
        />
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
      <div className="flex flex-wrap gap-6">
        <label className="flex items-center gap-3 text-sm">
          <Switch
            label={t('settings.general.quiet')}
            testId="settings-quiet"
            checked={prefs.quiet}
            onChange={(v) => set({ quiet: v })}
          />
          <span aria-hidden="true">{t('settings.general.quiet')}</span>
        </label>
        <label className="flex items-center gap-3 text-sm">
          <Switch
            label={t('settings.general.sound')}
            testId="settings-sound"
            checked={prefs.sound}
            onChange={(v) => set({ sound: v })}
          />
          <span aria-hidden="true">{t('settings.general.sound')}</span>
        </label>
      </div>
      <CharacterSection />
    </section>
  )
}
