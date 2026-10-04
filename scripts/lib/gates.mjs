// PLAN 10 gate table. Longest matching prefix wins; tests/ and scripts/ have no gate.
export const GATES = {
  'src/core': { lines: 90, branches: 85 },
  'src/shared': { lines: 90, branches: 85 },
  'src/main': { lines: 80 },
  'src/preload': { lines: 80 },
  'src/renderer': { lines: 60 }
}

/** Gate for a repo-relative path, or undefined when none applies. */
export function gateFor(path) {
  const p = path.replaceAll('\\', '/').replace(/^\.\//, '').replace(/\/+$/, '')
  let best
  for (const prefix of Object.keys(GATES)) {
    if ((p === prefix || p.startsWith(prefix + '/')) && (!best || prefix.length > best.length)) {
      best = prefix
    }
  }
  return best ? GATES[best] : undefined
}

/** Glob-keyed thresholds for vitest's coverage.thresholds (global test:coverage run). */
export function coverageThresholds() {
  return Object.fromEntries(Object.entries(GATES).map(([prefix, t]) => [`${prefix}/**`, t]))
}
