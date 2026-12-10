import { useState } from 'react'

/** Drop-down box under the navbar's right edge. */
const panel =
  'inset-auto top-14 right-2 w-64 rounded-xl border border-gray-200 bg-white p-4 text-gray-800 shadow-lg'

/**
 * Navbar across the top with the app name, bell and profile icons, menu on
 * the left, page content on the right. On narrow screens the menu is hidden
 * behind a button in the navbar.
 *
 * items: [{ id, label, icon }]
 */
function AdminLayout({ admin, items, current, onSelect, onSignOut, children }) {
  const [open, setOpen] = useState(false)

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

        <div className="ml-auto flex items-center gap-2">
          <button
            className="flex size-9 cursor-pointer items-center justify-center rounded-full text-gray-600 hover:bg-gray-100"
            popoverTarget="nav-notifications"
            aria-label="Notifications"
            title="Notifications"
          >
            <svg
              className="size-6"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M18 8a6 6 0 0 0-12 0c0 7-3 8-3 8h18s-3-1-3-8" />
              <path d="M10 20a2 2 0 0 0 4 0" />
            </svg>
          </button>
          <button
            className="flex size-9 cursor-pointer items-center justify-center rounded-full bg-green-100 text-green-800 hover:bg-green-200"
            popoverTarget="nav-profile"
            aria-label="Profile"
            title="Profile"
          >
            <svg
              className="size-6"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <circle cx="12" cy="8" r="4" />
              <path d="M4 20c1.5-3.5 4.5-5 8-5s6.5 1.5 8 5" />
            </svg>
          </button>
        </div>

        {/* Native popovers: Escape or a click outside closes them. */}
        <div id="nav-notifications" popover="auto" className={`${panel} text-sm`}>
          {/* Placeholder: nothing produces notifications yet. */}
          <p className="font-medium">Notifications</p>
          <p className="mt-1 text-gray-500">No notifications yet</p>
        </div>
        <div id="nav-profile" popover="auto" className={`${panel} text-sm`}>
          <p className="truncate font-medium">
            {admin.firstName} {admin.lastName}
          </p>
          <p className="truncate text-gray-500">{admin.email}</p>
          <button
            className="btn btn-secondary mt-3 w-full py-1.5"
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
