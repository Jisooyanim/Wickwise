import js from '@eslint/js'
import tseslint from 'typescript-eslint'

// `no-restricted-imports` does not see import() or require, so those are matched here.
const dynamic = (source, message) => [
  { selector: `ImportExpression > Literal[value=/${source}/]`, message },
  { selector: `CallExpression[callee.name='require'] > Literal[value=/${source}/]`, message }
]
const scripts = 'scripts[\\u002F]'
const untrusted = '^(electron|node:.*)$|(main|preload)[\\u002F]'

const noScripts = { group: ['**/scripts/**'], message: 'The app never imports scripts/ (DEC-49).' }

export default tseslint.config(
  { ignores: ['node_modules/', '**/out/', 'dist/', 'design/', 'test-results/', 'playwright-report/'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['scripts/**/*.mjs'],
    languageOptions: { globals: { console: 'readonly', process: 'readonly' } }
  },
  {
    files: ['src/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': ['error', { patterns: [noScripts] }],
      'no-restricted-syntax': ['error', ...dynamic(scripts, noScripts.message)]
    }
  },
  {
    files: ['src/renderer/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-syntax': [
        'error',
        ...dynamic(scripts, noScripts.message),
        ...dynamic(untrusted, 'The renderer is untrusted.')
      ],
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            noScripts,
            {
              group: ['**/main/**', '**/preload/**', 'electron', 'node:*'],
              message: 'The renderer is untrusted: it uses the preload methods only.'
            }
          ]
        }
      ]
    }
  }
)
