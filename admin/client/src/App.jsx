import { useCallback, useEffect, useState } from 'react'
import { KeyRound, Package, Shield, ShoppingCart, Users } from 'lucide-react'
import { api, errorMessage, logout, tokens } from './api.js'
import AdminLayout from './AdminLayout.jsx'
import Card from './Card.jsx'
import FormBuilder from './FormBuilder.jsx'
import GroceriesPage from './GroceriesPage.jsx'
import PermissionsPage from './PermissionsPage.jsx'
import ProductsPage from './ProductsPage.jsx'
import RolesPage from './RolesPage.jsx'
import SignUpForm from './SignUpForm.jsx'
import UsersPage from './UsersPage.jsx'

const SIGN_IN_FIELDS = [
  { name: 'email', label: 'Email', type: 'email', autoComplete: 'username' },
  { name: 'password', label: 'Password', type: 'password', autoComplete: 'current-password' },
].map((field) => ({ ...field, required: true }))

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
            {view === 'signUp' ? 'Create your account' : 'Sign in to manage the store'}
          </p>
        </div>
        {view === 'signUp' ? (
          <SignUpForm
            onDone={() => showView('signedUp')}
            onCancel={() => showView('signIn')}
          />
        ) : (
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
            {view === 'signedUp' && (
              <p role="status" className="rounded-md bg-green-50 px-3 py-2 text-sm text-green-800">
                Account created. Ask an admin to give you the admin role, then sign in.
              </p>
            )}
          </FormBuilder>
        )}
      </Card>
    </main>
  )
}

export default App
