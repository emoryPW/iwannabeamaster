import { useEffect, useState } from 'react'
import { PAPER_PALETTE, readPalette, type Palette } from './palette'

/** The resolved palette of the current theme; re-read when `data-theme`, `data-skin` or `data-readable` changes. */
export function usePalette(): Palette {
  const [palette, setPalette] = useState<Palette>(PAPER_PALETTE)
  useEffect(() => {
    const read = (): void => setPalette(readPalette(document.documentElement))
    read()
    const mo = new MutationObserver(read)
    mo.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme', 'data-skin', 'data-readable']
    })
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    mq.addEventListener('change', read)
    return () => {
      mo.disconnect()
      mq.removeEventListener('change', read)
    }
  }, [])
  return palette
}
