import { describe, expect, it } from 'vitest'

import { splitLintable } from '../../scripts/check-scope.mjs'

describe('check-scope filter', () => {
  it('passes lintable paths and directories, skips the rest', () => {
    const r = splitLintable([
      'a/b.ts',
      'a/c.tsx',
      'a/d.mts',
      'a/e.mjs',
      'a/f.js',
      'a/dir',
      'a/camp.css',
      'docs/x.md'
    ])
    expect(r.lintable).toEqual(['a/b.ts', 'a/c.tsx', 'a/d.mts', 'a/e.mjs', 'a/f.js', 'a/dir'])
    expect(r.skipped).toEqual(['a/camp.css', 'docs/x.md'])
  })
})
