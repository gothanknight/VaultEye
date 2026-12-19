import { useEffect, useState } from 'react'
import api from '../lib/api'
import RiskBadge from './RiskBadge'
import ScoreBar from './ScoreBar'
import FilterBar from './FilterBar'
import TransactionModal from './TransactionModal'
import { RISK_COLORS, RISK_ROW_BG } from '../lib/risk'

// "8 Apr, 7:42 pm" style timestamp
function formatTime(isoString) {
  if (!isoString) return '—'
  return new Date(isoString).toLocaleString('en-IN', {
    day: 'numeric', month: 'short',
    hour: '2-digit', minute: '2-digit',
  })
}

// "₹95,000" Indian rupee format
function formatAmount(amount) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency', currency: 'INR', maximumFractionDigits: 0,
  }).format(amount)
}

// ── CSV export ─────────────────────────────────────────────────────────────
async function exportCSV() {
  const res = await api.get('/transactions')
  const data = res.data || []

  if (!data.length) {
    alert('No transactions to export.')
    return
  }

  const header = 'Time,Amount,Type,Fraud Probability,Risk Level'
  const rows = data.map(r => [
    new Date(r.created_at).toLocaleString('en-IN'),
    r.amount,
    r.type,
    (r.fraud_probability * 100).toFixed(2) + '%',
    r.risk_level,
  ].join(','))

  const csv  = [header, ...rows].join('\n')
  const blob = new Blob([csv], { type: 'text/csv' })
  const url  = URL.createObjectURL(blob)

  const a    = document.createElement('a')
  a.href     = url
  a.download = `vaulteye-transactions-${new Date().toISOString().slice(0, 10)}.csv`
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}

// Table header cell — dark base (#0F1117), muted uppercase text
const thStyle = {
  padding:         '12px 16px',
  fontSize:        '11px',
  fontWeight:      '500',
  color:           '#484F58',
  textTransform:   'uppercase',
  letterSpacing:   '0.06em',
  textAlign:       'left',
  backgroundColor: '#0F1117',
  borderBottom:    '1px solid #21262D',
  whiteSpace:      'nowrap',
}

// Props:
//   refreshKey — increments after each new score, triggering a re-fetch
export default function HistoryTable({ refreshKey }) {
  const [rows, setRows]               = useState([])
  const [loading, setLoading]         = useState(true)
  const [hoveredRow, setHoveredRow]   = useState(null)
  const [selectedRow, setSelectedRow] = useState(null)  // modal

  // Filter state
  const [riskFilter, setRiskFilter] = useState('All')
  const [typeFilter, setTypeFilter] = useState('All')

  const [exporting, setExporting] = useState(false)

  useEffect(() => {
    async function fetchRows() {
      setLoading(true)
      try {
        const res = await api.get('/transactions')
        setRows(res.data || [])
      } catch (err) {
        console.error('Transactions fetch failed:', err)
      }
      setLoading(false)
    }

    fetchRows()
  }, [refreshKey])

  // Client-side filter — no extra API call, instant
  const filteredRows = rows.filter(row => {
    const riskMatch = riskFilter === 'All' || row.risk_level === riskFilter
    const typeMatch = typeFilter === 'All' || row.type === typeFilter
    return riskMatch && typeMatch
  })

  async function handleExport() {
    setExporting(true)
    await exportCSV()
    setExporting(false)
  }

  return (
    <>
      {/* Transaction Detail Modal */}
      {selectedRow && (
        <TransactionModal
          row={selectedRow}
          onClose={() => setSelectedRow(null)}
        />
      )}

      {/* Card — dark surface, border defines card */}
      <div style={{
        backgroundColor: '#161B22',
        border:          '1px solid #30363D',
        borderRadius:    '12px',
        overflow:        'hidden',
        fontFamily:      'Inter, sans-serif',
      }}>

        {/* HEADER ROW */}
        <div style={{
          display:        'flex',
          alignItems:     'center',
          justifyContent: 'space-between',
          padding:        '16px 20px',
          borderBottom:   '1px solid #21262D',
        }}>
          <div>
            <span style={{ fontSize: '15px', fontWeight: '600', color: '#E6EDF3' }}>
              Recent Transactions
            </span>
            <span style={{ fontSize: '12px', color: '#484F58', marginLeft: '8px' }}>
              Last 10 results
            </span>
          </div>

          {/* Export CSV — dark secondary button */}
          <button
            onClick={handleExport}
            disabled={exporting}
            style={{
              padding:         '6px 14px',
              backgroundColor: 'transparent',
              color:           exporting ? '#484F58' : '#8B949E',
              border:          '1px solid #30363D',
              borderRadius:    '8px',
              fontSize:        '12px',
              fontWeight:      '500',
              cursor:          exporting ? 'not-allowed' : 'pointer',
              fontFamily:      'Inter, sans-serif',
              transition:      'all 0.15s ease',
              display:         'flex',
              alignItems:      'center',
              gap:             '4px',
            }}
            onMouseEnter={e => {
              if (!exporting) {
                e.currentTarget.style.backgroundColor = '#21262D'
                e.currentTarget.style.color = '#E6EDF3'
              }
            }}
            onMouseLeave={e => {
              e.currentTarget.style.backgroundColor = 'transparent'
              e.currentTarget.style.color = exporting ? '#484F58' : '#8B949E'
            }}
          >
            ⬇ {exporting ? 'Exporting...' : 'Export CSV'}
          </button>
        </div>

        {/* FILTER BAR */}
        <FilterBar
          riskFilter={riskFilter}
          typeFilter={typeFilter}
          onRiskChange={setRiskFilter}
          onTypeChange={setTypeFilter}
        />

        {/* TABLE */}
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '600px' }}>
            <thead>
              <tr>
                <th style={thStyle}>Time</th>
                <th style={thStyle}>Amount</th>
                <th style={thStyle}>Type</th>
                <th style={thStyle}>Score</th>
                <th style={thStyle}>Risk</th>
              </tr>
            </thead>
            <tbody>

              {/* Loading state */}
              {loading && (
                <tr>
                  <td colSpan={5} style={{
                    padding: '48px', textAlign: 'center',
                    color: '#484F58', fontSize: '13px',
                  }}>
                    Loading...
                  </td>
                </tr>
              )}

              {/* Empty state */}
              {!loading && filteredRows.length === 0 && (
                <tr>
                  <td colSpan={5}>
                    <div style={{
                      padding: '48px', textAlign: 'center',
                      display: 'flex', flexDirection: 'column',
                      alignItems: 'center', gap: '8px',
                    }}>
                      <div style={{ fontSize: '32px' }}>🔍</div>
                      <div style={{ color: '#8B949E', fontSize: '14px', fontWeight: '500' }}>
                        {rows.length === 0 ? 'No transactions scored yet' : 'No results match the selected filters'}
                      </div>
                      <div style={{ color: '#484F58', fontSize: '13px' }}>
                        {rows.length === 0
                          ? 'Use the form above to analyze a transaction'
                          : 'Try changing the Risk or Type filter above'}
                      </div>
                    </div>
                  </td>
                </tr>
              )}

              {/* Data rows — clicking opens detail modal */}
              {!loading && filteredRows.map(row => {
                const borderColor = RISK_COLORS[row.risk_level] ?? RISK_COLORS.LOW
                const baseBg      = RISK_ROW_BG[row.risk_level] ?? 'transparent'
                const isHovered   = hoveredRow === row.id

                return (
                  <tr
                    key={row.id}
                    onClick={() => setSelectedRow(row)}
                    onMouseEnter={() => setHoveredRow(row.id)}
                    onMouseLeave={() => setHoveredRow(null)}
                    style={{
                      backgroundColor: isHovered ? '#1C2333' : baseBg,
                      cursor:          'pointer',
                      transition:      'background-color 0.15s ease',
                    }}
                    title="Click to view transaction details"
                  >
                    {/* Time — 2px left border colored by risk */}
                    <td style={{
                      padding:      '0 16px',
                      height:       '52px',
                      fontSize:     '13px',
                      color:        '#8B949E',
                      whiteSpace:   'nowrap',
                      borderLeft:   `2px solid ${borderColor}`,
                      borderBottom: '1px solid #21262D',
                    }}>
                      {formatTime(row.created_at)}
                    </td>

                    {/* Amount */}
                    <td style={{
                      padding:      '0 16px',
                      height:       '52px',
                      fontSize:     '14px',
                      fontWeight:   '600',
                      color:        '#E6EDF3',
                      whiteSpace:   'nowrap',
                      borderBottom: '1px solid #21262D',
                    }}>
                      {formatAmount(row.amount)}
                    </td>

                    {/* Type — dark pill */}
                    <td style={{ padding: '0 16px', height: '52px', whiteSpace: 'nowrap', borderBottom: '1px solid #21262D' }}>
                      <span style={{
                        display:         'inline-block',
                        padding:         '4px 10px',
                        borderRadius:    '6px',
                        backgroundColor: '#21262D',
                        color:           '#8B949E',
                        fontSize:        '12px',
                        fontWeight:      '500',
                      }}>
                        {row.type}
                      </span>
                    </td>

                    {/* Score bar + % */}
                    <td style={{ padding: '0 16px', height: '52px', borderBottom: '1px solid #21262D' }}>
                      <div>
                        <ScoreBar score={row.fraud_probability} level={row.risk_level} width={90} height={6} />
                        <div style={{ fontSize: '12px', color: '#8B949E', marginTop: '4px' }}>
                          {(row.fraud_probability * 100).toFixed(0)}%
                        </div>
                      </div>
                    </td>

                    {/* Risk badge */}
                    <td style={{ padding: '0 16px', height: '52px', borderBottom: '1px solid #21262D' }}>
                      <RiskBadge level={row.risk_level} />
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>

        {/* Row count when filters active */}
        {(riskFilter !== 'All' || typeFilter !== 'All') && !loading && (
          <div style={{
            padding:   '10px 20px',
            fontSize:  '12px',
            color:     '#484F58',
            borderTop: '1px solid #21262D',
            textAlign: 'right',
          }}>
            Showing {filteredRows.length} of {rows.length} transactions
          </div>
        )}
      </div>
    </>
  )
}
