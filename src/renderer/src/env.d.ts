import type { WickwiseApi } from '../../shared/ipc/contract'

declare global {
  interface Window {
    wickwise: WickwiseApi
  }
}

