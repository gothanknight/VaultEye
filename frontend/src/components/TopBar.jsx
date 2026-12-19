import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'

// Props:
//   title           — current page name shown in breadcrumb
//   onToggleSidebar — callback to toggle sidebar open/closed
export default function TopBar({ title, onToggleSidebar }) {
  const navigate = useNavigate()
  const [logoutHover,    setLogoutHover]    = useState(false)
  const [hamburgerHover, setHamburgerHover] = useState(false)

  async function handleLogout() {
    await supabase.auth.signOut()
    navigate('/login')
  }

  return (
    <>
      {/* Pulsing green dot animation */}
      <style>{`
        @keyframes pulse-dot {
          0%, 100% { opacity: 1; transform: scale(1); }
          50%       { opacity: 0.5; transform: scale(0.8); }
        }
      `}</style>

      <header style={{
        height:          '56px',
        backgroundColor: '#161B22',
        borderBottom:    '1px solid #30363D',
        display:         'flex',
        alignItems:      'center',
        justifyContent:  'space-between',
        padding:         '0 24px',
        position:        'sticky',
        top:             0,
        zIndex:          100,
        fontFamily:      'Inter, sans-serif',
      }}>

        {/* ── LEFT: hamburger + breadcrumb ── */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>

          {/* Hamburger — always visible, toggles sidebar */}
          <button
            onClick={onToggleSidebar}
            onMouseEnter={() => setHamburgerHover(true)}
            onMouseLeave={() => setHamburgerHover(false)}
            style={{
              width:           '32px',
              height:          '32px',
              display:         'flex',
              alignItems:      'center',
              justifyContent:  'center',
              backgroundColor: hamburgerHover ? '#1C2333' : 'transparent',
              border:          'none',
              borderRadius:    '8px',
              fontSize:        '16px',
              color:           '#8B949E',
              cursor:          'pointer',
              transition:      'background-color 0.2s ease',
            }}
          >
            ☰
          </button>

          {/* Breadcrumb — "VaultEye / PageTitle" */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <span style={{ fontSize: '13px', color: '#8B949E' }}>VaultEye</span>
            <span style={{ fontSize: '13px', color: '#484F58' }}>›</span>
            <span style={{ fontSize: '13px', color: '#E6EDF3', fontWeight: '500' }}>{title}</span>
          </div>
        </div>

        {/* ── RIGHT: system status + logout ── */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>

          {/* Pulsing "System Online" indicator */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <div style={{
              width:           '8px',
              height:          '8px',
              borderRadius:    '50%',
              backgroundColor: '#3FB950',
              animation:       'pulse-dot 2s ease-in-out infinite',
            }} />
            <span style={{ fontSize: '12px', fontWeight: '500', color: '#3FB950' }}>
              System Online
            </span>
          </div>

          {/* Divider */}
          <div style={{ width: '1px', height: '20px', backgroundColor: '#30363D' }} />

          {/* Logout — secondary dark button */}
          <button
            onClick={handleLogout}
            onMouseEnter={() => setLogoutHover(true)}
            onMouseLeave={() => setLogoutHover(false)}
            style={{
              height:          '34px',
              padding:         '0 14px',
              backgroundColor: logoutHover ? '#161B22' : 'transparent',
              color:           '#E6EDF3',
              border:          '1px solid #30363D',
              borderRadius:    '8px',
              fontSize:        '13px',
              fontWeight:      '500',
              cursor:          'pointer',
              fontFamily:      'Inter, sans-serif',
              transition:      'background-color 0.2s ease',
            }}
          >
            Logout
          </button>
        </div>
      </header>
    </>
  )
}
