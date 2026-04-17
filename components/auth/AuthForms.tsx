'use client'

import { useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'

interface AuthFormState {
  error: string | null
  loading: boolean
}

export function LoginForm() {
  const router = useRouter()
  const [state, setState] = useState<AuthFormState>({ error: null, loading: false })

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setState({ error: null, loading: true })

    const form = new FormData(e.currentTarget)
    const email = form.get('email') as string
    const password = form.get('password') as string

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      })

      const data = await res.json() as { success: boolean; error?: string }

      if (!data.success) {
        setState({ error: data.error ?? 'Login failed', loading: false })
        return
      }

      // Check for callback URL in search params
      const params = new URLSearchParams(window.location.search)
      const callbackUrl = params.get('callbackUrl') ?? '/dashboard'

      router.push(callbackUrl)
      router.refresh()
    } catch {
      setState({ error: 'Something went wrong. Please try again.', loading: false })
    }
  }

  return (
    <form className="space-y-4" onSubmit={handleSubmit} noValidate>
      {state.error && (
        <div className="rounded-lg border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-400">
          {state.error}
        </div>
      )}

      <div>
        <label htmlFor="email" className="mb-1.5 block text-detail font-medium text-neutral-300">
          Email address
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
          placeholder="you@example.com"
          className="input"
          disabled={state.loading}
        />
      </div>

      <div>
        <div className="mb-1.5 flex items-center justify-between">
          <label htmlFor="password" className="block text-detail font-medium text-neutral-300">
            Password
          </label>
        </div>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          placeholder="••••••••"
          className="input"
          disabled={state.loading}
        />
      </div>

      <button
        type="submit"
        disabled={state.loading}
        className="btn-primary mt-2 flex w-full items-center justify-center py-3 disabled:opacity-50"
      >
        {state.loading ? 'Signing in…' : 'Log in'}
      </button>
    </form>
  )
}

export function SignupForm() {
  const router = useRouter()
  const [state, setState] = useState<AuthFormState>({ error: null, loading: false })

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setState({ error: null, loading: true })

    const form = new FormData(e.currentTarget)
    const email = form.get('email') as string
    const password = form.get('password') as string

    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      })

      const data = await res.json() as { success: boolean; error?: string }

      if (!data.success) {
        setState({ error: data.error ?? 'Registration failed', loading: false })
        return
      }

      router.push('/dashboard')
      router.refresh()
    } catch {
      setState({ error: 'Something went wrong. Please try again.', loading: false })
    }
  }

  return (
    <form className="space-y-4" onSubmit={handleSubmit} noValidate>
      {state.error && (
        <div className="rounded-lg border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-400">
          {state.error}
        </div>
      )}

      <div>
        <label htmlFor="email" className="mb-1.5 block text-detail font-medium text-neutral-300">
          Email address
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
          placeholder="jane@example.com"
          className="input"
          disabled={state.loading}
        />
      </div>

      <div>
        <label htmlFor="password" className="mb-1.5 block text-detail font-medium text-neutral-300">
          Password
        </label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="new-password"
          required
          placeholder="At least 8 characters"
          className="input"
          disabled={state.loading}
        />
        <p className="mt-1.5 text-xs text-neutral-500">
          Min 8 chars · uppercase · lowercase · number · special character
        </p>
      </div>

      <button
        type="submit"
        disabled={state.loading}
        className="btn-primary mt-2 flex w-full items-center justify-center py-3 disabled:opacity-50"
      >
        {state.loading ? 'Creating account…' : 'Create account'}
      </button>
    </form>
  )
}

export function LogoutButton({ className }: { className?: string }) {
  const router = useRouter()
  const [loading, setLoading] = useState(false)

  async function handleLogout() {
    setLoading(true)
    try {
      await fetch('/api/auth/logout', { method: 'POST' })
      router.push('/login')
      router.refresh()
    } catch {
      setLoading(false)
    }
  }

  return (
    <button
      type="button"
      onClick={handleLogout}
      disabled={loading}
      className={className ?? 'text-sm font-medium text-neutral-400 hover:text-neutral-200 transition-colors disabled:opacity-50'}
    >
      {loading ? 'Logging out…' : 'Log out'}
    </button>
  )
}
