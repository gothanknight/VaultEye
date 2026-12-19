// Risk level colors — dark theme palette
// Single source of truth for all components

// Solid colors — score bar fills, text, borders, left accents
export const RISK_COLORS = {
  CRITICAL: '#FF4444',
  HIGH:     '#FF8C00',
  REVIEW:   '#F0B429',
  LOW:      '#3FB950',
}

// Dark-mode badge style — glowing background + border
// bg = risk color at 15% opacity, text = solid risk color, border = risk color at 30% opacity
export const RISK_BADGE = {
  CRITICAL: { bg: 'rgba(255,68,68,0.15)',   text: '#FF4444', border: 'rgba(255,68,68,0.3)'   },
  HIGH:     { bg: 'rgba(255,140,0,0.15)',   text: '#FF8C00', border: 'rgba(255,140,0,0.3)'   },
  REVIEW:   { bg: 'rgba(240,180,41,0.15)',  text: '#F0B429', border: 'rgba(240,180,41,0.3)'  },
  LOW:      { bg: 'rgba(63,185,80,0.15)',   text: '#3FB950', border: 'rgba(63,185,80,0.3)'   },
}

// Row background tints for the history table — very subtle dark tint
// Only CRITICAL gets a tint per the spec; others are transparent
export const RISK_ROW_BG = {
  CRITICAL: 'rgba(255,68,68,0.04)',
  HIGH:     'transparent',
  REVIEW:   'transparent',
  LOW:      'transparent',
}

// Text-shadow glow values for the large probability number in ScoreForm result
export const RISK_GLOW = {
  CRITICAL: '0 0 20px rgba(255,68,68,0.6)',
  HIGH:     '0 0 20px rgba(255,140,0,0.6)',
  REVIEW:   '0 0 20px rgba(240,180,41,0.6)',
  LOW:      '0 0 20px rgba(63,185,80,0.6)',
}

export function riskColor(level) {
  return RISK_COLORS[level] ?? RISK_COLORS.LOW
}
