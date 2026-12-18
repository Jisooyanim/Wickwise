import { spawn } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createServer, type Server } from 'node:http'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { _electron, expect, test, type ElectronApplication, type Page } from '@playwright/test'

const root = resolve(__dirname, '../..')
const electronPath = createRequire(__filename)('electron') as unknown as string

let dir: string
let app: ElectronApplication
let page: Page
let server: Server
let hits: string[] = []
let base: string
// Credentials and a stray dev-server address never reach the app under test (C13).
const env = (): Record<string, string> => ({
  ...(Object.fromEntries(
    Object.entries(process.env).filter(([name]) => !/^(ANTHROPIC_|ELECTRON_RENDERER_URL$)/i.test(name))
  ) as Record<string, string>),
  WICKWISE_USER_DATA: join(dir, 'data')
})

test.beforeAll(async () => {
  dir = mkdtempSync(join(tmpdir(), 'wickwise-e2e-'))
  server = createServer((req, res) => {
    hits.push(req.url ?? '')
    res.setHeader('access-control-allow-origin', '*')
    res.end('ok')
  })
  await new Promise<void>((done) => server.listen(0, '127.0.0.1', done))
  const address = server.address()
  base = `http://127.0.0.1:${typeof address === 'object' && address ? address.port : 0}`
  app = await _electron.launch({ args: ['.'], cwd: root, env: env() })
  page = await app.firstWindow()
  await page.waitForSelector('h1')
})

test.afterAll(async () => {
  await app?.close()
  server?.close()
  rmSync(dir, { recursive: true, force: true })
})

test('shows the name, version and disclaimer, using the test data folder', async () => {
  await expect(page.locator('h1')).toHaveText('Wickwise')
  await expect(page.getByTestId('version')).toHaveText('Version 0.0.1')
  await expect(page.locator('.disclaimer')).toContainText('no financial advice')
  const used = await app.evaluate(({ app: electron }) => electron.getPath('userData'))
  expect(used).toBe(join(dir, 'data'))
})

test('is served from the app address, never from a file (DEC-52)', () => {
  expect(page.url()).toBe('app://wickwise/index.html')
})

test('has no Node in the page and only the contract methods', async () => {
  const seen = await page.evaluate(() => ({
    require: typeof (globalThis as Record<string, unknown>)['require'],
    process: typeof (globalThis as Record<string, unknown>)['process'],
    api: Object.keys((window as unknown as { wickwise: object }).wickwise)
  }))
  expect(seen).toEqual({ require: 'undefined', process: 'undefined', api: ['getVersion'] })
})

test('rejects a malformed request', async () => {
  const outcome = await page.evaluate(async () => {
    const api = (window as unknown as { wickwise: { getVersion(r: unknown): Promise<unknown> } }).wickwise
    return api.getVersion({ extra: 1 }).then(
      () => 'accepted',
      () => 'rejected'
    )
  })
  expect(outcome).toBe('rejected')
})

test('cannot reach the network', async () => {
  hits = []
  const violated = await page.evaluate(async (url) => {
    const violation = new Promise<string>((done) => {
      document.addEventListener('securitypolicyviolation', (e) => done(e.violatedDirective), { once: true })
      setTimeout(() => done('none'), 3000)
    })
    await fetch(url).catch(() => undefined)
    return violation
  }, `${base}/fetch`)
  expect(violated).toBe('connect-src')
  expect(hits).toEqual([])
})

test('cannot read a local file by XHR, image, frame or script', async () => {
  const secret = join(dir, 'secret.svg')
  writeFileSync(secret, '<svg xmlns="http://www.w3.org/2000/svg" width="7" height="7"/>')
  const script = join(dir, 'secret.js')
  writeFileSync(script, 'window.__localScript = 1')
  // Chromium refuses a file: frame without firing any event in the page, only a console error.
  const refusals: string[] = []
  const listen = (message: { text(): string }) => {
    if (message.text().startsWith('Not allowed to load local resource:')) refusals.push(message.text())
  }
  page.on('console', listen)
  const got = await page.evaluate(
    async ({ file, js }) => {
      const xhr = await new Promise<string>((done) => {
        const request = new XMLHttpRequest()
        request.onload = () => done('read')
        request.onerror = () => done('blocked')
        try {
          request.open('GET', file)
          request.send()
        } catch {
          done('blocked')
        }
      })
      const load = (tag: 'img' | 'iframe' | 'script', src: string) =>
        new Promise<string>((done) => {
          const element = document.createElement(tag)
          const blocked = () => done('blocked')
          document.addEventListener('securitypolicyviolation', blocked, { once: true })
          element.onerror = blocked
          element.onload = () => setTimeout(() => done('loaded'), 200)
          element.src = src
          document.body.append(element)
          setTimeout(() => done('timeout'), 3000)
        })
      const image = await load('img', file)
      const frame = await load('iframe', file)
      await load('script', js)
      const ran = (window as unknown as { __localScript?: number }).__localScript === 1
      return { xhr, image, frame, script: ran ? 'ran' : 'blocked' }
    },
    { file: pathToFileURL(secret).href, js: pathToFileURL(script).href }
  )
  page.off('console', listen)
  expect({ xhr: got.xhr, image: got.image, script: got.script }).toEqual({
    xhr: 'blocked',
    image: 'blocked',
    script: 'blocked'
  })
  // Blocked means an explicit refusal and no frame holding the file, never just a timeout.
  expect(got.frame === 'blocked' || refusals.some((text) => text.includes('secret.svg'))).toBe(true)
  expect(page.frames().filter((frame) => frame.url().startsWith('file:'))).toEqual([])
})

test('denies new windows and navigation', async () => {
  hits = []
  const before = page.url()
  const opened = await page.evaluate((url) => window.open(url) === null, `${base}/open`)
  expect(opened).toBe(true)
  await page.evaluate((url) => {
    window.location.href = url
  }, `${base}/navigate`)
  await page.waitForTimeout(1000)
  expect(page.url()).toBe(before)
  expect(app.windows()).toHaveLength(1)
  expect(hits).toEqual([])
})

test('denies a permission request through the handler', async () => {
  const logged = app.waitForEvent('console', {
    predicate: (message) => message.text().startsWith('permission denied:')
  })
  const result = await page.evaluate(() => Notification.requestPermission())
  expect(result).toBe('denied')
  expect((await logged).text()).toBe('permission denied: notifications')
})

test('cancels a download the page starts', async () => {
  const cancelled = app.waitForEvent('console', { predicate: (message) => message.text() === 'download denied' })
  await page.evaluate(() => {
    const link = document.createElement('a')
    link.href = URL.createObjectURL(new Blob(['x']))
    link.download = 'note.bat'
    document.body.append(link)
    link.click()
  })
  expect((await cancelled).text()).toBe('download denied')
})

test('the built page carries the source security policy', () => {
  const policy = (path: string) =>
    /http-equiv="Content-Security-Policy"\s+content="([^"]+)"/.exec(readFileSync(join(root, path), 'utf8'))?.[1]
  expect(policy('src/renderer/index.html')).toBeTruthy()
  expect(policy('out/renderer/index.html')).toBe(policy('src/renderer/index.html'))
})

test('a second launch exits and restores the first window if it was minimised', async () => {
  // The real handler on the real window. Whether Windows then lets it to the front is the system's call and is not asserted.
  const minimised = () => app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0]?.isMinimized())
  await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0]?.minimize())
  await expect.poll(minimised).toBe(true)
  const second = spawn(electronPath, ['.'], { cwd: root, env: env(), stdio: 'ignore' })
  const code = await new Promise<number | null>((done, fail) => {
    const timer = setTimeout(() => {
      second.kill()
      fail(new Error('second instance kept running'))
    }, 15_000)
    second.on('exit', (exit) => {
      clearTimeout(timer)
      done(exit)
    })
  })
  expect(code).toBe(0)
  await expect.poll(minimised).toBe(false)
  expect(app.windows()).toHaveLength(1)
})
