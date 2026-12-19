import { useEffect, useState } from 'react'
import { RISK_COLORS, RISK_BADGE } from '../lib/risk'

// Toast — dark-theme notification, bottom-right, slides in from right.
// Props:
//   message   — description text
//   riskLevel — "CRITICAL" | "HIGH" | "REVIEW" | "LOW" — controls border + icon
//   onDismiss — called after auto-dismiss or manual close
//   duration  — ms before auto-dismiss (default 3000)
export default function Toast({ message, riskLevel, onDismiss, duration = 3000 }) {
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    // Small delay so the browser paints the hidden state first,
    // then the transition plays from translateX(120%) → translateX(0)
    const enterTimer  = setTimeout(() => setVisible(true), 10)
    const exitTimer   = setTimeout(() => setVisible(false), duration - 300)
    const dismissTimer = setTimeout(onDismiss, duration)
    return () => {
      clearTimeout(enterTimer)
      clearTimeout(exitTimer)
      clearTimeout(dismissTimer)
    }
  }, [duration, onDismiss])

  const solidColor  = RISK_COLORS[riskLevel] ?? RISK_COLORS.LOW
  const badgeStyle  = RISK_BADGE[riskLevel]  ?? RISK_BADGE.LOW
  const icon = riskLevel === 'LOW' ? '✓' : '⚠'

  return (
    <>
      <style>{`
        @keyframes toast-in  { from { transform:translateX(120%); opacity:0; }
                               to   { transform:translateX(0);    opacity:1; } }
        @keyframes toast-out { from { transform:translateX(0);    opacity:1; }
                               to   { transform:translateX(120%); opacity:0; } }
      `}</style>

      <div style={{
        position: 'fixed',
        bottom: '24px',
        right: '24px',
        zIndex: 1000,
        minWidth: '260px',
        maxWidth: '360px',
        // Dark card — #161B22 bg with colored left border
        backgroundColor: '#161B22',
        border: `1px solid ${badgeStyle.border}`,
        borderLeft: `4px solid ${solidColor}`,
        borderRadius: '10px',
        padding: '14px 16px',
        display: 'flex',
        alignItems: 'flex-start',
        gap: '10px',
        boxShadow: '0 8px 24px rgba(0,0,0,0.4)',
        fontFamily: 'Inter, sans-serif',
        animation: visible
          ? 'toast-in 0.3s ease forwards'
          : 'toast-out 0.3s ease forwards',
      }}>
        {/* Icon */}
        <span style={{ fontSize: '15px', color: solidColor, lineHeight: 1.4, flexShrink: 0 }}>
          {icon}
        </span>

        {/* Text */}
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: '13px', fontWeight: '600', color: solidColor, marginBottom: '2px' }}>
            {riskLevel} Risk Detected
          </div>
          <div style={{ fontSize: '12px', color: '#8B949E' }}>
            {message}
          </div>
        </div>

        {/* Close button */}
        <button
          onClick={() => { setVisible(false); setTimeout(onDismiss, 300) }}
          style={{
            background: 'none', border: 'none',
            color: '#484F58', fontSize: '14px',
            cursor: 'pointer', padding: '0', lineHeight: 1, flexShrink: 0,
          }}
        >
          ✕
        </button>
      </div>
    </>
  )
}
