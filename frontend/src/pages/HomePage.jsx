import LoginPanel from '../components/LoginPanel.jsx'
import SortTabs from '../components/SortTabs.jsx'
import PostList from '../components/PostList.jsx'
import Sidebar from '../components/Sidebar.jsx'
import './HomePage.css'

export default function HomePage() {
  return (
    <div className="home">
      <div className="home-left">
        <LoginPanel />
      </div>
      <main className="home-center">
        <div className="home-feed">
          <SortTabs />
        </div>
        <Sidebar /> 
      </main>
    </div>
  )
}
