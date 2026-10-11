// KEY-01: keyboard guards.
import { afterEach, describe, expect, it } from 'vitest'
import { composing, isTyping, modalOpen, shortcutAllowed, takesSpace } from './keyGuards'

const el = (tag: string, role?: string): HTMLElement => {
  const e = document.createElement(tag)
  if (role) e.setAttribute('role', role)
  document.body.append(e)
  return e
}
const key = (init: KeyboardEventInit, target?: HTMLElement): KeyboardEvent => {
  const e = new KeyboardEvent('keydown', { key: ' ', bubbles: true, ...init })
  Object.defineProperty(e, 'target', { value: target ?? document.body })
  return e
}

afterEach(() => {
  document.body.innerHTML = ''
})

describe('KEY-01 keyGuards', () => {
  it('takesSpace: old tags and roles plus the four new roles', () => {
    for (const t of ['input', 'textarea', 'select', 'button', 'a', 'summary'])
      expect(takesSpace(el(t))).toBe(true)
    for (const r of [
      'button',
      'link',
      'tab',
      'checkbox',
      'switch',
      'menuitem',
      'option',
      'combobox',
      'textbox',
      'treeitem',
      'row',
      'gridcell',
      'radio',
      'slider',
      'menuitemradio'
    ])
      expect(takesSpace(el('div', r))).toBe(true)
    expect(takesSpace(el('div'))).toBe(false)
    expect(takesSpace(null)).toBe(false)
  })

  it('isTyping: text fields only', () => {
    expect(isTyping(el('textarea'))).toBe(true)
    expect(isTyping(el('input'))).toBe(true)
    const cb = el('input') as HTMLInputElement
    cb.type = 'checkbox'
    expect(isTyping(cb)).toBe(false)
    expect(isTyping(el('div', 'textbox'))).toBe(true)
    expect(isTyping(el('div'))).toBe(false)
  })

  it('shortcutAllowed: modifier, repeat, IME, modal and open combobox block', () => {
    expect(shortcutAllowed(key({}))).toBe(true)
    expect(shortcutAllowed(key({ ctrlKey: true }))).toBe(false)
    expect(shortcutAllowed(key({ metaKey: true }))).toBe(false)
    expect(shortcutAllowed(key({ repeat: true }))).toBe(false)
    expect(shortcutAllowed(key({ isComposing: true }))).toBe(false)
    expect(composing(key({ keyCode: 229 }))).toBe(true)
    expect(shortcutAllowed(key({}, el('input')))).toBe(false)
    const cb = el('div', 'combobox')
    cb.setAttribute('aria-expanded', 'true')
    expect(shortcutAllowed(key({}))).toBe(false)
    cb.remove()
    const m = el('div')
    m.setAttribute('aria-modal', 'true')
    expect(modalOpen()).toBe(true)
    expect(shortcutAllowed(key({}))).toBe(false)
  })
})
