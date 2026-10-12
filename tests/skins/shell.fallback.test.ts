// @vitest-environment jsdom
// SKN-10 (fallback frame): the real Shell on the base parts passes ShellContract.
import { createElement } from 'react'
import { screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { createRouter } from '@renderer/app/router'
import { defaultRoutes } from '@renderer/app/routes'
import { Shell } from '@renderer/app/Shell'
import { createTestCore, renderWithCore } from '@renderer/data/testing'
import '../setup-renderer'
import { assertShellContract } from './shellContract'

describe('SKN-10 shell contract on the fallback frame', () => {
  beforeEach(() => {
    window.location.hash = '#/settings'
  })
  afterEach(() => {
    window.location.hash = ''
  })

  it('keeps the landmarks, ids and one h1 without a SkinProvider', async () => {
    const router = createRouter({ routes: defaultRoutes })
    renderWithCore(createElement(Shell, { router }), { core: createTestCore({ demo: true }) })
    await waitFor(() => expect(screen.getByTestId('nav-settings')).toBeInTheDocument())
    expect(() => assertShellContract(document.body, 'settings')).not.toThrow()
    expect(document.querySelector('[data-testid="skip-main"]')).toBeNull()
  })

  it('the helper fails on a broken shell', () => {
    document.body.innerHTML = '<h1>a</h1><h1>b</h1>'
    expect(() => assertShellContract()).toThrow(/one h1/)
  })
})
