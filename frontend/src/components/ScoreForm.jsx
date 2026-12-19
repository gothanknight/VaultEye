import { useState, useEffect } from 'react'
import api from '../lib/api'
import RiskBadge from './RiskBadge'
import ScoreBar from './ScoreBar'
import Toast from './Toast'
import { RISK_COLORS, RISK_GLOW } from '../lib/risk'

const TRANSACTION_TYPES = ['PAYMENT', 'TRANSFER', 'CASH_OUT', 'DEBIT', 'CASH_IN']

// Dark-mode label — uppercase, muted
const labelStyle = {
  display:       'block',
  fontSize:      '12px',
  fontWeight:    '500',
  color:         '#8B949E',
  textTransform: 'uppercase',
  letterSpacing: '0.06em',
  marginBottom:  '6px',
}

// Dark input base
const inputBase = {
  width:           '100%',
  height:          '44px',
  padding:         '0 12px',
  backgroundColor: '#0F1117',
  border:          '1px solid #30363D',
  borderRadius:    '8px',
  fontSize:        '14px',
  color:           '#E6EDF3',
  outline:         'none',
  boxSizing:       'border-box',
  fontFamily:      'Inter, sans-serif',
}

function onFocusInput(e) {
  e.target.style.borderColor = '#2F81F7'
  e.target.style.boxShadow  = '0 0 0 3px rgba(47,129,247,0.15)'
}
function onBlurInput(e) {
  e.target.style.borderColor = '#30363D'
  e.target.style.boxShadow  = 'none'
}

// Result panel left border color by risk
const RESULT_BORDER = {
  CRITICAL: '#FF4444',
  HIGH:     '#FF8C00',
  REVIEW:   '#F0B429',
  LOW:      '#3FB950',
}

// Toast message per risk level
const TOAST_MESSAGE = {
  CRITICAL: 'Account freeze recommended. Investigate immediately.',
  HIGH:     'Suspicious transaction flagged. Review within 24 hours.',
  REVIEW:   'Elevated risk detected. Monitor for 48 hours.',
  LOW:      'Transaction scored as low risk. No action required.',
}

// Props:
//   onScored — callback after successful score + save, triggers parent refresh
export default function ScoreForm({ onScored }) {
  const [form, setForm] = useState({
    amount:      '',
    type:        'CASH_OUT',
    old_balance: '',
    new_balance: '',
  })
  const [result,  setResult]  = useState(null)
  const [loading, setLoading] = useState(false)
  const [error,   setError]   = useState(null)

  // toast — null when hidden, or { riskLevel, key } when showing
  const [toast, setToast] = useState(null)

  const [isMobile, setIsMobile] = useState(window.innerWidth < 640)
  useEffect(() => {
    const handler = () => setIsMobile(window.innerWidth < 640)
    window.addEventListener('resize', handler)
    return () => window.removeEventListener('resize', handler)
  }, [])

  function handleChange(e) {
    setForm(prev => ({ ...prev, [e.target.name]: e.target.value }))
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setLoading(true)
    setError(null)
    setResult(null)

    try {
      const res = await api.post('/score-transaction', {
        amount:      parseFloat(form.amount),
        type:        form.type,
        old_balance: parseFloat(form.old_balance),
        new_balance: parseFloat(form.new_balance),
      })
      setResult(res.data)
      setToast({ riskLevel: res.data.risk_level, key: Date.now() })
      if (onScored) onScored()
    } catch (err) {
      const detail =
        err?.response?.data?.detail ||
        err?.response?.status
          ? `HTTP ${err.response.status}: ${JSON.stringify(err.response.data)}`
          : err?.message || 'Unknown error'
      setError(`Scoring failed: ${detail}`)
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  function handleReset() {
    setResult(null)
    setError(null)
    setForm({ amount: '', type: 'CASH_OUT', old_balance: '', new_balance: '' })
  }

  return (
    <>
      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
      `}</style>

      {/* Toast notification — bottom-right, 3s auto dismiss */}
      {toast && (
        <Toast
          key={toast.key}
          riskLevel={toast.riskLevel}
          message={TOAST_MESSAGE[toast.riskLevel] ?? ''}
          onDismiss={() => setToast(null)}
        />
      )}

      {/* ── CARD ── */}
      <div style={{
        backgroundColor: '#161B22',
        border:          '1px solid #30363D',
        borderRadius:    '12px',
        marginBottom:    '24px',
        fontFamily:      'Inter, sans-serif',
        overflow:        'hidden',
      }}>

        {/* Card header */}
        <div style={{ padding: '20px 24px', borderBottom: '1px solid #21262D' }}>
          <div style={{ fontSize: '15px', fontWeight: '600', color: '#E6EDF3', marginBottom: '2px' }}>
            Score Transaction
          </div>
          <div style={{ fontSize: '12px', color: '#8B949E' }}>
            Analyze a transaction with ML model
          </div>
        </div>

        {/* Form body */}
        <div style={{ padding: '24px' }}>
          <form onSubmit={handleSubmit}>

            {/* Row 1: Amount | Type */}
            <div style={{
              display:             'grid',
              gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr',
              gap:                 '16px',
              marginBottom:        '16px',
            }}>
              <div>
                <label style={labelStyle}>Amount</label>
                <input
                  name="amount" type="number" min="0" step="0.01"
                  value={form.amount} onChange={handleChange}
                  placeholder="95000" required
                  style={inputBase} onFocus={onFocusInput} onBlur={onBlurInput}
                />
              </div>
              <div>
                <label style={labelStyle}>Transaction Type</label>
                <select
                  name="type" value={form.type} onChange={handleChange}
                  style={{ ...inputBase, cursor: 'pointer' }}
                  onFocus={onFocusInput} onBlur={onBlurInput}
                >
                  {TRANSACTION_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
            </div>

            {/* Row 2: Old Balance | New Balance */}
            <div style={{
              display:             'grid',
              gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr',
              gap:                 '16px',
              marginBottom:        '20px',
            }}>
              <div>
                <label style={labelStyle}>Old Balance</label>
                <input
                  name="old_balance" type="number" min="0" step="0.01"
                  value={form.old_balance} onChange={handleChange}
                  placeholder="95000" required
                  style={inputBase} onFocus={onFocusInput} onBlur={onBlurInput}
                />
              </div>
              <div>
                <label style={labelStyle}>New Balance</label>
                <input
                  name="new_balance" type="number" min="0" step="0.01"
                  value={form.new_balance} onChange={handleChange}
                  placeholder="0" required
                  style={inputBase} onFocus={onFocusInput} onBlur={onBlurInput}
                />
              </div>
            </div>

            {/* Submit button — right-aligned, fit-content */}
            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button
                type="submit"
                disabled={loading}
                style={{
                  minWidth:        '160px',
                  height:          '40px',
                  padding:         '0 20px',
                  backgroundColor: loading ? 'rgba(47,129,247,0.4)' : '#2F81F7',
                  color:           '#FFFFFF',
                  border:          'none',
                  borderRadius:    '8px',
                  fontSize:        '14px',
                  fontWeight:      '600',
                  cursor:          loading ? 'not-allowed' : 'pointer',
                  fontFamily:      'Inter, sans-serif',
                  display:         'flex',
                  alignItems:      'center',
                  justifyContent:  'center',
                  gap:             '8px',
                  transition:      'background-color 0.2s ease',
                }}
                onMouseEnter={e => { if (!loading) e.currentTarget.style.backgroundColor = '#388BFD' }}
                onMouseLeave={e => { if (!loading) e.currentTarget.style.backgroundColor = '#2F81F7' }}
              >
                {loading && (
                  <div style={{
                    width: '14px', height: '14px',
                    border: '2px solid rgba(255,255,255,0.3)',
                    borderTopColor: '#FFFFFF',
                    borderRadius: '50%',
                    animation: 'spin 0.7s linear infinite',
                    flexShrink: 0,
                  }} />
                )}
                {loading ? 'Analyzing...' : '⚡ Analyze'}
              </button>
            </div>
          </form>

          {/* Error state */}
          {error && (
            <div style={{
              marginTop:       '16px',
              padding:         '10px 14px',
              backgroundColor: 'rgba(255,68,68,0.1)',
              border:          '1px solid rgba(255,68,68,0.3)',
              borderRadius:    '8px',
              color:           '#FF4444',
              fontSize:        '13px',
            }}>
              {error}
            </div>
          )}
        </div>

        {/* ── RESULT PANEL ── */}
        {result && (
          <div style={{
            margin:       '0 24px 24px 24px',
            borderRadius: '12px',
            // Full border in risk color + 3px left accent
            border:       `1px solid ${RESULT_BORDER[result.risk_level] ?? '#3FB950'}`,
            borderLeft:   `3px solid ${RESULT_BORDER[result.risk_level] ?? '#3FB950'}`,
            overflow:     'hidden',
            backgroundColor: '#0F1117',
          }}>

            {/* Two columns: left = probability + bar, right = badge + saved */}
            <div style={{
              display:     'grid',
              gridTemplateColumns: '1fr auto',
              gap:         '24px',
              padding:     '20px',
              alignItems:  'center',
            }}>
              {/* LEFT: label + huge glowing % + score bar */}
              <div>
                <div style={{
                  fontSize:      '10px',
                  fontWeight:    '600',
                  color:         '#8B949E',
                  textTransform: 'uppercase',
                  letterSpacing: '0.08em',
                  marginBottom:  '8px',
                }}>
                  Fraud Probability
                </div>
                {/* 56px 800 weight number with glow */}
                <div style={{
                  fontSize:   '56px',
                  fontWeight: '800',
                  color:      RISK_COLORS[result.risk_level] ?? '#3FB950',
                  lineHeight: '1',
                  marginBottom: '12px',
                  // text-shadow glow effect
                  textShadow: RISK_GLOW[result.risk_level] ?? RISK_GLOW.LOW,
                }}>
                  {(result.fraud_probability * 100).toFixed(1)}%
                </div>
                <ScoreBar score={result.fraud_probability} level={result.risk_level} height={6} />
              </div>

              {/* RIGHT: large risk badge + saved confirmation */}
              <div style={{ textAlign: 'center', flexShrink: 0 }}>
                <RiskBadge level={result.risk_level} large={true} />
                <div style={{
                  marginTop:      '12px',
                  fontSize:       '12px',
                  color:          '#3FB950',
                  display:        'flex',
                  alignItems:     'center',
                  justifyContent: 'center',
                  gap:            '4px',
                }}>
                  <span>✓</span>
                  <span>Saved</span>
                </div>
              </div>
            </div>

            {/* Footer row — transaction ID + reset button */}
            <div style={{
              padding:        '10px 20px',
              borderTop:      '1px solid #21262D',
              display:        'flex',
              alignItems:     'center',
              justifyContent: 'space-between',
            }}>
              <span style={{ fontSize: '12px', color: '#484F58', fontFamily: 'monospace' }}>
                ID: {result.transaction_id?.slice(0, 8)}...
              </span>
              <button
                onClick={handleReset}
                style={{
                  padding:         '6px 14px',
                  backgroundColor: 'transparent',
                  color:           '#8B949E',
                  border:          '1px solid #30363D',
                  borderRadius:    '8px',
                  fontSize:        '13px',
                  cursor:          'pointer',
                  fontFamily:      'Inter, sans-serif',
                }}
                onMouseEnter={e => { e.currentTarget.style.backgroundColor = '#161B22'; e.currentTarget.style.color = '#E6EDF3' }}
                onMouseLeave={e => { e.currentTarget.style.backgroundColor = 'transparent'; e.currentTarget.style.color = '#8B949E' }}
              >
                Score another
              </button>
            </div>
          </div>
        )}
      </div>
    </>
  )
}
