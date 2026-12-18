import { resolve } from 'node:path'
import { ESLint } from 'eslint'
import { describe, expect, it } from 'vitest'

const eslint = new ESLint({ cwd: resolve(__dirname, '../..') })

async function restricted(code: string, filePath: string): Promise<boolean> {
  const [result] = await eslint.lintText(code, { filePath })
  const rules = ['no-restricted-imports', 'no-restricted-syntax']
  return result?.messages.some((m) => rules.includes(m.ruleId ?? '')) ?? false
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

  it('catches import() and require as well', async () => {
    const main = 'src/main/index.ts'
    const page = 'src/renderer/src/App.tsx'
    expect(await restricted("void import('../../scripts/verify/x')\n", main)).toBe(true)
    expect(await restricted("require('../../scripts/verify/x')\n", main)).toBe(true)
    expect(await restricted("void import('../../main/window')\n", page)).toBe(true)
    expect(await restricted("require('node:fs')\n", page)).toBe(true)
    expect(await restricted("void import('../../shared/ipc/contract')\n", page)).toBe(false)
  })

  it('keeps shared code free of main-process, preload, renderer, Electron and Node imports', async () => {
    const file = 'src/shared/ipc/contract.ts'
    for (const source of ['../../main/window', '../preload/index', '../../renderer/src/App', 'electron', 'node:fs']) {
      expect(await restricted(`import '${source}'\n`, file), source).toBe(true)
    }
    expect(await restricted("void import('electron')\n", file)).toBe(true)
    expect(await restricted("import 'zod'\n", file)).toBe(false)
  })

  it('allows the shared contract', async () => {
    expect(await restricted("import '../../shared/ipc/contract'\n", 'src/renderer/src/App.tsx')).toBe(false)
  })
}, 30_000)
