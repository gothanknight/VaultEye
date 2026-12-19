import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import Sidebar from '../components/Sidebar'
import TopBar from '../components/TopBar'
import { RISK_COLORS, RISK_BADGE } from '../lib/risk'

// The 8 engineered features that go into the XGBoost model.
// Taken from CLAUDE.md feature list.
const FEATURES = [
  { name: 'type_encoded',       desc: 'PAYMENT=0, TRANSFER=1, CASH_OUT=2, DEBIT=3, CASH_IN=4' },
  { name: 'amount',             desc: 'Transaction amount' },
  { name: 'balance_diff',       desc: 'oldbalanceOrg − newbalanceOrig − amount' },
  { name: 'origin_zero',        desc: '1 if new origin balance is 0' },
  { name: 'error_balance_orig', desc: 'newbalanceOrig − oldbalanceOrg + amount' },
  { name: 'error_balance_dest', desc: 'newbalanceDest − oldbalanceDest − amount' },
  { name: 'is_high_risk_type',  desc: '1 if TRANSFER or CASH_OUT' },
  { name: 'drained_account',    desc: '1 if account emptied in a high-risk transaction' },
]

// Risk level reference table data
const RISK_LEVELS = [
  { level: 'LOW',      range: '0.0 – 0.3', action: 'No action required' },
  { level: 'REVIEW',   range: '0.3 – 0.6', action: 'Monitor for 48 hours' },
  { level: 'HIGH',     range: '0.6 – 0.8', action: 'Investigate within 24 hours' },
  { level: 'CRITICAL', range: '0.8 – 1.0', action: 'Freeze account immediately' },
]

// Dark card wrapper — reused for all three cards on this page
function Card({ children }) {
  return (
    <div style={{
      backgroundColor: '#161B22',
      border:          '1px solid #30363D',
      borderRadius:    '12px',
      overflow:        'hidden',
    }}>
      {children}
    </div>
  )
}

// Dark card header — icon + title + subtitle
function CardHeader({ icon, title, subtitle }) {
  return (
    <div style={{ padding: '20px', borderBottom: '1px solid #21262D' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
        <span style={{ fontSize: '20px' }}>{icon}</span>
        <div>
          <div style={{ fontSize: '15px', fontWeight: '600', color: '#E6EDF3' }}>{title}</div>
          <div style={{ fontSize: '12px', color: '#8B949E' }}>{subtitle}</div>
        </div>
      </div>
    </div>
  )
}

export default function About() {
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
    // Deep charcoal page background — consistent with Dashboard and Charts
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
        <TopBar title="About" onToggleSidebar={() => setSidebarOpen(prev => !prev)} />

        <main style={{ padding: '24px', fontFamily: 'Inter, sans-serif' }}>

          {/* Page heading */}
          <div style={{ marginBottom: '24px' }}>
            <h1 style={{
              fontSize:      '22px',
              fontWeight:    '700',
              color:         '#E6EDF3',
              letterSpacing: '-0.3px',
              marginBottom:  '4px',
            }}>
              About VaultEye
            </h1>
            <p style={{ fontSize: '14px', color: '#8B949E' }}>
              System documentation and model information
            </p>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>

            {/* ── CARD 1: About VaultEye ── */}
            <Card>
              <CardHeader
                icon="🛡️"
                title="About VaultEye"
                subtitle="Transaction Risk Intelligence System"
              />
              <div style={{ padding: '20px' }}>

                <p style={{ fontSize: '14px', color: '#8B949E', lineHeight: '1.7', marginBottom: '16px' }}>
                  VaultEye is a <strong style={{ color: '#E6EDF3' }}>Transaction Behavior Profiling and Risk Detection System</strong> built
                  for internal bank and fintech operations teams. It automates the fraud triage process —
                  every transaction is scored by a trained ML model in real time, eliminating the need for
                  manual review at scale.
                </p>

                <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr', gap: '12px' }}>
                  {[
                    { icon: '🎯', title: 'Problem Solved', desc: 'Banks processing millions of transactions per day cannot manually review each one. Rule-based systems fail because fraudsters learn the rules.' },
                    { icon: '👥', title: 'Built For',      desc: 'Commercial banks, fintech companies, UPI platforms, NBFCs, and payment processors with high transaction volume.' },
                    { icon: '🔍', title: 'How It Works',   desc: 'Every transaction is scored by XGBoost, given a fraud probability and risk level, and saved to the database for analyst review.' },
                    { icon: '💡', title: 'Key Advantage',  desc: 'Explainable output — shows fraud_probability and risk_level so analysts understand exactly why a transaction was flagged.' },
                  ].map(({ icon, title, desc }) => (
                    <div key={title} style={{
                      backgroundColor: '#0F1117',
                      borderRadius:    '8px',
                      border:          '1px solid #21262D',
                      padding:         '14px',
                    }}>
                      <div style={{ fontSize: '16px', marginBottom: '6px' }}>{icon}</div>
                      <div style={{ fontSize: '13px', fontWeight: '600', color: '#E6EDF3', marginBottom: '4px' }}>{title}</div>
                      <div style={{ fontSize: '12px', color: '#8B949E', lineHeight: '1.6' }}>{desc}</div>
                    </div>
                  ))}
                </div>
              </div>
            </Card>

            {/* ── CARD 2: ML Pipeline ── */}
            <Card>
              <CardHeader
                icon="🤖"
                title="ML Pipeline"
                subtitle="XGBoost trained on PaySim dataset"
              />
              <div style={{ padding: '20px' }}>

                {/* Stats row — dark elevated boxes */}
                <div style={{
                  display:             'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))',
                  gap:                 '12px',
                  marginBottom:        '20px',
                }}>
                  {[
                    { label: 'Model',         value: 'XGBoost', color: '#2F81F7' },
                    { label: 'Dataset',       value: 'PaySim',  color: '#2F81F7' },
                    { label: 'Total Rows',    value: '58,213',  color: '#E6EDF3' },
                    { label: 'Fraud Samples', value: '8,213',   color: '#FF4444' },
                    { label: 'Recall',        value: '100%',    color: '#3FB950' },
                    { label: 'Precision',     value: '99%',     color: '#3FB950' },
                  ].map(({ label, value, color }) => (
                    <div key={label} style={{
                      backgroundColor: '#0F1117',
                      borderRadius:    '8px',
                      border:          '1px solid #21262D',
                      padding:         '12px',
                      textAlign:       'center',
                    }}>
                      <div style={{ fontSize: '18px', fontWeight: '700', color, marginBottom: '4px' }}>{value}</div>
                      <div style={{ fontSize: '11px', color: '#484F58', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{label}</div>
                    </div>
                  ))}
                </div>

                {/* Feature list — alternating dark rows */}
                <div style={{
                  fontSize:      '12px',
                  fontWeight:    '600',
                  color:         '#484F58',
                  textTransform: 'uppercase',
                  letterSpacing: '0.06em',
                  marginBottom:  '10px',
                }}>
                  Engineered Features
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  {FEATURES.map(({ name, desc }, i) => (
                    <div key={name} style={{
                      display:         'flex',
                      alignItems:      'flex-start',
                      gap:             '12px',
                      padding:         '8px 12px',
                      backgroundColor: i % 2 === 0 ? '#0F1117' : 'transparent',
                      borderRadius:    '6px',
                      border:          i % 2 === 0 ? '1px solid #21262D' : '1px solid transparent',
                    }}>
                      {/* Feature number badge — blue glow tint */}
                      <span style={{
                        fontSize:        '10px',
                        fontWeight:      '700',
                        color:           '#2F81F7',
                        backgroundColor: 'rgba(47,129,247,0.15)',
                        padding:         '2px 6px',
                        borderRadius:    '4px',
                        whiteSpace:      'nowrap',
                        marginTop:       '1px',
                        flexShrink:      0,
                        fontFamily:      'monospace',
                      }}>
                        {i + 1}
                      </span>
                      <div>
                        <code style={{ fontSize: '12px', fontWeight: '600', color: '#E6EDF3' }}>{name}</code>
                        <div style={{ fontSize: '12px', color: '#8B949E', marginTop: '2px' }}>{desc}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </Card>

            {/* ── CARD 3: Risk Levels ── */}
            <Card>
              <CardHeader
                icon="📊"
                title="Risk Levels"
                subtitle="Score thresholds and recommended actions"
              />

              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '480px' }}>
                  <thead>
                    <tr style={{ backgroundColor: '#0F1117' }}>
                      {['Risk Level', 'Score Range', 'Color', 'Recommended Action'].map(h => (
                        <th key={h} style={{
                          padding:       '12px 16px',
                          fontSize:      '11px',
                          fontWeight:    '600',
                          color:         '#484F58',
                          textTransform: 'uppercase',
                          letterSpacing: '0.06em',
                          textAlign:     'left',
                          borderBottom:  '1px solid #21262D',
                        }}>
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {RISK_LEVELS.map(({ level, range, action }, i) => {
                      const badge      = RISK_BADGE[level]
                      const solidColor = RISK_COLORS[level]
                      return (
                        <tr key={level} style={{
                          // Alternate: even rows get a very slight tint, odd rows transparent
                          backgroundColor: i % 2 === 0 ? 'rgba(255,255,255,0.02)' : 'transparent',
                        }}>
                          <td style={{ padding: '14px 16px', borderBottom: '1px solid #21262D' }}>
                            <span style={{
                              display:         'inline-flex',
                              alignItems:      'center',
                              justifyContent:  'center',
                              padding:         '3px 10px',
                              borderRadius:    '6px',
                              backgroundColor: badge.bg,
                              color:           badge.text,
                              border:          `1px solid ${badge.border}`,
                              fontSize:        '11px',
                              fontWeight:      '700',
                              textTransform:   'uppercase',
                              letterSpacing:   '0.06em',
                            }}>
                              {level}
                            </span>
                          </td>
                          <td style={{
                            padding:      '14px 16px',
                            fontSize:     '13px',
                            fontWeight:   '600',
                            color:        '#E6EDF3',
                            borderBottom: '1px solid #21262D',
                            fontFamily:   'monospace',
                          }}>
                            {range}
                          </td>
                          <td style={{ padding: '14px 16px', borderBottom: '1px solid #21262D' }}>
                            <div style={{
                              width:           '20px',
                              height:          '20px',
                              borderRadius:    '50%',
                              backgroundColor: solidColor,
                              display:         'inline-block',
                              // Subtle glow matching the risk color
                              boxShadow:       `0 0 6px ${solidColor}80`,
                            }} />
                          </td>
                          <td style={{
                            padding:      '14px 16px',
                            fontSize:     '13px',
                            color:        '#8B949E',
                            borderBottom: '1px solid #21262D',
                          }}>
                            {action}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </Card>

          </div>
        </main>
      </div>
    </div>
  )
}
