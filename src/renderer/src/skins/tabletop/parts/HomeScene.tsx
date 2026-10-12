// Tabletop HomeScene: the night camp. The art is one static svg (moon, hills, pines, the red tent with its banner, a d20
// and a compass rose, the campfire and a woodpile with one log per log of the chain); the adventurer, the torch, the
// signpost board, the "+N logs" badge, the rest tokens and every word are HTML over it, placed in percent of the art box.
// No animation.
import { useTranslation } from 'react-i18next'
import { campfireLogs } from '@core/views/questLists'
import { MasteryPortrait, RestTokens, StreakEmblem } from '../../parts'
import type { HomeSceneProps } from '../../types'
import { litCount, logPile, logsToGo } from '../model'
import { Backdrop } from '../scene/Backdrop'
import { FIRE, SIGN, TORCH, box, heroBox, pctX, pctY } from '../scene/layout'

function HomeScene({
  view,
  labels,
  onOpenMastery,
  invitationTestId
}: HomeSceneProps): React.JSX.Element {
  const { t } = useTranslation('skin-tabletop')
  const { hero, streak, tokens } = view
  // No mastery (the empty profile): flat silhouette, no logs, no signpost, an unlit fire.
  const empty = hero.masteryId === ''
  const logs = empty ? [] : logPile(streak.days, streak.best)
  const lit = litCount(streak.days, streak.best)
  const toGo = empty ? 0 : logsToGo(streak.days, streak.best)
  const perLog = campfireLogs(streak.days, streak.best).perLog
  const fire = empty
    ? labels.fire
    : streak.days === 0 && streak.best === 0
      ? t('camp.fireNone')
      : streak.days >= streak.best
        ? t('camp.fireBest', { count: lit })
        : t('camp.fire', { count: lit, more: streak.best - streak.days, best: streak.best })
  const perLogText = !empty && perLog > 1 ? t('camp.perLog', { count: perLog }) : null
  const hasSign = !empty && labels.signNext.length > 0
  return (
    <section data-testid="home-camp" aria-label={labels.title} className="tt-scene">
      <div className="tt-scene-bar">
        <h3 className="tt-scene-title">{labels.title}</h3>
        {labels.day ? <p className="tt-scene-day">{labels.day}</p> : null}
      </div>

      <div className="tt-scene-stage">
        <div className="tt-scene-box">
          <Backdrop
            logs={logs}
            flameLevel={streak.flameLevel}
            burning={!empty && streak.days > 0}
            post={hasSign}
          />

          {toGo > 0 ? (
            <span
              className="tt-scene-more"
              aria-hidden="true"
              title={t('camp.more', { count: toGo })}
              style={{ left: `${pctX(FIRE.x + 34)}%`, top: `${pctY(236)}%` }}
            >
              {`+${toGo}`}
            </span>
          ) : null}

          {empty ? null : (
            <span className="tt-scene-torch" style={box(TORCH.x, TORCH.y, TORCH.w, TORCH.h)}>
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
              className="tt-scene-hero"
              style={heroBox()}
              aria-hidden="true"
            >
              <MasteryPortrait hero={null} size="hero" />
            </span>
          ) : (
            <button
              type="button"
              data-testid="home-camp-hero"
              className="tt-scene-hero"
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
              className="tt-scene-sign"
              style={{ left: `${pctX(SIGN.x)}%`, top: `${pctY(SIGN.plateBottom)}%` }}
            >
              <span>{labels.signNext}</span>
              {labels.signLeft ? <span>{labels.signLeft}</span> : null}
            </div>
          ) : null}
        </div>

        {tokens && tokens.cap > 0 ? (
          <span className="tt-scene-tokens" aria-hidden={labels.tokens ? undefined : true}>
            <RestTokens
              count={tokens.count}
              cap={tokens.cap}
              size="scene"
              label={labels.tokens ?? labels.title}
            />
          </span>
        ) : null}
      </div>

      <div className="tt-scene-caption">
        <p data-testid="camp-fire" className="tt-scene-fire" title={labels.flame}>
          {fire}
          {perLogText ? (
            <span data-testid="camp-per-log" className="tt-scene-perlog">
              {` ${perLogText}`}
            </span>
          ) : null}
        </p>
        {labels.invitation ? (
          <p data-testid={invitationTestId ?? 'camp-invitation'} className="tt-scene-invite">
            {labels.invitation}
          </p>
        ) : null}
      </div>
    </section>
  )
}

export const part = { name: 'HomeScene', component: HomeScene }
