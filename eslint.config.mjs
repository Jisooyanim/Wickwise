import js from '@eslint/js'
import tseslint from 'typescript-eslint'

const noScripts = { group: ['**/scripts/**'], message: 'The app never imports scripts/ (DEC-49).' }

export default tseslint.config(
  { ignores: ['node_modules/', 'out/', 'dist/', 'design/', 'test-results/', 'playwright-report/'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['scripts/**/*.mjs'],
    languageOptions: { globals: { console: 'readonly', process: 'readonly' } }
  },
  {
    files: ['src/**/*.{ts,tsx}'],
    rules: { 'no-restricted-imports': ['error', { patterns: [noScripts] }] }
  },
  {
    files: ['src/renderer/**/*.{ts,tsx}'],
    rules: {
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
