import { useEffect, useState } from 'react'
import api from '../lib/api'

// Card definitions — each maps to a key from the stats object
// accentColor = 2px top border + icon circle tint
// numberColor = override for the big count (null = #E6EDF3)
const CARDS = [
  {
    key:         'total_today',
    label:       'Total Transactions',
    accentColor: '#2F81F7',
    icon:        '📊',
    numberColor: null,
  },
  {
    key:         'critical',
    label:       'Critical Risk',
    accentColor: '#FF4444',
    icon:        '💀',
    numberColor: '#FF4444',
  },
  {
    key:         'high',
    label:       'High Risk',
    accentColor: '#FF8C00',
    icon:        '⚠️',
    numberColor: '#FF8C00',
  },
  {
    key:         'low',
    label:       'Low Risk',
    accentColor: '#3FB950',
    icon:        '✅',
    numberColor: null,
  },
]

// Props:
//   refreshKey — increments whenever a new transaction is scored, triggering re-fetch
export default function SummaryCards({ refreshKey }) {
  const [stats,   setStats]   = useState(null)
  const [loading, setLoading] = useState(true)
  const [cols,    setCols]    = useState(getColumns())

  // Responsive grid: 4 on desktop, 2 on tablet, 1 on mobile
  function getColumns() {
    const w = window.innerWidth
    if (w >= 1024) return 'repeat(4, 1fr)'
    if (w >= 640)  return 'repeat(2, 1fr)'
    return '1fr'
  }

  useEffect(() => {
    const handler = () => setCols(getColumns())
    window.addEventListener('resize', handler)
    return () => window.removeEventListener('resize', handler)
  }, [])

  useEffect(() => {
    async function fetchStats() {
      setLoading(true)
      try {
        const res    = await api.get('/charts/risk-distribution')
        const counts = res.data  // { CRITICAL, HIGH, REVIEW, LOW }
        const total  = counts.CRITICAL + counts.HIGH + counts.REVIEW + counts.LOW
        setStats({
          total_today: total,
          critical:    counts.CRITICAL,
          high:        counts.HIGH,
          review:      counts.REVIEW,
          low:         counts.LOW,
        })
      } catch (err) {
        console.error('Stats fetch failed:', err)
      }
      setLoading(false)
    }

    fetchStats()
  }, [refreshKey])

  return (
    <div style={{
      display:             'grid',
      gridTemplateColumns: cols,
      gap:                 '16px',
      marginBottom:        '24px',
    }}>
      {CARDS.map(({ key, label, accentColor, icon, numberColor }) => (
        <div key={key} style={{
          backgroundColor: '#161B22',
          border:          '1px solid #30363D',
          borderRadius:    '12px',
          // 2px top accent border — each card has its own risk color
          borderTop:       `2px solid ${accentColor}`,
          padding:         '20px',
          fontFamily:      'Inter, sans-serif',
        }}>

          {/* Top row: label left, icon circle right */}
          <div style={{
            display:        'flex',
            alignItems:     'center',
            justifyContent: 'space-between',
            marginBottom:   '12px',
          }}>
            <span style={{
              fontSize:      '11px',
              fontWeight:    '500',
              color:         '#8B949E',
              textTransform: 'uppercase',
              letterSpacing: '0.06em',
            }}>
              {label}
            </span>

            {/* Icon circle — 32px, accent color at 15% opacity */}
            <div style={{
              width:           '32px',
              height:          '32px',
              borderRadius:    '50%',
              backgroundColor: accentColor + '26',   // 26 hex ≈ 15% opacity
              display:         'flex',
              alignItems:      'center',
              justifyContent:  'center',
              fontSize:        '14px',
              flexShrink:      0,
            }}>
              {icon}
            </div>
          </div>

          {/* Big count number — 36px 700 */}
          <div style={{
            fontSize:     '36px',
            fontWeight:   '700',
            color:        loading ? '#484F58' : (numberColor ?? '#E6EDF3'),
            lineHeight:   '1',
            marginBottom: '8px',
          }}>
            {loading ? '—' : (stats?.[key] ?? 0)}
          </div>

          {/* Subtitle — very muted */}
          <div style={{ fontSize: '11px', color: '#484F58' }}>
            all time
          </div>

        </div>
      ))}
    </div>
  )
}
