import { afterEach, vi } from 'vitest'
import { cleanup } from '@testing-library/react'
import '@testing-library/jest-dom/vitest'

afterEach(() => cleanup()) // required because vitest globals are off

if (typeof window.matchMedia !== 'function') {
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    writable: true,
    value: (query: string): MediaQueryList => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(() => false)
    })
  })
}

class NoopObserver {
  observe(): void {}
  unobserve(): void {}
  disconnect(): void {}
  takeRecords(): unknown[] {
    return []
  }
}
if (typeof globalThis.ResizeObserver === 'undefined') {
  globalThis.ResizeObserver = NoopObserver
}
if (typeof globalThis.IntersectionObserver === 'undefined') {
  globalThis.IntersectionObserver = NoopObserver as unknown as typeof IntersectionObserver
}

Element.prototype.scrollIntoView = vi.fn()

// jsdom prints "not implemented" for canvas; give it a 2D stub.
const ctx2d = new Proxy(
  {},
  {
    get: (_t, prop) =>
      prop === 'canvas'
        ? undefined
        : prop === 'measureText'
          ? () => ({ width: 0 })
          : () => undefined,
    set: () => true
  }
)
HTMLCanvasElement.prototype.getContext = vi.fn((type: string) =>
  type === '2d' ? ctx2d : null
) as unknown as HTMLCanvasElement['getContext']

if (typeof globalThis.crypto?.randomUUID !== 'function') {
  const bytes = (): string =>
    '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, (c) =>
      (Number(c) ^ (Math.floor(Math.random() * 256) & (15 >> (Number(c) / 4)))).toString(16)
    )
  Object.defineProperty(globalThis, 'crypto', {
    configurable: true,
    value: { ...(globalThis.crypto ?? {}), randomUUID: bytes }
  })
}
