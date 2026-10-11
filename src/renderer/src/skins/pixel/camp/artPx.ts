// Measures one art pixel in CSS px. `--px` is a calc() that getComputedStyle returns unresolved,
// so a hidden 1-art-px probe is laid out and its box is read instead.
export const FALLBACK_ART_PX = 2

export function measureArtPx(host: Element): number {
  const doc = host.ownerDocument
  const probe = doc.createElement('span')
  probe.setAttribute('aria-hidden', 'true')
  probe.style.cssText =
    'position:absolute;visibility:hidden;pointer-events:none;height:0;width:var(--px)'
  host.appendChild(probe)
  const w = probe.getBoundingClientRect().width
  probe.remove()
  return Number.isFinite(w) && w > 0 ? w : FALLBACK_ART_PX
}
