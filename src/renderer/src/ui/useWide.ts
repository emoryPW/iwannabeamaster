import { useEffect, useState } from 'react'

/** True while the element is at least `minArtPx` art px wide; one art px is measured with a probe, as `--px` stays a calc(). */
export function useWide(ref: React.RefObject<HTMLElement | null>, minArtPx: number): boolean {
  const [wide, setWide] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el || typeof ResizeObserver === 'undefined') return undefined
    const measure = (): void => {
      const probe = document.createElement('span')
      probe.setAttribute('aria-hidden', 'true')
      probe.style.cssText = 'position:absolute;visibility:hidden;height:0;width:var(--px,2px)'
      el.appendChild(probe)
      const px = probe.getBoundingClientRect().width || 2
      probe.remove()
      setWide(el.clientWidth / px >= minArtPx)
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [ref, minArtPx])
  return wide
}
