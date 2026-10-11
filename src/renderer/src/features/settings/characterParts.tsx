// Parts of the Character section: face cards and the accessory catalogue rows.
import { useTranslation } from 'react-i18next'
import {
  ACCESSORY_META,
  FACE_META,
  type AccessoryId,
  type CosmeticsSelection,
  type FaceId
} from '@shared/cosmetics'
import { Button } from '@renderer/ui'
import { MasteryPortrait } from '@renderer/skins'

/** A static, decorative portrait of a look. */
export function LookArt({
  look,
  size
}: {
  look: CosmeticsSelection
  size: 'hud' | 'token' | 'hero'
}): React.JSX.Element {
  return <MasteryPortrait hero={null} size={size} cosmetics={look} preview animate={false} />
}

export function FaceCards({
  look,
  disabled,
  onPick
}: {
  look: CosmeticsSelection
  disabled: boolean
  onPick: (id: FaceId) => void
}): React.JSX.Element {
  const { t } = useTranslation('settings')
  return (
    <div role="group" aria-label={t('settings.character.face.label')} className="pq-char-faces">
      {FACE_META.map((m) => (
        <button
          key={m.id}
          type="button"
          className="pq-char-card"
          data-testid={`character-face-${m.id}`}
          aria-pressed={look.face === m.id}
          data-active={look.face === m.id ? '' : undefined}
          disabled={disabled}
          onClick={() => onPick(m.id)}
        >
          <LookArt look={{ ...look, face: m.id }} size="hud" />
          <span className="pq-read text-sm">{t(m.nameKey)}</span>
        </button>
      ))}
    </div>
  )
}

export interface AccessoryRowProps {
  id: AccessoryId
  cost: number
  base: CosmeticsSelection
  unlocked: boolean
  equipped: boolean
  /** The stored choice differs from what is worn (a locked pick kept), so equipping can still change it. */
  storedDiffers?: boolean
  trying: boolean
  disabled: boolean
  onTry: () => void
  onEquip: () => void
}

export function AccessoryRow(p: AccessoryRowProps): React.JSX.Element {
  const { t } = useTranslation('settings')
  const meta = ACCESSORY_META.find((m) => m.id === p.id)
  const name = meta ? t(meta.nameKey) : p.id
  const state = p.equipped ? 'equipped' : p.unlocked ? 'owned' : 'locked'
  const costText =
    p.cost === 0 ? t('settings.character.free') : t('settings.character.cost', { count: p.cost })
  return (
    <li className="pq-char-row" data-testid={`character-acc-${p.id}`} data-state={state}>
      <LookArt look={{ ...p.base, accessory: p.id }} size="token" />
      <span className="pq-char-row-text">
        <span className="font-medium">{name}</span>
        <span className="pq-read text-sm">
          {t(`settings.character.${state}`)} · {costText}
        </span>
      </span>
      <Button
        size="sm"
        aria-pressed={p.trying}
        aria-label={t('settings.character.previewAria', { name })}
        data-testid={`character-try-${p.id}`}
        onClick={p.onTry}
      >
        {t('settings.character.preview')}
      </Button>
      <Button
        size="sm"
        variant="primary"
        aria-label={t('settings.character.equipAria', { name })}
        data-testid={`character-equip-${p.id}`}
        disabled={p.disabled || !p.unlocked || (p.equipped && !p.storedDiffers)}
        onClick={p.onEquip}
      >
        {t('settings.character.equip')}
      </Button>
    </li>
  )
}
