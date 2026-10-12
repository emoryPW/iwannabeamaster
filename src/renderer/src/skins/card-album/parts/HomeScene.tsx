// Card album HomeScene: the hero as a collectible card on a dark presentation surface. Anatomy, top to bottom: a name
// bar (the real hero title, the chain day), an inset illustration window and a description strip (the real fire, per-log
// and invitation lines, and the mastery's own id as the card's small code). The window holds one static vector painting
// (or the reviewed raster in its ArtSlot, scenery only) and a rail of logs, one per log of the chain; the flame (the
// chain), the adventurer (live vector, cosmetics always on top of any portrait art), the signpost plate, the rest gems
// and every word are HTML over it, placed in percent of the art box. No animation, no invented rarity or number.
import { MasteryPortrait, RestTokens, StreakEmblem } from '../../parts'
import type { HomeSceneProps } from '../../types'
import { logRow } from '../model'
import { ArtSlot } from '../../_kit/ArtSlot'
import { ARTWORK } from '../assets/artwork'
import { Backdrop } from '../scene/Backdrop'
import { LogRail } from '../scene/LogRail'
import { flameBox, heroBox } from '../scene/layout'

function HomeScene({
  view,
  labels,
  onOpenMastery,
  invitationTestId
}: HomeSceneProps): React.JSX.Element {
  const { hero, streak, tokens } = view
  // No mastery (the empty profile): flat silhouette, no logs, no flame, no signpost.
  const empty = hero.masteryId === ''
  const logs = empty ? [] : logRow(streak.days, streak.best)
  const perLogText = empty ? null : labels.perLog
  const hasSign = !empty && labels.signNext.length > 0
  // The card's name is the hero's own title (the empty profile has none: the camp title stands in). The code is the
  // tail of the real mastery id: stable for that mastery, never a counter or a rarity.
  const name = empty || hero.title === '' ? labels.title : hero.title
  const code = empty ? null : hero.masteryId.slice(-6).toUpperCase()
  return (
    <section data-testid="home-camp" aria-label={labels.title} className="ca-camp">
      <div className="ca-scene-head">
        <h3
          className="ca-scene-title"
          data-testid="camp-card-name"
          title={empty || hero.title === '' ? undefined : hero.title}
        >
          {name}
        </h3>
        {labels.day ? <p className="ca-scene-day">{labels.day}</p> : null}
      </div>
      <div className="ca-scene-stage">
        <div className="ca-scene-box">
          <ArtSlot
            id="card-album.home"
            src={ARTWORK.home}
            className="ca-scene-slot"
            fallback={<Backdrop flameLevel={streak.flameLevel} />}
          />
          <LogRail logs={logs} />

          {empty ? null : (
            <span className="ca-scene-fire" style={flameBox()}>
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
            </span>
          )}

          {empty ? (
            <span
              data-testid="home-camp-silhouette"
              className="ca-scene-hero"
              style={heroBox()}
              aria-hidden="true"
            >
              <MasteryPortrait hero={null} size="hero" />
            </span>
          ) : (
            <button
              type="button"
              data-testid="home-camp-hero"
              className="ca-scene-hero"
              aria-label={labels.hero}
              style={heroBox()}
              onClick={() => onOpenMastery?.(hero.masteryId)}
            >
              <MasteryPortrait hero={hero} size="hero" />
            </button>
          )}

          {hasSign ? (
            <div data-testid="camp-sign" className="ca-scene-sign">
              <div className="ca-scene-plate">
                <span>{labels.signNext}</span>
                {labels.signLeft ? <span>{labels.signLeft}</span> : null}
              </div>
              <span className="ca-scene-post" aria-hidden="true" />
            </div>
          ) : null}
        </div>

        {tokens && tokens.cap > 0 ? (
          <span className="ca-scene-tokens" aria-hidden={labels.tokens ? undefined : true}>
            <RestTokens
              count={tokens.count}
              cap={tokens.cap}
              size="scene"
              label={labels.tokens ?? labels.title}
            />
          </span>
        ) : null}
      </div>

      <div className="ca-scene-caption">
        <p data-testid="camp-fire" className="ca-scene-fire-text" title={labels.flame}>
          {labels.fire}
          {perLogText ? (
            <span data-testid="camp-per-log" className="ca-scene-perlog">
              {` ${perLogText}`}
            </span>
          ) : null}
        </p>
        {labels.invitation ? (
          <p data-testid={invitationTestId ?? 'camp-invitation'} className="ca-scene-invite">
            {labels.invitation}
          </p>
        ) : null}
        {code ? (
          <span
            data-testid="camp-card-code"
            className="ca-scene-code"
            title={hero.masteryId}
            aria-hidden="true"
          >
            {code}
          </span>
        ) : null}
      </div>
    </section>
  )
}

export const part = { name: 'HomeScene', component: HomeScene }
