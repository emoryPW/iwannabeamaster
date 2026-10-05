// Render helpers for tests: i18n, toasts and the live announcer around a component.
import { render, type RenderResult } from '@testing-library/react'
import { I18nextProvider } from 'react-i18next'
import type { Lang } from '@shared/types'
import { LiveAnnouncer } from '@renderer/ui/LiveAnnouncer'
import { ToastProvider } from '@renderer/ui/Toast'
import { createI18n } from './i18n'

export function renderWithApp(ui: React.ReactElement, lang: Lang = 'en'): RenderResult {
  return render(
    <I18nextProvider i18n={createI18n(lang)}>
      <ToastProvider>
        <LiveAnnouncer>{ui}</LiveAnnouncer>
      </ToastProvider>
    </I18nextProvider>
  )
}
