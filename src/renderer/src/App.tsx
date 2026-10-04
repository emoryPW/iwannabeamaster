import { useEffect } from 'react'

export function App(): React.JSX.Element {
  useEffect(() => {
    // After the first render and once fonts are ready (jsdom has no document.fonts).
    const fonts: Promise<unknown> = document.fonts?.ready ?? Promise.resolve()
    void fonts.then(() => {
      document.documentElement.dataset.ready = '1'
    })
  }, [])
  return <h1>I Wanna Be A Master</h1>
}
