import { RISK_BADGE } from '../lib/risk'

// RiskBadge renders a dark-mode pill badge for a risk level.
// Dark theme: glowing colored background + matching border + solid colored text.
// Props:
//   level — "CRITICAL" | "HIGH" | "REVIEW" | "LOW"
//   large — optional bool, larger version for the result panel (min-width 80px, 36px height)
export default function RiskBadge({ level, large = false }) {
  const s = RISK_BADGE[level] ?? RISK_BADGE.LOW

  return (
    <span style={{
      display: 'inline-flex',
      alignItems: 'center',
      justifyContent: 'center',
      minWidth: large ? '80px' : 'auto',
      height: large ? '36px' : 'auto',
      padding: large ? '0 16px' : '3px 10px',
      borderRadius: '6px',
      backgroundColor: s.bg,
      color: s.text,
      border: `1px solid ${s.border}`,
      fontSize: '11px',
      fontWeight: '700',
      letterSpacing: '0.06em',
      textTransform: 'uppercase',
      whiteSpace: 'nowrap',
    }}>
      {level}
    </span>
  )
}
