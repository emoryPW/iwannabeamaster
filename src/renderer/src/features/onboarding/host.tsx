// Dialog host of the `newMastery` intent: the same wizard in a dialog (no planting, no first-run marks).
import { useCallback, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { navigate } from '@renderer/app/router'
import { useIntent } from '@renderer/data'
import { Dialog } from '@renderer/ui'
import { Wizard, type Created } from './Wizard'

export default function NewMasteryHost(): React.JSX.Element | null {
  const { t } = useTranslation('onboarding')
  const [open, setOpen] = useState(false)
  const [round, setRound] = useState(0)
  useIntent('newMastery', () => {
    setRound((r) => r + 1)
    setOpen(true)
  })
  const onCreated = useCallback(({ rootId }: Created) => {
    setOpen(false)
    navigate(`mastery/${rootId}`)
  }, [])
  return (
    <Dialog
      open={open}
      onClose={() => setOpen(false)}
      title={t('onboarding.title')}
      testId="new-mastery-dialog"
      variant="flat"
    >
      <Wizard key={round} mode="dialog" onCreated={onCreated} />
    </Dialog>
  )
}
