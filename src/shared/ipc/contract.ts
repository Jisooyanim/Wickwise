import { z } from 'zod'

// Every IPC channel is defined here, once. Only the coordinator edits this file (DEC-40).
export const ipcContract = {
  'app:getVersion': {
    request: z.strictObject({}),
    response: z.strictObject({ version: z.string().min(1) })
  }
} as const

export type Channel = keyof typeof ipcContract
export type Request<C extends Channel> = z.infer<(typeof ipcContract)[C]['request']>
export type Response<C extends Channel> = z.infer<(typeof ipcContract)[C]['response']>

// The preload builds exactly these methods and nothing else (C16).
export const apiMethods = { getVersion: 'app:getVersion' } as const

export type WickwiseApi = {
  [M in keyof typeof apiMethods]: (
    request?: Request<(typeof apiMethods)[M]>
  ) => Promise<Response<(typeof apiMethods)[M]>>
}
