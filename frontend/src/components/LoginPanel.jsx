import './LoginPanel.css'


export default function LoginPanel({ onOpenAuth }) {
  return (
    <aside className="login-panel">
      <h2>Join the most real place on the internet</h2>

      <button className="login-option" onClick={() => onOpenAuth('login')}>
        <img className="user-icon" src="/user-icon.png" alt="" />
        <span>Continue with Username</span>
      </button>

      <button className="login-option" onClick={() => onOpenAuth('login')}>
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
