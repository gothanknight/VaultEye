import { useNavigate, useLocation } from 'react-router-dom'
import { useState, useEffect } from 'react'

const NAV_ITEMS = [
  { path: '/dashboard', label: 'Dashboard', icon: '🏠' },
  { path: '/charts',    label: 'Analytics',  icon: '📊' },
  { path: '/about',     label: 'About',      icon: 'ℹ️' },
]

// Props:
//   userEmail — logged-in user email shown in the bottom user card
//   isOpen    — whether sidebar is visible (controlled by parent page)
//   onClose   — called when user clicks X or the mobile overlay
export default function Sidebar({ userEmail, isOpen, onClose }) {
  const navigate  = useNavigate()
  const location  = useLocation()
  const [hovered, setHovered]   = useState(null)
  const [isMobile, setIsMobile] = useState(window.innerWidth < 1024)

  useEffect(() => {
    const handler = () => setIsMobile(window.innerWidth < 1024)
    window.addEventListener('resize', handler)
    return () => window.removeEventListener('resize', handler)
  }, [])

  // Derive initials from email — e.g. fraud.analyst → FA
  const initials = userEmail
    ? userEmail.split('@')[0].split('.').map(p => p[0]?.toUpperCase()).join('').slice(0, 2)
    : 'FA'

  return (
    <>
      {/* Dark overlay — mobile only, click to close */}
      {isMobile && isOpen && (
        <div
          onClick={onClose}
          style={{
            position:        'fixed',
            inset:           0,
            backgroundColor: 'rgba(0,0,0,0.6)',
            zIndex:          199,
          }}
        />
      )}

      <aside style={{
        position:        'fixed',
        left:            0,
        top:             0,
        width:           '240px',
        height:          '100vh',
        backgroundColor: '#161B22',
        borderRight:     '1px solid #30363D',
        display:         'flex',
        flexDirection:   'column',
        zIndex:          200,
        fontFamily:      'Inter, sans-serif',
        transform:       isOpen ? 'translateX(0)' : 'translateX(-240px)',
        transition:      'transform 0.25s ease',
      }}>

        {/* ── TOP: logo + live status ── */}
        <div style={{
          height:        '64px',
          display:       'flex',
          alignItems:    'center',
          justifyContent:'space-between',
          padding:       '0 16px',
          borderBottom:  '1px solid #21262D',
          flexShrink:    0,
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span style={{ fontSize: '18px' }}>🛡️</span>
            <span style={{ color: '#E6EDF3', fontSize: '16px', fontWeight: '700', letterSpacing: '-0.3px' }}>
              VaultEye
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            {/* Pulsing green dot — system live indicator */}
            <style>{`
              @keyframes live-pulse {
                0%, 100% { opacity: 1; }
                50%       { opacity: 0.4; }
              }
            `}</style>
            <div style={{
              width:           '7px',
              height:          '7px',
              borderRadius:    '50%',
              backgroundColor: '#3FB950',
              animation:       'live-pulse 2s ease-in-out infinite',
              flexShrink:      0,
            }} />
            <span style={{ fontSize: '11px', color: '#3FB950', fontWeight: '500' }}>Live</span>

            {/* X close — mobile only */}
            {isMobile && (
              <button
                onClick={onClose}
                style={{
                  background: 'none', border: 'none',
                  color: '#8B949E', fontSize: '16px',
                  cursor: 'pointer', padding: '4px', lineHeight: 1, marginLeft: '4px',
                }}
              >
                ✕
              </button>
            )}
          </div>
        </div>

        {/* ── NAVIGATION ── */}
        <div style={{ flex: 1, padding: '8px', overflowY: 'auto' }}>
          {/* "MENU" section label */}
          <div style={{
            fontSize:      '10px',
            fontWeight:    '600',
            color:         '#484F58',
            textTransform: 'uppercase',
            letterSpacing: '0.1em',
            padding:       '16px 8px 8px 8px',
          }}>
            Menu
          </div>

          {NAV_ITEMS.map(({ path, label, icon }) => {
            const isActive = location.pathname === path
            const isHover  = hovered === path && !isActive

            return (
              <div
                key={path}
                onClick={() => { navigate(path); if (isMobile) onClose() }}
                onMouseEnter={() => setHovered(path)}
                onMouseLeave={() => setHovered(null)}
                style={{
                  display:         'flex',
                  alignItems:      'center',
                  gap:             '10px',
                  height:          '38px',
                  padding:         '0 12px',
                  borderRadius:    '8px',
                  margin:          '2px 8px',
                  fontSize:        '14px',
                  fontWeight:      isActive ? '500' : '400',
                  // Active: blue glow bg + blue text + left accent border
                  // Hover:  elevated bg + primary text
                  // Default: transparent + muted text
                  color:           isActive ? '#2F81F7' : isHover ? '#E6EDF3' : '#8B949E',
                  backgroundColor: isActive ? 'rgba(47,129,247,0.15)' : isHover ? '#1C2333' : 'transparent',
                  borderLeft:      isActive ? '2px solid #2F81F7' : '2px solid transparent',
                  cursor:          'pointer',
                  userSelect:      'none',
                  transition:      'all 0.15s ease',
                }}
              >
                <span style={{ fontSize: '14px' }}>{icon}</span>
                {label}
              </div>
            )
          })}
        </div>

        {/* ── SYSTEM STATUS ── */}
        <div style={{ padding: '0 12px 4px 12px', flexShrink: 0 }}>
          <div style={{ height: '1px', backgroundColor: '#21262D', marginBottom: '12px' }} />

          <div style={{ padding: '8px 12px 12px 12px' }}>
            {/* Section label */}
            <div style={{
              fontSize:      '10px',
              fontWeight:    '600',
              color:         '#484F58',
              textTransform: 'uppercase',
              letterSpacing: '0.1em',
              marginBottom:  '8px',
            }}>
              Model
            </div>

            {/* Green dot + model name */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '4px' }}>
              <div style={{
                width: '7px', height: '7px', borderRadius: '50%',
                backgroundColor: '#3FB950', flexShrink: 0,
              }} />
              <span style={{ fontSize: '12px', fontWeight: '500', color: '#3FB950' }}>
                XGBoost Active
              </span>
            </div>

            {/* Dataset info */}
            <div style={{ fontSize: '11px', color: '#484F58' }}>
              PaySim • 58,213 rows
            </div>
          </div>
        </div>

        {/* ── USER CARD ── */}
        <div style={{ padding: '0 12px 12px 12px', flexShrink: 0 }}>
          <div style={{ height: '1px', backgroundColor: '#21262D', marginBottom: '12px' }} />

          <div style={{
            display:     'flex',
            alignItems:  'center',
            gap:         '10px',
            padding:     '8px 12px',
          }}>
            {/* Avatar circle — #2F81F7 bg, white initials */}
            <div style={{
              width:           '32px',
              height:          '32px',
              borderRadius:    '50%',
              backgroundColor: '#2F81F7',
              display:         'flex',
              alignItems:      'center',
              justifyContent:  'center',
              flexShrink:      0,
            }}>
              <span style={{ color: '#FFFFFF', fontSize: '13px', fontWeight: '600' }}>{initials}</span>
            </div>

            <div style={{ overflow: 'hidden' }}>
              {/* Email — muted, truncated */}
              <div style={{
                color:        '#8B949E',
                fontSize:     '12px',
                overflow:     'hidden',
                textOverflow: 'ellipsis',
                whiteSpace:   'nowrap',
              }}>
                {userEmail || 'fraud.analyst@vaulteye.com'}
              </div>
              {/* Role label */}
              <div style={{
                color:         '#484F58',
                fontSize:      '11px',
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
                marginTop:     '2px',
              }}>
                Fraud Analyst
              </div>
            </div>
          </div>
        </div>

      </aside>
    </>
  )
}
