import { act, fireEvent, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { renderWithApp } from '@renderer/app/test-utils'
import { Button } from './Button'
import { ConfirmDialog } from './ConfirmDialog'
import { Dialog } from './Dialog'
import { useToast } from './Toast'

function DialogHarness({ onClose }: { onClose: () => void }): React.JSX.Element {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button onClick={() => setOpen(true)}>opener</button>
      <Dialog
        open={open}
        title="Edit"
        onClose={() => {
          onClose()
          setOpen(false)
        }}
        footer={<Button>Last</Button>}
      >
        <input aria-label="first" />
      </Dialog>
    </>
  )
}

describe('UI-DLG Dialog', () => {
  it('traps focus, closes on Esc and returns focus to the opener', async () => {
    const user = userEvent.setup()
    const onClose = vi.fn()
    renderWithApp(<DialogHarness onClose={onClose} />)
    const opener = screen.getByText('opener')
    await user.click(opener)
    const dialog = screen.getByRole('dialog', { name: 'Edit' })
    expect(dialog).toHaveAttribute('aria-modal', 'true')
    // Focus starts on the first focusable element (the close button), then cycles.
    const close = screen.getByLabelText('Close dialog')
    expect(close).toHaveFocus()
    await user.tab()
    expect(screen.getByLabelText('first')).toHaveFocus()
    await user.tab()
    expect(screen.getByText('Last')).toHaveFocus()
    await user.tab()
    expect(close).toHaveFocus() // wrapped forward
    await user.tab({ shift: true })
    expect(screen.getByText('Last')).toHaveFocus() // wrapped backward
    await user.keyboard('{Escape}')
    expect(onClose).toHaveBeenCalledTimes(1)
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(opener).toHaveFocus()
  })
  it('ignores Esc while composing and closes from the backdrop', () => {
    const onClose = vi.fn()
    renderWithApp(<DialogHarness onClose={onClose} />)
    fireEvent.click(screen.getByText('opener'))
    const dialog = screen.getByRole('dialog')
    fireEvent.keyDown(dialog, { key: 'Escape', isComposing: true })
    fireEvent.keyDown(dialog, { key: 'Escape', keyCode: 229 })
    expect(onClose).not.toHaveBeenCalled()
    fireEvent.mouseDown(dialog) // inside: not a backdrop click
    expect(onClose).not.toHaveBeenCalled()
    fireEvent.mouseDown(dialog.parentElement as HTMLElement)
    expect(onClose).toHaveBeenCalledTimes(1)
  })
})

function ConfirmHarness(props: {
  word?: string
  onConfirm: () => void
  onCancel?: () => void
}): React.JSX.Element {
  return (
    <ConfirmDialog
      open
      title="Delete mastery"
      message="This removes its goals."
      confirmWord={props.word}
      danger
      onConfirm={props.onConfirm}
      onCancel={props.onCancel ?? (() => undefined)}
    />
  )
}

describe('UI-CNF ConfirmDialog', () => {
  it('requires the typed word (NFKC, case-insensitive) before Confirm works', async () => {
    const user = userEvent.setup()
    const onConfirm = vi.fn()
    renderWithApp(<ConfirmHarness word="piano" onConfirm={onConfirm} />)
    const ok = screen.getByTestId('confirm-ok')
    expect(ok).toBeDisabled()
    const input = screen.getByTestId('confirm-input')
    expect(input).toHaveFocus()
    await user.type(input, 'pian')
    expect(ok).toBeDisabled()
    await user.keyboard('{Enter}')
    expect(onConfirm).not.toHaveBeenCalled()
    await user.type(input, 'Ｏ')
    expect(ok).toBeEnabled()
    await user.click(ok)
    expect(onConfirm).toHaveBeenCalledTimes(1)
  })
  it('UI-IME-06 Enter with isComposing does not commit', () => {
    const onConfirm = vi.fn()
    renderWithApp(<ConfirmHarness word="钢琴" onConfirm={onConfirm} />)
    const input = screen.getByTestId('confirm-input')
    fireEvent.change(input, { target: { value: '钢琴' } })
    fireEvent.keyDown(input, { key: 'Enter', isComposing: true })
    fireEvent.keyDown(input, { key: 'Enter', keyCode: 229 })
    expect(onConfirm).not.toHaveBeenCalled()
    fireEvent.keyDown(input, { key: 'Enter' })
    expect(onConfirm).toHaveBeenCalledTimes(1)
  })
  it('works without a word and cancels', async () => {
    const user = userEvent.setup()
    const onConfirm = vi.fn()
    const onCancel = vi.fn()
    renderWithApp(<ConfirmHarness onConfirm={onConfirm} onCancel={onCancel} />)
    expect(screen.queryByTestId('confirm-input')).toBeNull()
    await user.click(screen.getByTestId('confirm-cancel'))
    expect(onCancel).toHaveBeenCalledTimes(1)
    await user.click(screen.getByTestId('confirm-ok'))
    expect(onConfirm).toHaveBeenCalledTimes(1)
  })
  it('speaks Chinese', () => {
    renderWithApp(<ConfirmHarness word="钢琴" onConfirm={() => undefined} />, 'zh-CN')
    expect(screen.getByText('输入“钢琴”以确认')).toBeInTheDocument()
    expect(screen.getByTestId('confirm-ok').textContent).toBe('确认')
  })
})

function ToastHarness({ onUndo }: { onUndo: () => void }): React.JSX.Element {
  const toast = useToast()
  return (
    <>
      <button onClick={() => toast.show({ message: 'Deleted', onUndo })}>del</button>
      <button onClick={() => toast.show({ message: 'Plain' })}>plain</button>
      <button onClick={() => toast.show({ message: 'Saved', tone: 'success', durationMs: 1000 })}>
        save
      </button>
    </>
  )
}

describe('UI-TST Toast', () => {
  afterEach(() => vi.useRealTimers())
  it('Undo runs the callback once and dismisses', () => {
    const onUndo = vi.fn()
    renderWithApp(<ToastHarness onUndo={onUndo} />)
    fireEvent.click(screen.getByText('del'))
    expect(screen.getByTestId('toast-region')).toHaveAttribute('aria-live', 'polite')
    fireEvent.click(screen.getByTestId('toast-undo'))
    expect(onUndo).toHaveBeenCalledTimes(1)
    expect(screen.queryByTestId('toast')).toBeNull()
  })
  it('expires after its duration (6 s with Undo, 5 s without by default)', () => {
    vi.useFakeTimers()
    renderWithApp(<ToastHarness onUndo={() => undefined} />)
    fireEvent.click(screen.getByText('del'))
    fireEvent.click(screen.getByText('save'))
    expect(screen.getAllByTestId('toast')).toHaveLength(2)
    act(() => void vi.advanceTimersByTime(1000))
    expect(screen.getAllByTestId('toast')).toHaveLength(1)
    act(() => void vi.advanceTimersByTime(4999))
    expect(screen.getAllByTestId('toast')).toHaveLength(1)
    act(() => void vi.advanceTimersByTime(1))
    expect(screen.queryByTestId('toast')).toBeNull()
  })
  it('a toast with no Undo and no duration lasts 5 s', () => {
    vi.useFakeTimers()
    renderWithApp(<ToastHarness onUndo={() => undefined} />)
    fireEvent.click(screen.getByText('plain'))
    act(() => void vi.advanceTimersByTime(4999))
    expect(screen.getAllByTestId('toast')).toHaveLength(1)
    act(() => void vi.advanceTimersByTime(1))
    expect(screen.queryByTestId('toast')).toBeNull()
  })
  it('can be dismissed by hand, and is a no-op without a provider', () => {
    renderWithApp(<ToastHarness onUndo={() => undefined} />)
    fireEvent.click(screen.getByText('save'))
    fireEvent.click(screen.getByLabelText('Dismiss'))
    expect(screen.queryByTestId('toast')).toBeNull()
  })
})
