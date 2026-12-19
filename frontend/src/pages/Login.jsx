import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'

// Input handlers — dark theme focus glow
function onFocusInput(e) {
  e.target.style.borderColor = '#2F81F7'
  e.target.style.boxShadow  = '0 0 0 3px rgba(47,129,247,0.15)'
}
function onBlurInput(e) {
  e.target.style.borderColor = '#30363D'
  e.target.style.boxShadow  = 'none'
}

// Base style for all form inputs
const inputStyle = {
  width:           '100%',
  height:          '44px',
  padding:         '0 12px',
  backgroundColor: '#0F1117',
  border:          '1px solid #30363D',
  borderRadius:    '8px',
  fontSize:        '14px',
  color:           '#E6EDF3',
  outline:         'none',
  fontFamily:      'Inter, sans-serif',
  boxSizing:       'border-box',
}

// Uppercase label style
const labelStyle = {
  display:       'block',
  fontSize:      '12px',
  fontWeight:    '500',
  color:         '#8B949E',
  letterSpacing: '0.06em',
  textTransform: 'uppercase',
  marginBottom:  '6px',
}

export default function Login() {
  const [email,    setEmail]    = useState('')
  const [password, setPassword] = useState('')
  const [loading,  setLoading]  = useState(false)
  const [error,    setError]    = useState(null)
  const navigate = useNavigate()

  async function handleLogin(e) {
    e.preventDefault()
    setLoading(true)
    setError(null)
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) {
      setError('Invalid email or password. Please try again.')
      setLoading(false)
    } else {
      navigate('/dashboard', { replace: true })
    }
  }

  return (
    // Full-page dark background — #0F1117 deep charcoal
    <div style={{
      minHeight:       '100vh',
      backgroundColor: '#0F1117',
      display:         'flex',
      alignItems:      'center',
      justifyContent:  'center',
      padding:         '24px',
      fontFamily:      'Inter, sans-serif',
    }}>

      {/* Center card — 420px, dark surface, subtle border */}
      <div style={{
        width:           '100%',
        maxWidth:        '420px',
        backgroundColor: '#161B22',
        border:          '1px solid #30363D',
        borderRadius:    '16px',
        padding:         '40px',
      }}>

        {/* Shield icon in blue glow circle */}
        <div style={{ textAlign: 'center', marginBottom: '20px' }}>
          <div style={{
            width:           '56px',
            height:          '56px',
            borderRadius:    '50%',
            backgroundColor: 'rgba(47,129,247,0.15)',
            display:         'inline-flex',
            alignItems:      'center',
            justifyContent:  'center',
            fontSize:        '24px',
          }}>
            🛡️
          </div>
        </div>

        {/* Title + tagline */}
        <div style={{ textAlign: 'center', marginBottom: '8px' }}>
          <div style={{ fontSize: '24px', fontWeight: '700', color: '#E6EDF3' }}>
            VaultEye
          </div>
          <div style={{ fontSize: '13px', color: '#8B949E', marginTop: '4px' }}>
            Transaction Risk Intelligence
          </div>
        </div>

        {/* Blue accent divider — 40px centered */}
        <div style={{
          width:        '40px',
          height:       '2px',
          backgroundColor: '#2F81F7',
          margin:       '20px auto 32px auto',
        }} />

        {/* Form */}
        <form onSubmit={handleLogin}>

          {/* Email */}
          <div style={{ marginBottom: '16px' }}>
            <label style={labelStyle}>Email address</label>
            <input
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              required
              style={inputStyle}
              onFocus={onFocusInput}
              onBlur={onBlurInput}
            />
          </div>

          {/* Password */}
          <div style={{ marginBottom: '24px' }}>
            <label style={labelStyle}>Password</label>
            <input
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="••••••••"
              required
              style={inputStyle}
              onFocus={onFocusInput}
              onBlur={onBlurInput}
            />
          </div>

          {/* Error message */}
          {error && (
            <div style={{
              marginBottom:    '16px',
              padding:         '10px 12px',
              backgroundColor: 'rgba(255,68,68,0.1)',
              border:          '1px solid rgba(255,68,68,0.3)',
              borderRadius:    '8px',
              color:           '#FF4444',
              fontSize:        '13px',
            }}>
              {error}
            </div>
          )}

          {/* Sign In button — full width */}
          <button
            type="submit"
            disabled={loading}
            style={{
              width:           '100%',
              height:          '44px',
              backgroundColor: loading ? 'rgba(47,129,247,0.5)' : '#2F81F7',
              color:           '#FFFFFF',
              border:          'none',
              borderRadius:    '8px',
              fontSize:        '14px',
              fontWeight:      '600',
              cursor:          loading ? 'not-allowed' : 'pointer',
              fontFamily:      'Inter, sans-serif',
              transition:      'background-color 0.2s ease',
            }}
            onMouseEnter={e => { if (!loading) e.target.style.backgroundColor = '#388BFD' }}
            onMouseLeave={e => { if (!loading) e.target.style.backgroundColor = '#2F81F7' }}
          >
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        {/* Security note */}
        <div style={{
          marginTop:  '20px',
          textAlign:  'center',
          fontSize:   '11px',
          color:      '#484F58',
          display:    'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap:        '4px',
        }}>
          <span>🔒</span>
          <span>Secured with local JWT auth</span>
        </div>

      </div>
    </div>
  )
}
