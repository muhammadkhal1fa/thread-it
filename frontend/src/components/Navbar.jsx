import './Navbar.css'

export default function Navbar() {
  return (
    <header className="navbar">
      <a className="navbar-logo" href="/">thread-it</a>

      <form className="navbar-search" role="search" onSubmit={(e) => e.preventDefault()}>
        <span className="navbar-search-icon">t</span>
        <input type="search" placeholder="Explore thread-it"/>
      </form>

      <nav className="navbar-actions">
        <button className="btn btn-grey">Sign Up</button>
        <button className="btn btn-primary">Log In</button>
        <button className="navbar-more" aria-label="More options">•••</button>
      </nav>
    </header>
  )
}
