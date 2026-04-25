import { NavLink } from 'react-router-dom'

const links = [
  { to: '/', label: 'Players' },
  { to: '/predictions', label: 'Predictions' },
  { to: '/squad-builder', label: 'Squad Builder' },
  { to: '/analysis', label: 'Analysis' },
]

export function Sidebar() {
  return (
    <aside className="w-56 min-h-screen bg-[#111111] border-r border-[#2a2a2a] flex flex-col px-4 py-6">
      <div className="mb-8">
        <span className="text-[#14b8a6] font-bold text-xl tracking-tight">FPL Analytics</span>
      </div>
      <nav className="flex flex-col gap-1">
        {links.map(({ to, label }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) =>
              `px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-[#14b8a6]/15 text-[#14b8a6]'
                  : 'text-[#9ca3af] hover:text-[#e5e7eb] hover:bg-[#1f1f1f]'
              }`
            }
          >
            {label}
          </NavLink>
        ))}
      </nav>
    </aside>
  )
}
