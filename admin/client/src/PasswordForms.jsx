import { api } from './api.js'
import FormBuilder from './FormBuilder.jsx'

const EMAIL_FIELDS = [
  { name: 'email', label: 'Email', type: 'email', autoComplete: 'email', required: true },
]
const PASSWORD_FIELDS = [
  { name: 'password', label: 'New password', minLength: 8, maxLength: 72 },
  { name: 'confirmPassword', label: 'Confirm password', matches: 'password' },
].map((field) => ({ ...field, type: 'password', autoComplete: 'new-password', required: true }))

export function ForgotPasswordForm({ onDone, onCancel }) {
  async function send(values) {
    await api.post('/auth/forgot-password', values)
    onDone()
  }

  return (
    <FormBuilder
      layout="column"
      fields={EMAIL_FIELDS}
      onSubmit={send}
      submitLabel="Send reset link"
      busyLabel="Sending…"
      onCancel={onCancel}
      cancelLabel="Back to sign in"
    />
  )
}

export function ResetPasswordForm({ token, onDone, onCancel }) {
  async function change({ password }) {
    await api.post('/auth/reset-password', { token, password })
    onDone()
  }

  return (
    <FormBuilder
      layout="column"
      fields={PASSWORD_FIELDS}
      onSubmit={change}
      submitLabel="Change password"
      busyLabel="Changing…"
      onCancel={onCancel}
      cancelLabel="Back to sign in"
    />
  )
}
