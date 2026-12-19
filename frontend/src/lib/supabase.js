// Local auth replacement — no Supabase dependency.
// Exposes the same supabase.auth interface that the rest of the app uses,
// backed by localStorage + the backend POST /api/login endpoint.

const TOKEN_KEY = 'vaulteye_token'
const EMAIL_KEY = 'vaulteye_email'

const listeners = new Set()

function notifyListeners(event, session) {
  listeners.forEach(fn => fn(event, session))
}

export const supabase = {
  auth: {
    /** Read the current session from localStorage (synchronous, wrapped in a Promise). */
    getSession() {
      const token = localStorage.getItem(TOKEN_KEY)
      const email = localStorage.getItem(EMAIL_KEY)
      const session = token ? { access_token: token, user: { email } } : null
      return Promise.resolve({ data: { session } })
    },

    /** Call the backend login endpoint, store the JWT, and notify listeners. */
    async signInWithPassword({ email, password }) {
      try {
        const res = await fetch('/api/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password }),
        })
        if (!res.ok) {
          return { error: new Error('Invalid email or password') }
        }
        const { access_token } = await res.json()
        localStorage.setItem(TOKEN_KEY, access_token)
        localStorage.setItem(EMAIL_KEY, email)
        const session = { access_token, user: { email } }
        notifyListeners('SIGNED_IN', session)
        return { error: null }
      } catch (e) {
        return { error: e }
      }
    },

    /** Clear stored credentials and notify listeners. */
    signOut() {
      localStorage.removeItem(TOKEN_KEY)
      localStorage.removeItem(EMAIL_KEY)
      notifyListeners('SIGNED_OUT', null)
      return Promise.resolve({ error: null })
    },

    /**
     * Subscribe to auth state changes.
     * Returns { data: { subscription: { unsubscribe() } } } — same shape as Supabase.
     */
    onAuthStateChange(callback) {
      listeners.add(callback)
      return {
        data: {
          subscription: {
            unsubscribe() {
              listeners.delete(callback)
            },
          },
        },
      }
    },
  },
}
