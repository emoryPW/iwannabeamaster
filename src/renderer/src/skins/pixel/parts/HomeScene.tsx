// Pixel HomeScene (scr/home 1.1): the camp. One canvas for sky, hills, pines and grass, SVG sprites
// at the anchors (fire, hero, tent, sign) and HTML chips for every word. Drawn once per size.
import { useEffect, useRef, useState } from 'react'
import { campfireLogs } from '@core/views/questLists'
import { PixelCanvas, type DrawFn } from '../../_kit/PixelCanvas'
import { PixelSprite } from '../../_kit/PixelSprite'
import { MasteryPortrait, RestTokens, StreakEmblem } from '../../parts'
import type { HomeSceneProps } from '../../types'
import { measureArtPx } from '../camp/artPx'
import { CampChip } from '../camp/Chips'
import { FireSite } from '../camp/Fire'
import { ANCHORS, CAMP_H, FEET_Y, PIT_Y, TENT, anchorX, drawCamp } from '../camp/drawCamp'

const MIN_W = 256
const MAX_W = 520
const DEFAULT_W = 322
const art = (n: number): string => `calc(${n} * var(--px))`

function seedOf(id: string): number {
  let h = 7
  for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0
  return h % 100000
}

/** Inner width of the window in art px, clamped to 256 to 520; the default while nothing is measured. */
function useSceneWidth(): [React.RefObject<HTMLElement | null>, number] {
  const ref = useRef<HTMLElement | null>(null)
  const [w, setW] = useState(DEFAULT_W)
  useEffect(() => {
    const el = ref.current
    if (!el || typeof ResizeObserver === 'undefined') return undefined
    const measure = (): void => {
      const px = measureArtPx(el)
      const next = Math.round(el.clientWidth / px)
      if (next > 0) setW(Math.min(MAX_W, Math.max(MIN_W, next)))
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  return [ref, w]
}

export interface CampSceneProps extends HomeSceneProps {
  /** Inner width in art px (256 to 520). */
  w: number
  sceneRef?: React.Ref<HTMLElement>
}

/** The scene at an explicit width: HomeScene measures, the gallery and tests pass the width in. */
export function CampScene({
  view,
  labels,
  onOpenMastery,
  invitationTestId,
  w,
  sceneRef
}: CampSceneProps): React.JSX.Element {
  const { hero, streak, tokens } = view
  // No mastery (the empty profile): cloth silhouette, unlit pit, tent; no sign, no flame emblem.
  const empty = hero.masteryId === ''
  const rank = hero.rankIndex
  const seed = seedOf(hero.masteryId)
  const draw: DrawFn = (ctx, a) =>
    drawCamp(ctx, { w: a.w, h: a.h, seed, rank, flameLevel: streak.flameLevel })
  const logs = campfireLogs(streak.days, streak.best)
  const fireX = anchorX(w, ANCHORS.fire)
  const heroX = anchorX(w, ANCHORS.hero)
  const tentX = anchorX(w, ANCHORS.tent)
  const signX = anchorX(w, ANCHORS.sign)
  const pitY = PIT_Y
  const bedrolls = tokens ? tokens.cap : 0
  return (
    <section
      ref={sceneRef}
      data-testid="home-camp"
      aria-label={labels.title}
      className="pq-camp"
      style={{ height: art(CAMP_H) }}
    >
      <PixelCanvas
        width={w}
        height={CAMP_H}
        draw={draw}
        version={(seed * 16 + rank) * 8 + streak.flameLevel}
        className="pq-camp-canvas"
      />

      <span className="pq-camp-obj" style={{ left: art(fireX), top: art(pitY) }}>
        <FireSite
          lit={logs.lit}
          half={logs.half}
          ghost={logs.ghost}
          bounds={{ left: -fireX, right: w - fireX }}
        >
          {empty ? null : (
            <StreakEmblem
              days={streak.days}
              best={streak.best}
              flameLevel={streak.flameLevel}
              size="scene"
              labels={{
                days: String(streak.days),
                best: null,
                flame: labels.flame ?? labels.fire
              }}
            />
          )}
        </FireSite>
      </span>

      {empty ? (
        <span
          data-testid="home-camp-silhouette"
          className="pq-camp-hero"
          style={{ left: art(heroX - 24), top: art(FEET_Y - 72) }}
          aria-hidden="true"
        >
          <MasteryPortrait hero={null} size="hero" />
        </span>
      ) : (
        <button
          type="button"
          data-testid="home-camp-hero"
          className="pq-camp-hero"
          aria-label={labels.hero}
          style={{ left: art(heroX - 24), top: art(FEET_Y - 72) }}
          onClick={() => onOpenMastery?.(hero.masteryId)}
        >
          <MasteryPortrait hero={hero} size="hero" />
        </button>
      )}

      <span
        className="pq-camp-obj pq-camp-tent"
        style={{ left: art(tentX - 16), top: art(FEET_Y - 32) }}
      >
        <PixelSprite grid={TENT} ramp="t3" />
        {tokens && bedrolls > 0 ? (
          <span className="pq-camp-bedrolls" aria-hidden={labels.tokens ? undefined : true}>
            <RestTokens
              count={tokens.count}
              cap={tokens.cap}
              size="scene"
              label={labels.tokens ?? labels.title}
            />
          </span>
        ) : null}
      </span>

      {empty ? null : (
        <>
          <span
            className="pq-camp-obj pq-camp-post"
            style={{ left: art(signX - 1), top: art(FEET_Y - 24) }}
            aria-hidden="true"
          />
          <CampChip
            testId="camp-sign"
            tone="sign"
            align="center"
            x={signX}
            y={FEET_Y - 40}
            maxWidth={72}
            lines={[
              { text: labels.signNext, tone: 'ink' },
              { text: labels.signLeft, tone: 'ink' }
            ]}
          />
        </>
      )}

      <CampChip
        tone="panel"
        x={4}
        y={4}
        lines={[
          { text: labels.title, heading: true, tone: 'white' },
          { text: labels.day, tone: 'silver' }
        ]}
      />
      <CampChip
        tone="panel"
        x={4}
        y={4}
        valign="bottom"
        maxWidth={Math.max(120, Math.round(w * 0.62))}
        lines={[
          { text: labels.fire, tone: 'white', testId: 'camp-fire' },
          { text: labels.perLog ?? '', tone: 'silver', testId: 'camp-per-log' },
          {
            text: labels.invitation ?? '',
            tone: 'lime',
            testId: invitationTestId ?? 'camp-invitation'
          }
        ]}
      />
    </section>
  )
}

function HomeScene(props: HomeSceneProps): React.JSX.Element {
  const [ref, w] = useSceneWidth()
  return <CampScene {...props} w={w} sceneRef={ref} />
}

export const part = { name: 'HomeScene', component: HomeScene }
