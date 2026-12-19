import { RISK_COLORS } from '../lib/risk'

// ScoreBar — horizontal bar showing fraud probability.
// Dark theme: #21262D track, colored fill, subtle glow on the fill.
// Props:
//   score  — float 0.0–1.0
//   level  — risk level string, selects fill color
//   width  — container width (px number or CSS string). Defaults to '100%'.
//   height — bar height in px. Defaults to 6.
export default function ScoreBar({ score, level, width = '100%', height = 6 }) {
  const fillColor = RISK_COLORS[level] ?? RISK_COLORS.LOW
  const fillPct   = `${Math.min(100, Math.max(0, score * 100)).toFixed(1)}%`

  return (
    // Track: dark background #21262D
    <div style={{
      width: width,
      height: `${height}px`,
      backgroundColor: '#21262D',
      borderRadius: '4px',
      overflow: 'hidden',
    }}>
      {/* Fill: colored + subtle glow via box-shadow */}
      <div style={{
        width: fillPct,
        height: '100%',
        backgroundColor: fillColor,
        borderRadius: '4px',
        transition: 'width 0.4s ease',
        // Glow effect on the filled portion — risk color bleeds outward slightly
        boxShadow: `0 0 6px ${fillColor}80`,
      }} />
    </div>
  )
}
