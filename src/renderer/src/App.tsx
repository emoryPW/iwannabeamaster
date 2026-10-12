import { useEffect, useMemo, useState } from 'react'
import { I18nextProvider } from 'react-i18next'
import { createI18n } from './app/i18n'
import { applyAppearance, appearanceFromHash, type Appearance } from './app/appearance'
import { defaultRouter } from './app/routes'
import type { Router } from './app/router'
import { Shell } from './app/Shell'
import { useTranslation } from 'react-i18next'
import { ErrorBoundary, StaticWindow } from './ui/ErrorBoundary'
import { LiveAnnouncer } from './ui/LiveAnnouncer'
import { SkinProvider } from '@renderer/skins'
import { DEFAULT_SKIN } from '@shared/skins'
import type { CosmeticsSelection } from '@shared/cosmetics'
import { ToastProvider } from './ui/Toast'

export interface AppProps {
  router?: Router
  /** Overrides the hash-derived appearance (the Settings store passes the player's choices). */
  appearance?: Partial<Appearance>
  /** The effective (credit-resolved) character look; absent keeps the legacy look. */
  cosmetics?: CosmeticsSelection | null
}

/** App-level fallback (outside the skin provider): a sr-only title in a main plus the static window. */
export function AppFallback({ reset }: { reset: () => void }): React.JSX.Element {
  const { t } = useTranslation('common')
  return (
    <main className="pq-static-screen" data-testid="app-error">
      <h1 className="sr-only">{t('app.title')}</h1>
      <div role="alert" data-testid="error-boundary" data-ui="error-window">
        <StaticWindow title={t('error.boundaryTitle')}>
          <p>{t('error.boundaryBody')}</p>
          <button
            type="button"
            id="error-retry"
            data-ui="button"
            data-variant="primary"
            data-size="md"
            data-autofocus
            autoFocus
            onClick={reset}
          >
            {t('action.retry')}
          </button>
        </StaticWindow>
      </div>
    </main>
  )
}

export function App({
  router = defaultRouter,
  appearance,
  cosmetics = null
}: AppProps): React.JSX.Element {
  const [routeRendered, setRouteRendered] = useState(false)
  const resolved = useMemo<Appearance>(
    () => ({ ...appearanceFromHash(window.location.hash, navigator.language), ...appearance }),
    [appearance]
  )
  const i18n = useMemo(() => createI18n(resolved.lang), [resolved.lang])

  useEffect(() => applyAppearance(document.documentElement, resolved), [resolved])

  // data-ready: the first route has rendered and fonts are loaded (jsdom has no document.fonts).
  useEffect(() => {
    if (!routeRendered) return
    let cancelled = false
    const fonts: Promise<unknown> = document.fonts?.ready ?? Promise.resolve()
    void fonts.then(() => {
      if (!cancelled) document.documentElement.dataset.ready = '1'
    })
    return () => {
      cancelled = true
    }
  }, [routeRendered])

  return (
    <I18nextProvider i18n={i18n}>
      <ErrorBoundary fallback={(reset) => <AppFallback reset={reset} />}>
        <SkinProvider skin={resolved.skin ?? DEFAULT_SKIN} cosmetics={cosmetics}>
          <ToastProvider>
            <LiveAnnouncer>
              <Shell router={router} onRouteRendered={() => setRouteRendered(true)} />
            </LiveAnnouncer>
          </ToastProvider>
        </SkinProvider>
      </ErrorBoundary>
    </I18nextProvider>
  )
}
