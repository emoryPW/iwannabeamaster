// UI-OVL-01: overlay primitives gain size and placement props (R2g).
import { cleanup, fireEvent, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { renderWithApp } from '@renderer/app/test-utils'
import { ComboBox } from './ComboBox'
import { Dialog } from './Dialog'
import { Tooltip } from './Tooltip'
import { useToast } from './Toast'
/* eslint-disable no-restricted-imports -- test reads the stylesheet from disk */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
/* eslint-enable no-restricted-imports */

const OPTIONS = [
  { value: 'a', label: 'Alpha' },
  { value: 'b', label: 'Beta' }
]

function rect(top: number, height: number): DOMRect {
  return {
    top,
    bottom: top + height,
    height,
    left: 0,
    right: 100,
    width: 100,
    x: 0,
    y: top,
    toJSON: () => ({})
  }
}

/** Mocks every element's rect: lists and tips are 200 high, anchors sit at `anchorTop`. */
function mockRects(anchorTop: number): void {
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (
    this: HTMLElement
  ) {
    const popup = this.getAttribute('role') === 'listbox' || this.getAttribute('role') === 'tooltip'
    return popup ? rect(anchorTop + 30, 200) : rect(anchorTop, 30)
  })
}

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

function listbox(placement?: 'down' | 'up' | 'auto'): HTMLElement {
  renderWithApp(
    <ComboBox
      label="Goal"
      options={OPTIONS}
      value={null}
      onChange={() => undefined}
      placement={placement}
    />
  )
  fireEvent.focus(screen.getByRole('combobox'))
  return screen.getByRole('listbox')
}

describe('UI-OVL-01 placement', () => {
  it('ComboBox defaults to down', () => {
    expect(listbox().getAttribute('data-placement')).toBe('down')
  })
  it('ComboBox up opens above', () => {
    const list = listbox('up')
    expect(list.getAttribute('data-placement')).toBe('up')
    expect(list.className).toContain('bottom-full')
  })
  it('ComboBox auto stays down in jsdom and flips with mocked rects', () => {
    const first = renderWithApp(
      <ComboBox
        label="Goal"
        options={OPTIONS}
        value={null}
        onChange={() => undefined}
        placement="auto"
      />
    )
    fireEvent.focus(screen.getByRole('combobox'))
    expect(screen.getByRole('listbox').getAttribute('data-placement')).toBe('down')
    first.unmount()
    mockRects(700)
    vi.stubGlobal('innerHeight', 768)
    expect(listbox('auto').getAttribute('data-placement')).toBe('up')
  })
  it('ComboBox auto stays down when there is no room above either', () => {
    mockRects(50)
    vi.stubGlobal('innerHeight', 100)
    expect(listbox('auto').getAttribute('data-placement')).toBe('down')
  })
  it('ComboBox auto stays down when there is room', () => {
    mockRects(100)
    expect(listbox('auto').getAttribute('data-placement')).toBe('down')
  })
  it('Tooltip defaults to down, up opens above, auto flips', () => {
    const { unmount } = renderWithApp(
      <Tooltip text="Tip">
        <button>x</button>
      </Tooltip>
    )
    fireEvent.mouseEnter(screen.getByText('x').parentElement as HTMLElement)
    expect(screen.getByRole('tooltip').getAttribute('data-placement')).toBe('down')
    unmount()
    const up = renderWithApp(
      <Tooltip text="Tip" placement="up">
        <button>x</button>
      </Tooltip>
    )
    fireEvent.mouseEnter(screen.getByText('x').parentElement as HTMLElement)
    expect(screen.getByRole('tooltip').getAttribute('data-placement')).toBe('up')
    expect(screen.getByRole('tooltip').className).toContain('bottom-full')
    up.unmount()
    mockRects(700)
    renderWithApp(
      <Tooltip text="Tip" placement="auto">
        <button>x</button>
      </Tooltip>
    )
    fireEvent.mouseEnter(screen.getByText('x').parentElement as HTMLElement)
    expect(screen.getByRole('tooltip').getAttribute('data-placement')).toBe('up')
  })
})

describe('UI-OVL-02 Dialog hooks', () => {
  it('has data-ui, data-size (default md), a max-height hook and the scrim as direct parent', () => {
    renderWithApp(
      <Dialog open title="T" onClose={() => undefined}>
        body
      </Dialog>
    )
    const dialog = screen.getByRole('dialog')
    expect(dialog).toHaveAttribute('data-ui', 'dialog')
    expect(dialog).toHaveAttribute('data-size', 'md')
    expect(dialog.className).toContain('max-h-')
    expect(dialog.parentElement).toHaveAttribute('data-ui', 'scrim')
    expect(screen.getByText('body').closest('[data-ui="dialog-body"]')).not.toBeNull()
  })
  it('size prop is reflected', () => {
    renderWithApp(<Dialog open title="T" size="lg" onClose={() => undefined} />)
    expect(screen.getByRole('dialog')).toHaveAttribute('data-size', 'lg')
  })
})

function PlainToast(): React.JSX.Element {
  const toast = useToast()
  return <button onClick={() => toast.show({ message: 'hi' })}>go</button>
}

describe('UI-OVL-03 no inline shadow, no important', () => {
  it('Dialog, Toast and ComboBox set no inline box-shadow', () => {
    const list = listbox()
    expect(list.style.boxShadow).toBe('')
    expect(list.className).toContain('overlay-shadow')
    cleanup()
    renderWithApp(
      <Dialog open title="T" onClose={() => undefined}>
        b
      </Dialog>
    )
    expect(screen.getByRole('dialog').style.boxShadow).toBe('')
    cleanup()
    renderWithApp(<PlainToast />)
    fireEvent.click(screen.getByText('go'))
    expect(screen.getByTestId('toast').style.boxShadow).toBe('')
  })
  it('overlays.css has no !important and the guard honours data-reduce-motion=off', () => {
    const css = readFileSync(
      join(process.cwd(), 'src/renderer/src/skins/pixel/css/overlays.css'),
      'utf8'
    ).replace(/\/\*[\s\S]*?\*\//g, '')
    expect(css).not.toMatch(/!\s*important/)
    expect(css).toContain(":not([data-reduce-motion='off'])")
  })
})
