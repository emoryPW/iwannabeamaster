// The onboarding wizard (PLAN 8.1): sentence, template cards with a tree preview, collapsed options, planting, create.
import { useCallback, useEffect, useId, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { MASTERY_TITLE_MIN, TITLE_MAX, WHY_MAX } from '@shared/constants'
import { TEMPLATES } from '@shared/templates'
import type { GoalNode, Id, Lang } from '@shared/types'
import { bySortKey } from '@core/tree/nav'
import { useDispatch, usePrefs } from '@renderer/data'
import { useReducedMotion } from '@renderer/feel'
import { Button, Field, normalizeNumeric, useImeSafeKeys } from '@renderer/ui'
import { PAPER_PALETTE } from '@renderer/visuals'
import { Planting } from './Planting'
import { TreePreview } from './TreePreview'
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

const PACES = [15, 30, 60] as const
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

function parsePrior(text: string): number | null | 'invalid' {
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
  const reduced = useReducedMotion(prefs.reduceMotion === 'on')
  const inputId = useId()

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

  return (
    <div className="flex flex-col gap-5" data-testid="onboarding-form">
      <div className="flex flex-col gap-1">
        <label htmlFor={inputId} className="sr-only">
          {t('onboarding.sentence.label')}
        </label>
        <div className="flex flex-wrap items-baseline gap-2 text-2xl">
          <span aria-hidden="true">{t('onboarding.sentence.prefix')}</span>
          <input
            id={inputId}
            data-testid="onboarding-name"
            data-autofocus
            value={typed}
            onChange={(e) => onType(e.target.value)}
            onKeyDown={onKeyDown}
            placeholder={t('onboarding.sentence.placeholder')}
            maxLength={80}
            autoComplete="off"
            className="min-w-[10ch] flex-1 border-0 border-b-2 border-line-strong bg-transparent px-1 text-ink placeholder:text-ink-soft focus:border-accent"
          />
          {t('onboarding.sentence.suffix') !== '' ? (
            <span aria-hidden="true">{t('onboarding.sentence.suffix')}</span>
          ) : null}
        </div>
        {nameShort ? (
          <p className="text-sm text-ink-soft" role="status" data-testid="onboarding-short">
            {t('onboarding.sentence.tooShort', { min: MASTERY_TITLE_MIN })}
          </p>
        ) : stripped ? (
          <p className="text-sm text-ink-soft" data-testid="onboarding-stripped">
            {t('onboarding.sentence.stripped', { typed: typed.trim(), kept: name })}
          </p>
        ) : (
          <p className="text-sm text-ink-soft">{t('onboarding.sentence.examples')}</p>
        )}
      </div>

      <section className="flex flex-col gap-2" aria-labelledby={`${inputId}-tpl`}>
        <h3 id={`${inputId}-tpl`} className="font-semibold">
          {t('onboarding.templates.heading')}
        </h3>
        <p className="text-sm text-ink-soft">{t('onboarding.templates.hint')}</p>
        <div
          role="group"
          aria-labelledby={`${inputId}-tpl`}
          className="grid grid-cols-2 gap-2 md:grid-cols-3"
        >
          {TEMPLATES.map((tpl) => {
            const branches = tpl.nodes.filter((n) => n.parentKey === null).length
            const selected = tpl.id === templateId
            return (
              <button
                key={tpl.id}
                type="button"
                data-testid={`onboarding-template-${tpl.id}`}
                aria-pressed={selected}
                onClick={() => {
                  setTemplateId(tpl.id)
                  setTouched(true)
                }}
                className={`flex flex-col gap-1 rounded-xl border p-3 text-left hover:bg-paper-sunken ${selected ? 'border-accent bg-paper-sunken' : 'border-line bg-paper-raised'}`}
              >
                <span className="font-medium">
                  {tpl.id === 'blank' ? t('onboarding.templates.blank') : tpl.title[lang]}
                </span>
                <span className="text-sm text-ink-soft">
                  {tpl.id === 'blank'
                    ? t('onboarding.templates.blankHint')
                    : t('onboarding.templates.branches', { count: branches })}
                </span>
              </button>
            )
          })}
        </div>
        {template ? (
          <TreePreview template={template} rootTitle={name} lang={lang} units={units} />
        ) : null}
      </section>

      <section className="flex flex-col gap-3">
        <div>
          <Button
            variant="ghost"
            data-testid="onboarding-more"
            aria-expanded={open}
            aria-controls={`${inputId}-more`}
            onClick={() => setOpen((v) => !v)}
          >
            {t('onboarding.more.toggle')}
          </Button>
        </div>
        {open ? (
          <div
            id={`${inputId}-more`}
            data-testid="onboarding-options"
            className="flex flex-col gap-4"
          >
            <div
              role="group"
              aria-label={t('onboarding.more.color')}
              className="flex flex-col gap-1"
            >
              <span className="text-sm font-medium">{t('onboarding.more.color')}</span>
              <div className="flex flex-wrap gap-2">
                {PAPER_PALETTE.goals.map((hex, i) => (
                  <button
                    key={hex}
                    type="button"
                    aria-pressed={color === hex}
                    aria-label={t('onboarding.more.colorOption', { n: i + 1 })}
                    onClick={() => setColor(color === hex ? null : hex)}
                    className={`h-7 w-7 rounded-full border-2 ${color === hex ? 'border-ink' : 'border-line-strong'}`}
                    style={{ background: hex }}
                  />
                ))}
              </div>
            </div>
            <Field
              label={t('onboarding.more.prior')}
              value={prior}
              onChange={setPrior}
              testId="onboarding-prior"
              hint={t('onboarding.more.priorHelp')}
              {...(priorValue === 'invalid' ? { error: t('onboarding.more.priorInvalid') } : {})}
            />
            <Field
              label={t('onboarding.more.why')}
              value={why}
              onChange={setWhy}
              multiline
              maxLength={WHY_MAX}
              testId="onboarding-why"
              hint={t('onboarding.more.whyHint')}
            />
            {mode === 'route' ? (
              <div
                role="group"
                aria-label={t('onboarding.more.pace')}
                className="flex flex-col gap-1"
              >
                <span className="text-sm font-medium">{t('onboarding.more.pace')}</span>
                <div className="flex flex-wrap gap-2">
                  {PACES.map((p) => (
                    <Button
                      key={p}
                      size="sm"
                      variant={pace === p ? 'primary' : 'secondary'}
                      aria-pressed={pace === p}
                      data-testid={`onboarding-pace-${p}`}
                      onClick={() => setPace(p)}
                    >
                      {t('onboarding.more.paceOption', { count: p })}
                    </Button>
                  ))}
                </div>
                <p className="text-sm text-ink-soft">{t('onboarding.more.paceHelp')}</p>
              </div>
            ) : null}
          </div>
        ) : null}
      </section>

      <div>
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
