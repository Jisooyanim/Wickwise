import { resolve } from 'node:path'
import { ESLint } from 'eslint'
import { describe, expect, it } from 'vitest'

const eslint = new ESLint({ cwd: resolve(__dirname, '../..') })

async function restricted(code: string, filePath: string): Promise<boolean> {
  const [result] = await eslint.lintText(code, { filePath })
  return result?.messages.some((m) => m.ruleId === 'no-restricted-imports') ?? false
}

describe('import boundaries (K5)', () => {
  it('keeps spike and tool scripts out of the app', async () => {
    expect(await restricted("import '../../scripts/verify/x'\n", 'src/main/index.ts')).toBe(true)
    expect(await restricted("export * from '../../scripts/tools/x'\n", 'src/main/index.ts')).toBe(true)
  })

  it('keeps main-process code, Electron and Node out of the renderer', async () => {
    const file = 'src/renderer/src/App.tsx'
    for (const source of ['../../main/window', 'electron', 'node:fs', '../../preload/index']) {
      expect(await restricted(`import '${source}'\n`, file), source).toBe(true)
    }
  })

  it('allows the shared contract', async () => {
    expect(await restricted("import '../../shared/ipc/contract'\n", 'src/renderer/src/App.tsx')).toBe(false)
  })
}, 30_000)
