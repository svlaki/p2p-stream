interface SearchBarProps {
  query: string
  onQueryChange: (query: string) => void
}

export function SearchBar({ query, onQueryChange }: SearchBarProps): JSX.Element {
  return (
    <div className="search-bar">
      <span className="search-label">SEARCH</span>
      <input
        className="search-input wa-bevel-in"
        type="text"
        value={query}
        spellCheck={false}
        placeholder="artist, title, album…"
        onChange={(event) => onQueryChange(event.target.value)}
      />
      {query && (
        <button type="button" className="wa-button" onClick={() => onQueryChange('')}>
          X
        </button>
      )}
    </div>
  )
}
