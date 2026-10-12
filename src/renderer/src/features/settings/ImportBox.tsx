import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button, ConfirmDialog, Select, useToast } from '@renderer/ui'
import { useCore, useReadonly } from '@renderer/data'
import type { Run } from './channel'

type Mode = 'merge' | 'replace'
interface Picked {
  name: string
  kind: 'json' | 'csv'
  text: string
}

function readText(file: File): Promise<string> {
  if (typeof file.text === 'function') return file.text()
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '')
    reader.onerror = () => reject(reader.error ?? new Error('read failed'))
    reader.readAsText(file)
  })
}

export function ImportBox({ run }: { run: Run }): React.JSX.Element {
  const { t } = useTranslation('settings')
  const core = useCore()
  const toast = useToast()
  const readonly = useReadonly()
  const input = useRef<HTMLInputElement>(null)
  const [mode, setMode] = useState<Mode>('merge')
  const [asking, setAsking] = useState<Picked | null>(null)

  const doImport = async (p: Picked): Promise<void> => {
    const r = await run(core.transport.invoke('data:import', { kind: p.kind, mode, text: p.text }))
    if (r) toast.show({ tone: 'success', message: t('settings.data.imported', { ...r.value }) })
  }

  const onFile = async (file: File | undefined): Promise<void> => {
    if (!file) return
    const lower = file.name.toLowerCase()
    const kind = lower.endsWith('.json') ? 'json' : lower.endsWith('.csv') ? 'csv' : null
    if (input.current) input.current.value = ''
    if (!kind) {
      toast.show({ tone: 'error', message: t('settings.data.importBadFile') })
      return
    }
    if (kind === 'csv' && mode === 'replace') {
      toast.show({ tone: 'error', message: t('settings.data.importCsvMergeOnly') })
      return
    }
    const picked: Picked = { name: file.name, kind, text: await readText(file) }
    if (mode === 'replace') setAsking(picked)
    else await doImport(picked)
  }

  return (
    <div className="pq-set-block">
      <h4 className="pq-set-h4">{t('settings.data.importHeading')}</h4>
      <Select
        label={t('settings.data.importMode')}
        testId="import-mode"
        disabled={readonly}
        value={mode}
        onChange={(v) => setMode(v === 'replace' ? 'replace' : 'merge')}
        options={[
          { value: 'merge', label: t('settings.data.importMerge') },
          { value: 'replace', label: t('settings.data.importReplace') }
        ]}
      />
      <input
        ref={input}
        type="file"
        accept=".json,.csv"
        hidden
        data-testid="import-file"
        aria-label={t('settings.data.importFile')}
        onChange={(e) => void onFile(e.target.files?.[0])}
      />
      <Button
        data-testid="import-choose"
        disabled={readonly}
        onClick={() => input.current?.click()}
      >
        {t('settings.data.importFile')}
      </Button>
      <ConfirmDialog
        open={asking !== null}
        danger
        title={t('settings.data.replaceTitle')}
        message={t('settings.data.replaceBody', { file: asking?.name ?? '' })}
        confirmWord={t('settings.data.replaceWord')}
        confirmLabel={t('settings.data.replaceConfirm')}
        onCancel={() => setAsking(null)}
        onConfirm={() => {
          const p = asking
          setAsking(null)
          if (p) void doImport(p)
        }}
      />
    </div>
  )
}
