import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import Sidebar from '../components/Sidebar'
import TopBar from '../components/TopBar'
import SummaryCards from '../components/SummaryCards'
import ScoreForm from '../components/ScoreForm'
import HistoryTable from '../components/HistoryTable'

export default function Dashboard() {
  const [userEmail, setUserEmail] = useState('')
  const [refreshKey, setRefreshKey] = useState(0)

  // Sidebar open state — default true on desktop (≥1024px), false on mobile
  const [sidebarOpen, setSidebarOpen] = useState(window.innerWidth >= 1024)
  const [isMobile, setIsMobile] = useState(window.innerWidth < 1024)

  // Track screen size to update mobile flag on resize
  useEffect(() => {
    const handler = () => {
      const mobile = window.innerWidth < 1024
      setIsMobile(mobile)
      // On desktop resize back in, auto-open sidebar; on mobile resize, auto-close
      if (!mobile) setSidebarOpen(true)
    }
    window.addEventListener('resize', handler)
    return () => window.removeEventListener('resize', handler)
  }, [])

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setUserEmail(data?.session?.user?.email || '')
    })
  }, [])

  function handleScored() {
    setRefreshKey(k => k + 1)
  }

  function toggleSidebar() {
    setSidebarOpen(prev => !prev)
  }

  // On desktop: main content shifts right by 256px when sidebar is open.
  // On mobile: main content never shifts — sidebar overlays on top.
  const mainMarginLeft = (!isMobile && sidebarOpen) ? '256px' : '0'

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#0F1117' }}>

      {/* Sidebar — receives open state and close handler */}
      <Sidebar
        userEmail={userEmail}
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      {/* Main content area — shifts right on desktop when sidebar open */}
      <div style={{
        marginLeft: mainMarginLeft,
        minHeight: '100vh',
        transition: 'margin-left 0.25s ease',
      }}>
        <TopBar title="Dashboard" onToggleSidebar={toggleSidebar} />

        <main style={{ padding: '24px' }}>
          <SummaryCards refreshKey={refreshKey} />
          <ScoreForm onScored={handleScored} />
          <HistoryTable refreshKey={refreshKey} />
        </main>
      </div>
    </div>
  )
}
