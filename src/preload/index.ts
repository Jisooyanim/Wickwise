import { contextBridge, ipcRenderer } from 'electron'
import { apiMethods, type WickwiseApi } from '../shared/ipc/contract'

// One fixed method per contract entry; the renderer never gets ipcRenderer (C16).
const api = Object.fromEntries(
  Object.entries(apiMethods).map(([method, channel]) => [
    method,
    (request: unknown = {}) => ipcRenderer.invoke(channel, request)
  ])
) as unknown as WickwiseApi

contextBridge.exposeInMainWorld('wickwise', api)
