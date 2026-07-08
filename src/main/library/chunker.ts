import { open } from 'node:fs/promises'
import { CHUNK_SIZE } from '@shared/constants'

export function chunkCount(fileSizeBytes: number): number {
  return Math.max(1, Math.ceil(fileSizeBytes / CHUNK_SIZE))
}

/**
 * Read chunk `index` (0-based, CHUNK_SIZE bytes, last chunk may be shorter)
 * of the file. Returns null when the index is out of range.
 */
export async function readChunk(filePath: string, index: number): Promise<Buffer | null> {
  const handle = await open(filePath, 'r')
  try {
    const { size } = await handle.stat()
    const offset = index * CHUNK_SIZE
    if (index < 0 || offset >= size) {
      return null
    }
    const length = Math.min(CHUNK_SIZE, size - offset)
    const buffer = Buffer.alloc(length)
    await handle.read(buffer, 0, length, offset)
    return buffer
  } finally {
    await handle.close()
  }
}
