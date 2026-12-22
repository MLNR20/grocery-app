import { useCallback, useEffect, useState } from 'react'
import {
  KeyRound,
  Package,
  ScrollText,
  Shield,
  ShoppingCart,
  Tags,
  Users,
} from 'lucide-react'
import { api, errorMessage, logout, tokens } from './api.js'
import AdminLayout from './AdminLayout.jsx'
import AuditLogPage from './AuditLogPage.jsx'
import CategoriesPage from './CategoriesPage.jsx'
import Card from './Card.jsx'
import FormBuilder from './FormBuilder.jsx'
import GroceriesPage from './GroceriesPage.jsx'
import { ForgotPasswordForm, ResetPasswordForm } from './PasswordForms.jsx'
import PermissionsPage from './PermissionsPage.jsx'
import ProductsPage from './ProductsPage.jsx'
import RolesPage from './RolesPage.jsx'
import SignUpForm from './SignUpForm.jsx'
import UsersPage from './UsersPage.jsx'

const SIGN_IN_FIELDS = [
  { name: 'email', label: 'Email', type: 'email', autoComplete: 'username' },
  { name: 'password', label: 'Password', type: 'password', autoComplete: 'current-password' },
].map((field) => ({ ...field, required: true }))

// What the sign-in screen says after another screen sends someone back to it.
const NOTICES = {
  signedUp: 'Account created. Ask an admin to give you the admin role, then sign in.',
  sent: 'If that email has an account, a reset link was sent. It works for 30 minutes.',
  passwordChanged: 'Password changed. You can now sign in with it.',
}
const HEADINGS = {
  signUp: 'Create your account',
  forgot: 'Get a link to reset your password',
  reset: 'Choose a new password',
}

// A reset link looks like /#reset=TOKEN.
const readResetToken = () =>
  new URLSearchParams(window.location.hash.slice(1)).get('reset')

// Add an entry here for each new admin page.
const PAGES = [
  { id: 'products', label: 'Products', Icon: Package, Page: ProductsPage },
  { id: 'categories', label: 'Categories', Icon: Tags, Page: CategoriesPage },
  { id: 'groceries', label: 'Groceries', Icon: ShoppingCart, Page: GroceriesPage },
  { id: 'users', label: 'Users', Icon: Users, Page: UsersPage },
  { id: 'roles', label: 'Roles', Icon: KeyRound, Page: RolesPage },
  { id: 'permissions', label: 'Permissions', Icon: Shield, Page: PermissionsPage },
  { id: 'audit', label: 'Audit log', Icon: ScrollText, Page: AuditLogPage },
]

function App() {
  const [admin, setAdmin] = useState(null)
  const [error, setError] = useState('')
  const [current, setCurrent] = useState(PAGES[0].id)
  const [resetToken, setResetToken] = useState(readResetToken)
  // 'signIn', 'signUp', 'forgot', 'reset', or a key of NOTICES for sign-in.
  const [view, setView] = useState(resetToken ? 'reset' : 'signIn')

  function showView(next) {
    setError('')
    setView(next)
  }

  // Opens the reset screen for a link, even one pasted into this tab.
  useEffect(() => {
    function openResetLink() {
      const token = readResetToken()
      if (!token) return
      setResetToken(token)
      setError('')
      setView('reset')
      // Keeps the token out of the history and bookmarks.
      window.history.replaceState(null, '', window.location.pathname)
    }
    openResetLink()
    window.addEventListener('hashchange', openResetLink)
    return () => window.removeEventListener('hashchange', openResetLink)
  }, [])

  // Restore the session after a page reload.
  useEffect(() => {
    if (!tokens.refresh) return
    api
      .get('/auth/me')
      .then((res) => {
        if (res.data.role.name === 'admin') setAdmin(res.data)
        else logout()
      })
      // api.js already clears tokens that can no longer be refreshed.
      .catch((err) => setError(errorMessage(err)))
  }, [])

  // Returns why sign-in was refused; request errors are left to the form.
  async function signIn(values) {
    setError('')
    const { data } = await api.post('/auth/login', values)
    if (data.user.role.name !== 'admin') {
      await api.post('/auth/logout', { refreshToken: data.refreshToken })
      return 'This account is not an admin'
    }
    tokens.save(data)
    setAdmin(data.user)
  }

  const signOut = useCallback(() => {
    logout()
    setAdmin(null)
  }, [])

  if (admin && view !== 'reset') {
    const { Page } = PAGES.find((page) => page.id === current)
    return (
      <AdminLayout
        admin={admin}
        items={PAGES}
        current={current}
        onSelect={setCurrent}
        onSignOut={signOut}
      >
        <Page admin={admin} onSignOut={signOut} />
      </AdminLayout>
    )
  }

  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-8">
      <Card as="div" className="w-full max-w-sm p-8 shadow-lg">
        <div className="mb-6 text-center">
          <div
            className="mx-auto mb-3 flex size-14 items-center justify-center rounded-full bg-green-100 text-green-800"
            aria-hidden="true"
          >
            <ShoppingCart className="size-7" />
          </div>
          <h1 className="text-2xl font-semibold">Grocery Admin</h1>
          <p className="text-sm text-gray-500">
            {HEADINGS[view] ?? 'Sign in to manage the store'}
          </p>
        </div>
        {view === 'signUp' ? (
          <SignUpForm
            onDone={() => showView('signedUp')}
            onCancel={() => showView('signIn')}
          />
        ) : view === 'forgot' ? (
          <ForgotPasswordForm
            onDone={() => showView('sent')}
            onCancel={() => showView('signIn')}
          />
        ) : view === 'reset' ? (
          <ResetPasswordForm
            key={resetToken}
            token={resetToken}
            onDone={() => {
              // The server has ended every session, this one included.
              signOut()
              showView('passwordChanged')
            }}
            onCancel={() => showView('signIn')}
          />
        ) : (
          <>
            <FormBuilder
              layout="column"
              fields={SIGN_IN_FIELDS}
              onSubmit={signIn}
              submitLabel="Sign in"
              busyLabel="Signing in…"
              onCancel={() => showView('signUp')}
              cancelLabel="Create an account"
              error={error}
            >
              {NOTICES[view] && (
                <p role="status" className="rounded-md bg-green-50 px-3 py-2 text-sm text-green-800">
                  {NOTICES[view]}
                </p>
              )}
            </FormBuilder>
            <button
              type="button"
              className="mt-4 w-full cursor-pointer text-sm text-green-700 hover:underline"
              onClick={() => showView('forgot')}
            >
              Forgot password?
            </button>
          </>
        )}
      </Card>
    </main>
  )
}

export default App
