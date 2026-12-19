import RiskBadge from './RiskBadge'
import ScoreBar from './ScoreBar'
import { RISK_COLORS } from '../lib/risk'

// Formats a UTC timestamp to a readable string
function formatTime(isoString) {
  if (!isoString) return '—'
  return new Date(isoString).toLocaleString('en-IN', {
    day: 'numeric', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  })
}

// Formats a number as Indian rupee
function formatAmount(amount) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency', currency: 'INR', maximumFractionDigits: 0,
  }).format(amount)
}

// ── Derived feature analysis ─────────────────────────────────────────────────
// These recreate the same feature engineering logic used during ML training.
// We compute them client-side from the stored old_balance, new_balance, type, amount.
//
// is_high_risk_type  = TRANSFER or CASH_OUT — the two types associated with fraud
// drained_account    = account was fully emptied in a high-risk transaction
// balance_anomaly    = discrepancy between expected and actual new balance
//                     (error_balance_orig = new_balance - old_balance + amount ≠ 0)
function computeFeatures(row) {
  const isHighRisk = row.type === 'TRANSFER' || row.type === 'CASH_OUT'
  const drained    = row.old_balance > 0 && row.new_balance === 0 && isHighRisk
  const errorOrig  = Math.abs(row.new_balance - row.old_balance + row.amount)
  const anomaly    = errorOrig > 1   // tolerance of 1 unit covers floating-point rounding

  return { isHighRisk, drained, anomaly }
}

// Recommended action string per risk level
const RECOMMENDED_ACTION = {
  CRITICAL: 'Freeze account immediately',
  HIGH:     'Investigate within 24 hours',
  REVIEW:   'Monitor for 48 hours',
  LOW:      'No action required',
}

// Left border color for the entire modal card (matches RISK_COLORS)
const BORDER_COLOR = {
  CRITICAL: '#FF4444',
  HIGH:     '#FF8C00',
  REVIEW:   '#F0B429',
  LOW:      '#3FB950',
}

// Props:
//   row     — full transaction object from the history table
//   onClose — called when the user clicks the overlay or close button
export default function TransactionModal({ row, onClose }) {
  if (!row) return null

  const { isHighRisk, drained, anomaly } = computeFeatures(row)
  const riskColor   = RISK_COLORS[row.risk_level] ?? RISK_COLORS.LOW
  const borderColor = BORDER_COLOR[row.risk_level] ?? '#3FB950'

  // Feature flag row helper — "Yes" in red or "No" in green (dark theme colors)
  function FeatureRow({ label, value }) {
    return (
      <div style={{
        display:       'flex',
        justifyContent:'space-between',
        alignItems:    'center',
        padding:       '8px 0',
        borderBottom:  '1px solid #21262D',
        fontSize:      '13px',
      }}>
        <span style={{ color: '#8B949E' }}>{label}</span>
        <span style={{ fontWeight: '600', color: value ? '#FF4444' : '#3FB950' }}>
          {value ? 'Yes' : 'No'}
        </span>
      </div>
    )
  }

  return (
    // Dark overlay — clicking outside closes the modal. blur(4px) per REDESIGN.md
    <div
      onClick={onClose}
      style={{
        position:        'fixed',
        inset:           0,
        backgroundColor: 'rgba(0,0,0,0.7)',
        backdropFilter:  'blur(4px)',
        zIndex:          500,
        display:         'flex',
        alignItems:      'center',
        justifyContent:  'center',
        padding:         '24px',
        fontFamily:      'Inter, sans-serif',
      }}
    >
      {/* Modal panel — dark card, stopPropagation prevents overlay click inside */}
      <div
        onClick={e => e.stopPropagation()}
        style={{
          backgroundColor: '#161B22',
          border:          `1px solid #30363D`,
          borderLeft:      `4px solid ${borderColor}`,
          borderRadius:    '16px',
          width:           '100%',
          maxWidth:        '520px',
          maxHeight:       '90vh',
          overflowY:       'auto',
        }}
      >

        {/* ── HEADER ── */}
        <div style={{
          display:        'flex',
          alignItems:     'flex-start',
          justifyContent: 'space-between',
          padding:        '20px 20px 16px',
          borderBottom:   '1px solid #21262D',
        }}>
          <div>
            <div style={{ fontSize: '15px', fontWeight: '600', color: '#E6EDF3', marginBottom: '4px' }}>
              Transaction Detail
            </div>
            <div style={{ fontSize: '12px', color: '#8B949E', fontFamily: 'monospace' }}>
              ID: {row.id?.slice(0, 8)}...
            </div>
            <div style={{ fontSize: '12px', color: '#8B949E', marginTop: '2px' }}>
              {formatTime(row.created_at)}
            </div>
          </div>
          {/* Close button */}
          <button
            onClick={onClose}
            style={{
              background: 'none',
              border:     'none',
              fontSize:   '18px',
              color:      '#8B949E',
              cursor:     'pointer',
              padding:    '0',
              lineHeight: 1,
            }}
            onMouseEnter={e => { e.currentTarget.style.color = '#E6EDF3' }}
            onMouseLeave={e => { e.currentTarget.style.color = '#8B949E' }}
          >
            ✕
          </button>
        </div>

        <div style={{ padding: '20px' }}>

          {/* ── TRANSACTION DETAILS ── */}
          <div style={{ marginBottom: '20px' }}>
            <div style={{
              fontSize:      '11px',
              fontWeight:    '600',
              color:         '#484F58',
              textTransform: 'uppercase',
              letterSpacing: '0.06em',
              marginBottom:  '10px',
            }}>
              Transaction Details
            </div>

            {/* 2×2 grid of detail fields — dark elevated boxes */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              {[
                { label: 'Amount',      value: formatAmount(row.amount) },
                { label: 'Type',        value: row.type },
                { label: 'Old Balance', value: formatAmount(row.old_balance) },
                { label: 'New Balance', value: formatAmount(row.new_balance) },
              ].map(({ label, value }) => (
                <div key={label} style={{
                  backgroundColor: '#0F1117',
                  borderRadius:    '8px',
                  padding:         '12px',
                  border:          '1px solid #21262D',
                }}>
                  <div style={{ fontSize: '11px', color: '#8B949E', marginBottom: '4px' }}>{label}</div>
                  <div style={{ fontSize: '14px', fontWeight: '600', color: '#E6EDF3' }}>{value}</div>
                </div>
              ))}
            </div>
          </div>

          {/* ── FRAUD PROBABILITY ── */}
          <div style={{ marginBottom: '20px' }}>
            <div style={{
              fontSize:      '11px',
              fontWeight:    '600',
              color:         '#484F58',
              textTransform: 'uppercase',
              letterSpacing: '0.06em',
              marginBottom:  '10px',
            }}>
              Fraud Probability
            </div>

            {/* Large colored percentage + badge side by side */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '10px' }}>
              <div style={{
                fontSize:   '48px',
                fontWeight: '800',
                color:      riskColor,
                lineHeight: 1,
                textShadow: `0 0 20px ${riskColor}60`,
              }}>
                {(row.fraud_probability * 100).toFixed(1)}%
              </div>
              <RiskBadge level={row.risk_level} large={true} />
            </div>

            {/* Full-width score bar */}
            <ScoreBar score={row.fraud_probability} level={row.risk_level} height={8} />
          </div>

          {/* ── FEATURE ANALYSIS ── */}
          <div style={{ marginBottom: '20px' }}>
            <div style={{
              fontSize:      '11px',
              fontWeight:    '600',
              color:         '#484F58',
              textTransform: 'uppercase',
              letterSpacing: '0.06em',
              marginBottom:  '10px',
            }}>
              Feature Analysis
            </div>

            <div style={{
              backgroundColor: '#0F1117',
              borderRadius:    '8px',
              border:          '1px solid #21262D',
              padding:         '4px 12px',
            }}>
              <FeatureRow label="Account Drained" value={drained} />
              <FeatureRow label="High Risk Type"  value={isHighRisk} />
              <FeatureRow label="Balance Anomaly" value={anomaly} />
            </div>
          </div>

          {/* ── RECOMMENDED ACTION ── */}
          <div style={{
            backgroundColor: borderColor + '15',   // ~8% opacity tint
            border:          `1px solid ${borderColor}40`,
            borderRadius:    '10px',
            padding:         '14px 16px',
            display:         'flex',
            alignItems:      'center',
            gap:             '10px',
          }}>
            <span style={{ fontSize: '18px' }}>
              {row.risk_level === 'CRITICAL' ? '🚨'
               : row.risk_level === 'HIGH'   ? '⚠️'
               : row.risk_level === 'REVIEW' ? '👁️'
               : '✅'}
            </span>
            <div>
              <div style={{
                fontSize:      '11px',
                fontWeight:    '600',
                color:         '#484F58',
                textTransform: 'uppercase',
                letterSpacing: '0.06em',
              }}>
                Recommended Action
              </div>
              <div style={{ fontSize: '14px', fontWeight: '600', color: riskColor, marginTop: '2px' }}>
                {RECOMMENDED_ACTION[row.risk_level] ?? 'No action required'}
              </div>
            </div>
          </div>

        </div>
      </div>
    </div>
  )
}
