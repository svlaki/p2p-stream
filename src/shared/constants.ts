export const APP_NAME = 'music-app'

export const AUDIO_EXTENSIONS = [
  '.mp3',
  '.flac',
  '.ogg',
  '.oga',
  '.opus',
  '.wav',
  '.aac',
  '.m4a',
  '.aiff',
  '.aif',
  '.wv'
] as const

/** Chunk size for P2P audio transfer (Phase 2). */
export const CHUNK_SIZE = 256 * 1024

/** Custom protocol used to stream local audio files + cover art to the renderer. */
export const MEDIA_PROTOCOL = 'media'

/** Winamp-classic 10-band EQ center frequencies (Hz). */
export const EQ_BANDS = [60, 170, 310, 600, 1000, 3000, 6000, 12000, 14000, 16000] as const

export const EQ_GAIN_RANGE_DB = 12
