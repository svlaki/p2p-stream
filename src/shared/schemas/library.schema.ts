import { z } from 'zod'

export const folderIdSchema = z.string().min(1).max(64)

export const recordPlaySchema = z.object({
  trackId: z.string().min(1).max(64)
})
