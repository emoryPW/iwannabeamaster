// The four presentations of a beat: toast (T1), banner (T2), ceremony and grand (T3, T4; one dialog), plus Quiet text.
import { useTranslation } from 'react-i18next'
import type { Beat } from '@core/celebration'
import { MATERIAL_IDS } from '@shared/materials'
import { rankIndexForSec } from '@shared/ranks'
import type { Lang } from '@shared/types'
import { useToday } from '@renderer/data'
import { Confetti } from '@renderer/feel'
import { Dialog } from '@renderer/ui/Dialog'
import { Button } from '@renderer/ui/Button'
import { CelebrationArt, Panel, useSkin } from '@renderer/skins'
import { MaterialBadge } from '@renderer/skins/parts'
import type { ComponentType } from 'react'
import type { ConfettiProps } from '@renderer/feel/Confetti'
import { BADGE_EMBLEM } from '../achievements/Badges'
import { beatText, definitionOf } from './beatText'
import { LightIcon } from './LightIcon'

export interface ShownBeat {
  /** Unique per showing. */
  uid: number
  beat: Beat
  /** The mastery whose root `why` the ceremony quotes. */
  masteryId: string | null
  why: string | null
  masteryTitle: string | null
  /** LevelUp: seconds left in the level the change ended in (null when not known or not the last level). */
  levelLeftSec?: number | null
}

const fadeStyle = (beat: Beat): React.CSSProperties | undefined =>
  beat.fadeMs > 0 ? { animationDuration: `${beat.fadeMs}ms` } : undefined

function useLang(): Lang {
  const { i18n } = useTranslation()
  return i18n.language === 'zh-CN' ? 'zh-CN' : 'en'
}

/** The skin's confetti canvas (pixel art px in the pixel skin) or the classic one. */
function useConfetti(): {
  Art: ComponentType<ConfettiProps>
  box: { banner: { w: number; h: number }; dialog: { w: number; h: number } }
} {
  const { def } = useSkin()
  return {
    Art: def.feel?.Confetti ?? Confetti,
    box: def.feel?.confettiBox ?? { banner: { w: 320, h: 120 }, dialog: { w: 360, h: 240 } }
  }
}

/** T1 and T2 (and Quiet text): a small window in the celebration region. */
export function LightBeat({
  shown,
  onDismiss,
  onHold
}: {
  shown: ShownBeat
  onDismiss: () => void
  /** True while the pointer is over the beat or focus is inside it (the beat does not expire then). */
  onHold?: (held: boolean) => void
}): React.JSX.Element {
  const { t } = useTranslation(['celebrations', 'common'])
  const lang = useLang()
  const today = useToday()
  const { Art, box } = useConfetti()
  const { def: skinDef } = useSkin()
  const { beat } = shown
  const text = beatText(beat, t, lang, today, shown.levelLeftSec)
  const withIcon =
    skinDef.celebration?.lightIcons === true &&
    beat.presentation !== 'text' &&
    beat.kind !== 'material'
  const banner = beat.tier === 2
  const testId =
    beat.kind === 'achievement' || beat.kind === 'digest'
      ? 'achievement-toast'
      : 'celebration-toast'
  return (
    <div
      data-testid={testId}
      data-beat={beat.id}
      data-kind={beat.kind}
      data-tier={beat.tier}
      data-presentation={beat.presentation}
      className={`fade-in pq-cel-beat relative ${banner ? 'pq-cel-banner' : 'pq-cel-toast'}`}
      style={fadeStyle(beat)}
      onPointerEnter={() => onHold?.(true)}
      onPointerLeave={() => onHold?.(false)}
      onFocus={() => onHold?.(true)}
      onBlur={() => onHold?.(false)}
    >
      <Panel as="div" level="none" tone="raised" className="pq-cel-win">
        {banner && beat.particles > 0 ? (
          <div className="pq-cel-confetti pointer-events-none absolute inset-0">
            <Art
              count={beat.particles}
              width={box.banner.w}
              height={box.banner.h}
              burst={shown.uid}
            />
          </div>
        ) : null}
        <div className="pq-cel-row relative flex items-start gap-3 text-ink">
          {withIcon ? <LightIcon beat={beat} size={banner ? 24 : 16} /> : null}
          <div className="pq-cel-text flex-1">
            <p className="pq-cel-title font-medium" title={text.title}>
              {text.title}
            </p>
            {text.detail && beat.presentation !== 'text' ? (
              <p className="pq-cel-detail text-sm text-ink-soft" title={text.detail}>
                {text.detail}
              </p>
            ) : null}
          </div>
          <button
            type="button"
            aria-label={t('celebrations:dismiss')}
            className="pq-cel-dismiss text-ink-soft"
            onClick={onDismiss}
          >
            ×
          </button>
        </div>
      </Panel>
    </div>
  )
}

function Visual({ beat, lang }: { beat: Beat; lang: Lang }): React.JSX.Element | null {
  const { t } = useTranslation(['celebrations', 'materials'])
  const { def: skinDef } = useSkin()
  const def = definitionOf(beat.keys[0])
  const reduceMotion = beat.fadeMs > 0
  const common = { tier: beat.tier, reduceMotion, quiet: false } as const
  if (beat.kind === 'rankUp' && beat.rank !== null) {
    return (
      <CelebrationArt
        kind={beat.rank >= 11 ? 'master' : 'rankUp'}
        label={t('celebrations:rankUp.sigil', { rank: beat.rank })}
        rankIndex={beat.rank}
        {...common}
      />
    )
  }
  if (beat.kind === 'levelUp' && beat.level !== null) {
    return (
      <CelebrationArt
        kind="levelUp"
        label={t('celebrations:level.sigil', { level: beat.level })}
        level={beat.level}
        {...common}
      />
    )
  }
  if (beat.kind === 'material') {
    const id = MATERIAL_IDS[beat.rank ?? 0] ?? MATERIAL_IDS[0]
    const key = beat.keys[0]
    return (
      <div className="pq-cel-material">
        <MaterialBadge
          art={id}
          mode="promotion"
          size="stage"
          label={t(`materials:material.${id}`)}
          emblem={
            key !== undefined && key in BADGE_EMBLEM
              ? BADGE_EMBLEM[key as keyof typeof BADGE_EMBLEM]
              : undefined
          }
          reduceMotion={reduceMotion}
          quiet={false}
        />
      </div>
    )
  }
  if (beat.tier === 4 && beat.gold) {
    return (
      <CelebrationArt
        kind="master"
        label={
          skinDef.celebration?.heroLabel === true
            ? t('celebrations:grand.hero')
            : t('celebrations:grand.bonsai')
        }
        rankIndex={11}
        {...common}
      />
    )
  }
  if (!def) return null
  if (def.family === 'STREAK' && def.n !== null) {
    return (
      <CelebrationArt
        kind="streak"
        label={t('celebrations:streak.flame', { count: def.n })}
        days={def.n}
        {...common}
      />
    )
  }
  if ((def.family === 'HOURS' || def.family === 'TOTAL_HOURS') && def.n !== null) {
    return (
      <CelebrationArt
        kind="achievement"
        label={def.name[lang]}
        rankIndex={rankIndexForSec(def.n * 3600)}
        {...common}
        tier={def.tier}
      />
    )
  }
  return (
    <CelebrationArt
      kind="achievement"
      label={def.name[lang]}
      glyph={def.glyph}
      {...common}
      tier={def.tier}
    />
  )
}

/** T3 ceremony and T4 grand: a dialog with the sigil or flame and the player's why; Skip closes it. */
export function Ceremony({
  shown,
  onSkip
}: {
  shown: ShownBeat
  onSkip: () => void
}): React.JSX.Element {
  const { t } = useTranslation(['celebrations', 'common'])
  const lang = useLang()
  const today = useToday()
  const { Art, box } = useConfetti()
  const { beat } = shown
  const text = beatText(beat, t, lang, today, shown.levelLeftSec)
  const def = definitionOf(beat.keys[0])
  const heading =
    beat.kind === 'material'
      ? t('celebrations:material.heading')
      : beat.kind === 'levelUp'
        ? t('celebrations:level.heading')
        : beat.tier === 4
          ? t('celebrations:grand.heading')
          : beat.kind === 'rankUp'
            ? t('celebrations:rankUp.heading')
            : def?.family === 'STREAK'
              ? t('celebrations:streak.heading')
              : def?.family === 'HOURS' || def?.family === 'TOTAL_HOURS'
                ? t('celebrations:hours.heading')
                : def?.family === 'DAYS'
                  ? t('celebrations:days.heading')
                  : t('celebrations:milestone.heading')
  return (
    <Dialog
      open
      onClose={onSkip}
      title={heading}
      testId="rank-up-dialog"
      footer={
        <Button variant="primary" data-autofocus data-testid="celebration-skip" onClick={onSkip}>
          {t('celebrations:skip')}
        </Button>
      }
    >
      <div
        data-beat={beat.id}
        data-kind={beat.kind}
        data-tier={beat.tier}
        data-presentation={beat.presentation}
        data-gold={beat.gold ? 'true' : undefined}
        data-dim={beat.dim ? 'true' : undefined}
        className={`fade-in pq-cel-card relative flex flex-col items-center gap-3 text-center ${beat.gold ? 'pq-cel-gold rounded-lg border border-gold p-3' : ''}`}
        style={fadeStyle(beat)}
      >
        {beat.particles > 0 ? (
          <div className="pq-cel-confetti pointer-events-none absolute inset-0 flex justify-center">
            <Art
              count={beat.particles}
              width={box.dialog.w}
              height={box.dialog.h}
              burst={shown.uid}
            />
          </div>
        ) : null}
        {beat.presentation === 'text' ? null : (
          <div className="pq-cel-stagebox">
            <Visual beat={beat} lang={lang} />
          </div>
        )}
        <p className="relative text-lg font-medium">{text.title}</p>
        {shown.masteryTitle ? (
          <p className="relative text-sm text-ink-soft">
            {t('celebrations:rankUp.mastery', { title: shown.masteryTitle })}
          </p>
        ) : null}
        {text.detail ? (
          <p
            data-testid={beat.kind === 'rankUp' ? 'celebration-level' : undefined}
            className="relative text-sm text-ink-soft"
          >
            {text.detail}
          </p>
        ) : null}
        {beat.tier === 4 && beat.kind !== 'material' ? (
          <p className="relative text-sm">{t('celebrations:grand.body')}</p>
        ) : null}
        {shown.why ? (
          <p data-testid="celebration-why" className="pq-cel-why relative">
            {t('celebrations:rankUp.why', { why: shown.why })}
          </p>
        ) : null}
      </div>
    </Dialog>
  )
}
