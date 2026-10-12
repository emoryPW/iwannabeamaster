import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { ArtSlot, isTrustedArtSrc } from './ArtSlot'

const PNG = 'data:image/png;base64,iVBORw0KGgo='
const fb = <svg data-testid="fb" />
const PACKAGED = 'file:///app/out/renderer/index.html'
const DEV = 'http://localhost:5173/'
const DEV_ART = '/src/skins/ukiyoe/assets/art/home.png'

describe('ArtSlot', () => {
  it('draws the fallback inside the slot element when there is no src', () => {
    const { container } = render(<ArtSlot id="ukiyoe.home" fallback={fb} className="c" />)
    const slot = container.querySelector('[data-art-slot="ukiyoe.home"]')
    expect(slot).toHaveClass('c')
    expect(slot).toHaveAttribute('data-art-state', 'fallback')
    expect(screen.getByTestId('fb')).toBeInTheDocument()
    expect(container.querySelector('img')).toBeNull()
  })

  it('draws a decorative contained image without readable text', () => {
    const { container } = render(<ArtSlot id="danqing.home" src={PNG} fallback={fb} />)
    const img = container.querySelector('img') as HTMLImageElement
    expect(img).toHaveAttribute('aria-hidden', 'true')
    expect(img.getAttribute('alt')).toBe('')
    expect(img.style.objectFit).toBe('contain')
    expect(container.textContent).toBe('')
    expect(screen.queryByTestId('fb')).toBeNull()
  })

  it('falls back when the image fails, and tries again for a new src', () => {
    const { container, rerender } = render(<ArtSlot id="a.b" src={PNG} fallback={fb} />)
    fireEvent.error(container.querySelector('img') as HTMLImageElement)
    expect(screen.getByTestId('fb')).toBeInTheDocument()
    expect(container.querySelector('[data-art-slot]')).toHaveAttribute('data-art-state', 'fallback')
    rerender(<ArtSlot id="a.b" src="data:image/webp;base64,UklGRg==" fallback={fb} />)
    expect(container.querySelector('img')).not.toBeNull()
  })

  it('refuses network, script, file, blob and SVG sources', () => {
    for (const bad of [
      'https://x.test/a.png',
      'http://x.test/a.png',
      '//x.test/a.png',
      'file:///a.png',
      'blob:abc',
      'javascript:alert(1)',
      'data:image/svg+xml;base64,PHN2Zy8+',
      'data:text/html,<b>',
      '/assets/a.svg',
      '/assets/a.svg?x=1',
      '',
      '  '
    ]) {
      expect(isTrustedArtSrc(bad, DEV), bad).toBe(false)
      expect(isTrustedArtSrc(bad, PACKAGED), bad).toBe(false)
      const { container, unmount } = render(<ArtSlot id="a.b" src={bad} fallback={fb} />)
      expect(container.querySelector('img'), bad).toBeNull()
      unmount()
    }
    expect(isTrustedArtSrc(undefined)).toBe(false)
  })

  it('accepts what Vite emits: packaged assets/ next to the page, and skin art paths in dev', () => {
    expect(isTrustedArtSrc('file:///app/out/renderer/assets/home-abc123.png', PACKAGED)).toBe(true)
    expect(isTrustedArtSrc('./assets/home-abc123.webp', PACKAGED)).toBe(true)
    expect(
      isTrustedArtSrc(
        'file:///C:/Program%20Files/app/resources/app/out/renderer/assets/x.jpg',
        'file:///C:/Program%20Files/app/resources/app/out/renderer/index.html'
      )
    ).toBe(true)
    expect(isTrustedArtSrc(DEV_ART, DEV)).toBe(true)
    expect(isTrustedArtSrc(`${DEV_ART}?t=1700000000000`, DEV)).toBe(true)
    expect(isTrustedArtSrc(`http://localhost:5173${DEV_ART}`, DEV)).toBe(true)
  })

  it('refuses smuggled, external, traversing and non-art URLs (no payloads are shipped)', () => {
    const packagedBad = [
      'file:///app/out/renderer/assets/../../../secret.png',
      'file:///app/out/renderer/assets/%2e%2e/x.png',
      'file:///app/out/renderer/assets/..%2fx.png',
      'file:///app/out/renderer/assets/x.png?x=1',
      'file:///app/out/renderer/assets/x.png#a',
      'file:///app/out/renderer/assets/x.svg',
      'file:///app/out/renderer/assets/x.svg?x=.png',
      'file:///app/out/renderer/assets/x.html',
      'file:///app/out/renderer/assets/sub/x.png',
      'file:///app/out/renderer/x.png',
      'file:///app/out/renderer/assetsx/x.png',
      'file:///home/me/Pictures/x.png',
      'file://server/share/app/out/renderer/assets/x.png',
      'file:////server/share/x.png',
      'file:///app/out/renderer/assets/a\\b.png',
      'file:///app/out/renderer/assets/x.png\u0000.svg',
      'file:///app/out/renderer/assets/x\n.png',
      ' file:///app/out/renderer/assets/x.png',
      'java\tscript:alert(1)',
      'https://evil.test/assets/x.png',
      'blob:file:///app/out/renderer/assets/x.png',
      'data:image/png;base64,AAA,javascript:1',
      'data:image/png,<svg>',
      '/etc/passwd.png',
      'C:\\x.png'
    ]
    for (const bad of packagedBad)
      expect(isTrustedArtSrc(bad, PACKAGED), JSON.stringify(bad)).toBe(false)
    const devBad = [
      DEV_ART.replace('.png', '.svg'),
      `${DEV_ART}?raw`,
      `${DEV_ART}#x`,
      `${DEV_ART.replace('/ukiyoe/', '/../../')}`,
      '/src/skins/ukiyoe/assets/fonts/x.png',
      '/src/main/index.png',
      '/assets/x.png',
      'http://evil.test' + DEV_ART,
      'http://localhost:5173@evil.test' + DEV_ART,
      'http://localhost:5174' + DEV_ART,
      '/@fs/etc/x.png'
    ]
    for (const bad of devBad) expect(isTrustedArtSrc(bad, DEV), bad).toBe(false)
    // an unknown or opaque page base trusts nothing but data URIs
    expect(isTrustedArtSrc('./assets/x.png', 'about:blank')).toBe(false)
    expect(isTrustedArtSrc('./assets/x.png', 'file://server/share/index.html')).toBe(false)
    expect(isTrustedArtSrc(PNG, 'about:blank')).toBe(true)
  })

  it('judges the component source against the real document base', () => {
    const ok = render(<ArtSlot id="a.b" src={DEV_ART} fallback={fb} />)
    expect(ok.container.querySelector('img')).not.toBeNull()
    ok.unmount()
    const no = render(<ArtSlot id="a.b" src="/assets/x.png" fallback={fb} />)
    expect(no.container.querySelector('img')).toBeNull()
  })
})
