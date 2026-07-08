import { IpcChannels } from '@shared/types/ipc'
import { searchQuerySchema } from '@shared/schemas/network.schema'
import { handleIpc } from './ipc-util'
import { searchTracks } from '../search/search-index'

export function registerSearchIpc(): void {
  handleIpc(IpcChannels.searchQuery, (rawPayload) => {
    const { query, limit } = searchQuerySchema.parse(rawPayload)
    return searchTracks(query, limit)
  })
}
