import { useCallback, useEffect, useState } from 'react'
import { KeyRound, Package, Shield, ShoppingCart, Users } from 'lucide-react'
import { api, errorMessage, logout, tokens } from './api.js'
import AdminLayout from './AdminLayout.jsx'
import GroceriesPage from './GroceriesPage.jsx'
import PermissionsPage from './PermissionsPage.jsx'
import ProductsPage from './ProductsPage.jsx'
import RolesPage from './RolesPage.jsx'
import SignUpForm from './SignUpForm.jsx'
import UsersPage from './UsersPage.jsx'

// Add an entry here for each new admin page.
const PAGES = [
  { id: 'products', label: 'Products', Icon: Package, Page: ProductsPage },
  { id: 'groceries', label: 'Groceries', Icon: ShoppingCart, Page: GroceriesPage },
  { id: 'users', label: 'Users', Icon: Users, Page: UsersPage },
  { id: 'roles', label: 'Roles', Icon: KeyRound, Page: RolesPage },
  { id: 'permissions', label: 'Permissions', Icon: Shield, Page: PermissionsPage },
]

function App() {
  const [admin, setAdmin] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [current, setCurrent] = useState(PAGES[0].id)
  // Signed-out screen: 'signIn', 'signUp' or 'signedUp' (sign-in with a notice).
  const [view, setView] = useState('signIn')

  function showView(next) {
    setError('')
    setView(next)
  }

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

  async function signIn(event) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    setBusy(true)
    setError('')
    try {
      const { data } = await api.post('/auth/login', {
        email: form.get('email'),
        password: form.get('password'),
      })
      if (data.user.role.name !== 'admin') {
        await api.post('/auth/logout', { refreshToken: data.refreshToken })
        setError('This account is not an admin')
        return
      }
      tokens.save(data)
      setAdmin(data.user)
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  const signOut = useCallback(() => {
    logout()
    setAdmin(null)
  }, [])

  if (admin) {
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
      <div className="card w-full max-w-sm p-8 shadow-lg">
        <div className="mb-6 text-center">
          <div
            className="mx-auto mb-3 flex size-14 items-center justify-center rounded-full bg-green-100 text-green-800"
            aria-hidden="true"
          >
            <ShoppingCart className="size-7" />
          </div>
          <h1 className="text-2xl font-semibold">Grocery Admin</h1>
          <p className="text-sm text-gray-500">
            {view === 'signUp' ? 'Create your account' : 'Sign in to manage the store'}
          </p>
        </div>
        {view === 'signUp' ? (
          <SignUpForm
            onDone={() => showView('signedUp')}
            onCancel={() => showView('signIn')}
          />
        ) : (
          <form className="flex flex-col gap-4" onSubmit={signIn}>
            {view === 'signedUp' && (
              <p role="status" className="rounded-md bg-green-50 px-3 py-2 text-sm text-green-800">
                Account created. Ask an admin to give you the admin role, then sign in.
              </p>
            )}
            <label className="field">
              Email
              <input className="input" name="email" type="email" autoComplete="username" required />
            </label>
            <label className="field">
              Password
              <input className="input" name="password" type="password" autoComplete="current-password" required />
            </label>
            {error && (
              <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
                {error}
              </p>
            )}
            <button className="btn btn-primary mt-1" disabled={busy}>
              {busy ? 'Signing in…' : 'Sign in'}
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => showView('signUp')}
              disabled={busy}
            >
              Create an account
            </button>
          </form>
        )}
      </div>
    </main>
  )
}

export default App
