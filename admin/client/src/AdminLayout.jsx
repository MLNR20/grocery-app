import { useState } from 'react'

/**
 * Navbar across the top with the app name and the signed-in admin, menu on
 * the left, page content on the right. On narrow screens the menu is hidden
 * behind a button in the navbar.
 *
 * items: [{ id, label, icon }]
 */
function AdminLayout({ admin, items, current, onSelect, onSignOut, children }) {
  const [open, setOpen] = useState(false)
  const initials = `${admin.firstName[0] ?? ''}${admin.lastName[0] ?? ''}`

  function select(id) {
    setOpen(false)
    onSelect?.(id)
  }

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-gray-200 bg-white px-4">
        <button
          className="btn btn-secondary py-1.5 md:hidden"
          onClick={() => setOpen(!open)}
          aria-expanded={open}
        >
          Menu
        </button>
        <p className="text-base font-semibold whitespace-nowrap sm:text-lg">
          <span aria-hidden="true">🛒 </span>Grocery Admin
        </p>

        <div className="ml-auto flex min-w-0 items-center gap-3">
          <span
            className="hidden size-9 shrink-0 items-center justify-center rounded-full bg-green-100 text-sm font-semibold text-green-800 sm:flex"
            aria-hidden="true"
          >
            {initials.toUpperCase()}
          </span>
          <div className="hidden min-w-0 text-sm leading-tight sm:block">
            <p className="truncate font-medium">
              {admin.firstName} {admin.lastName}
            </p>
            <p className="truncate text-gray-500">{admin.email}</p>
          </div>
          <button
            className="btn btn-secondary py-1.5 whitespace-nowrap"
            onClick={onSignOut}
          >
            Sign out
          </button>
        </div>
      </header>

      <div className="md:flex">
        {/* Tapping outside closes the menu on narrow screens. */}
        {open && (
          <div
            className="fixed inset-x-0 top-14 bottom-0 z-10 bg-black/30 md:hidden"
            onClick={() => setOpen(false)}
          />
        )}

        <aside
          className={`${open ? 'block' : 'hidden'} fixed top-14 bottom-0 left-0 z-20 w-64 shrink-0 overflow-y-auto border-r border-gray-200 bg-white md:sticky md:top-14 md:block md:h-[calc(100vh-3.5rem)]`}
        >
          <nav className="space-y-1 p-3">
            {items.map((item) => (
              <button
                key={item.id}
                className={`flex w-full cursor-pointer items-center gap-3 rounded-lg px-3 py-2 text-left font-medium ${
                  item.id === current
                    ? 'bg-green-100 text-green-800'
                    : 'text-gray-600 hover:bg-gray-50'
                }`}
                aria-current={item.id === current ? 'page' : undefined}
                onClick={() => select(item.id)}
              >
                <span aria-hidden="true">{item.icon}</span>
                {item.label}
              </button>
            ))}
          </nav>
        </aside>

        <main className="min-w-0 flex-1 px-4 py-8 md:px-8">
          <div className="mx-auto max-w-5xl">{children}</div>
        </main>
      </div>
    </div>
  )
}

export default AdminLayout
