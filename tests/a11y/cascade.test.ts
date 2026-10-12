// SKN-12b: cascade specificity test. Verifies that skin token selectors strictly out-rank
// the pixel defaults in tokens.css, and that the fixture skin blocks use exactly those selectors.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  specificity,
  compareSpecificity,
  skinTokenSelectors,
  readAllSkinBlocks,
  TOKENS_CSS_PATH
} from './skinTokens'

const FIXTURE_PATH = join(import.meta.dirname, 'fixtures/skin-tokens.css')

describe('SKN-12b cascade specificity', () => {
  describe('specificity calculator', () => {
    it(':root is (0,1,0)', () => {
      expect(specificity(':root')).toEqual([0, 1, 0])
    })
    it(":root[data-theme='dark'] is (0,2,0)", () => {
      expect(specificity(":root[data-theme='dark']")).toEqual([0, 2, 0])
    })
    it(":root:not([data-theme='light']) is (0,2,0)", () => {
      expect(specificity(":root:not([data-theme='light'])")).toEqual([0, 2, 0])
    })
    it("html:root[data-skin='x'] is (0,2,1)", () => {
      expect(specificity("html:root[data-skin='x']")).toEqual([0, 2, 1])
    })
    it("html:root[data-skin='x'][data-theme='dark'] is (0,3,1)", () => {
      expect(specificity("html:root[data-skin='x'][data-theme='dark']")).toEqual([0, 3, 1])
    })
    it("html:root[data-skin='x']:not([data-theme='light']) is (0,3,1)", () => {
      expect(specificity("html:root[data-skin='x']:not([data-theme='light'])")).toEqual([0, 3, 1])
    })
  })

  describe('specificity calculator: classes and combinators', () => {
    it('.x is (0,1,0)', () => expect(specificity('.x')).toEqual([0, 1, 0]))
    it('div.x is (0,1,1)', () => expect(specificity('div.x')).toEqual([0, 1, 1]))
    it('a > b is (0,0,2)', () => expect(specificity('a > b')).toEqual([0, 0, 2]))
  })

  describe('base.css focus ring', () => {
    it('pixel focus rule resolves without P/tokens.css (var(--px, 2px) fallback)', () => {
      const css = readFileSync(join(process.cwd(), 'src/renderer/src/styles/base.css'), 'utf8')
      const m = css.match(/html\[data-skin='pixel'\] :focus-visible\s*\{([^}]*)\}/)
      expect(m).not.toBeNull()
      const body = m![1]
      for (const v of body.matchAll(/var\(--px([^)]*)\)/g)) {
        expect(v[1], body).toMatch(/^,\s*2px$/)
      }
      expect(body).toMatch(/outline:/)
    })
  })

  describe('tokens.css pixel selectors', () => {
    const pixelBlocks = readAllSkinBlocks(TOKENS_CSS_PATH)
    const pixelSelectors = pixelBlocks.map((b) => b.selector)

    it('contains exactly the three pixel selectors', () => {
      expect(pixelSelectors).toEqual([
        ':root',
        ":root[data-theme='dark']",
        ":root:not([data-theme='light'])"
      ])
    })

    it('pixel block specificities are (0,1,0), (0,2,0), (0,2,0)', () => {
      const specs = pixelSelectors.map((s) => specificity(s))
      expect(specs).toEqual([
        [0, 1, 0],
        [0, 2, 0],
        [0, 2, 0]
      ])
    })
  })

  describe('skin selectors out-rank pixel selectors', () => {
    // Read the actual pixel selectors from the file rather than hard-coding
    const pixelBlocks = readAllSkinBlocks(TOKENS_CSS_PATH)
    const pixelSels = pixelBlocks.map((b) => b.selector)
    const skinSels = skinTokenSelectors('x')

    it('skinTokenSelectors returns the three prescribed selectors', () => {
      expect(skinSels).toEqual([
        "html:root[data-skin='x']",
        "html:root[data-skin='x'][data-theme='dark']",
        "html:root[data-skin='x']:not([data-theme='light'])"
      ])
    })

    it('skin selectors are (0,2,1), (0,3,1), (0,3,1)', () => {
      expect(skinSels.map((s) => specificity(s))).toEqual([
        [0, 2, 1],
        [0, 3, 1],
        [0, 3, 1]
      ])
    })

    it('every skin selector is strictly above every pixel selector', () => {
      for (const skinSel of skinSels) {
        const skinSpec = specificity(skinSel)
        for (const pixelSel of pixelSels) {
          const pixelSpec = specificity(pixelSel)
          expect(
            compareSpecificity(skinSpec, pixelSpec),
            `${skinSel} (${String(skinSpec)}) must beat ${pixelSel} (${String(pixelSpec)})`
          ).toBeGreaterThan(0)
        }
      }
    })
  })

  describe('fixture skin blocks use exactly the prescribed selectors', () => {
    const fixtureBlocks = readAllSkinBlocks(FIXTURE_PATH)

    for (const id of ['fixture-dark', 'fixture-light']) {
      const expected = skinTokenSelectors(id)
      const fixtureSelectorsForId = fixtureBlocks
        .map((b) => b.selector)
        .filter((s) => s.includes(`data-skin='${id}'`) || s.includes(`data-skin="${id}"`))

      it(`${id} has exactly the three prescribed selectors`, () => {
        expect([...fixtureSelectorsForId].sort()).toEqual([...expected].sort())
      })

      it(`${id} selectors have specificity (0,2,1), (0,3,1), (0,3,1)`, () => {
        expect(expected.map((s) => specificity(s))).toEqual([
          [0, 2, 1],
          [0, 3, 1],
          [0, 3, 1]
        ])
      })
    }
  })
})
