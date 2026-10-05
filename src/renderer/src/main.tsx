import '@fontsource-variable/inter/wght.css'
import '@fontsource-variable/noto-sans-sc/wght.css'
import '@fontsource-variable/jetbrains-mono/wght.css'
import './styles/index.css'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import type { ApiTransport } from '@shared/ipc'
import { App } from './App'
import { appearanceFromHash } from './app/appearance'
import { CoreProvider } from './app/providers'
import { appearanceFromPrefs } from './data/appearance'
import { useMirror } from './data/hooks'
import { electronTransport, hasBridge } from './data/transport'
import { parseHash } from './app/router'

/** Vite `define` literal: a release build folds the dev branch below away, memory transport and demo world with it. */
declare const __RELEASE__: boolean

/**
 * Demo wins over the preload bridge (`#/…?demo=1`, not in release); without a bridge a dev build gets an empty
 * memory transport; a release build without the bridge has no transport (error screen).
 */
async function pickTransport(): Promise<ApiTransport | null> {
  if (!__RELEASE__) {
    const demo = /[?&]demo=1/.test(window.location.hash)
    if (demo || !hasBridge()) {
      const { createDevTransport } = await import('./dev/devTransport')
      const { query } = parseHash(window.location.hash)
      const look = appearanceFromHash(window.location.hash, navigator.language)
      return createDevTransport({
        demo,
        lang: look.lang,
        theme: look.theme,
        ...(query.lang === 'en' || query.lang === 'zh-CN' ? { language: query.lang } : {})
      })
    }
  }
  return hasBridge() ? electronTransport() : null
}

function Root(): React.JSX.Element {
  const prefs = useMirror((s) => s.prefs)
  const steamLanguage = useMirror((s) => s.steam.language)
  return <App appearance={appearanceFromPrefs(prefs, steamLanguage, navigator.language)} />
}

function BridgeMissing(): React.JSX.Element {
  // No i18n here: the bridge that carries the player's language is the thing that is missing.
  return (
    <main
      role="alert"
      data-testid="bridge-missing"
      style={{ padding: 32, fontFamily: 'sans-serif' }}
    >
      <h1>I Wanna Be A Master</h1>
      <p>The app could not reach its core. Close it and start it again. Your time is safe.</p>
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
