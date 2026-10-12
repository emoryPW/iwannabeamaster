// Tabletop HomeScene: the atlas plate. The main painting is the replaceable `tabletop.home` ArtSlot, a paper-coloured
// engraved map (vector fallback: coast, terrain, rivers, roads, towns, groves, compass; no words, no numbers). The live camp
// is a distinct inset mounted on the map at the lower left (about a third of its width): its scenery, the campfire and the
// woodpile (one log per log of the chain) are always vector, the adventurer, the torch and the "+N logs" badge are HTML
// placed in percent of the inset. The signpost board and the rest tokens are HTML on the map's margins; every word is HTML.
// No animation.
import { useTranslation } from 'react-i18next'
import { campfireLogs } from '@core/views/questLists'
import { MasteryPortrait, RestTokens, StreakEmblem } from '../../parts'
import type { HomeSceneProps } from '../../types'
import { litCount, logPile, logsToGo } from '../model'
import { ArtSlot } from '../../_kit/ArtSlot'
import { ARTWORK } from '../assets/artwork'
import { BackdropArt } from '../scene/Backdrop'
import { MapArt } from '../scene/MapArt'
import { CampLayer } from '../scene/CampLayer'
import { FIRE, TORCH, box, heroBox, pctX, pctY } from '../scene/layout'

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
          <div className="tt-scene-art" aria-hidden="true">
            <ArtSlot
              id="tabletop.home"
              src={ARTWORK.home}
              fallback={<MapArt />}
              className="tt-art-fill"
            />
          </div>

          <div className="tt-scene-inset" data-testid="home-camp-inset">
            <div className="tt-inset-art" aria-hidden="true">
              <BackdropArt />
              <CampLayer
                logs={logs}
                flameLevel={streak.flameLevel}
                burning={!empty && streak.days > 0}
              />
            </div>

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
          </div>

          {hasSign ? (
            <div data-testid="camp-sign" className="tt-scene-sign">
              <span>{labels.signNext}</span>
              {labels.signLeft ? <span>{labels.signLeft}</span> : null}
            </div>
          ) : null}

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
