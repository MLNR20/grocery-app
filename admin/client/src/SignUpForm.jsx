import { api } from './api.js'
import FormBuilder from './FormBuilder.jsx'

const FIELDS = [
  { name: 'firstName', label: 'First name', autoComplete: 'given-name' },
  { name: 'lastName', label: 'Last name', autoComplete: 'family-name' },
  { name: 'email', label: 'Email', type: 'email', autoComplete: 'email' },
  { name: 'password', label: 'Password', type: 'password', autoComplete: 'new-password', minLength: 8, maxLength: 72 },
  { name: 'confirmPassword', label: 'Confirm password', type: 'password', autoComplete: 'new-password', matches: 'password' },
].map((field) => ({ ...field, required: true }))

/**
 * Creates an account. The server always makes it a customer, so an admin has
 * to change its role before it can open this site.
 */
function SignUpForm({ onDone, onCancel }) {
  async function signUp(values) {
    const details = { ...values }
    delete details.confirmPassword
    const { data } = await api.post('/auth/register', details)
    // Registering also starts a session, which this site has no use for.
    await api
      .post('/auth/logout', { refreshToken: data.refreshToken })
      .catch(() => {})
    onDone()
  }

  return (
    <FormBuilder
      layout="column"
      fields={FIELDS}
      onSubmit={signUp}
      submitLabel="Sign up"
      busyLabel="Creating account…"
      onCancel={onCancel}
      cancelLabel="I already have an account"
    />
  )
}

export default SignUpForm
