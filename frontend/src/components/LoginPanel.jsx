import './LoginPanel.css'

// Left column: shown to logged-out visitors.
// Our backend only has username/password auth, so the buttons are Log in / Sign up
// instead of Google / Apple / Phone sign-in.
export default function LoginPanel() {
  return (
    <aside className="login-panel">
      <h2>Join the most real place on the internet</h2>

      <button className="login-option">
        <img className="user-icon" src="/user-icon.png" alt="" />
        <span>Continue with Username</span>
      </button>

      <button className="login-option">
        <img src="/email-icon.png" alt="" />
        <span>Continue with Email</span>
      </button>

      <p className="login-terms">
        By continuing, you agree to enjoying the dopest of all websites.
      </p>

      <div className="login-art"/>
    </aside>
  )
}
