import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import api from '../lib/api'
import Sidebar from '../components/Sidebar'
import TopBar from '../components/TopBar'
import { RISK_COLORS } from '../lib/risk'

// Chart.js: register only what we use
import {
  Chart as ChartJS,
  ArcElement,
  BarElement,
  CategoryScale,
  LinearScale,
  Tooltip,
  Legend,
} from 'chart.js'
import { Doughnut, Bar } from 'react-chartjs-2'

ChartJS.register(ArcElement, BarElement, CategoryScale, LinearScale, Tooltip, Legend)

// ── Risk Donut Chart ───────────────────────────────────────────────────────
function RiskDonut() {
  const [counts, setCounts] = useState(null)

  useEffect(() => {
    async function fetch() {
      try {
        const res = await api.get('/charts/risk-distribution')
        setCounts(res.data)
      } catch (err) {
        console.error('Donut fetch failed:', err)
      }
    }
    fetch()
  }, [])

  if (!counts) return (
    <div style={{ padding: '48px', textAlign: 'center', color: '#484F58', fontSize: '13px' }}>
      Loading...
    </div>
  )

  const chartData = {
    labels: ['Critical', 'High', 'Review', 'Low'],
    datasets: [{
      data: [counts.CRITICAL, counts.HIGH, counts.REVIEW, counts.LOW],
      backgroundColor: [
        RISK_COLORS.CRITICAL,
        RISK_COLORS.HIGH,
        RISK_COLORS.REVIEW,
        RISK_COLORS.LOW,
      ],
      borderWidth: 0,
      hoverOffset: 4,
    }],
  }

  const options = {
    responsive:          true,
    maintainAspectRatio: true,
    plugins: {
      legend: {
        position: 'bottom',
        labels: {
          font:            { family: 'Inter', size: 12 },
          color:           '#8B949E',
          padding:         16,
          usePointStyle:   true,
          pointStyleWidth: 8,
        },
      },
      tooltip: {
        backgroundColor: '#161B22',
        titleColor:      '#E6EDF3',
        bodyColor:       '#8B949E',
        borderColor:     '#30363D',
        borderWidth:     1,
        callbacks: {
          label: (ctx) => {
            const total = ctx.dataset.data.reduce((a, b) => a + b, 0)
            const pct   = total > 0 ? ((ctx.parsed / total) * 100).toFixed(1) : 0
            return ` ${ctx.label}: ${ctx.parsed} (${pct}%)`
          },
        },
      },
    },
    cutout: '60%',
  }

  return (
    <div style={{ display: 'flex', justifyContent: 'center' }}>
      <div style={{ width: '240px', maxWidth: '100%' }}>
        <Doughnut data={chartData} options={options} />
      </div>
    </div>
  )
}

// ── Volume Bar Chart ───────────────────────────────────────────────────────
function VolumeBar() {
  const [chartRows, setChartRows] = useState(null)

  useEffect(() => {
    async function fetch() {
      try {
        const res = await api.get('/charts/volume')
        setChartRows(res.data)
      } catch (err) {
        console.error('Volume fetch failed:', err)
      }
    }
    fetch()
  }, [])

  if (!chartRows) return (
    <div style={{ padding: '48px', textAlign: 'center', color: '#484F58', fontSize: '13px' }}>
      Loading...
    </div>
  )

  const labels = chartRows.map(d => {
    // Parse the date string as local date to avoid timezone offset shifting the day
    const [y, m, day] = d.date.split('-').map(Number)
    return new Date(y, m - 1, day).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' })
  })

  const chartData = {
    labels,
    datasets: [{
      label: 'Transactions',
      data:  chartRows.map(d => d.count),
      backgroundColor: chartRows.map(d => RISK_COLORS[d.dominant_risk] ?? RISK_COLORS.LOW),
      borderRadius: 4,
      borderSkipped: false,
    }],
  }

  const options = {
    responsive:          true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: '#161B22',
        titleColor:      '#E6EDF3',
        bodyColor:       '#8B949E',
        borderColor:     '#30363D',
        borderWidth:     1,
        callbacks: {
          label: (ctx) => ` ${ctx.parsed.y} transaction${ctx.parsed.y !== 1 ? 's' : ''}`,
        },
      },
    },
    scales: {
      x: {
        grid:   { display: false },
        ticks:  { font: { family: 'Inter', size: 12 }, color: '#8B949E' },
        border: { color: '#30363D' },
      },
      y: {
        beginAtZero: true,
        ticks:  { stepSize: 1, font: { family: 'Inter', size: 12 }, color: '#8B949E' },
        grid:   { color: '#21262D' },
        border: { color: '#30363D' },
      },
    },
  }

  return (
    <div style={{ height: '220px' }}>
      <Bar data={chartData} options={options} />
    </div>
  )
}

// ── Charts Page ────────────────────────────────────────────────────────────
export default function Charts() {
  const [userEmail, setUserEmail]     = useState('')
  const [sidebarOpen, setSidebarOpen] = useState(window.innerWidth >= 1024)
  const [isMobile, setIsMobile]       = useState(window.innerWidth < 1024)

  useEffect(() => {
    const handler = () => {
      const mobile = window.innerWidth < 1024
      setIsMobile(mobile)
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

  const mainMarginLeft = (!isMobile && sidebarOpen) ? '256px' : '0'

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#0F1117' }}>
      <Sidebar
        userEmail={userEmail}
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      <div style={{
        marginLeft: mainMarginLeft,
        minHeight:  '100vh',
        transition: 'margin-left 0.25s ease',
      }}>
        <TopBar title="Analytics" onToggleSidebar={() => setSidebarOpen(prev => !prev)} />

        <main style={{ padding: '24px', fontFamily: 'Inter, sans-serif' }}>

          <div style={{ marginBottom: '24px' }}>
            <h1 style={{
              fontSize:      '22px',
              fontWeight:    '700',
              color:         '#E6EDF3',
              letterSpacing: '-0.3px',
              marginBottom:  '4px',
            }}>
              Analytics
            </h1>
            <p style={{ fontSize: '14px', color: '#8B949E' }}>
              Transaction risk insights
            </p>
          </div>

          {/* Two equal dark cards side by side */}
          <div style={{
            display:             'grid',
            gridTemplateColumns: window.innerWidth >= 768 ? '1fr 1fr' : '1fr',
            gap:                 '24px',
          }}>

            {/* Donut card */}
            <div style={{
              backgroundColor: '#161B22',
              border:          '1px solid #30363D',
              borderRadius:    '12px',
              overflow:        'hidden',
            }}>
              <div style={{ padding: '20px', borderBottom: '1px solid #21262D' }}>
                <div style={{ fontSize: '14px', fontWeight: '600', color: '#E6EDF3', marginBottom: '2px' }}>
                  Risk Distribution
                </div>
                <div style={{ fontSize: '12px', color: '#8B949E' }}>All-time breakdown</div>
              </div>
              <div style={{ padding: '24px' }}>
                <RiskDonut />
              </div>
            </div>

            {/* Bar chart card */}
            <div style={{
              backgroundColor: '#161B22',
              border:          '1px solid #30363D',
              borderRadius:    '12px',
              overflow:        'hidden',
            }}>
              <div style={{ padding: '20px', borderBottom: '1px solid #21262D' }}>
                <div style={{ fontSize: '14px', fontWeight: '600', color: '#E6EDF3', marginBottom: '2px' }}>
                  Transaction Volume
                </div>
                <div style={{ fontSize: '12px', color: '#8B949E' }}>Last 7 days</div>
              </div>
              <div style={{ padding: '24px' }}>
                <VolumeBar />
              </div>
            </div>

          </div>
        </main>
      </div>
    </div>
  )
}
