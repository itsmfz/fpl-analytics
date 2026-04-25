import { NavLink } from 'react-router-dom'
import { LayoutDashboard, Users, Shield, Brain, TrendingUp, Calendar } from 'lucide-react'

function currentSeason(): string {
  const now = new Date()
  const start = now.getMonth() >= 7 ? now.getFullYear() : now.getFullYear() - 1
  return `${start}/${String(start + 1).slice(2)}`
}

const NAV = [
  { to: '/',         label: 'Dashboard',     icon: LayoutDashboard, end: true },
  { to: '/players',  label: 'Players',        icon: Users },
  { to: '/fixtures', label: 'Fixtures',       icon: Calendar },
  { to: '/squad',    label: 'Squad Builder',  icon: Shield },
  { to: '/analysis', label: 'Analysis',       icon: Brain },
]

export function Layout({ children }: { children: React.ReactNode }) {
  return (
    <div className="w-full flex min-h-screen bg-base text-[#f5f5f5]">
      {/* Desktop/Tablet Sidebar — hidden on mobile */}
      <aside className="hidden md:flex bg-card border-r border-[#1a1a1a] flex-col sticky top-0 h-screen flex-shrink-0 lg:w-[228px] md:w-14 transition-all">
        {/* Logo — full on desktop, icon-only on tablet */}
        <div className="px-3 lg:px-5 py-6 border-b border-[#1a1a1a] flex items-center justify-center lg:justify-start">
          <div className="w-8 h-8 bg-[#14b8a6]/20 rounded-lg flex items-center justify-center flex-shrink-0">
            <TrendingUp size={16} className="text-[#14b8a6]" />
          </div>
          <div className="hidden lg:block ml-2.5">
            <span className="text-[#f5f5f5] font-bold text-sm tracking-tight">FPL Analytics</span>
            <p className="text-[#525252] text-[10px]">{currentSeason()} Season</p>
          </div>
        </div>

        <nav className="flex flex-col gap-0.5 px-1.5 lg:px-3 py-4 flex-1">
          <p className="hidden lg:block text-[#525252] text-[10px] font-semibold uppercase tracking-widest px-3 mb-2">
            Navigation
          </p>
          {NAV.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              title={label}
              className={({ isActive }) =>
                `flex items-center gap-3 px-2 lg:px-3 py-2.5 rounded-lg text-sm font-medium transition-all justify-center lg:justify-start ${
                  isActive
                    ? 'bg-[#14b8a6]/10 text-[#14b8a6] border border-[#14b8a6]/20'
                    : 'text-[#a3a3a3] hover:text-[#f5f5f5] hover:bg-elevated border border-transparent'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <Icon size={16} className={`flex-shrink-0 ${isActive ? 'text-[#14b8a6]' : 'text-[#525252]'}`} />
                  <span className="hidden lg:block">{label}</span>
                </>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="hidden lg:block px-5 py-4 border-t border-[#1a1a1a]">
          <p className="text-[#525252] text-[10px]">XGBoost · PuLP · AI</p>
        </div>
      </aside>

      {/* Main content — flex-1 fills remaining width, overflow-y scrolls */}
      <main className="flex-1 overflow-y-auto flex flex-col pb-16 md:pb-0 min-w-0">
        {children}
        <footer className="hidden md:flex px-8 py-4 border-t border-[#1a1a1a] text-center text-[10px] text-[#525252] items-center justify-center gap-2 flex-shrink-0 mt-auto">
          <span>Built with XGBoost &amp; PuLP</span>
          <span className="text-[#333]">•</span>
          <span>FPL Analytics {currentSeason()}</span>
        </footer>
      </main>

      {/* Mobile bottom tab bar */}
      <nav className="fixed bottom-0 left-0 right-0 z-50 md:hidden bg-card border-t border-[#1a1a1a] flex items-stretch">
        {NAV.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              `flex-1 flex flex-col items-center justify-center gap-1 py-2 text-[10px] font-medium transition-all ${
                isActive ? 'text-[#14b8a6]' : 'text-[#525252]'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <Icon size={18} className={isActive ? 'text-[#14b8a6]' : 'text-[#525252]'} />
                <span>{label === 'Squad Builder' ? 'Squad' : label}</span>
              </>
            )}
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
