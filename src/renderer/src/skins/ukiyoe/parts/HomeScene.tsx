// Ukiyo-e HomeScene: the teahouse by the waves. The art is one static svg (Fuji, kasumi, sea, pine, teahouse and a
// string of lanterns, one per log of the chain); the traveller, the lantern at the door, the signpost plate, the rest
// seals and every word are HTML over it, placed in percent of the art box. No animation.
import { useTranslation } from 'react-i18next'
import { campfireLogs } from '@core/views/questLists'
import { MasteryPortrait, RestTokens, StreakEmblem } from '../../parts'
import type { HomeSceneProps } from '../../types'
import { lanternRow, litCount, seedOf } from '../model'
import { Backdrop } from '../scene/Backdrop'
import { POST, SIGN, box, heroBox, pctX, pctY } from '../scene/layout'

function HomeScene({
  view,
  labels,
  onOpenMastery,
  invitationTestId
}: HomeSceneProps): React.JSX.Element {
  const { t } = useTranslation('skin-ukiyoe')
  const { hero, streak, tokens } = view
  // No mastery (the empty profile): flat silhouette, no lanterns, no signpost.
  const empty = hero.masteryId === ''
  const lanterns = empty ? [] : lanternRow(streak.days, streak.best)
  const lit = litCount(streak.days, streak.best)
  const perLog = campfireLogs(streak.days, streak.best).perLog
  const fire = empty
    ? labels.fire
    : streak.days === 0 && streak.best === 0
      ? t('teahouse.fireNone')
      : streak.days >= streak.best
        ? t('teahouse.fireBest', { count: lit })
        : t('teahouse.fire', { count: lit, more: streak.best - streak.days, best: streak.best })
  const perLogText = !empty && perLog > 1 ? t('teahouse.perLog', { count: perLog }) : null
  const hasSign = !empty && labels.signNext.length > 0
  return (
    <section data-testid="home-camp" aria-label={labels.title} className="uk-scene">
      <div className="uk-scene-stage">
        <div className="uk-scene-box">
          <Backdrop
            seed={seedOf(hero.masteryId)}
            lanterns={lanterns}
            flameLevel={streak.flameLevel}
            post={hasSign}
          />

          {empty ? null : (
            <span className="uk-scene-door" style={box(252, 246, 24, 29)}>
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
              className="uk-scene-hero"
              style={heroBox()}
              aria-hidden="true"
            >
              <MasteryPortrait hero={null} size="hero" />
            </span>
          ) : (
            <button
              type="button"
              data-testid="home-camp-hero"
              className="uk-scene-hero"
              aria-label={labels.hero}
              style={heroBox()}
              onClick={() => onOpenMastery?.(hero.masteryId)}
            >
              <MasteryPortrait hero={hero} size="hero" />
            </button>
          )}

          {hasSign ? (
            <div
              data-testid="camp-sign"
              className="uk-scene-sign"
              style={{ left: `${pctX(SIGN.x)}%`, top: `${pctY(POST.plateBottom)}%` }}
            >
              <span>{labels.signNext}</span>
              {labels.signLeft ? <span>{labels.signLeft}</span> : null}
            </div>
          ) : null}
        </div>

        <div className="uk-scene-head">
          <h3 className="uk-scene-title">{labels.title}</h3>
          {labels.day ? <p className="uk-scene-day">{labels.day}</p> : null}
        </div>

        {tokens && tokens.cap > 0 ? (
          <span className="uk-scene-tokens" aria-hidden={labels.tokens ? undefined : true}>
            <RestTokens
              count={tokens.count}
              cap={tokens.cap}
              size="scene"
              label={labels.tokens ?? labels.title}
            />
          </span>
        ) : null}
      </div>

      <div className="uk-scene-caption">
        <p data-testid="camp-fire" className="uk-scene-fire" title={labels.flame}>
          {fire}
          {perLogText ? (
            <span data-testid="camp-per-log" className="uk-scene-perlog">
              {` ${perLogText}`}
            </span>
          ) : null}
        </p>
        {labels.invitation ? (
          <p data-testid={invitationTestId ?? 'camp-invitation'} className="uk-scene-invite">
            {labels.invitation}
          </p>
        ) : null}
      </div>
    </section>
  )
}

export const part = { name: 'HomeScene', component: HomeScene }
