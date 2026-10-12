// Danqing HomeScene: the mountain pavilion handscroll. The painting is a replaceable art slot (a reviewed raster, else the
// vector scenery); the lantern ropes with one lantern per log of the chain are always vector over it. The scholar, the
// pavilion lantern, the signpost tablet, the rest tokens and every word are HTML, placed in percent of the art box.
import { useTranslation } from 'react-i18next'
import { campfireLogs } from '@core/views/questLists'
import { ArtSlot } from '../../_kit/ArtSlot'
import { MasteryPortrait, RestTokens, StreakEmblem } from '../../parts'
import type { HomeSceneProps } from '../../types'
import { lanternRow, litCount } from '../model'
import { ARTWORK } from '../assets/artwork'
import { Lights, Scenery } from '../scene/Backdrop'
import { SIGN, heroBox, lampBox, pctX, pctY } from '../scene/layout'

function HomeScene({
  view,
  labels,
  onOpenMastery,
  invitationTestId
}: HomeSceneProps): React.JSX.Element {
  const { t } = useTranslation('skin-danqing')
  const { hero, streak, tokens } = view
  // No mastery (the empty profile): flat silhouette, no lanterns, no signpost.
  const empty = hero.masteryId === ''
  const lanterns = empty ? [] : lanternRow(streak.days, streak.best)
  const lit = litCount(streak.days, streak.best)
  const perLog = campfireLogs(streak.days, streak.best).perLog
  const fire = empty
    ? labels.fire
    : streak.days === 0 && streak.best === 0
      ? t('pavilion.fireNone')
      : streak.days >= streak.best
        ? t('pavilion.fireBest', { count: lit })
        : t('pavilion.fire', { count: lit, more: streak.best - streak.days, best: streak.best })
  const perLogText = !empty && perLog > 1 ? t('pavilion.perLog', { count: perLog }) : null
  const hasSign = !empty && labels.signNext.length > 0
  return (
    <section data-testid="home-camp" aria-label={labels.title} className="dq-scene">
      <div className="dq-scene-head">
        <h3 className="dq-scene-title">{t('pavilion.title')}</h3>
        {labels.day ? <p className="dq-scene-day">{labels.day}</p> : null}
        {tokens && tokens.cap > 0 ? (
          <span className="dq-scene-tokens" aria-hidden={labels.tokens ? undefined : true}>
            <RestTokens
              count={tokens.count}
              cap={tokens.cap}
              size="scene"
              label={labels.tokens ?? labels.title}
            />
          </span>
        ) : null}
      </div>

      <div className="dq-scene-stage">
        <div className="dq-scene-box">
          <ArtSlot
            id="danqing.home"
            src={ARTWORK.home}
            fallback={<Scenery />}
            className="dq-scene-slot"
          />
          <Lights lanterns={lanterns} post={hasSign} lampLit={!empty && streak.days > 0} />

          {empty ? null : (
            <span className="dq-scene-lamp" style={lampBox()}>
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
              className="dq-scene-hero"
              style={heroBox()}
              aria-hidden="true"
            >
              <MasteryPortrait hero={null} size="hero" />
            </span>
          ) : (
            <button
              type="button"
              data-testid="home-camp-hero"
              className="dq-scene-hero"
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
              className="dq-scene-sign"
              style={{ left: `${pctX(SIGN.x)}%`, top: `${pctY(SIGN.bottom)}%` }}
            >
              <span>{labels.signNext}</span>
              {labels.signLeft ? <span>{labels.signLeft}</span> : null}
            </div>
          ) : null}
        </div>
      </div>
      <div className="dq-scene-caption">
        <p data-testid="camp-fire" className="dq-scene-fire" title={labels.flame}>
          {fire}
          {perLogText ? (
            <span data-testid="camp-per-log" className="dq-scene-perlog">
              {` ${perLogText}`}
            </span>
          ) : null}
        </p>
        {labels.invitation ? (
          <p data-testid={invitationTestId ?? 'camp-invitation'} className="dq-scene-invite">
            {labels.invitation}
          </p>
        ) : null}
      </div>
    </section>
  )
}

export const part = { name: 'HomeScene', component: HomeScene }
