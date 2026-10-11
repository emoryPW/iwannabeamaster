// R8c: the pure parts of scripts/measure-idle.mjs (ps parsing, descendants, summary, budgets, arguments).
import { describe, expect, it } from 'vitest'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

interface Mod {
  parseCpuTime(t: string): number
  parsePs(t: string): { pid: number; ppid: number; rssKb: number; cpuSec: number }[]
  descendants<T extends { pid: number; ppid: number }>(rows: T[], root: number): T[]
  summarize(s: { t: number; procs: { pid: number; rssKb: number; cpuSec: number }[] }[]): {
    cpuPct: number
    cpuSec: number
    rssMaxMb: number
    rssAvgMb: number
    processes: number
  }
  overBudget(s: { cpuPct: number; rssMaxMb: number }): string[]
  parseArgs(a: string[]): {
    scenarios: string[]
    seconds: number
    settle: number
    json?: string
    budget: boolean
  }
}

const mod = (await import(
  pathToFileURL(join(__dirname, '../../scripts/measure-idle.mjs')).href
)) as Mod

describe('measure-idle', () => {
  it('parses ps cpu times', () => {
    expect(mod.parseCpuTime('0:00.17')).toBeCloseTo(0.17)
    expect(mod.parseCpuTime('1:02.50')).toBeCloseTo(62.5)
    expect(mod.parseCpuTime('1:00:01')).toBe(3601)
    expect(mod.parseCpuTime('1-00:00:02')).toBe(86402)
    expect(() => mod.parseCpuTime('abc')).toThrow(/bad cpu time/)
  })

  it('parses ps rows and skips junk', () => {
    const rows = mod.parsePs('  10     1  2048   0:01.00\nnot a row\n  11    10  1024   0:00.50\n')
    expect(rows).toEqual([
      { pid: 10, ppid: 1, rssKb: 2048, cpuSec: 1 },
      { pid: 11, ppid: 10, rssKb: 1024, cpuSec: 0.5 }
    ])
  })

  it('finds the root and every descendant, nothing else', () => {
    const rows = [
      { pid: 1, ppid: 0 },
      { pid: 10, ppid: 1 },
      { pid: 11, ppid: 10 },
      { pid: 12, ppid: 11 },
      { pid: 20, ppid: 1 }
    ]
    expect(mod.descendants(rows, 10).map((r) => r.pid)).toEqual([10, 11, 12])
  })

  it('summarizes cpu as percent of one core and rss in MB', () => {
    const s = mod.summarize([
      {
        t: 0,
        procs: [
          { pid: 1, rssKb: 102400, cpuSec: 5 },
          { pid: 2, rssKb: 102400, cpuSec: 1 }
        ]
      },
      {
        t: 15,
        procs: [
          { pid: 1, rssKb: 204800, cpuSec: 5.3 },
          { pid: 2, rssKb: 102400, cpuSec: 1.3 }
        ]
      },
      {
        t: 30,
        procs: [
          { pid: 1, rssKb: 102400, cpuSec: 5.6 },
          { pid: 2, rssKb: 102400, cpuSec: 1.6 }
        ]
      }
    ])
    expect(s.cpuSec).toBeCloseTo(1.2)
    expect(s.cpuPct).toBeCloseTo(4)
    expect(s.rssMaxMb).toBeCloseTo(300)
    expect(s.processes).toBe(2)
    expect(() => mod.summarize([])).toThrow()
  })

  it('treats a process that appears later as having used no time before', () => {
    const s = mod.summarize([
      { t: 0, procs: [{ pid: 1, rssKb: 1024, cpuSec: 1 }] },
      {
        t: 10,
        procs: [
          { pid: 1, rssKb: 1024, cpuSec: 1 },
          { pid: 2, rssKb: 1024, cpuSec: 9 }
        ]
      }
    ])
    expect(s.cpuSec).toBe(0)
  })

  it('flags 3 percent and 600 MB', () => {
    expect(mod.overBudget({ cpuPct: 2.99, rssMaxMb: 599 })).toEqual([])
    expect(mod.overBudget({ cpuPct: 3, rssMaxMb: 600 })).toHaveLength(2)
  })

  it('parses arguments', () => {
    expect(mod.parseArgs([])).toMatchObject({ seconds: 30, budget: true })
    expect(
      mod.parseArgs(['--', '--scenarios', 'home,hidden', '--seconds', '5', '--no-budget'])
    ).toMatchObject({
      scenarios: ['home', 'hidden'],
      seconds: 5,
      budget: false
    })
    expect(() => mod.parseArgs(['--scenarios', 'nope'])).toThrow(/Unknown scenario/)
    expect(() => mod.parseArgs(['--seconds', '1'])).toThrow(/Invalid/)
    expect(() => mod.parseArgs(['--json'])).toThrow(/Missing/)
    expect(() => mod.parseArgs(['--x'])).toThrow(/Unknown argument/)
  })
})
