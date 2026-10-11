import '@fontsource-variable/inter/wght.css'
import '@fontsource-variable/noto-sans-sc/wght.css'
import '@fontsource-variable/jetbrains-mono/wght.css'
import './styles/index.css'
import { StrictMode, useEffect, useMemo } from 'react'
import { createRoot } from 'react-dom/client'
import type { ApiTransport } from '@shared/ipc'
import { App } from './App'
import { StaticWindow } from './ui/ErrorBoundary'
import { DEFAULT_SKIN } from '@shared/skins'
import { appearanceFromHash, type Appearance } from './app/appearance'
import { CoreProvider } from './app/providers'
import { appearanceFromPrefs } from './data/appearance'
import { useMirror } from './data/hooks'
import { useEffectiveCosmetics } from './app/useCosmetics'
import { electronTransport, hasBridge } from './data/transport'
import { parseHash } from './app/router'

/** Vite `define` literal: a release build folds the dev branch below away, memory transport and demo world with it. */
declare const __RELEASE__: boolean

/** The dev hash look, computed once at startup (outside the transport-only branch). */
let devHashLook: Appearance | undefined
if (!__RELEASE__) {
  devHashLook = appearanceFromHash(window.location.hash, navigator.language, { dev: true })
}

/**
 * Demo wins over the preload bridge (`#/…?demo=1`, not in release); without a bridge a dev build gets an empty
 * memory transport; a release build without the bridge has no transport (error screen).
 */
/** The demo hash's `now=<ISO>` as a running wall clock, so the renderer core reads the same day as the demo world. */
let pinnedNow: (() => number) | undefined

async function pickTransport(): Promise<ApiTransport | null> {
  if (!__RELEASE__) {
    // Dev/demo only: `empty=1` is an empty save with onboarding done (shot tool, G-10); it wins over `demo=1`.
    const empty = /[?&]empty=1/.test(window.location.hash)
    const demo = !empty && /[?&]demo=1/.test(window.location.hash)
    if (demo || empty || !hasBridge()) {
      const { createDevTransport } = await import('./dev/devTransport')
      const { query } = parseHash(window.location.hash)
      const look = appearanceFromHash(window.location.hash, navigator.language, { dev: true })
      const parsedNow = query.now != null ? Date.parse(query.now) : NaN
      const parsedTz = query.tz != null && query.tz !== '' ? Number(query.tz) : NaN
      if (Number.isFinite(parsedNow)) {
        const { realClock, shiftedClock } = await import('./dev/clockCtx')
        const pinned = shiftedClock(realClock(), parsedNow)
        pinnedNow = () => pinned.wallNow()
      }
      const transport = createDevTransport({
        demo,
        ...(empty ? { firstRunDone: true } : {}),
        lang: look.lang,
        theme: look.theme,
        ...(query.lang === 'en' || query.lang === 'zh-CN' ? { language: query.lang } : {}),
        skin: look.skin,
        readableText: look.readableText,
        flashyOutline: look.flashyOutline,
        now: Number.isFinite(parsedNow) ? query.now : undefined,
        tz: Number.isFinite(parsedTz) && Number.isInteger(parsedTz) ? parsedTz : undefined
      })
      // Dev/demo only: `results=always|events|never` sets the results preference for this session (shot tool).
      if (query.results === 'always' || query.results === 'events' || query.results === 'never') {
        void transport.invoke('core:dispatch', {
          t: 'prefs.update',
          patch: { resultsMode: query.results }
        })
      }
      return transport
    }
  }
  return hasBridge() ? electronTransport() : null
}

function Root(): React.JSX.Element {
  const prefs = useMirror((s) => s.prefs)
  const steamLanguage = useMirror((s) => s.steam.language)
  const appearance = useMemo((): Appearance => {
    const base = appearanceFromPrefs(prefs, steamLanguage, navigator.language)
    if (!devHashLook) return base
    return {
      ...base,
      ...(devHashLook.grainOverride != null ? { grainOverride: devHashLook.grainOverride } : {}),
      ...(devHashLook.skin != null ? { skin: devHashLook.skin } : {}),
      ...(devHashLook.readableText != null ? { readableText: devHashLook.readableText } : {}),
      ...(devHashLook.flashyOutline != null ? { flashyOutline: devHashLook.flashyOutline } : {})
    }
  }, [prefs, steamLanguage])
  const cosmetics = useEffectiveCosmetics()
  return <App appearance={appearance} cosmetics={cosmetics} />
}

function BridgeMissing(): React.JSX.Element {
  // The window classes need the default skin's attribute and unit; no App has mounted to set them.
  useEffect(() => {
    const el = document.documentElement
    if (!el.dataset.skin) el.dataset.skin = DEFAULT_SKIN
    if (!el.style.getPropertyValue('--ui-scale')) el.style.setProperty('--ui-scale', '1')
  }, [])
  // No i18n here: the bridge that carries the player's language is the thing that is missing.
  // The inline styles stay as the fallback if the skin CSS ever fails.
  return (
    <main
      role="alert"
      data-testid="bridge-missing"
      className="pq-static-screen"
      style={{ padding: 32, fontFamily: 'sans-serif' }}
    >
      <StaticWindow title="I Wanna Be A Master">
        <h1 className="sr-only">I Wanna Be A Master</h1>
        <p>The app could not reach its core. Close it and start it again. Your time is safe.</p>
      </StaticWindow>
    </main>
  )
}

const root = document.getElementById('root')
if (root) {
  const mount = createRoot(root)
  void pickTransport().then((transport) => {
    mount.render(
      <StrictMode>
        {transport ? (
          <CoreProvider
            transport={transport}
            {...(pinnedNow ? { now: pinnedNow } : {})}
            fallback={<div data-testid="core-loading" aria-busy="true" />}
          >
            <Root />
          </CoreProvider>
        ) : (
          <BridgeMissing />
        )}
      </StrictMode>
    )
  })
}
