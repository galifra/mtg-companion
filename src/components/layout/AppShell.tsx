import { NavLink, Outlet } from 'react-router-dom'
import { AssistantWidget } from '../shared/AssistantWidget'

const links = [
  { to: '/collection', label: 'Collection' },
  { to: '/decks', label: 'Decks' },
  { to: '/play', label: 'Play' },
  { to: '/wishlist', label: 'Wishlist' },
  { to: '/trade', label: 'Trade & Buylist' },
  { to: '/settings', label: 'Settings' },
]

export function AppShell() {
  return (
    <div className="min-h-screen">
      <header className="border-b border-white/10 bg-[#13111a]/90 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl items-center gap-6 px-4 py-3">
          <span className="text-lg font-bold tracking-tight text-amber-400">The Stack</span>
          <nav className="flex gap-1">
            {links.map((l) => (
              <NavLink
                key={l.to}
                to={l.to}
                className={({ isActive }) =>
                  `rounded-md px-3 py-1.5 text-sm font-medium ${
                    isActive ? 'bg-amber-500/15 text-amber-300' : 'text-white/60 hover:text-white'
                  }`
                }
              >
                {l.label}
              </NavLink>
            ))}
          </nav>
          <span className="ml-auto text-xs text-white/30">Data via Scryfall · stored offline on this device</span>
        </div>
      </header>
      <Outlet />
      <AssistantWidget />
    </div>
  )
}
