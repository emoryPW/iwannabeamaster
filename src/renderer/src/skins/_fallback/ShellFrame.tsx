// Fallback ShellFrame: today's DOM, positioned from props (SK 4.3, SK 6). Ignores `hud`.
import type { ShellFrameProps } from '../types'

function ShellFrame({
  title,
  nav,
  timer,
  celebrations,
  status,
  overlays,
  children
}: ShellFrameProps): React.JSX.Element {
  return (
    <>
      <div className="flex h-full bg-paper text-ink">
        <aside className="flex w-52 shrink-0 flex-col gap-4 border-r border-line bg-paper-raised p-3">
          <h1 className="px-2 pt-1 text-base font-semibold">{title}</h1>
          {nav}
        </aside>
        <div className="flex min-w-0 flex-1 flex-col">
          <header
            className="flex items-center gap-4 border-b border-line px-4 py-2"
            data-testid="app-header"
          >
            {timer}
            {celebrations}
            <div className="ml-auto">{status}</div>
          </header>
          <main className="min-h-0 flex-1 overflow-auto p-6">{children}</main>
        </div>
      </div>
      {overlays}
    </>
  )
}

export const part = { name: 'ShellFrame', component: ShellFrame }
