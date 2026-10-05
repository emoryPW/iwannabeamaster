import { fireEvent, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { renderWithApp } from '@renderer/app/test-utils'
import { ComboBox } from './ComboBox'
import { DurationField } from './DurationField'
import { Field } from './Field'
import { useImeSafeKeys } from './ime'

const enter = { key: 'Enter', code: 'Enter' }

function DurationHarness(props: {
  parentTargetMin?: number
  onCommit?: (m: number) => void
  maxMin?: number
}): React.JSX.Element {
  const [v, setV] = useState<number | null>(null)
  return <DurationField label="Planned time" value={v} onChange={setV} {...props} />
}

function SwitchHarness(): React.JSX.Element {
  const [node, setNode] = useState<{ parent: number; value: number | null }>({
    parent: 300,
    value: 90
  })
  return (
    <>
      <button onClick={() => setNode({ parent: 60000, value: 6000 })}>nodeB</button>
      <button onClick={() => setNode({ parent: 300, value: null })}>reset</button>
      <DurationField
        label="T"
        value={node.value}
        onChange={() => undefined}
        parentTargetMin={node.parent}
      />
    </>
  )
}

describe('UI-DUR-02 DurationField', () => {
  it('resyncs unit and text together when parent target and value change at once', () => {
    renderWithApp(<SwitchHarness />)
    expect(screen.getByTestId('duration-input')).toHaveValue('90')
    fireEvent.click(screen.getByText('nodeB'))
    expect(screen.getByTestId('duration-unit')).toHaveValue('h')
    expect(screen.getByTestId('duration-input')).toHaveValue('100')
    expect(screen.getByTestId('duration-echo')).toHaveTextContent('= 6,000 min = 100 h')
  })
  it('an outside reset to null clears the text', () => {
    renderWithApp(<SwitchHarness />)
    fireEvent.click(screen.getByText('reset'))
    expect(screen.getByTestId('duration-input')).toHaveValue('')
  })
  it('treats a non-finite number as invalid and does not commit it', () => {
    const onCommit = vi.fn()
    renderWithApp(<DurationHarness onCommit={onCommit} />)
    const input = screen.getByTestId('duration-input')
    fireEvent.change(input, { target: { value: '1' + '0'.repeat(400) } })
    fireEvent.keyDown(input, enter)
    expect(onCommit).not.toHaveBeenCalled()
  })
  it('normalises full-width digits and CJK units, with a live echo', async () => {
    const user = userEvent.setup()
    renderWithApp(<DurationHarness />)
    const input = screen.getByTestId('duration-input')
    await user.type(input, '１，０００')
    expect(screen.getByTestId('duration-echo').textContent).toBe('= 1,000 min = 16 h 40 min')
    await user.clear(input)
    await user.type(input, '1小时30分')
    expect(screen.getByTestId('duration-echo').textContent).toBe('= 90 min = 1 h 30 min')
  })
  it('reports null to the parent for out-of-range input', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    renderWithApp(<DurationField label="T" value={null} onChange={onChange} maxMin={720} />)
    await user.type(screen.getByTestId('duration-input'), '721')
    expect(onChange).toHaveBeenLastCalledWith(null)
    expect(onChange).not.toHaveBeenCalledWith(721)
  })
  it('echoes in Chinese', async () => {
    const user = userEvent.setup()
    renderWithApp(<DurationHarness />, 'zh-CN')
    await user.type(screen.getByTestId('duration-input'), '1.5小时')
    expect(screen.getByTestId('duration-echo').textContent).toBe('= 90 分钟 = 1 小时 30 分钟')
  })
  it('defaults the unit select to hours when the parent target is at least 600 min', () => {
    const { unmount } = renderWithApp(<DurationHarness parentTargetMin={600} />)
    expect(screen.getByTestId('duration-unit')).toHaveValue('h')
    unmount()
    renderWithApp(<DurationHarness parentTargetMin={599} />)
    expect(screen.getByTestId('duration-unit')).toHaveValue('min')
  })
  it('echoes one form under an hour and two forms from 60 minutes', async () => {
    const user = userEvent.setup()
    renderWithApp(<DurationHarness />)
    await user.type(screen.getByTestId('duration-input'), '30')
    expect(screen.getByTestId('duration-echo').textContent).toBe('= 30 min')
    await user.clear(screen.getByTestId('duration-input'))
    await user.type(screen.getByTestId('duration-input'), '90')
    expect(screen.getByTestId('duration-echo').textContent).toBe('= 90 min = 1 h 30 min')
  })
  it('a bare number follows the unit select', async () => {
    const user = userEvent.setup()
    renderWithApp(<DurationHarness parentTargetMin={1000} />)
    await user.type(screen.getByTestId('duration-input'), '2')
    expect(screen.getByTestId('duration-echo').textContent).toBe('= 120 min = 2 h')
    await user.selectOptions(screen.getByTestId('duration-unit'), 'min')
    expect(screen.getByTestId('duration-echo').textContent).toBe('= 2 min')
  })
  it('hints when a bare number of 500 or more is typed in minutes mode', async () => {
    const user = userEvent.setup()
    renderWithApp(<DurationHarness />)
    const input = screen.getByTestId('duration-input')
    await user.type(input, '499')
    expect(screen.queryByTestId('duration-hint')).toBeNull()
    await user.clear(input)
    await user.type(input, '500')
    expect(screen.getByTestId('duration-hint').textContent).toContain('8 h 20 min')
    await user.clear(input)
    await user.type(input, '500分钟')
    expect(screen.queryByTestId('duration-hint')).toBeNull()
  })
  it('reports invalid and out-of-range text and does not commit it', async () => {
    const user = userEvent.setup()
    const onCommit = vi.fn()
    renderWithApp(<DurationHarness onCommit={onCommit} maxMin={720} />)
    const input = screen.getByTestId('duration-input')
    await user.type(input, 'soon{Enter}')
    expect(screen.getByRole('alert').textContent).toContain('90, 1h30')
    await user.clear(input)
    await user.type(input, '721{Enter}')
    expect(screen.getByRole('alert').textContent).toContain('between 1 and 720')
    expect(onCommit).not.toHaveBeenCalled()
    await user.clear(input)
    await user.type(input, '45{Enter}')
    expect(onCommit).toHaveBeenCalledWith(45)
  })
  it('UI-IME-02 Enter with isComposing does not commit', () => {
    const onCommit = vi.fn()
    renderWithApp(<DurationHarness onCommit={onCommit} />)
    const input = screen.getByTestId('duration-input')
    fireEvent.change(input, { target: { value: '30' } })
    fireEvent.keyDown(input, { ...enter, isComposing: true })
    fireEvent.keyDown(input, { ...enter, keyCode: 229 })
    expect(onCommit).not.toHaveBeenCalled()
    fireEvent.keyDown(input, enter)
    expect(onCommit).toHaveBeenCalledWith(30)
  })
})

describe('UI-FLD Field', () => {
  it('UI-IME-03 Enter with isComposing does not commit', () => {
    const onCommit = vi.fn()
    renderWithApp(<Field label="Title" value="音" onChange={() => undefined} onCommit={onCommit} />)
    const input = screen.getByLabelText('Title')
    fireEvent.keyDown(input, { ...enter, isComposing: true })
    fireEvent.keyDown(input, { ...enter, keyCode: 229 })
    expect(onCommit).not.toHaveBeenCalled()
    fireEvent.keyDown(input, enter)
    expect(onCommit).toHaveBeenCalledWith('音')
  })
  it('shows hints and errors, and multiline commits on Ctrl+Enter', () => {
    const onCommit = vi.fn()
    const { rerender } = renderWithApp(
      <Field
        label="Note"
        value="x"
        onChange={() => undefined}
        hint="A hint"
        multiline
        onCommit={onCommit}
      />
    )
    expect(screen.getByText('A hint')).toBeInTheDocument()
    const area = screen.getByLabelText('Note')
    fireEvent.keyDown(area, enter)
    expect(onCommit).not.toHaveBeenCalled()
    fireEvent.keyDown(area, { ...enter, ctrlKey: true, isComposing: true })
    expect(onCommit).not.toHaveBeenCalled()
    fireEvent.keyDown(area, { ...enter, ctrlKey: true })
    expect(onCommit).toHaveBeenCalledTimes(1)
    rerender(<Field label="Note" value="x" onChange={() => undefined} error="Too long" />)
    expect(screen.getByRole('alert').textContent).toBe('Too long')
  })
  it('calls onChange while typing', async () => {
    const onChange = vi.fn()
    renderWithApp(<Field label="Title" value="" onChange={onChange} />)
    await userEvent.setup().type(screen.getByLabelText('Title'), 'a')
    expect(onChange).toHaveBeenCalledWith('a')
  })
})

describe('UI-IME-04 useImeSafeKeys', () => {
  it('routes Enter and Escape unless composing', () => {
    const onEnter = vi.fn()
    const onEscape = vi.fn()
    function Probe(): React.JSX.Element {
      const onKeyDown = useImeSafeKeys({ onEnter, onEscape })
      return <input aria-label="p" onKeyDown={onKeyDown} />
    }
    renderWithApp(<Probe />)
    const el = screen.getByLabelText('p')
    fireEvent.keyDown(el, { key: 'Escape', isComposing: true })
    fireEvent.keyDown(el, { key: 'Enter', keyCode: 229 })
    fireEvent.keyDown(el, { key: 'a' })
    expect(onEnter).not.toHaveBeenCalled()
    expect(onEscape).not.toHaveBeenCalled()
    fireEvent.keyDown(el, { key: 'Escape' })
    fireEvent.keyDown(el, enter)
    expect(onEnter).toHaveBeenCalledTimes(1)
    expect(onEscape).toHaveBeenCalledTimes(1)
  })
})

const OPTIONS = [
  { value: 'a', label: 'Scales', hint: 'Piano / Technique' },
  { value: 'b', label: 'Sight reading', hint: 'Piano' },
  { value: 'c', label: '音阶', hint: '钢琴' }
]

function ComboHarness({ onPick }: { onPick: (v: string) => void }): React.JSX.Element {
  const [v, setV] = useState<string | null>(null)
  return (
    <ComboBox
      label="Goal"
      options={OPTIONS}
      value={v}
      onChange={(x) => {
        setV(x)
        onPick(x)
      }}
    />
  )
}

describe('UI-CMB ComboBox', () => {
  it('filters, navigates with arrows and picks with Enter', async () => {
    const user = userEvent.setup()
    const onPick = vi.fn()
    renderWithApp(<ComboHarness onPick={onPick} />)
    const box = screen.getByRole('combobox')
    await user.click(box)
    expect(screen.getAllByRole('option')).toHaveLength(3)
    await user.type(box, 'sight')
    expect(screen.getAllByRole('option')).toHaveLength(1)
    await user.keyboard('{Enter}')
    expect(onPick).toHaveBeenCalledWith('b')
    expect(box).toHaveValue('Sight reading')
    expect(screen.queryByRole('listbox')).toBeNull()
    await user.click(box)
    await user.keyboard('{ArrowDown}{ArrowDown}{ArrowUp}{Enter}')
    expect(onPick).toHaveBeenLastCalledWith('b')
  })
  it('searches the hint text and shows an empty message', async () => {
    const user = userEvent.setup()
    renderWithApp(<ComboHarness onPick={() => undefined} />)
    const box = screen.getByRole('combobox')
    await user.type(box, 'technique')
    expect(screen.getAllByRole('option')).toHaveLength(1)
    await user.clear(box)
    await user.type(box, 'zzz')
    expect(screen.getByText('No matches')).toBeInTheDocument()
    await user.keyboard('{Enter}')
  })
  it('UI-IME-05 Enter and Escape are ignored while composing', () => {
    const onPick = vi.fn()
    renderWithApp(<ComboHarness onPick={onPick} />)
    const box = screen.getByRole('combobox')
    fireEvent.focus(box)
    fireEvent.change(box, { target: { value: '音' } })
    fireEvent.keyDown(box, { ...enter, isComposing: true })
    fireEvent.keyDown(box, { ...enter, keyCode: 229 })
    fireEvent.keyDown(box, { key: 'Escape', isComposing: true })
    expect(onPick).not.toHaveBeenCalled()
    expect(screen.getByRole('listbox')).toBeInTheDocument()
    fireEvent.keyDown(box, enter)
    expect(onPick).toHaveBeenCalledWith('c')
  })
  it('Escape closes the list, a click picks, blur resets the text', async () => {
    const user = userEvent.setup()
    const onPick = vi.fn()
    renderWithApp(<ComboHarness onPick={onPick} />)
    const box = screen.getByRole('combobox')
    await user.type(box, 'sc')
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('listbox')).toBeNull()
    expect(box).toHaveValue('')
    await user.click(box)
    await user.hover(screen.getAllByRole('option')[1])
    await user.click(screen.getAllByRole('option')[1])
    expect(onPick).toHaveBeenCalledWith('b')
    await user.type(box, 'x')
    await user.tab()
    expect(box).toHaveValue('Sight reading')
  })
})
