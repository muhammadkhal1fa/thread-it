import { SEARCH_TABS } from '../api/search.js'
import './SearchTabs.css'

export default function SearchTabs({ selected, onSelect }) {
  return (
    <nav className="search-tabs">
      {SEARCH_TABS.map((tab) => {
        let className = 'search-tab'
        if (tab.id === selected) {
          className = 'search-tab active'
        }

        return (
          <button
            key={tab.id}
            type="button"
            className={className}
            onClick={() => onSelect(tab.id)}
          >
            {tab.label}
          </button>
        )
      })}
    </nav>
  )
}
