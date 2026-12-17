import { join, resolve, sep } from 'node:path'
import { describe, expect, it } from 'vitest'
import { APP_URL, contentType, resolveAppFile } from '../../src/main/appProtocol'

const root = resolve('out', 'renderer')

describe('app:// files (DEC-52)', () => {
  it('serves files under the renderer folder', () => {
    expect(resolveAppFile(APP_URL, root)).toBe(join(root, 'index.html'))
    expect(resolveAppFile('app://wickwise/assets/a.js', root)).toBe(join(root, 'assets', 'a.js'))
  })

  it('refuses everything else', () => {
    for (const bad of [
      'app://other/index.html',
      'file:///C:/Windows/win.ini',
      'app://wickwise/',
      'app://wickwise/..%2f..%2fpackage.json',
      'app://wickwise/..%5c..%5cpackage.json',
      'app://wickwise/assets/..%2f..%2f..%2fpackage.json',
      'app://wickwise/C:%5cWindows%5cwin.ini',
      'app://wickwise/%00',
      'app://wickwise/%E0%A4%A',
      'not a url',
      'app://wickwise/CON',
      'app://wickwise/assets/nul',
      'app://wickwise/com1.js',
      'app://wickwise/index.html.',
      'app://wickwise/assets%20/a.js'
    ]) {
      expect(resolveAppFile(bad, root), bad).toBeNull()
    }
  })

  it('keeps an encoded parent folder inside the root', () => {
    const file = resolveAppFile('app://wickwise/%2e%2e/%2e%2e/package.json', root)
    expect(file === null || file.startsWith(root + sep)).toBe(true)
  })

  it('labels scripts and styles so the page can load them', () => {
    expect(contentType('a.js')).toBe('text/javascript; charset=utf-8')
    expect(contentType('a.css')).toBe('text/css; charset=utf-8')
    expect(contentType('index.html')).toBe('text/html; charset=utf-8')
    expect(contentType('a.unknown')).toBe('application/octet-stream')
  })
})
