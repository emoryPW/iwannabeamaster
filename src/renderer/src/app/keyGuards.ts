// Keyboard shortcut guards (map/shell-ui R10): when a global key must stay out of the way.

const TAGS = /^(input|textarea|select|button|a|summary)$/i
const ROLES =
  /^(button|link|tab|checkbox|switch|menuitem|option|combobox|textbox|treeitem|row|gridcell|radio|slider|menuitemradio)$/

/** True when the focused element uses Space itself (typing, activating a control). */
export function takesSpace(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false
  if (target.isContentEditable) return true
  return TAGS.test(target.tagName) || ROLES.test(target.getAttribute('role') ?? '')
}

/** True when the focused element is a text field. */
export function isTyping(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false
  if (target.isContentEditable) return true
  if (/^(textarea|select)$/i.test(target.tagName)) return true
  if (/^input$/i.test(target.tagName)) {
    const t = (target as HTMLInputElement).type
    return !/^(checkbox|radio|button|submit|reset|range|color|file|image)$/i.test(t)
  }
  return /^(textbox|combobox|searchbox|spinbutton)$/.test(target.getAttribute('role') ?? '')
}

export const modalOpen = (): boolean => document.querySelector('[aria-modal="true"]') != null

export const composing = (e: KeyboardEvent): boolean => e.isComposing || e.keyCode === 229

function comboboxOpen(): boolean {
  return document.querySelector('[role="combobox"][aria-expanded="true"]') != null
}

/** A plain single-key shortcut may fire. */
export function shortcutAllowed(e: KeyboardEvent): boolean {
  if (e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return false
  if (e.repeat || e.defaultPrevented) return false
  if (isTyping(e.target) || composing(e)) return false
  return !modalOpen() && !comboboxOpen()
}
