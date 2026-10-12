import { describe, expect, it } from 'vitest'
import {
  FRAME_SPECS,
  frameDataUri,
  frameMatrix,
  frameSvg,
  runsOf,
  sliceOf,
  svgSize
} from './frames'

// ---------------------------------------------------------------------------
// FRM-01: string-equality fixtures for the window frame
// ---------------------------------------------------------------------------

describe('FRM-01 window frame matrix and run counts', () => {
  const spec = FRAME_SPECS.window

  it('window spec has rings=3, notch=2, slice=5, size=11', () => {
    expect(spec.rings).toBe(3)
    expect(spec.notch).toBe(2)
    expect(sliceOf(spec)).toBe(5)
    expect(svgSize(spec)).toBe(11)
  })

  it('produces the correct 11x11 colour matrix', () => {
    const m = frameMatrix(spec)
    expect(m.length).toBe(11)
    expect(m[0].length).toBe(11)

    // Transparent corners (depth < 0 due to notch)
    expect(m[0][0]).toBeNull() // top-left corner
    expect(m[0][1]).toBeNull()
    expect(m[1][0]).toBeNull()
    expect(m[10][0]).toBeNull() // bottom-left
    expect(m[0][10]).toBeNull() // top-right
    expect(m[10][10]).toBeNull() // bottom-right

    // Depth 0 = outline (void #1A1C2C)
    expect(m[0][2]).toBe('#1A1C2C')
    expect(m[0][5]).toBe('#1A1C2C')
    expect(m[0][8]).toBe('#1A1C2C')

    // Depth 1 = line (silver #94B0C2)
    expect(m[1][2]).toBe('#94B0C2')
    expect(m[1][5]).toBe('#94B0C2')
    expect(m[1][8]).toBe('#94B0C2')

    // Depth 2 bevel: top/left = highlight (band #3B5DC9)
    expect(m[2][2]).toBe('#3B5DC9')
    expect(m[2][5]).toBe('#3B5DC9')
    expect(m[3][2]).toBe('#3B5DC9')

    // Depth 2 bevel: bottom/right = shade (track #333C57)
    expect(m[2][8]).toBe('#333C57')
    expect(m[8][2]).toBe('#333C57')
    expect(m[8][8]).toBe('#333C57')

    // Interior (depth >= 3) is transparent
    expect(m[3][3]).toBeNull()
    expect(m[5][5]).toBeNull()
    expect(m[7][7]).toBeNull()
  })

  it('has the expected run counts per tone', () => {
    const m = frameMatrix(spec)
    const runs = runsOf(m)

    // Void outline (#1A1C2C): the perimeter ring minus the corners
    const outlineRuns = runs.get('#1A1C2C')
    expect(outlineRuns).toBeDefined()
    // Top row: M2 0h7 (1 run), left col y2-8: 7 individual runs,
    // right col y2-8: 7 individual runs, bottom row: M2 10h7 (1 run),
    // two transition pixels at y=1 and y=9: M1 1h1, M9 1h1, M1 9h1, M9 9h1
    expect(outlineRuns!.length).toBe(20)

    // Silver line (#94B0C2): the second ring
    const lineRuns = runs.get('#94B0C2')
    expect(lineRuns).toBeDefined()
    expect(lineRuns!.length).toBe(16)

    // Band highlight (#3B5DC9): top and left of bevel ring
    const hiRuns = runs.get('#3B5DC9')
    expect(hiRuns).toBeDefined()
    expect(hiRuns!.length).toBe(6) // top row of bevel (1 run) + 5 left-edge singles

    // Track shade (#333C57): bottom and right of bevel ring
    const loRuns = runs.get('#333C57')
    expect(loRuns).toBeDefined()
    expect(loRuns!.length).toBe(7) // right col of bevel (6 singles) + bottom row (1 run)
  })

  it('frameSvg produces valid SVG with crispEdges', () => {
    const svg = frameSvg(spec)
    expect(svg).toContain('shape-rendering="crispEdges"')
    expect(svg).toContain('viewBox')
    expect(svg).toContain('11')
    expect(svg).toContain('<path')
    expect(svg).toContain('#1A1C2C')
    expect(svg).toContain('#94B0C2')
    expect(svg).toContain('#3B5DC9')
    expect(svg).toContain('#333C57')
  })

  it('frameDataUri starts with the correct prefix', () => {
    const uri = frameDataUri(spec)
    expect(uri).toMatch(/^data:image\/svg\+xml,/)
    expect(uri).not.toContain('"')
    expect(uri).not.toContain('<')
    expect(uri).not.toContain('>')
    expect(uri).not.toContain('#')
  })
})

// ---------------------------------------------------------------------------
// FRM-01 fixtures: string equality
// ---------------------------------------------------------------------------

const WINDOW_ROWS = [
  '- - 1A1C2C 1A1C2C 1A1C2C 1A1C2C 1A1C2C 1A1C2C 1A1C2C - -',
  '- 1A1C2C 94B0C2 94B0C2 94B0C2 94B0C2 94B0C2 94B0C2 94B0C2 1A1C2C -',
  '1A1C2C 94B0C2 3B5DC9 3B5DC9 3B5DC9 3B5DC9 3B5DC9 3B5DC9 333C57 94B0C2 1A1C2C',
  '1A1C2C 94B0C2 3B5DC9 - - - - - 333C57 94B0C2 1A1C2C',
  '1A1C2C 94B0C2 3B5DC9 - - - - - 333C57 94B0C2 1A1C2C',
  '1A1C2C 94B0C2 3B5DC9 - - - - - 333C57 94B0C2 1A1C2C',
  '1A1C2C 94B0C2 3B5DC9 - - - - - 333C57 94B0C2 1A1C2C',
  '1A1C2C 94B0C2 3B5DC9 - - - - - 333C57 94B0C2 1A1C2C',
  '1A1C2C 94B0C2 333C57 333C57 333C57 333C57 333C57 333C57 333C57 94B0C2 1A1C2C',
  '- 1A1C2C 94B0C2 94B0C2 94B0C2 94B0C2 94B0C2 94B0C2 94B0C2 1A1C2C -',
  '- - 1A1C2C 1A1C2C 1A1C2C 1A1C2C 1A1C2C 1A1C2C 1A1C2C - -'
]

const PRESSED_SVG =
  '<svg xmlns="http://www.w3.org/2000/svg" width="7" height="7" viewBox="0 0 7 7" shape-rendering="crispEdges"><path fill="#1A1C2C" d="M1 0h5v1h-5zM0 1h1v1h-1zM6 1h1v1h-1zM0 2h1v1h-1zM6 2h1v1h-1zM0 3h1v1h-1zM6 3h1v1h-1zM0 4h1v1h-1zM6 4h1v1h-1zM0 5h1v1h-1zM6 5h1v1h-1zM1 6h5v1h-5z"/><path fill="#EF7D57" d="M1 1h4v1h-4zM1 2h1v1h-1zM1 3h1v1h-1zM1 4h1v1h-1z"/><path fill="#FFEBB5" d="M5 1h1v1h-1zM5 2h1v1h-1zM5 3h1v1h-1zM5 4h1v1h-1zM1 5h5v1h-5z"/></svg>'

describe('FRM-01 fixtures', () => {
  it('the full 11x11 window matrix equals the fixture', () => {
    const rows = frameMatrix(FRAME_SPECS.window).map((r) =>
      r.map((c) => (c ? c.slice(1) : '-')).join(' ')
    )
    expect(rows).toEqual(WINDOW_ROWS)
  })

  it('frameSvg of the pressed primary equals the fixture', () => {
    expect(frameSvg(FRAME_SPECS['button-primary-pressed'])).toBe(PRESSED_SVG)
  })

  it('pressed primary is the primary with the bevel inverted', () => {
    const a = frameMatrix(FRAME_SPECS['button-primary'])
    const b = frameMatrix(FRAME_SPECS['button-primary-pressed'])
    expect(b[1][1]).toBe(a[5][5])
    expect(b[5][5]).toBe(a[1][1])
  })

  it('invalid input is rose and disabled is slate', () => {
    expect(frameMatrix(FRAME_SPECS['input-invalid'])[0][3]).toBe('#FF8FA3')
    expect(frameMatrix(FRAME_SPECS['button-disabled'])[0][3]).toBe('#566C86')
  })
})

// ---------------------------------------------------------------------------
// FRM-02: symmetry property (mirror in x and y, except bevel tones)
// ---------------------------------------------------------------------------

describe('FRM-02 frame symmetry', () => {
  /** Normalise bevel tones for symmetry comparison: replace highlight and shade with a single marker. */
  function normaliseBevel(
    matrix: (string | null)[][],
    spec: { tones: readonly (string | readonly [string, string])[] }
  ): (string | null)[][] {
    const bevelHi = new Set<string>()
    const bevelLo = new Set<string>()
    for (const tone of spec.tones) {
      if (typeof tone !== 'string') {
        bevelHi.add(tone[0])
        bevelLo.add(tone[1])
      }
    }
    return matrix.map((row) =>
      row.map((c) => {
        if (c === null) return null
        if (bevelHi.has(c) || bevelLo.has(c)) return '__BEVEL__'
        return c
      })
    )
  }

  for (const [name, spec] of Object.entries(FRAME_SPECS)) {
    it(`${name} is symmetric in x and y (ignoring bevel direction)`, () => {
      const raw = frameMatrix(spec)
      const norm = normaliseBevel(raw, spec)
      const S = norm.length

      // Mirror in x
      for (let y = 0; y < S; y++) {
        for (let x = 0; x < S; x++) {
          expect(norm[y][x]).toBe(norm[y][S - 1 - x])
        }
      }

      // Mirror in y
      for (let y = 0; y < S; y++) {
        for (let x = 0; x < S; x++) {
          expect(norm[y][x]).toBe(norm[S - 1 - y][x])
        }
      }
    })
  }
})

// ---------------------------------------------------------------------------
// Additional: every FRAME_SPECS entry has tones.length === rings
// ---------------------------------------------------------------------------

describe('FRAME_SPECS consistency', () => {
  for (const [name, spec] of Object.entries(FRAME_SPECS)) {
    it(`${name} has tones.length === rings (${spec.rings})`, () => {
      expect(spec.tones.length).toBe(spec.rings)
    })
  }

  it('all 13 named frames are present', () => {
    const names = Object.keys(FRAME_SPECS)
    expect(names).toHaveLength(13)
    expect(names).toEqual(
      expect.arrayContaining([
        'window',
        'button-primary',
        'button-primary-pressed',
        'button-disabled',
        'input-invalid',
        'button-secondary',
        'button-ghost',
        'button-danger',
        'input',
        'item-slot',
        'toast',
        'tooltip',
        'portrait'
      ])
    )
  })
})
