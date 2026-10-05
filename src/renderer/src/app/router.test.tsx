import { act, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  buildHash,
  createRouter,
  matchRoute,
  navigate,
  parseHash,
  useRoute,
  type RouteTable
} from './router'

function Home(): React.JSX.Element {
  return <p>home page</p>
}
function Plan(): React.JSX.Element {
  const { query } = useRoute()
  return <p>plan page {JSON.stringify(query)}</p>
}
function Mastery(): React.JSX.Element {
  const { params } = useRoute()
  return <p>mastery {params.id}</p>
}
const routes: RouteTable = { home: Home, plan: Plan, 'mastery/:id': Mastery }

function mount(onRouteRendered?: () => void): ReturnType<typeof render> {
  const { Provider, Outlet } = createRouter({ routes })
  return render(
    <Provider onRouteRendered={onRouteRendered}>
      <Outlet />
    </Provider>
  )
}

describe('RTR-01 parse and match', () => {
  it('parses the path and exposes the query separately', () => {
    expect(parseHash('')).toEqual({ path: 'home', query: {} })
    expect(parseHash('#/plan?demo=1&lang=zh-CN')).toEqual({
      path: 'plan',
      query: { demo: '1', lang: 'zh-CN' }
    })
    expect(parseHash('#/mastery/abc/')).toEqual({ path: 'mastery/abc', query: {} })
    expect(buildHash('plan', { a: 'b c' })).toBe('#/plan?a=b+c')
    expect(buildHash('/home')).toBe('#/home')
  })
  it('matches patterns, decodes params and reports unknown routes', () => {
    expect(matchRoute('#/plan?x=1', routes)).toMatchObject({ pattern: 'plan', query: { x: '1' } })
    expect(matchRoute('#/mastery/a%20b', routes)).toMatchObject({
      pattern: 'mastery/:id',
      name: 'mastery',
      params: { id: 'a b' }
    })
    expect(matchRoute('#/mastery/%E0%A4%A', routes).params.id).toBe('%E0%A4%A')
    expect(matchRoute('#/mastery', routes).pattern).toBeNull()
    expect(matchRoute('#/nope', routes)).toMatchObject({ pattern: null, name: 'nope' })
  })
})

describe('RTR-02 router with an injected route table', () => {
  beforeEach(() => {
    window.location.hash = '#/home'
  })
  afterEach(() => {
    window.location.hash = ''
  })

  it('renders the route, exposes ?query and reports the first render', async () => {
    window.location.hash = '#/plan?demo=1'
    const rendered = vi.fn()
    mount(rendered)
    expect(await screen.findByText(/plan page/)).toHaveTextContent('{"demo":"1"}')
    expect(rendered).toHaveBeenCalled()
  })

  it('follows navigate(), back and forward', async () => {
    mount()
    expect(await screen.findByText('home page')).toBeInTheDocument()
    act(() => navigate('plan?week=2'))
    expect(await screen.findByText(/plan page/)).toHaveTextContent('{"week":"2"}')
    act(() => navigate('#/mastery/m1'))
    expect(await screen.findByText('mastery m1')).toBeInTheDocument()
    act(() => window.history.back())
    await waitFor(() => expect(screen.getByText(/plan page/)).toBeInTheDocument())
    act(() => window.history.back())
    await waitFor(() => expect(screen.getByText('home page')).toBeInTheDocument())
    act(() => window.history.forward())
    await waitFor(() => expect(screen.getByText(/plan page/)).toBeInTheDocument())
  })

  it('an unknown route falls back to home without a new history entry', async () => {
    mount()
    await screen.findByText('home page')
    act(() => navigate('nowhere'))
    await waitFor(() => expect(window.location.hash).toBe('#/home'))
    expect(await screen.findByText('home page')).toBeInTheDocument()
  })

  it('navigate can replace the entry', async () => {
    mount()
    await screen.findByText('home page')
    act(() => navigate('#/plan', { replace: true }))
    expect(await screen.findByText(/plan page/)).toBeInTheDocument()
  })

  it('useRoute outside a provider throws', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    expect(() => render(<Plan />)).toThrow(/Provider/)
    spy.mockRestore()
  })
})
