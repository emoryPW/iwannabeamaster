// The four presentations of a beat: toast (T1), banner (T2), ceremony and grand (T3, T4; one dialog), plus Quiet text.
import { useTranslation } from 'react-i18next'
import type { Beat } from '@core/celebration'
import { rankIndexForSec } from '@shared/ranks'
import type { Lang } from '@shared/types'
import { useToday } from '@renderer/data'
import { Confetti } from '@renderer/feel'
import { Dialog } from '@renderer/ui/Dialog'
import { Button } from '@renderer/ui/Button'
import { CelebrationArt } from '@renderer/skins'
import { Bonsai, Flame, Medal, RankSigil } from '@renderer/visuals'
import { beatText, definitionOf } from './beatText'

export interface ShownBeat {
  /** Unique per showing. */
  uid: number
  beat: Beat
  /** The mastery whose root `why` the ceremony quotes. */
  masteryId: string | null
  why: string | null
  masteryTitle: string | null
}

const fadeStyle = (beat: Beat): React.CSSProperties | undefined =>
  beat.fadeMs > 0 ? { animationDuration: `${beat.fadeMs}ms` } : undefined

function useLang(): Lang {
  const { i18n } = useTranslation()
  return i18n.language === 'zh-CN' ? 'zh-CN' : 'en'
}

/** T1 and T2 (and Quiet text): a small card in the celebration region. */
export function LightBeat({
  shown,
  onDismiss
}: {
  shown: ShownBeat
  onDismiss: () => void
}): React.JSX.Element {
  const { t } = useTranslation(['celebrations', 'common'])
  const lang = useLang()
  const today = useToday()
  const { beat } = shown
  const text = beatText(beat, t, lang, today)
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
      className={`fade-in relative flex items-start gap-3 overflow-hidden rounded-lg border border-line bg-paper-raised px-4 py-3 text-ink ${banner ? 'border-gold' : ''}`}
      style={{ boxShadow: 'var(--shadow)', ...fadeStyle(beat) }}
    >
      {banner && beat.particles > 0 ? (
        <div className="pointer-events-none absolute inset-0 opacity-70">
          <Confetti count={beat.particles} width={320} height={120} burst={shown.uid} />
        </div>
      ) : null}
      <div className="relative flex-1">
        <p className="font-medium">{text.title}</p>
        {text.detail && beat.presentation !== 'text' ? (
          <p className="text-sm text-ink-soft">{text.detail}</p>
        ) : null}
      </div>
      <button
        type="button"
        aria-label={t('celebrations:dismiss')}
        className="relative text-ink-soft"
        onClick={onDismiss}
      >
        ×
      </button>
    </div>
  )
}

function Visual({
  beat,
  lang,
  masteryId
}: {
  beat: Beat
  lang: Lang
  masteryId: string | null
}): React.JSX.Element | null {
  const { t } = useTranslation('celebrations')
  const def = definitionOf(beat.keys[0])
  if (beat.kind === 'rankUp' && beat.rank !== null) {
    return (
      <CelebrationArt
        kind={beat.rank >= 11 ? 'master' : 'rankUp'}
        tier={beat.tier}
        label={t('rankUp.sigil', { rank: beat.rank })}
        rankIndex={beat.rank}
        reduceMotion={beat.fadeMs > 0}
        quiet={false}
      />
    )
  }
  if (beat.kind === 'material') {
    return <Medal tier={beat.tier} glyph="calendar" size={120} label={t('material.sigil')} />
  }
  if (beat.tier === 4 && beat.gold) {
    return (
      <Bonsai
        seed={masteryId ?? 'grand'}
        hours={10000}
        size={160}
        label={t('grand.bonsai')}
        className="text-gold"
      />
    )
  }
  if (!def) return null
  if (def.family === 'STREAK' && def.n !== null) {
    return <Flame days={def.n} size={120} label={t('streak.flame', { count: def.n })} />
  }
  if ((def.family === 'HOURS' || def.family === 'TOTAL_HOURS') && def.n !== null) {
    const rank = rankIndexForSec(def.n * 3600)
    return <RankSigil rank={rank} size={120} label={def.name[lang]} />
  }
  return <Medal tier={def.tier} glyph={def.glyph} size={120} label={def.name[lang]} />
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
  const { beat } = shown
  const text = beatText(beat, t, lang, today)
  const def = definitionOf(beat.keys[0])
  const heading =
    beat.kind === 'material'
      ? t('celebrations:material.heading')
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
        className={`fade-in relative flex flex-col items-center gap-3 text-center ${beat.gold ? 'rounded-lg border border-gold p-3' : ''}`}
        style={fadeStyle(beat)}
      >
        {beat.particles > 0 ? (
          <div className="pointer-events-none absolute inset-0 flex justify-center opacity-80">
            <Confetti count={beat.particles} width={360} height={240} burst={shown.uid} />
          </div>
        ) : null}
        {beat.presentation === 'text' ? null : (
          <Visual beat={beat} lang={lang} masteryId={shown.masteryId} />
        )}
        <p className="relative text-lg font-medium">{text.title}</p>
        {shown.masteryTitle ? (
          <p className="relative text-sm text-ink-soft">
            {t('celebrations:rankUp.mastery', { title: shown.masteryTitle })}
          </p>
        ) : null}
        {text.detail ? <p className="relative text-sm text-ink-soft">{text.detail}</p> : null}
        {beat.tier === 4 && beat.kind !== 'material' ? (
          <p className="relative text-sm">{t('celebrations:grand.body')}</p>
        ) : null}
        {shown.why ? (
          <p data-testid="celebration-why" className="relative italic">
            {t('celebrations:rankUp.why', { why: shown.why })}
          </p>
        ) : null}
      </div>
    </Dialog>
  )
}
