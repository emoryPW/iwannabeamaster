import type { ComponentType } from 'react'

export type SlotModules = Record<string, { default: ComponentType }>

// Every feature may add `header.tsx` (a header slot) and `host.tsx` (a dialog host); no registry to edit.
const headerModules = import.meta.glob<{ default: ComponentType }>('../features/*/header.tsx', {
  eager: true
})
const hostModules = import.meta.glob<{ default: ComponentType }>('../features/*/host.tsx', {
  eager: true
})

function renderAll(modules: SlotModules): React.JSX.Element {
  return (
    <>
      {Object.keys(modules)
        .sort()
        .map((path) => {
          const Slot = modules[path]?.default
          return Slot ? <Slot key={path} /> : null
        })}
    </>
  )
}

// Renders every features/<name>/header.tsx (flame, Steam dot ...).
export function HeaderSlots({
  modules = headerModules
}: {
  modules?: SlotModules
}): React.JSX.Element {
  return (
    <div className="flex items-center gap-3" data-testid="header-slots">
      {renderAll(modules)}
    </div>
  )
}

// Renders every features/<name>/host.tsx (dialogs a feature opens from anywhere).
export function DialogHosts({
  modules = hostModules
}: {
  modules?: SlotModules
}): React.JSX.Element {
  return <div data-testid="dialog-hosts">{renderAll(modules)}</div>
}
