import type { Channel, Request, Response } from '../../shared/ipc/contract'

interface Deps {
  version: () => string
}

/** What each channel does, apart from Electron, so the leak sweep can call every one (C06). */
export function handlerImpls(deps: Deps): { [C in Channel]: (request: Request<C>) => Response<C> } {
  return {
    'app:getVersion': () => ({ version: deps.version() })
  }
}
