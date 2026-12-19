// FilterBar — dark-theme filter pills above the history table.
// Risk: All | Critical | High | Review | Low
// Type: All | CASH_OUT | TRANSFER | PAYMENT
//
// Props:
//   riskFilter, typeFilter — currently active filter values
//   onRiskChange, onTypeChange — (value: string) => void

const RISK_PILLS = ['All', 'CRITICAL', 'HIGH', 'REVIEW', 'LOW']
const TYPE_PILLS = ['All', 'CASH_OUT', 'TRANSFER', 'PAYMENT']

export default function FilterBar({ riskFilter, typeFilter, onRiskChange, onTypeChange }) {
  function Pill({ label, active, onClick }) {
    return (
      <button
        onClick={onClick}
        style={{
          padding: '4px 12px',
          borderRadius: '20px',
          fontSize: '12px',
          fontWeight: '500',
          border: active ? '1px solid rgba(47,129,247,0.4)' : '1px solid #30363D',
          cursor: 'pointer',
          // Active: accent blue bg + white text. Inactive: elevated dark bg + muted text.
          backgroundColor: active ? '#2F81F7' : '#21262D',
          color: active ? '#FFFFFF' : '#8B949E',
          transition: 'all 0.15s ease',
          fontFamily: 'Inter, sans-serif',
          whiteSpace: 'nowrap',
        }}
      >
        {label}
      </button>
    )
  }

  return (
    <div style={{
      display: 'flex',
      flexWrap: 'wrap',
      gap: '8px 12px',
      padding: '12px 20px',
      backgroundColor: '#0F1117',
      borderBottom: '1px solid #21262D',
      alignItems: 'center',
    }}>
      {/* Risk group */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
        <span style={{
          fontSize: '11px', fontWeight: '600', color: '#484F58',
          textTransform: 'uppercase', letterSpacing: '0.08em',
        }}>
          Risk:
        </span>
        {RISK_PILLS.map(pill => (
          <Pill
            key={pill}
            label={pill === 'All' ? 'All' : pill.charAt(0) + pill.slice(1).toLowerCase()}
            active={riskFilter === pill}
            onClick={() => onRiskChange(pill)}
          />
        ))}
      </div>

      {/* Divider */}
      <div style={{ width: '1px', height: '18px', backgroundColor: '#30363D', flexShrink: 0 }} />

      {/* Type group */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
        <span style={{
          fontSize: '11px', fontWeight: '600', color: '#484F58',
          textTransform: 'uppercase', letterSpacing: '0.08em',
        }}>
          Type:
        </span>
        {TYPE_PILLS.map(pill => (
          <Pill
            key={pill}
            label={pill}
            active={typeFilter === pill}
            onClick={() => onTypeChange(pill)}
          />
        ))}
      </div>
    </div>
  )
}
