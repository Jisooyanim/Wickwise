import { ipcContract, type Channel, type Request, type Response } from '../../shared/ipc/contract'

interface SenderEvent {
  senderFrame: { url: string } | null
}

interface Target {
  devUrl?: string
  appUrl?: string
}

export function isTrustedUrl(url: string, { devUrl, appUrl }: Target): boolean {
  const expected = appUrl ?? devUrl
  if (expected === undefined) return false
  try {
    // `origin` is "null" for a custom scheme, so protocol and host are compared.
    const actual = new URL(url)
    const wanted = new URL(expected)
    return actual.protocol === wanted.protocol && actual.host === wanted.host
  } catch {
    return false
  }
}

/** What the window loads. The dev server is used only unpackaged, and only on localhost. */
export function rendererTarget(input: { isPackaged: boolean; devUrl: string | undefined; appUrl: string }): Target {
  const { isPackaged, devUrl, appUrl } = input
  if (!isPackaged && devUrl && /^http:\/\/localhost:\d+\/?$/.test(devUrl)) return { devUrl }
  return { appUrl }
}

/** Checks the sender, the request and the response; anything wrong throws. */
export function createHandler<C extends Channel>(
  channel: C,
  run: (request: Request<C>) => Response<C>,
  isTrusted: (url: string) => boolean
): (event: SenderEvent, payload: unknown) => Response<C> {
  const { request, response } = ipcContract[channel]
  return (event, payload) => {
    const url = event.senderFrame?.url
    if (url === undefined || !isTrusted(url)) throw new Error(`${channel}: untrusted sender`)
    return response.parse(run(request.parse(payload) as Request<C>)) as Response<C>
  }
}
