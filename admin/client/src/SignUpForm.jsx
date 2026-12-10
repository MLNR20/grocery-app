import { useState } from 'react'
import { api, errorMessage } from './api.js'

const FIELDS = [
  { name: 'firstName', label: 'First name', autoComplete: 'given-name' },
  { name: 'lastName', label: 'Last name', autoComplete: 'family-name' },
  { name: 'email', label: 'Email', type: 'email', autoComplete: 'email' },
  { name: 'password', label: 'Password', type: 'password', autoComplete: 'new-password', minLength: 8 },
  { name: 'confirmPassword', label: 'Confirm password', type: 'password', autoComplete: 'new-password' },
]

/**
 * Creates an account. The server always makes it a customer, so an admin has
 * to change its role before it can open this site.
 */
function SignUpForm({ onDone, onCancel }) {
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  // onSubmit rather than a form action, which would empty the fields on error.
  async function signUp(event) {
    event.preventDefault()
    const { confirmPassword, ...details } = Object.fromEntries(
      new FormData(event.currentTarget),
    )
    if (details.password !== confirmPassword) {
      setError('Passwords do not match')
      return
    }
    setBusy(true)
    setError('')
    try {
      const { data } = await api.post('/auth/register', details)
      // Registering also starts a session, which this site has no use for.
      await api
        .post('/auth/logout', { refreshToken: data.refreshToken })
        .catch(() => {})
      onDone()
    } catch (err) {
      setError(errorMessage(err))
      setBusy(false)
    }
  }

  return (
    <form className="flex flex-col gap-4" onSubmit={signUp}>
      {FIELDS.map(({ label, ...input }) => (
        <label key={input.name} className="field">
          {label}
          <input className="input" required {...input} />
        </label>
      ))}
      {error && (
        <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      )}
      <button className="btn btn-primary mt-1" disabled={busy}>
        {busy ? 'Creating account…' : 'Sign up'}
      </button>
      <button type="button" className="btn btn-secondary" onClick={onCancel} disabled={busy}>
        I already have an account
      </button>
    </form>
  )
}

export default SignUpForm
