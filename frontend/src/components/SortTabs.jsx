import { useState } from 'react'
import './SortTabs.css'

const SORT_OPTIONS = ['Hot', 'New', 'Top']

// Dropdown for choosing how posts are sorted.
// Once PostList fetches posts, move `selected` up to HomePage so PostList can read it too.
export default function SortTabs() {
  const [selected, setSelected] = useState('Hot')
  const [isOpen, setIsOpen] = useState(false)

  const toggleMenu = () => {
    setIsOpen(!isOpen)
  }

  const selectOption = (option) => {
    setSelected(option)
    setIsOpen(false)
  }

  return (
    <div className="sort-bar">
      <div className="sort-dropdown">
        <button className={isOpen ? 'sort-button open' : 'sort-button'} onClick={toggleMenu}>
          {selected}
          <ArrowDown />
        </button>

        {isOpen && (
          <ul className="sort-menu">
            <li className="sort-menu-label">Sort by</li>

            {SORT_OPTIONS.map((option) => {
              const isSelected = option === selected

              return (
                <li key={option}>
                  <button
                    className={isSelected ? 'sort-option active' : 'sort-option'}
                    onClick={() => selectOption(option)}
                  >
                    {option}
                  </button>
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </div>
  )
}

// the small ▾ arrow next to the option (SVGS WOOOOOOOOO)
function ArrowDown() {
  return (
    <svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="m5 8 5 5 5-5" />
    </svg>
  )
}
