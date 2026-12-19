import { useEffect, useState } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { supabase } from './lib/supabase'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import Charts from './pages/Charts'
import About from './pages/About'

// ── ProtectedRoute ──────────────────────────────────────────────────────────
// A wrapper component that guards any route requiring authentication.
//
// How it works:
//   1. On mount, it checks if Supabase has an active session.
//   2. While checking (loading=true), it renders nothing — avoids a flash of
//      the login page before the session check finishes.
//   3. If no session → redirect to /login.
//   4. If session exists → render the protected page (children).
//
// Supabase automatically persists the session in localStorage, so refreshing
// the page doesn't log the user out.
function ProtectedRoute({ children }) {
  const [session, setSession] = useState(undefined)  // undefined = still checking
  // undefined = loading | null = no session | object = has session

  useEffect(() => {
    // getSession() reads from localStorage — very fast, no network call.
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)  // null if not logged in, session object if logged in
    })

    // onAuthStateChange fires whenever auth state changes:
    // login, logout, token refresh, etc.
    // We update our local state so the UI reacts immediately.
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session)
    })

    // Cleanup: unsubscribe when this component unmounts
    return () => listener.subscription.unsubscribe()
  }, [])

  // Still checking — render nothing to avoid flickering
  if (session === undefined) return null

  // No session — redirect to login
  if (!session) return <Navigate to="/login" replace />

  // Valid session — render the protected page
  return children
}

// ── App ─────────────────────────────────────────────────────────────────────
export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Public route — login page, no auth required */}
        <Route path="/login" element={<Login />} />

        {/* Protected routes — require valid Supabase session */}
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <Dashboard />
            </ProtectedRoute>
          }
        />

        {/* Charts page */}
        <Route
          path="/charts"
          element={
            <ProtectedRoute>
              <Charts />
            </ProtectedRoute>
          }
        />

        {/* Default: redirect root "/" to dashboard.
            If not logged in, ProtectedRoute will redirect to /login. */}
        <Route path="/" element={<Navigate to="/dashboard" replace />} />

        {/* About page */}
        <Route
          path="/about"
          element={
            <ProtectedRoute>
              <About />
            </ProtectedRoute>
          }
        />

        {/* Catch-all: any unknown URL redirects to dashboard */}
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
