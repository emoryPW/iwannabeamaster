import js from '@eslint/js'
import { defineConfig } from 'eslint/config'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import tseslint from 'typescript-eslint'

const TESTS = ['**/*.test.ts', '**/*.test.tsx', '**/*.perf.test.ts', 'tests/**', 'e2e/**']
const NODE_ONLY = ['node:*', 'electron', 'electron/*']
const RENDERER_PATHS = ['@renderer', '@renderer/*', '**/renderer/**']
const MAIN_PATHS = ['@main', '@main/*', '**/main/**']

const restrict = (...groups) => ({
  'no-restricted-imports': [
    'error',
    { patterns: groups.map(([group, message]) => ({ group, message })) }
  ]
})

export default defineConfig(
  {
    ignores: [
      'out/**',
      '.out/**',
      'dist/**',
      'dist-steam/**',
      '.coverage/**',
      '.shots/**',
      '.pw/**',
      '.cache/**',
      'node_modules/**',
      '**/*.tsbuildinfo'
    ]
  },
  js.configs.recommended,
  {
    files: ['**/*.{ts,tsx,mts}'],
    extends: [tseslint.configs.recommendedTypeChecked],
    languageOptions: {
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname }
    }
  },
  // Untyped: scripts and root configs.
  {
    files: ['scripts/**/*.mjs', '*.mjs', '*.mts'],
    extends: [tseslint.configs.disableTypeChecked],
    languageOptions: { globals: globals.node }
  },
  // TypeScript sources: unused-vars convention.
  {
    files: ['**/*.{ts,tsx,mts}'],
    rules: {
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }
      ]
    }
  },
  // PLAN 4.1 purity: core and shared are pure.
  {
    files: ['src/core/**/*.{ts,tsx}', 'src/shared/**/*.{ts,tsx}'],
    ignores: TESTS,
    rules: {
      ...restrict(
        [
          [...NODE_ONLY, 'fs', 'path', 'os', 'child_process'],
          'core and shared are pure: no electron or node:* imports'
        ],
        [['react', 'react/*', 'react-dom', 'react-dom/*'], 'core and shared must not import react'],
        [[...MAIN_PATHS, ...RENDERER_PATHS], 'core and shared import neither main nor renderer']
      ),
      'no-restricted-syntax': [
        'error',
        {
          selector: "CallExpression[callee.object.name='Date'][callee.property.name='now']",
          message: 'Use ctx.now() instead of Date.now()'
        },
        {
          selector: "NewExpression[callee.name='Date'][arguments.length=0]",
          message: 'Use ctx.now() instead of new Date()'
        },
        {
          selector: "CallExpression[callee.object.name='Math'][callee.property.name='random']",
          message: 'Use ctx.newId() or an injected rng instead of Math.random()'
        }
      ]
    }
  },
  // Tests in core and shared still keep the layer boundaries.
  {
    files: ['src/core/**/*.test.{ts,tsx}', 'src/shared/**/*.test.{ts,tsx}'],
    rules: restrict([
      [...MAIN_PATHS, ...RENDERER_PATHS],
      'core and shared import neither main nor renderer'
    ])
  },
  // Main never imports the renderer.
  {
    files: ['src/main/**/*.{ts,tsx}', 'src/preload/**/*.{ts,tsx}'],
    rules: restrict([RENDERER_PATHS, 'main and preload never import the renderer'])
  },
  // Renderer: no electron, no node:*, never main.
  {
    files: ['src/renderer/**/*.{ts,tsx}'],
    rules: restrict(
      [[...NODE_ONLY], 'the renderer must not import electron or node:*'],
      [MAIN_PATHS, 'the renderer never imports main']
    ),
    languageOptions: { globals: globals.browser }
  },
  {
    files: ['src/renderer/**/*.{ts,tsx}'],
    extends: [reactHooks.configs.flat.recommended]
  },
  {
    files: [
      'src/main/**/*.ts',
      'src/preload/**/*.ts',
      'tests/**/*.ts',
      '*.mts',
      'playwright.config.ts'
    ],
    languageOptions: { globals: globals.node }
  },
  {
    files: ['src/**/*.{ts,tsx}'],
    ignores: TESTS,
    rules: { 'max-lines': ['error', { max: 450, skipBlankLines: true, skipComments: true }] }
  }
)
