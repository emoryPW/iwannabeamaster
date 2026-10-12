// Settings > Character: face, hair, skin tone and accessories (cosmetics only; credits come from saved practice days).
import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  ACCESSORY_META,
  HAIR_META,
  HEADWEAR_IDS,
  SKIN_TONE_META,
  isAccessoryUnlocked,
  isHairId,
  isHeadwearId,
  isSkinId,
  resolveCosmetics,
  selectFromPrefs,
  type AccessoryId,
  type FaceId
} from '@shared/cosmetics'
import type { DevicePrefs } from '@shared/types'
import { Button, ProgressBar, Select } from '@renderer/ui'
import { useDerived, usePrefs, useReadonly } from '@renderer/data'
import { cosmeticsView } from '@core/views/cosmetics'
import { AccessoryRow, FaceCards, LookArt } from './characterParts'

type Status = 'idle' | 'saved' | 'failed'
type AvatarPatch = Partial<
  Pick<
    DevicePrefs,
    'avatarFace' | 'avatarHair' | 'avatarSkin' | 'avatarAccessory' | 'avatarHeadwear'
  >
>

export function CharacterSection(): React.JSX.Element {
  const { t } = useTranslation('settings')
  const [prefs, update] = usePrefs()
  const readonly = useReadonly()
  const { credits, next } = useDerived('cosmetics', ({ state, ctx }) => cosmeticsView(state, ctx))
  const [trial, setTrial] = useState<AccessoryId | null>(null)
  const [status, setStatus] = useState<Status>('idle')
  const seq = useRef(0)
  const chosen = selectFromPrefs(prefs)
  const look = resolveCosmetics(chosen, credits)
  const shown = trial ? { ...look, accessory: trial } : look
  const lockedKept = chosen.accessory !== look.accessory

  const save = async (patch: AvatarPatch): Promise<void> => {
    if (readonly) return
    const changed = (Object.keys(patch) as (keyof AvatarPatch)[]).some((k) => patch[k] !== prefs[k])
    if (!changed) return
    const mine = ++seq.current
    const r = await update(patch)
    if (mine === seq.current) setStatus(r.ok ? 'saved' : 'failed')
  }
  const equip = (id: AccessoryId): void => {
    if (!isAccessoryUnlocked(id, credits)) return
    setTrial(null)
    void save({ avatarAccessory: id })
  }
  // take everything off: headwear and accessory only; face, hair and skin stay untouched
  const removeAll = (): void => {
    setTrial(null)
    void save({ avatarHeadwear: 'none', avatarAccessory: 'none' })
  }
  const bare = chosen.headwear === 'none' && chosen.accessory === 'none'
  const nameOf = (key: string): string => t(key)
  const names = (metas: readonly { id: string; nameKey: string }[]) =>
    metas.map((m) => ({ value: m.id, label: nameOf(m.nameKey) }))
  const nextName = next ? nameOf(`settings.character.accessory.${next.id}`) : ''
  const prevCost = Math.max(
    0,
    ...ACCESSORY_META.filter((m) => m.cost <= credits).map((m) => m.cost)
  )
  const nextCost = next ? credits + next.remaining : prevCost
  const message = readonly
    ? {
        text: t('settings.character.readonly'),
        role: 'status' as const,
        testId: 'character-readonly'
      }
    : status === 'failed'
      ? {
          text: t('settings.character.saveFailed'),
          role: 'alert' as const,
          testId: 'character-failed'
        }
      : status === 'saved'
        ? {
            text: t('settings.character.saved'),
            role: 'status' as const,
            testId: 'character-saved'
          }
        : null

  return (
    <section
      aria-labelledby="settings-character-h"
      data-testid="settings-character"
      className="space-y-4"
    >
      <h3 id="settings-character-h" className="text-lg font-semibold">
        {t('settings.character.heading')}
      </h3>
      <p className="pq-read text-sm">{t('settings.character.intro')}</p>
      <div className="pq-char-top">
        <div className="pq-char-stage" data-testid="character-preview">
          <LookArt look={shown} size="hero" />
          <LookArt look={shown} size="hud" />
        </div>
        <p className="pq-read text-sm" data-testid="character-preview-label">
          {trial
            ? t('settings.character.previewTry', {
                name: nameOf(`settings.character.accessory.${trial}`)
              })
            : t('settings.character.previewNow')}
        </p>
      </div>
      <FaceCards
        look={look}
        disabled={readonly}
        onPick={(id: FaceId) => void save({ avatarFace: id })}
      />
      <div className="grid gap-4 md:grid-cols-3">
        <Select
          label={t('settings.character.hair.label')}
          testId="character-hair"
          value={look.hair}
          disabled={readonly}
          onChange={(v) => isHairId(v) && void save({ avatarHair: v })}
          options={names(HAIR_META)}
        />
        <Select
          label={t('settings.character.skin.label')}
          testId="character-skin"
          value={look.skin}
          disabled={readonly}
          onChange={(v) => isSkinId(v) && void save({ avatarSkin: v })}
          options={names(SKIN_TONE_META)}
        />
        <Select
          label={t('settings.character.headwear.label')}
          testId="character-headwear"
          value={look.headwear ?? 'rank'}
          disabled={readonly}
          onChange={(v) => isHeadwearId(v) && void save({ avatarHeadwear: v })}
          options={HEADWEAR_IDS.map((id) => ({
            value: id,
            label: nameOf(`settings.character.headwear.${id}`)
          }))}
        />
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <Button
          size="sm"
          data-testid="character-remove-all"
          disabled={readonly || bare}
          onClick={removeAll}
        >
          {t('settings.character.removeAll')}
        </Button>
        <span className="pq-read text-sm">{t('settings.character.removeAllHint')}</span>
      </div>
      <h4 className="font-semibold">{t('settings.character.accessory.label')}</h4>
      <p className="text-sm" data-testid="character-credits">
        {t('settings.character.credits', { count: credits })}
      </p>
      {next ? (
        <div className="space-y-1">
          <p className="text-sm" data-testid="character-next">
            {t('settings.character.next', { name: nextName, count: next.remaining })}
          </p>
          <ProgressBar
            value={credits - prevCost}
            max={nextCost - prevCost}
            label={t('settings.character.nextBar')}
          />
        </div>
      ) : (
        <p className="text-sm" data-testid="character-all">
          {t('settings.character.allUnlocked')}
        </p>
      )}
      <ul className="pq-char-list">
        {ACCESSORY_META.map((m) => (
          <AccessoryRow
            key={m.id}
            id={m.id}
            cost={m.cost}
            base={look}
            unlocked={isAccessoryUnlocked(m.id, credits)}
            equipped={look.accessory === m.id}
            storedDiffers={m.id === 'none' && chosen.accessory !== 'none'}
            trying={trial === m.id}
            disabled={readonly}
            onTry={() => setTrial(trial === m.id ? null : m.id)}
            onEquip={() => equip(m.id)}
          />
        ))}
      </ul>
      {lockedKept && (
        <p className="pq-read text-sm" data-testid="character-locked-kept">
          {t('settings.character.lockedKept')}
        </p>
      )}
      {message && (
        <p role={message.role} data-testid={message.testId} className="pq-read text-sm">
          {message.text}
        </p>
      )}
      <p className="pq-read text-sm" data-testid="character-rule">
        {t('settings.character.rule')}
      </p>
    </section>
  )
}
