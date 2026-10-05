import { describe, expect, it } from 'vitest'
import { encodeSave } from '../persistence/files'
import { onDisk } from '../persistence/testkit'
import { APP_URL, makeIpcRig } from './testkit'
import { appUrlMatcher, createCommitPort } from './index'

const create = { t: 'mastery.create', title: 'AI', lang: 'en', templateId: 'ai' } as const

describe('IPC-01 validation and senders', () => {
  it('rejects invalid and internal commands without touching the Store', async () => {
    const r = await makeIpcRig()
    const v0 = r.store.version()
    for (const bad of [
      null,
      { t: 'nope' },
      { t: 'node.create', parentId: 'x' },
      { t: 'unlock.markSynced', key: 'K', at: 1 },
      { t: 'steam.retry', extra: 1 }
    ]) {
      expect(await r.dispatch(bad)).toMatchObject({ ok: false, code: 'INVALID_INPUT' })
    }
    expect(r.store.version()).toBe(v0)
    expect(r.calls).toEqual([])
  })

  it('rejects a null senderFrame and a foreign origin on every channel', async () => {
    const r = await makeIpcRig()
    const channels = [...r.handlers.keys()]
    expect(channels).toHaveLength(11)
    for (const ch of channels) {
      for (const event of [
        { senderFrame: null },
        { senderFrame: { url: 'https://evil.example/' } }
      ]) {
        const res = await r.invoke(ch, undefined, event).then(
          (v) => v,
          () => 'rejected'
        )
        if (res !== 'rejected') expect(res).toMatchObject({ ok: false, code: 'INVALID_INPUT' })
        expect(res).not.toBe('pong')
      }
    }
    expect(r.calls).toEqual([])
    expect(r.sent).toEqual([])
  })

  it('treats a throwing origin check as untrusted', async () => {
    const r = await makeIpcRig({
      isAppUrl: () => {
        throw new Error('boom')
      }
    })
    await expect(r.invoke('app:ping')).rejects.toThrow()
  })

  it('matches the dev server origin and the packaged file prefix only', () => {
    const m = appUrlMatcher({ devUrl: 'http://localhost:5173/', fileUrlPrefix: 'file:///app/' })
    expect(m('http://localhost:5173/#/plan')).toBe(true)
    expect(m(APP_URL)).toBe(true)
    expect(m('file:///other/x.html')).toBe(false)
    expect(m('http://localhost:5174/')).toBe(false)
    expect(m('not a url')).toBe(false)
    expect(appUrlMatcher({ fileUrlPrefix: 'file:///app/' })('http://localhost:5173/')).toBe(false)
  })

  it('answers ping and snapshot for the app frame', async () => {
    const r = await makeIpcRig()
    expect(await r.invoke('app:ping')).toBe('pong')
    const s = (await r.invoke('core:snapshot')) as {
      version: number
      edition: string
      readonly: boolean
    }
    expect(s).toMatchObject({ version: 0, edition: 'full', readonly: false })
    await expect(r.invoke('core:snapshot', { x: 1 })).rejects.toThrow()
    for (const ch of ['data:backups', 'data:verify'])
      expect(await r.invoke(ch, { x: 1 })).toMatchObject({ ok: false, code: 'INVALID_INPUT' })
  })

  it('turns a throwing service into INTERNAL', async () => {
    const r = await makeIpcRig()
    r.deps.store.execute = () => {
      throw new Error('x')
    }
    expect(await r.dispatch(create)).toMatchObject({ ok: false, code: 'INTERNAL' })
    expect(r.logger.lines.some((l) => l.startsWith('error: ipc core:dispatch'))).toBe(true)
  })
})

describe('IPC-02 routing and durability', () => {
  it('flushes a durable command before the reply and only schedules a non-durable one', async () => {
    const r = await makeIpcRig()
    const v = await r.must({ ...create, baselineMin: 60 })
    expect(v.applied?.durable).toBe(true)
    expect(r.calls).toEqual(['flush'])
    expect((await onDisk(r.fs)).nodes.length).toBeGreaterThan(0)
    r.calls.length = 0
    const plain = await r.must({ t: 'mastery.create', title: 'Plain', lang: 'en' })
    expect(plain.applied?.durable).toBe(false)
    expect(r.calls).toEqual(['schedule'])
  })

  it('sends plan.* to the Store without a flush, with the reserved interval of a running timer', async () => {
    const r = await makeIpcRig()
    const m = await r.must(create)
    const node = m.applied?.patch.nodes?.[0]?.id as string
    r.calls.length = 0
    const p = await r.must({ t: 'plan.create', nodeId: node, day: '2026-03-02', plannedMin: 30 })
    expect(p.applied?.durable).toBe(false)
    expect(r.calls).not.toContain('flush')
    const run = await r.must({ t: 'timer.start', nodeId: node, mode: 'stopwatch' })
    expect(run.timer?.kind).toBe('running')
    r.th.tickN(1200)
    r.ctx.advance(1200_000)
    const reserved = r.th.svc.reservedInterval()
    expect(reserved).not.toBeNull()
    const startedAt = (reserved?.startedAt as number) - 300_000
    const entry = { t: 'session.addManual', nodeId: node, startedAt, durationSec: 600 } as const
    expect(await r.dispatch(entry)).toMatchObject({ ok: false, code: 'OVERLAP' })
    // The same entry is fine once the timer is idle: no segment was committed in the meantime.
    const idle = await makeIpcRig()
    const n2 = (await idle.must(create)).applied?.patch.nodes?.[0]?.id as string
    idle.ctx.advance(1200_000)
    expect(await idle.dispatch({ ...entry, nodeId: n2 })).toMatchObject({ ok: true })
  })

  it('routes timer.* to the TimerService, commits the segment and flushes before the reply', async () => {
    const r = await makeIpcRig()
    const node = (await r.must(create)).applied?.patch.nodes?.[0]?.id as string
    await r.must({ t: 'timer.start', nodeId: node, mode: 'stopwatch' })
    r.th.tickN(120)
    r.calls.length = 0
    const stop = await r.must({ t: 'timer.stop' })
    expect(stop.timer).toEqual({ kind: 'idle' })
    expect(stop.applied?.patch.sessions).toHaveLength(1)
    expect(stop.applied?.summary).toBeDefined()
    expect(r.calls.length).toBeGreaterThan(0)
    expect(r.calls.every((c) => c === 'flush')).toBe(true)
    expect(r.sent.at(-1)).toMatchObject({ ev: 'timer:view', payload: { kind: 'idle' } })
    expect((await onDisk(r.fs)).sessions).toHaveLength(1)
    expect(r.store.state().sessions.size).toBe(1)
  })

  it('answers a timer error as a value', async () => {
    const r = await makeIpcRig()
    expect(await r.dispatch({ t: 'timer.pause' })).toMatchObject({ ok: false, code: 'TIMER_STATE' })
    const node = (await r.must(create)).applied?.patch.nodes?.[0]?.id as string
    r.th.flags.archived.add(node)
    expect(await r.dispatch({ t: 'timer.start', nodeId: node, mode: 'stopwatch' })).toMatchObject({
      ok: false,
      code: 'NODE_ARCHIVED'
    })
  })

  it('replies once to start-while-running with the old segment committed and the new run started', async () => {
    const r = await makeIpcRig()
    const a = (await r.must(create)).applied?.patch.nodes?.[0]?.id as string
    await r.must({ t: 'timer.start', nodeId: a, mode: 'stopwatch' })
    r.th.tickN(60)
    const before = r.sent.length
    const second = await r.must({ t: 'timer.start', nodeId: a, mode: 'stopwatch' })
    expect(second.timer?.kind).toBe('running')
    expect(second.applied?.patch.sessions).toHaveLength(1)
    expect(r.store.state().sessions.size).toBe(1)
    expect(r.sent.slice(before).filter((s) => s.ev === 'timer:view')).toHaveLength(1)
  })

  it('sends steam.retry to the SteamService and prefs.update to the Repository', async () => {
    const r = await makeIpcRig()
    expect(await r.dispatch({ t: 'steam.retry' })).toMatchObject({
      ok: true,
      value: { applied: null }
    })
    expect(r.steamCalls).toEqual(['retry'])
    expect(r.sent.at(-1)?.ev).toBe('steam:status')
    r.calls.length = 0
    expect(await r.dispatch({ t: 'prefs.update', patch: { theme: 'dark' } })).toMatchObject({
      ok: true
    })
    expect(r.repo.getPrefs().theme).toBe('dark')
    expect(r.sent.at(-1)).toMatchObject({
      ev: 'core:change',
      payload: { prefs: { theme: 'dark' } }
    })
    expect(r.calls).toEqual([])
    expect(await r.dispatch({ t: 'prefs.update', patch: { uiScale: 99 } })).toMatchObject({
      ok: false,
      code: 'INVALID_INPUT'
    })
  })

  it('broadcasts core:change for every Store change, with the summary when there is one', async () => {
    const r = await makeIpcRig()
    await r.must(create)
    const ch = r.sent.filter((s) => s.ev === 'core:change')
    expect(ch).toHaveLength(1)
    expect(ch[0]?.payload).toMatchObject({ version: 1 })
  })

  it('reports a failed durable flush instead of acknowledging', async () => {
    const r = await makeIpcRig()
    r.fs.failNext('writeFile', 'ENOSPC', 50)
    const res = await r.dispatch({ ...create, baselineMin: 60 })
    expect(res).toMatchObject({ ok: false, code: 'STORAGE' })
  })
})

describe('IPC serialisation and the timer commit port', () => {
  /** Blocks the nth file write (inside the Repository) until released. */
  function blockWrites(r: Awaited<ReturnType<typeof makeIpcRig>>, nth = 1) {
    let release!: () => void
    let reached!: () => void
    const gate = new Promise<void>((res) => (release = res))
    const hit = new Promise<void>((res) => (reached = res))
    const orig = r.fs.writeFile.bind(r.fs)
    let n = 0
    r.fs.writeFile = async (...a: Parameters<typeof orig>) => {
      if (++n === nth) {
        reached()
        await gate
      }
      return orig(...a)
    }
    return { release, hit }
  }

  async function donorJson() {
    const donor = await makeIpcRig({}, { idPrefix: 'donor-' })
    await donor.must({ ...create, baselineMin: 60 })
    return new TextDecoder().decode(encodeSave(donor.store.toSaveData()))
  }

  it('keeps both an import and a dispatch fired while the import is inside the Repository', async () => {
    const json = await donorJson()
    const r = await makeIpcRig()
    // The first write is the import's own save, so the dispatch lands while the doc it adopts is in flight.
    const block = blockWrites(r, 1)
    const imp = r.invoke('data:import', { kind: 'json', mode: 'merge', text: json })
    await block.hit
    const add = r.dispatch({ t: 'mastery.create', title: 'Mine', lang: 'en', baselineMin: 30 })
    block.release()
    expect(await imp).toMatchObject({ ok: true })
    expect((await add).ok).toBe(true)
    const titles = (await onDisk(r.fs)).nodes.map((n) => n.title)
    expect(titles).toContain('AI')
    expect(titles).toContain('Mine')
    expect([...r.store.state().nodes.values()].map((n) => n.title)).toEqual(
      expect.arrayContaining(['AI', 'Mine'])
    )
  })

  it('a timer commit fired during an import waits for it and keeps both', async () => {
    const json = await donorJson()
    const r = await makeIpcRig()
    const node = (await r.must({ ...create, title: 'Mine' })).applied?.patch.nodes?.[0]
      ?.id as string
    const block = blockWrites(r, 2)
    // The second write is the backup rotation inside the import's save.
    const imp = r.invoke('data:import', { kind: 'json', mode: 'merge', text: json })
    await block.hit
    const seg = {
      segmentId: 'seg-1',
      runId: 'run-1',
      nodeId: node,
      startedAt: Date.parse('2026-03-01T09:00:00Z'),
      durationSec: 600,
      tzOffsetMin: 0,
      flags: {}
    }
    const commit = r.port(seg, { clockSkewed: false })
    block.release()
    expect(await imp).toMatchObject({ ok: true })
    expect(await commit).toMatchObject({ ok: true })
    const disk = await onDisk(r.fs)
    expect(disk.nodes.map((n) => n.title)).toEqual(expect.arrayContaining(['AI', 'Mine']))
    expect(disk.sessions.some((x) => x.nodeId === node)).toBe(true)
    expect([...r.store.state().sessions.values()].some((x) => x.nodeId === node)).toBe(true)
    expect([...r.store.state().nodes.values()].map((n) => n.title)).toContain('AI')
  })

  async function restoreRig() {
    const r = await makeIpcRig()
    const root = (await r.must({ ...create, baselineMin: 60 })).applied?.patch.nodes?.[0]
    await r.must({ t: 'node.delete', id: root?.id as string, mode: 'cascade', confirmTitle: 'AI' })
    const list = (await r.invoke('data:backups')) as { ok: true; value: { name: string }[] }
    const name = list.value.find((b) => b.name.startsWith('pre-destructive-'))?.name as string
    r.dialogAnswers.confirm = true
    return { r, name }
  }

  it('a timer commit fired during a restore waits for it and Store and disk agree', async () => {
    const { r, name } = await restoreRig()
    const node = (await r.must({ ...create, title: 'Mine', baselineMin: 60 })).applied?.patch
      .nodes?.[0]?.id as string
    const block = blockWrites(r, 1)
    // Write 1 is the pre-destructive copy, inside the restore.
    const res = r.invoke('data:restoreBackup', { name })
    await block.hit
    const seg = {
      segmentId: 'seg-1',
      runId: 'run-1',
      nodeId: node,
      startedAt: Date.parse('2026-03-01T09:00:00Z'),
      durationSec: 600,
      tzOffsetMin: 0,
      flags: {}
    }
    let settled = false
    const commit = r.port(seg, { clockSkewed: false }).then((v) => ((settled = true), v))
    await new Promise((res) => setTimeout(res, 20))
    expect(settled).toBe(false)
    block.release()
    expect(await res).toMatchObject({ ok: true })
    const c = await commit
    const inDisk = (await onDisk(r.fs)).sessions.some((x) => x.nodeId === node)
    const inStore = [...r.store.state().sessions.values()].some((x) => x.nodeId === node)
    expect(inStore).toBe(inDisk)
    if (c.ok) expect(inDisk).toBe(true)
  })

  it('a dispatch fired during a restore is not lost', async () => {
    const { r, name } = await restoreRig()
    const block = blockWrites(r, 1)
    const res = r.invoke('data:restoreBackup', { name })
    await block.hit
    const add = r.dispatch({ t: 'mastery.create', title: 'Mine', lang: 'en', baselineMin: 30 })
    await new Promise((done) => setTimeout(done, 20))
    // The dispatch queues behind the restore: the Store has not seen it yet.
    expect([...r.store.state().nodes.values()].map((n) => n.title)).not.toContain('Mine')
    block.release()
    expect(await res).toMatchObject({ ok: true })
    expect((await add).ok).toBe(true)
    const titles = (await onDisk(r.fs)).nodes.map((n) => n.title)
    expect(titles).toContain('AI')
    expect(titles).toContain('Mine')
    expect([...r.store.state().nodes.values()].map((n) => n.title)).toEqual(
      expect.arrayContaining(['AI', 'Mine'])
    )
  })

  it('createCommitPort flushes the save before resolving and passes a failed write on', async () => {
    const r = await makeIpcRig()
    const node = (await r.must(create)).applied?.patch.nodes?.[0]?.id as string
    const seg = {
      segmentId: 'seg-1',
      runId: 'run-1',
      nodeId: node,
      startedAt: Date.parse('2026-03-01T09:00:00Z'),
      durationSec: 600,
      tzOffsetMin: 0,
      flags: {}
    }
    const info = { clockSkewed: false }
    const port = createCommitPort({ store: r.store, repo: r.deps.repo })
    r.calls.length = 0
    expect(await port(seg, info)).toMatchObject({ ok: true })
    expect(r.calls).toEqual(['flush'])
    expect((await onDisk(r.fs)).sessions).toHaveLength(1)
    // A repeat commit is not an error.
    expect(await port(seg, info)).toMatchObject({ ok: true })
    const seg2 = { ...seg, segmentId: 'seg-2', startedAt: seg.startedAt + 1_000_000 }
    r.fs.failNext('writeFile', 'ENOSPC', 50)
    expect(await port(seg2, info)).toMatchObject({ ok: false, code: 'STORAGE' })
  })
})

describe('PER-05 cascade delete takes a pre-destructive backup first', () => {
  it('writes the backup (with the node still alive) before the Store deletes', async () => {
    const r = await makeIpcRig()
    const root = (await r.must({ ...create, baselineMin: 60 })).applied?.patch.nodes?.find(
      (n) => n.parentId === null
    )
    expect(root).toBeDefined()
    r.calls.length = 0
    const del = await r.dispatch({
      t: 'node.delete',
      id: root?.id as string,
      mode: 'cascade',
      confirmTitle: 'AI'
    })
    expect(del.ok).toBe(true)
    expect(r.calls[0]).toBe('preDestructive')
    const names = (await r.repo.listBackups()).map((b) => b.name)
    expect(names.some((n) => n.startsWith('pre-destructive-'))).toBe(true)
    const backup = names.find((n) => n.startsWith('pre-destructive-')) as string
    const bytes = await r.fs
      .readFile(`/data/用户 数据/IWBAM test/backups/${backup}`)
      .catch(() => null)
    expect(bytes).not.toBeNull()
  })

  it('does not back up for reassign deletes, and a wrong confirmTitle writes no new state', async () => {
    const r = await makeIpcRig()
    const root = (await r.must(create)).applied?.patch.nodes?.[0]
    r.calls.length = 0
    const bad = await r.dispatch({
      t: 'node.delete',
      id: root?.id as string,
      mode: 'cascade',
      confirmTitle: 'nope'
    })
    expect(bad.ok).toBe(false)
    const re = await r.dispatch({ t: 'node.delete', id: 'ghost', mode: 'reassign' })
    expect(re.ok).toBe(false)
    expect(r.calls.filter((c) => c === 'preDestructive')).toHaveLength(0)
    expect((await r.repo.listBackups()).some((b) => b.name.startsWith('pre-destructive-'))).toBe(
      false
    )
  })
})
