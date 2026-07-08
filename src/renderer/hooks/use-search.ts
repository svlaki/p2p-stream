import { useEffect, useState } from 'react'
import type { SearchResultItem } from '@shared/types/network'
import { createLogger, describeError } from '@shared/utils/logger'

const log = createLogger('use-search')

const DEBOUNCE_MS = 200

export interface SearchState {
  query: string
  setQuery: (query: string) => void
  results: SearchResultItem[]
  active: boolean
}

/** Debounced full-text search over local + network tracks. */
export function useSearch(): SearchState {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<SearchResultItem[]>([])

  const trimmed = query.trim()

  useEffect(() => {
    if (trimmed.length === 0) {
      setResults([])
      return
    }
    let cancelled = false
    const timer = setTimeout(() => {
      window.api.search
        .query(trimmed)
        .then((items) => {
          if (!cancelled) {
            setResults(items)
          }
        })
        .catch((error) => log.warn(`search failed: ${describeError(error)}`))
    }, DEBOUNCE_MS)
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [trimmed])

  return { query, setQuery, results, active: trimmed.length > 0 }
}
