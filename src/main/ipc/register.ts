import { ipcContract, type Channel, type Request, type Response } from '../../shared/ipc/contract'

interface SenderEvent {
  senderFrame: { url: string } | null
}

interface Target {
  devUrl?: string
  fileUrl?: string
}

export function isTrustedUrl(url: string, { devUrl, fileUrl }: Target): boolean {
  if (fileUrl !== undefined) return url === fileUrl
  if (devUrl === undefined) return false
  try {
    return new URL(url).origin === new URL(devUrl).origin
  } catch {
    return false
  }
}

/** What the window loads. The dev server is used only unpackaged, and only on localhost. */
export function rendererTarget(input: { isPackaged: boolean; devUrl: string | undefined; fileUrl: string }): Target {
  const { isPackaged, devUrl, fileUrl } = input
  if (!isPackaged && devUrl && /^http:\/\/localhost:\d+\/?$/.test(devUrl)) return { devUrl }
  return { fileUrl }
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
