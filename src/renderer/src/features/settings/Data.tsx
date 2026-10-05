import { useCallback, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { formatDate } from '@shared/i18n/format'
import type { BackupInfo } from '@shared/ipc'
import type { Lang } from '@shared/types'
import { Button, ConfirmDialog, useToast } from '@renderer/ui'
import { useCore, useReadonly, useSteamStatus } from '@renderer/data'
import { useChannel, type Run } from './channel'
import { cloudProblem } from './model'
import { ImportBox } from './ImportBox'

function Banners(): React.JSX.Element {
  const { t } = useTranslation('settings')
  const readonly = useReadonly()
  const problem = cloudProblem(useSteamStatus().cloud)
  return (
    <>
      {readonly ? (
        <p
          role="status"
          data-testid="banner-readonly"
          className="rounded-lg border border-line bg-paper-sunken p-3 text-sm"
        >
          {t('settings.data.readonly')}
        </p>
      ) : null}
      {problem ? (
        <p
          role="status"
          data-testid="banner-cloud"
          className="rounded-lg border border-line bg-paper-sunken p-3 text-sm"
        >
          {t(problem === 'account' ? 'settings.data.cloudAccount' : 'settings.data.cloudApp')}
        </p>
      ) : null}
    </>
  )
}

function Backups({ run }: { run: Run }): React.JSX.Element {
  const { t, i18n } = useTranslation('settings')
  const lang: Lang = i18n.language === 'zh-CN' ? 'zh-CN' : 'en'
  const core = useCore()
  const toast = useToast()
  const [list, setList] = useState<BackupInfo[] | null>(null)
  const [pending, setPending] = useState<BackupInfo | null>(null)
  const load = useCallback(
    () =>
      run(core.transport.invoke('data:backups', undefined)).then((r) => setList(r?.value ?? [])),
    [core, run]
  )
  useEffect(() => {
    void load()
  }, [load])
  const restore = async (): Promise<void> => {
    const target = pending
    setPending(null)
    if (!target) return
    const r = await run(core.transport.invoke('data:restoreBackup', { name: target.name }))
    if (!r) return
    toast.show({ tone: 'success', message: t('settings.data.restored') })
    await load()
  }
  return (
    <div className="space-y-2">
      <h4 className="font-medium">{t('settings.data.backupsHeading')}</h4>
      {list && list.length === 0 ? (
        <p className="text-sm text-ink-soft" data-testid="backups-empty">
          {t('settings.data.backupsEmpty')}
        </p>
      ) : null}
      <ul className="space-y-1">
        {(list ?? []).map((b) => (
          <li
            key={b.name}
            data-testid={`backup-${b.name}`}
            className="flex items-center justify-between gap-3 text-sm"
          >
            <span>
              {t('settings.data.backupRow', {
                name: b.name,
                date: formatDate(lang, b.savedAt, core.ctx.tzOffsetMin(b.savedAt))
              })}
            </span>
            <Button size="sm" data-testid={`restore-${b.name}`} onClick={() => setPending(b)}>
              {t('settings.data.restore')}
            </Button>
          </li>
        ))}
      </ul>
      <ConfirmDialog
        open={pending !== null}
        danger
        title={t('settings.data.restoreTitle')}
        message={t('settings.data.restoreBody', { name: pending?.name ?? '' })}
        confirmWord={t('settings.data.restoreWord')}
        confirmLabel={t('settings.data.restore')}
        onConfirm={() => void restore()}
        onCancel={() => setPending(null)}
      />
    </div>
  )
}

function Verify({ run }: { run: Run }): React.JSX.Element {
  const { t } = useTranslation('settings')
  const core = useCore()
  const [result, setResult] = useState<{ checked: number; problems: string[] } | null>(null)
  return (
    <div className="space-y-2">
      <h4 className="font-medium">{t('settings.data.verifyHeading')}</h4>
      <Button
        data-testid="data-verify"
        onClick={() =>
          void run(core.transport.invoke('data:verify', undefined)).then((r) =>
            setResult(r?.value ?? null)
          )
        }
      >
        {t('settings.data.verify')}
      </Button>
      {result ? (
        <div role="status" data-testid="verify-result" className="text-sm">
          {result.problems.length === 0 ? (
            <p>{t('settings.data.verifyOk', { checked: result.checked })}</p>
          ) : (
            <>
              <p>
                {t('settings.data.verifyProblems', {
                  checked: result.checked,
                  count: result.problems.length
                })}
              </p>
              <ul className="list-disc pl-5">
                {result.problems.map((p) => (
                  <li key={p}>{p}</li>
                ))}
              </ul>
            </>
          )}
        </div>
      ) : null}
    </div>
  )
}

export function DataSection(): React.JSX.Element {
  const { t } = useTranslation('settings')
  const core = useCore()
  const toast = useToast()
  const run = useChannel()
  const doExport = async (format: 'json' | 'csv'): Promise<void> => {
    const r = await run(core.transport.invoke('data:export', { format }))
    const path = r?.value.path
    if (path) toast.show({ tone: 'success', message: t('settings.data.exported', { path }) })
  }
  const open = (target: 'data' | 'logs' | 'backups'): void =>
    void run(core.transport.invoke('system:openPath', { target }))
  return (
    <section aria-labelledby="settings-data-h" data-testid="settings-data" className="space-y-4">
      <h3 id="settings-data-h" className="text-lg font-semibold">
        {t('settings.data.heading')}
      </h3>
      <Banners />
      <div className="space-y-2">
        <h4 className="font-medium">{t('settings.data.exportHeading')}</h4>
        <div className="flex flex-wrap gap-2">
          <Button data-testid="export-json" onClick={() => void doExport('json')}>
            {t('settings.data.exportJson')}
          </Button>
          <Button data-testid="export-csv" onClick={() => void doExport('csv')}>
            {t('settings.data.exportCsv')}
          </Button>
        </div>
      </div>
      <ImportBox run={run} />
      <Backups run={run} />
      <Verify run={run} />
      <div className="space-y-2">
        <h4 className="font-medium">{t('settings.data.foldersHeading')}</h4>
        <div className="flex flex-wrap gap-2">
          <Button data-testid="open-data" onClick={() => open('data')}>
            {t('settings.data.openData')}
          </Button>
          <Button data-testid="open-backups" onClick={() => open('backups')}>
            {t('settings.data.openBackups')}
          </Button>
          <Button data-testid="open-logs" onClick={() => open('logs')}>
            {t('settings.data.openLogs')}
          </Button>
        </div>
      </div>
    </section>
  )
}
