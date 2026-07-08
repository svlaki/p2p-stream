import { IpcChannels } from '@shared/types/ipc'
import { recordPlaySchema } from '@shared/schemas/library.schema'
import { handleIpc } from './ipc-util'
import { recordPlay } from '../db/repositories/track.repository'

export function registerPlayerIpc(): void {
  handleIpc(IpcChannels.playerRecordPlay, (rawPayload) => {
    const { trackId } = recordPlaySchema.parse(rawPayload)
    recordPlay(trackId)
  })
}
