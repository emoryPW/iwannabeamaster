// Home, Overworld window (scr/home 1.1, 2): the rank road, status and pace sentences, three horizon bars.
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { formatNumber, formatPercentSpaced } from '@shared/i18n/format'
import type { HomeSceneView } from '@shared/questViews'
import type { Lang } from '@shared/types'
import { RankTrack, Panel, useFrameLayout } from '@renderer/skins'
import { Button, ProgressBar } from '@renderer/ui'
import { addDays, dayLabel } from '../benchmarks/dates'
import { etaText } from '../stats/Road'
import { useUnits } from './useUnits'

const MASTER_SEC = 10_000 * 3600

function Bar({
  id,
  label,
  into,
  span,
  fraction,
  unit,
  lang
}: {
  id: string
  label: string
  into: number
  span: number
  fraction: number
  unit: string
  lang: Lang
}): React.JSX.Element {
  const { t } = useTranslation('home')
  const caption = t('home.road.bar.caption', {
    into: formatNumber(lang, into),
    span: formatNumber(lang, span),
    unit,
    pct:
      fraction > 0 && fraction < 0.001
        ? t('home.road.bar.tiny')
        : formatPercentSpaced(lang, fraction)
  })
  return (
    <div data-testid={id} className="pq-home-bar">
      <span className="pq-text">{label}</span>
      <ProgressBar value={fraction} max={1} label={label} variant="blocks" segments={10} size="S" />
      <span className="pq-figs">{caption}</span>
    </div>
  )
}

function Pace({ scene, today }: { scene: HomeSceneView; today: string }): React.JSX.Element | null {
  const { t, i18n } = useTranslation('stats')
  const { t: th } = useTranslation('home')
  const lang: Lang = i18n.language === 'zh-CN' ? 'zh-CN' : 'en'
  const { nextRank, etaDays } = scene.pace
  if (nextRank === null) return null
  const text =
    etaDays === null
      ? th('home.masteries.etaNone')
      : t('road.nextRank', {
          rank: nextRank[lang],
          eta: etaText(t, etaDays),
          date: dayLabel(lang, addDays(today, Math.ceil(etaDays)))
        })
  return (
    <p className="pq-text pq-home-pace" data-testid="overworld-pace">
      {text}
    </p>
  )
}

function Bars({ scene }: { scene: HomeSceneView }): React.JSX.Element {
  const { t } = useTranslation('home')
  const { t: ts } = useTranslation('stats')
  const { lang } = useUnits()
  const { hero } = scene
  const unit = ts('unit.h')
  const lv = hero.level
  const rank = hero.nextRankName
  return (
    <div className="pq-home-bars">
      <Bar
        id="horizon-level"
        label={t('home.road.bar.level', { from: lv.level, to: lv.level + 1 })}
        into={Math.floor(lv.intoSec / 3600)}
        span={lv.spanHours}
        fraction={lv.fraction}
        unit={unit}
        lang={lang}
      />
      {rank ? (
        <Bar
          id="horizon-rank"
          label={t('home.road.bar.rank', { from: hero.rankName[lang], to: rank[lang] })}
          into={Math.floor(hero.rankIntoSec / 3600)}
          span={Math.round(hero.rankSpanSec / 3600)}
          fraction={hero.rankSpanSec > 0 ? hero.rankIntoSec / hero.rankSpanSec : 0}
          unit={unit}
          lang={lang}
        />
      ) : null}
      <Bar
        id="horizon-master"
        label={t('home.road.bar.master')}
        into={Math.floor(hero.rolledSec / 3600)}
        span={MASTER_SEC / 3600}
        fraction={Math.min(1, hero.rolledSec / MASTER_SEC)}
        unit={unit}
        lang={lang}
      />
    </div>
  )
}

export function Overworld({
  scene,
  today
}: {
  scene: HomeSceneView | null
  today: string
}): React.JSX.Element {
  const { t } = useTranslation('home')
  const { t: ts } = useTranslation('stats')
  const { lang } = useUnits()
  const { tier } = useFrameLayout()
  const [table, setTable] = useState(false)
  const toggle = scene ? (
    <Button
      size="sm"
      data-testid="overworld-table-toggle"
      aria-expanded={table}
      aria-controls="overworld-track"
      onClick={() => setTable((v) => !v)}
    >
      {table ? ts('table.hide') : ts('table.show')}
    </Button>
  ) : undefined
  const here = scene?.regions.find((r) => r.current)
  const bar = tier === 'full'
  const status = scene ? (
    <p className="pq-text pq-home-here" data-testid="overworld-status">
      {here
        ? t('home.road.here', { region: here.regionName[lang], rank: here.rankName[lang] })
        : ''}
    </p>
  ) : (
    <p className="pq-text" data-testid="overworld-status">
      {t('home.road.none')}
    </p>
  )
  const pace = scene ? <Pace scene={scene} today={today} /> : null
  return (
    <Panel
      testId="home-overworld"
      title={t('home.road.title')}
      actions={
        bar ? (
          <>
            {scene ? status : null}
            {pace}
            {toggle}
          </>
        ) : (
          toggle
        )
      }
      className="pq-home-overworld"
    >
      {bar && scene ? null : status}
      {bar ? null : pace}
      {scene ? (
        <>
          <div id="overworld-track">
            <RankTrack
              regions={scene.regions}
              position={scene.hero.position}
              trueScalePct={(scene.hero.rolledSec / MASTER_SEC) * 100}
              compact={tier === 'compact' || tier === 'tight'}
              showTable={table}
              hero={scene.hero}
            />
          </div>
          <Bars scene={scene} />
        </>
      ) : null}
    </Panel>
  )
}
