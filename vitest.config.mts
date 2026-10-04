import { defineConfig } from 'vitest/config'
import { aliases, buildDefines } from './scripts/lib/aliases.mjs'
import { coverageThresholds } from './scripts/lib/gates.mjs'

const globalSetup = ['./tests/global-setup.ts']
const coverage = {
  provider: 'v8' as const,
  include: ['src/**/*.{ts,tsx}'],
  exclude: [
    'src/**/*.test.{ts,tsx}',
    'src/**/*.perf.test.ts',
    'src/main/index.ts',
    'src/preload/index.ts',
    'src/renderer/src/main.tsx',
    'src/**/*.d.ts'
  ],
  // The repo-wide gate (npm run test:coverage); test:dir passes thresholds on the CLI instead.
  thresholds: process.env.IWBAM_GATES === 'all' ? coverageThresholds() : undefined
}

export default defineConfig({
  resolve: { alias: aliases },
  define: buildDefines(),
  cacheDir: `.cache/vitest/${process.env.IWBAM_TASK || 'x'}`,
  test: {
    globalSetup,
    coverage,
    projects: [
      {
        extends: true,
        test: {
          globalSetup,
          name: 'node',
          environment: 'node',
          include: ['tests/**/*.test.ts', 'src/{shared,core,main,preload}/**/*.test.ts'],
          exclude: ['**/*.perf.test.ts', '**/node_modules/**']
        }
      },
      {
        extends: true,
        test: {
          globalSetup,
          name: 'renderer',
          environment: 'jsdom',
          include: ['src/renderer/**/*.test.{ts,tsx}'],
          exclude: ['**/*.perf.test.ts', '**/node_modules/**'],
          setupFiles: ['./tests/setup-renderer.ts']
        }
      },
      {
        extends: true,
        test: {
          globalSetup,
          name: 'perf',
          environment: 'node',
          include: ['**/*.perf.test.ts'],
          exclude: ['**/node_modules/**']
        }
      }
    ]
  }
})
