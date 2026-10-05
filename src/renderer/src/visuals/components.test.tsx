import { createEvent, fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { Bonsai, Flame, HourMosaic, Medal, RankSigil, TreeGraph } from './index'
import { PAPER_PALETTE, readPalette } from './palette'

describe('visual components', () => {
  it('renders the SVG wrappers with accessible names', () => {
    render(
      <div>
        <RankSigil rank={3} label="Rank 3" />
        <Medal tier={2} glyph="clock" label="Medal" />
        <Flame days={30} label="Flame" />
        <Bonsai seed="a" hours={100} branches={[0.5]} label="Bonsai" />
      </div>
    )
    for (const name of ['Rank 3', 'Medal', 'Flame', 'Bonsai'])
      expect(screen.getByRole('img', { name })).toBeInTheDocument()
  })

  it('reads the palette from CSS variables with fallbacks', () => {
    document.documentElement.style.setProperty('--gold', '#123456')
    const p = readPalette(document.documentElement)
    expect(p.gold).toBe('#123456')
    expect(p.jade).toBe(PAPER_PALETTE.jade)
    document.documentElement.style.removeProperty('--gold')
  })

  it('mosaic offers a table alternative', () => {
    render(
      <HourMosaic
        label="Mosaic"
        table={{ caption: 'Hours', goal: 'Goal', hours: 'Hours' }}
        data={{
          cells: [0, 0, 1],
          total: 10,
          goals: [
            { label: 'A', hours: 2 },
            { label: 'B', hours: 1 }
          ]
        }}
      />
    )
    expect(screen.getByRole('table')).toBeInTheDocument()
    expect(screen.getByRole('rowheader', { name: 'A' }).nextSibling).toHaveTextContent('2')
  })

  it('tree graph focuses on click and Enter and zooms and pans', () => {
    const onFocus = vi.fn()
    const nodes = [
      { id: 'r', parentId: null, title: 'Root', targetMin: 60, creditedMin: 30 },
      { id: 'c', parentId: 'r', title: 'Child', targetMin: 60, creditedMin: 60 }
    ]
    render(
      <TreeGraph
        nodes={nodes}
        label="Tree"
        describe={(n) => `node ${n.title}`}
        onFocusNode={onFocus}
        focusId="r"
      />
    )
    const child = screen.getByRole('treeitem', { name: 'node Child' })
    fireEvent.click(child)
    fireEvent.keyDown(child, { key: 'Enter' })
    expect(onFocus).toHaveBeenCalledTimes(2)
    expect(onFocus).toHaveBeenCalledWith('c')
    const tree = screen.getByRole('tree')
    fireEvent.wheel(tree, { deltaY: -100 })
    fireEvent.pointerDown(tree, { clientX: 0, clientY: 0 })
    fireEvent.pointerMove(tree, { clientX: 20, clientY: 10, buttons: 1 })
    fireEvent.pointerUp(tree)
    expect(tree.querySelector('g')?.getAttribute('transform')).toContain('translate(20 10)')
    expect(screen.getAllByTestId('tree-ring')).toHaveLength(2)
  })

  it('tree graph does not focus a node when a pan ends over it', () => {
    const onFocus = vi.fn()
    const nodes = [{ id: 'r', parentId: null, title: 'Root', targetMin: 60, creditedMin: 30 }]
    render(
      <TreeGraph
        nodes={nodes}
        label="Tree"
        describe={(n) => `node ${n.title}`}
        onFocusNode={onFocus}
      />
    )
    const tree = screen.getByRole('tree')
    const item = screen.getByRole('treeitem', { name: 'node Root' })
    fireEvent.pointerDown(item, { clientX: 0, clientY: 0, buttons: 1 })
    fireEvent.pointerMove(tree, { clientX: 50, clientY: 0, buttons: 1 })
    fireEvent.pointerUp(tree)
    fireEvent.click(item)
    expect(onFocus).not.toHaveBeenCalled()
    fireEvent.pointerDown(item, { clientX: 0, clientY: 0, buttons: 1 })
    fireEvent.pointerUp(tree)
    fireEvent.click(item)
    expect(onFocus).toHaveBeenCalledWith('r')
    onFocus.mockClear()
    fireEvent.pointerDown(item, { clientX: 0, clientY: 0, buttons: 1 })
    for (let x = 2; x <= 50; x += 2) {
      fireEvent.pointerMove(tree, { clientX: x, clientY: 0, buttons: 1 })
    }
    fireEvent.pointerUp(tree)
    fireEvent.click(item)
    expect(onFocus).not.toHaveBeenCalled()
  })

  it('tree graph stops panning on pointercancel and when no button is held', () => {
    const nodes = [{ id: 'r', parentId: null, title: 'Root', targetMin: 60, creditedMin: 30 }]
    render(<TreeGraph nodes={nodes} label="Tree" describe={(n) => `node ${n.title}`} />)
    const tree = screen.getByRole('tree')
    const tf = (): string => tree.querySelector('g')?.getAttribute('transform') ?? ''
    fireEvent.pointerDown(tree, { clientX: 0, clientY: 0, buttons: 1 })
    fireEvent.pointerCancel(tree)
    fireEvent.pointerMove(tree, { clientX: 30, clientY: 0, buttons: 1 })
    expect(tf()).toContain('translate(0 0)')
    fireEvent.pointerDown(tree, { clientX: 0, clientY: 0, buttons: 1 })
    fireEvent.lostPointerCapture(tree)
    fireEvent.pointerMove(tree, { clientX: 30, clientY: 0, buttons: 1 })
    expect(tf()).toContain('translate(0 0)')
    fireEvent.pointerDown(tree, { clientX: 0, clientY: 0, buttons: 1 })
    fireEvent.pointerMove(tree, { clientX: 30, clientY: 0, buttons: 0 })
    expect(tf()).toContain('translate(0 0)')
  })

  it('tree graph keeps panning when a child loses pointer capture mid-drag', () => {
    const nodes = [{ id: 'r', parentId: null, title: 'Root', targetMin: 60, creditedMin: 30 }]
    render(<TreeGraph nodes={nodes} label="Tree" describe={(n) => `node ${n.title}`} />)
    const tree = screen.getByRole('tree')
    const item = screen.getByRole('treeitem', { name: 'node Root' })
    fireEvent.pointerDown(item, { clientX: 0, clientY: 0, buttons: 1 })
    fireEvent.pointerMove(tree, { clientX: 10, clientY: 0, buttons: 1 })
    fireEvent.lostPointerCapture(item)
    fireEvent.pointerMove(tree, { clientX: 30, clientY: 0, buttons: 1 })
    expect(tree.querySelector('g')?.getAttribute('transform')).toContain('translate(30 0)')
  })

  it('tree graph consumes the post-pan click even when it lands on the svg', () => {
    const onFocus = vi.fn()
    const nodes = [{ id: 'r', parentId: null, title: 'Root', targetMin: 60, creditedMin: 30 }]
    render(
      <TreeGraph
        nodes={nodes}
        label="Tree"
        describe={(n) => `node ${n.title}`}
        onFocusNode={onFocus}
      />
    )
    const tree = screen.getByRole('tree')
    const item = screen.getByRole('treeitem', { name: 'node Root' })
    fireEvent.pointerDown(tree, { clientX: 0, clientY: 0, buttons: 1 })
    fireEvent.pointerMove(tree, { clientX: 50, clientY: 0, buttons: 1 })
    fireEvent.pointerUp(tree)
    fireEvent.click(tree)
    fireEvent.click(item)
    expect(onFocus).toHaveBeenCalledWith('r')
  })

  it('tree graph does not swallow a click that arrives long after a pan ended', () => {
    const onFocus = vi.fn()
    const nodes = [{ id: 'r', parentId: null, title: 'Root', targetMin: 60, creditedMin: 30 }]
    render(
      <TreeGraph
        nodes={nodes}
        label="Tree"
        describe={(n) => `node ${n.title}`}
        onFocusNode={onFocus}
      />
    )
    const tree = screen.getByRole('tree')
    const item = screen.getByRole('treeitem', { name: 'node Root' })
    fireEvent.pointerDown(tree, { clientX: 0, clientY: 0, buttons: 1 })
    fireEvent.pointerMove(tree, { clientX: 100, clientY: 0, buttons: 1 })
    const up = createEvent.pointerUp(tree)
    Object.defineProperty(up, 'timeStamp', { value: 10 })
    fireEvent(tree, up)
    const click = createEvent.click(item)
    Object.defineProperty(click, 'timeStamp', { value: 1000 })
    fireEvent(item, click)
    expect(onFocus).toHaveBeenCalledWith('r')
  })

  it('tree graph clears the pan flag on pointercancel and on a buttonless move', () => {
    const onFocus = vi.fn()
    const nodes = [{ id: 'r', parentId: null, title: 'Root', targetMin: 60, creditedMin: 30 }]
    render(
      <TreeGraph
        nodes={nodes}
        label="Tree"
        describe={(n) => `node ${n.title}`}
        onFocusNode={onFocus}
      />
    )
    const tree = screen.getByRole('tree')
    const item = screen.getByRole('treeitem', { name: 'node Root' })
    fireEvent.pointerDown(tree, { clientX: 0, clientY: 0, buttons: 1 })
    fireEvent.pointerMove(tree, { clientX: 50, clientY: 0, buttons: 1 })
    fireEvent.pointerCancel(tree)
    fireEvent.click(item)
    expect(onFocus).toHaveBeenCalledWith('r')
    onFocus.mockClear()
    fireEvent.pointerDown(tree, { clientX: 0, clientY: 0, buttons: 1 })
    fireEvent.pointerMove(tree, { clientX: 50, clientY: 0, buttons: 1 })
    fireEvent.pointerMove(tree, { clientX: 60, clientY: 0, buttons: 0 })
    fireEvent.click(item)
    expect(onFocus).toHaveBeenCalledWith('r')
  })
})
