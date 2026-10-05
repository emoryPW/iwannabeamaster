import { createContext, useCallback, useContext, useMemo, useState } from 'react'

const NBSP = String.fromCharCode(160)
type Politeness = 'polite' | 'assertive'
type Announce = (message: string, politeness?: Politeness) => void

const AnnouncerContext = createContext<Announce>(() => undefined)

/** `announce("Timer stopped")` speaks through a visually hidden aria-live region. */
export function useAnnounce(): Announce {
  return useContext(AnnouncerContext)
}

export function LiveAnnouncer({ children }: { children?: React.ReactNode }): React.JSX.Element {
  const [polite, setPolite] = useState('')
  const [assertive, setAssertive] = useState('')
  const announce = useCallback<Announce>((message, politeness = 'polite') => {
    // Alternate a trailing no-break space so an identical message is announced again.
    const bump = (prev: string): string => (prev === message ? message + NBSP : message)
    if (politeness === 'assertive') setAssertive(bump)
    else setPolite(bump)
  }, [])
  const value = useMemo(() => announce, [announce])
  return (
    <AnnouncerContext.Provider value={value}>
      {children}
      <div className="sr-only" aria-live="polite" data-testid="live-polite">
        {polite}
      </div>
      <div className="sr-only" aria-live="assertive" data-testid="live-assertive">
        {assertive}
      </div>
    </AnnouncerContext.Provider>
  )
}
