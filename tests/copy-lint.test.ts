// COPY-LINT: PLAN 8.2 ban lists and the PLAN 9 glossary over every locale file that exists.
// COPY_LINT_NS=home,plan narrows the scan; a namespace that has no file yet never fails the run.
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  BAN_NAMESPACES,
  GLOSSARY_ZH_FORBIDDEN,
  STRICT_NAMESPACES,
  lintLocales,
  lintString,
  narrowedNamespaces
} from './i18n/copyLint'

describe('COPY-LINT locale files', () => {
  it('pins namespace list membership', () => {
    const ban = BAN_NAMESPACES as readonly string[]
    for (const ns of ['hud', 'stats', 'benchmarks', 'log', 'settings', 'honest', 'about']) {
      expect(ban).toContain(ns)
    }
    expect([...STRICT_NAMESPACES]).toEqual(['home', 'results', 'plan', 'hud'])
    for (const ns of ['mastery', 'masteries', 'timer', 'common']) {
      expect(ban).not.toContain(ns)
      expect(STRICT_NAMESPACES as readonly string[]).not.toContain(ns)
    }
  })

  it('no locale string breaks the ban lists or the glossary', () => {
    const violations = lintLocales(undefined, narrowedNamespaces(process.env.COPY_LINT_NS))
    expect(violations).toEqual([])
  })

  it('the copy deck keeps the zh glossary', () => {
    const deck = readFileSync(resolve(import.meta.dirname, '../docs/dev/copy-deck.md'), 'utf8')
    const hits = GLOSSARY_ZH_FORBIDDEN.filter((term) => deck.includes(term))
    expect(hits).toEqual([])
  })

  it('a narrowed scan for a namespace without files passes', () => {
    expect(lintLocales(undefined, ['no-such-namespace'])).toEqual([])
    expect(lintString('home', 'en', 'Nice. Ten minutes closer.', 'x')).toEqual([])
  })
})
