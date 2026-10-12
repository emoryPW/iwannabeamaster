// The onboarding wizard (PLAN 8.1): sentence, template cards with a tree preview, collapsed options, planting, create.
import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { MASTERY_TITLE_MIN, TITLE_MAX, WHY_MAX } from '@shared/constants'
import { TEMPLATES } from '@shared/templates'
import type { GoalNode, Id, Lang } from '@shared/types'
import { bySortKey } from '@core/tree/nav'
import { useDispatch, usePrefs } from '@renderer/data'
import { useReducedMotion } from '@renderer/feel'
import { Panel } from '@renderer/skins/parts'
import { Button, normalizeNumeric, useImeSafeKeys } from '@renderer/ui'
import { Planting } from './Planting'
import { HeroPreview, TemplateGrid, TreePreview } from './TreePreview'
import { WizardOptions } from './WizardOptions'
import { stripMasterSuffix, suggestTemplate } from './templates'

export interface Created {
  rootId: Id
  leafId: Id
}

export interface WizardProps {
  /** `route` is the first-run page (pace, firstRunDone, planting); `dialog` is the `newMastery` intent. */
  mode: 'route' | 'dialog'
  onCreated: (created: Created) => void
}

const MAX_PRIOR_HOURS = 10_000

/** The first leaf of the new tree (the root when it has no children), from the nodes the create patch added. */
export function firstLeafOf(nodes: readonly GoalNode[]): { rootId: Id; leafId: Id } | null {
  const root = nodes.find((n) => n.parentId === null)
  if (!root) return null
  let id = root.id
  for (;;) {
    const first = nodes.filter((n) => n.parentId === id).sort(bySortKey)[0]
    if (!first) return { rootId: root.id, leafId: id }
    id = first.id
  }
}

export function parsePrior(text: string): number | null | 'invalid' {
  const clean = normalizeNumeric(text)
  if (clean === '') return null
  const n = Number(clean)
  return Number.isFinite(n) && n >= 0 && n <= MAX_PRIOR_HOURS ? n : 'invalid'
}

export function Wizard({ mode, onCreated }: WizardProps): React.JSX.Element {
  const { t, i18n } = useTranslation('onboarding')
  const { t: tc } = useTranslation('common')
  const lang: Lang = i18n.language === 'zh-CN' ? 'zh-CN' : 'en'
  const dispatch = useDispatch()
  const [prefs] = usePrefs()
  const system = useReducedMotion(prefs.reduceMotion === 'on')
  // The CelebrationHost rule (D26): an explicit `off` beats the OS setting.
  const reduced = prefs.reduceMotion === 'off' ? false : system
  const inputId = useId()
  const nameRef = useRef<HTMLInputElement>(null)
  useEffect(() => {
    if (mode === 'route') nameRef.current?.focus()
  }, [mode])

  const [typed, setTyped] = useState('')
  const [templateId, setTemplateId] = useState('blank')
  const [touched, setTouched] = useState(false)
  const [open, setOpen] = useState(false)
  const [color, setColor] = useState<string | null>(null)
  const [prior, setPrior] = useState('')
  const [why, setWhy] = useState('')
  const [pace, setPace] = useState<number>(30)
  const [phase, setPhase] = useState<'form' | 'planting'>('form')
  const [animDone, setAnimDone] = useState(false)
  const [created, setCreated] = useState<Created | null>(null)
  const [busy, setBusy] = useState(false)

  const name = stripMasterSuffix(typed)
  const stripped = typed.trim() !== '' && name !== typed.trim()
  const priorValue = parsePrior(prior)
  const nameShort = name !== '' && name.length < MASTERY_TITLE_MIN
  const valid =
    name.length >= MASTERY_TITLE_MIN &&
    name.length <= TITLE_MAX &&
    why.trim().length <= WHY_MAX &&
    priorValue !== 'invalid'
  const template = TEMPLATES.find((tpl) => tpl.id === templateId) ?? TEMPLATES[0]
  const units = useMemo(() => ({ h: tc('unit.hours'), min: tc('unit.minutes') }), [tc])

  const onType = (value: string): void => {
    setTyped(value)
    if (!touched) setTemplateId(suggestTemplate(stripMasterSuffix(value)) ?? 'blank')
  }

  const submit = async (): Promise<void> => {
    if (!valid || busy) return
    setBusy(true)
    if (mode === 'route') setPhase('planting')
    const baselineMin = priorValue !== null && priorValue > 0 ? Math.round(priorValue * 60) : 0
    const reply = await dispatch(
      {
        t: 'mastery.create',
        title: name,
        lang,
        ...(templateId !== 'blank' ? { templateId } : {}),
        ...(color ? { color } : {}),
        ...(baselineMin > 0 ? { baselineMin } : {}),
        ...(why.trim() !== '' ? { why: why.trim() } : {})
      },
      { noUndo: true }
    )
    const leaf = reply.ok ? firstLeafOf(reply.value.applied?.patch.nodes ?? []) : null
    if (!reply.ok || !leaf) {
      setPhase('form')
      setBusy(false)
      return
    }
    if (mode === 'route') {
      await dispatch({ t: 'settings.update', dailyTargetMin: pace }, { noUndo: true })
      await dispatch({ t: 'meta.mark', key: 'firstRunDone' }, { noUndo: true })
    }
    setCreated(leaf)
  }

  const finishAnimation = useCallback(() => setAnimDone(true), [])
  const ready = created !== null && (mode === 'dialog' || animDone)
  useEffect(() => {
    if (ready && created) onCreated(created)
  }, [ready, created, onCreated])

  const onKeyDown = useImeSafeKeys({ onEnter: () => void submit() })

  if (phase === 'planting') {
    return <Planting seed={name} reduced={reduced} onDone={finishAnimation} />
  }

  const route = mode === 'route'
  const pick = (id: string): void => {
    setTemplateId(id)
    setTouched(true)
  }
  const hint = nameShort ? (
    <p className="pq-onb-hint text-sm text-ink-soft" role="status" data-testid="onboarding-short">
      {t('onboarding.sentence.tooShort', { min: MASTERY_TITLE_MIN })}
    </p>
  ) : stripped ? (
    <p className="pq-onb-hint text-sm text-ink-soft" data-testid="onboarding-stripped">
      {t('onboarding.sentence.stripped', { typed: typed.trim(), kept: name })}
    </p>
  ) : (
    <p className="pq-onb-hint text-sm text-ink-soft">{t('onboarding.sentence.examples')}</p>
  )
  const sentence = (
    <div className="flex flex-col gap-1">
      <label htmlFor={inputId} className="sr-only">
        {t('onboarding.sentence.label')}
      </label>
      <div className="pq-onb-sentence flex flex-wrap items-baseline gap-2 text-2xl">
        <span aria-hidden="true">{t('onboarding.sentence.prefix')}</span>
        <input
          ref={nameRef}
          id={inputId}
          data-testid="onboarding-name"
          data-autofocus
          value={typed}
          onChange={(e) => onType(e.target.value)}
          onKeyDown={onKeyDown}
          placeholder={t('onboarding.sentence.placeholder')}
          maxLength={80}
          autoComplete="off"
          className="pq-onb-name min-w-[10ch] flex-1 border-0 border-b-2 border-line-strong bg-transparent px-1 text-ink placeholder:text-ink-soft focus:border-accent"
        />
        {t('onboarding.sentence.suffix') !== '' ? (
          <span aria-hidden="true">{t('onboarding.sentence.suffix')}</span>
        ) : null}
      </div>
      {hint}
      <HeroPreview
        name={name}
        placeholder={t('onboarding.sentence.placeholder')}
        color={color}
        priorHours={typeof priorValue === 'number' ? priorValue : 0}
        lang={lang}
      />
    </div>
  )
  const templates = (
    <div className="flex flex-col gap-2">
      <p className="text-sm text-ink-soft">{t('onboarding.templates.hint')}</p>
      <TemplateGrid
        labelledBy={`${inputId}-tpl`}
        templateId={templateId}
        lang={lang}
        onPick={pick}
      />
      {template ? (
        <TreePreview template={template} rootTitle={name} lang={lang} units={units} />
      ) : null}
    </div>
  )
  const toggle = (
    <Button
      variant="ghost"
      size="sm"
      data-testid="onboarding-more"
      aria-expanded={open}
      aria-controls={`${inputId}-more`}
      onClick={() => setOpen((v) => !v)}
    >
      {t('onboarding.more.toggle')}
    </Button>
  )

  return (
    <div className="pq-onb-form flex flex-col gap-3" data-testid="onboarding-form" data-mode={mode}>
      <Panel
        level={2}
        title={route ? t('onboarding.title') : undefined}
        ariaLabel={route ? undefined : t('onboarding.title')}
        win="onboarding"
        className="pq-onb-a"
      >
        {sentence}
      </Panel>
      <Panel
        level={3}
        title={<span id={`${inputId}-tpl`}>{t('onboarding.templates.heading')}</span>}
        win="onboarding"
        className="pq-onb-b"
      >
        {templates}
      </Panel>
      <Panel
        level={3}
        ariaLabel={t('onboarding.more.toggle')}
        actions={toggle}
        win="onboarding"
        className="pq-onb-d"
      >
        {open ? (
          <WizardOptions
            id={`${inputId}-more`}
            mode={mode}
            lang={lang}
            color={color}
            onColor={setColor}
            prior={prior}
            onPrior={setPrior}
            priorValue={priorValue}
            why={why}
            onWhy={setWhy}
            pace={pace}
            onPace={setPace}
          />
        ) : null}
      </Panel>
      <div className="pq-onb-go">
        <Button
          variant="primary"
          data-testid="onboarding-plant"
          disabled={!valid || busy}
          onClick={() => void submit()}
        >
          {t('onboarding.plant')}
        </Button>
      </div>
    </div>
  )
}
