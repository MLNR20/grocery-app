import { useState } from 'react'
import { Bell, Menu, ShoppingCart, User } from 'lucide-react'

/** Drop-down box under the navbar's right edge. */
const panel =
  'inset-auto top-14 right-2 w-64 rounded-xl border border-gray-200 bg-white p-4 text-gray-800 shadow-lg'

const COLLAPSED_KEY = 'adminSidebarCollapsed'

// Whether the menu sits beside the page (wide screens) or slides over it.
const isWide = () => window.matchMedia('(min-width: 768px)').matches

/**
 * Navbar across the top with a hamburger button, the app name, bell and
 * profile icons, menu on the left, page content on the right. The hamburger
 * collapses the menu to give the page the full width; on narrow screens it
 * opens and closes the menu over the page instead. The choice is remembered.
 *
 * items: [{ id, label, Icon, group }], where Icon is a Lucide icon. Items with
 *   the same group are listed together under it as a heading.
 */
function AdminLayout({ admin, items, current, onSelect, onSignOut, children }) {
  // Narrow screens: is the menu open over the page?
  const [open, setOpen] = useState(false)
  // Wide screens: is the menu folded away?
  const [collapsed, setCollapsed] = useState(
    () => localStorage.getItem(COLLAPSED_KEY) === 'true',
  )

  // In the order the groups first appear.
  const groups = [...new Set(items.map((item) => item.group))]

  function toggleMenu() {
    if (!isWide()) return setOpen(!open)
    localStorage.setItem(COLLAPSED_KEY, String(!collapsed))
    setCollapsed(!collapsed)
  }

  function select(id) {
    setOpen(false)
    onSelect?.(id)
  }

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-gray-200 bg-white px-4">
        <button
          className="flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-lg text-gray-600 hover:bg-gray-100"
          onClick={toggleMenu}
          aria-label="Toggle menu"
          aria-controls="admin-menu"
          // Open on a narrow screen, or not folded away on a wide one.
          aria-expanded={open || !collapsed}
          title="Toggle menu"
        >
          <Menu className="size-6" aria-hidden="true" />
        </button>
        <p className="flex items-center gap-2 text-base font-semibold whitespace-nowrap sm:text-lg">
          <ShoppingCart className="size-5 text-green-700" aria-hidden="true" />
          Grocery Admin
        </p>

        <div className="ml-auto flex items-center gap-2">
          <button
            className="flex size-9 cursor-pointer items-center justify-center rounded-full text-gray-600 hover:bg-gray-100"
            popoverTarget="nav-notifications"
            aria-label="Notifications"
            title="Notifications"
          >
            <Bell className="size-6" aria-hidden="true" />
          </button>
          <button
            className="flex size-9 cursor-pointer items-center justify-center rounded-full bg-green-100 text-green-800 hover:bg-green-200"
            popoverTarget="nav-profile"
            aria-label="Profile"
            title="Profile"
          >
            <User className="size-6" aria-hidden="true" />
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
          id="admin-menu"
          className={`${open ? 'block' : 'hidden'} ${collapsed ? 'md:hidden' : 'md:block'} fixed top-14 bottom-0 left-0 z-20 w-64 shrink-0 overflow-y-auto border-r border-gray-200 bg-white md:sticky md:top-14 md:h-[calc(100vh-3.5rem)]`}
        >
          <nav className="divide-y divide-gray-200 px-3 py-1">
            {groups.map((group) => (
              <div
                key={group}
                role="group"
                aria-labelledby={`admin-menu-${group}`}
                className="space-y-1 py-3"
              >
                <p
                  id={`admin-menu-${group}`}
                  className="px-3 text-xs font-semibold tracking-wide text-gray-400 uppercase"
                >
                  {group}
                </p>
                {items
                  .filter((item) => item.group === group)
                  .map((item) => (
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
                      <item.Icon
                        className="size-5 shrink-0"
                        aria-hidden="true"
                      />
                      {item.label}
                    </button>
                  ))}
              </div>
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
