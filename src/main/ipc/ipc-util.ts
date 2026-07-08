import { ipcMain } from 'electron'
import type { IpcResult } from '@shared/types/ipc'
import { createLogger, describeError } from '@shared/utils/logger'

const log = createLogger('ipc')

/**
 * Register an invoke handler that wraps its result in the shared
 * `{ success, data } | { success, error }` envelope.
 */
export function handleIpc<T>(
  channel: string,
  handler: (...args: unknown[]) => T | Promise<T>
): void {
  ipcMain.handle(channel, async (_event, ...args): Promise<IpcResult<T>> => {
    try {
      const data = await handler(...args)
      return { success: true, data }
    } catch (error) {
      log.error(`${channel} failed: ${describeError(error)}`)
      return { success: false, error: describeError(error) }
    }
  })
}
