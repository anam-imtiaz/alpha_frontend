import { useState } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import {
  LayoutDashboard, Users, FileText, Truck, Tag, ClipboardList,
  ChevronLeft, ChevronRight, LogOut, Settings, ChevronDown,
} from 'lucide-react'
import logoImg from '../../assets/ai-logo-dashboard.png'
import { useAuth } from '../../context/AuthContext'
import { useLogout } from '../../hooks/useLogout'

interface SidebarProps {
  collapsed: boolean
  onToggle: () => void
}

const navItems = [
  { to: '/', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/users', icon: Users, label: 'Users' },
  { to: '/claims', icon: ClipboardList, label: 'Claims' },
]

const settingsItems = [
  { to: '/policies', icon: FileText, label: 'Policies' },
  { to: '/carriers', icon: Truck, label: 'Carriers' },
  { to: '/claim-types', icon: Tag, label: 'Claim Types' },
]

export default function Sidebar({ collapsed, onToggle }: SidebarProps) {
  const { user } = useAuth()
  const handleLogout = useLogout()
  const location = useLocation()

  const isSettingsActive = settingsItems.some(item => location.pathname.startsWith(item.to))
  const [settingsOpen, setSettingsOpen] = useState(isSettingsActive)

  return (
    <aside
      className="flex flex-col h-screen text-white relative shrink-0 transition-all duration-300"
      style={{
        width: collapsed ? 64 : 240,
        background: 'linear-gradient(180deg, #14284b 0%, #0f1e38 100%)',
      }}
    >
      {/* Logo area */}
      <div className="flex items-center h-16 px-4 border-b border-white/8 overflow-hidden">
        {collapsed ? (
          <div className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center font-bold text-xs text-white shrink-0 border border-white/15">
            AO
          </div>
        ) : (
          <img
            src={logoImg}
            alt="Alpha Omega"
            className="h-7 w-auto object-contain"
            style={{ filter: 'brightness(0) invert(1)' }}
          />
        )}
      </div>

      {/* Nav section label */}
      {!collapsed && (
        <p className="px-5 pt-5 pb-2 text-[10px] font-semibold text-white/25 uppercase tracking-[0.12em]">
          Main Menu
        </p>
      )}

      {/* Nav items */}
      <nav className="flex-1 px-2 overflow-y-auto overflow-x-hidden">
        {navItems.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 mb-0.5 rounded-xl text-sm font-medium transition-all duration-150 ${
                isActive
                  ? 'bg-white text-[#14284b] shadow-sm shadow-black/10'
                  : 'text-white/55 hover:bg-white/8 hover:text-white'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <Icon size={17} className={`shrink-0 ${isActive ? 'text-[#14284b]' : ''}`} />
                {!collapsed && <span className="truncate">{label}</span>}
                {!collapsed && isActive && (
                  <span className="ml-auto w-1.5 h-1.5 rounded-full bg-[#14284b]/30" />
                )}
              </>
            )}
          </NavLink>
        ))}

        {/* Settings submenu */}
        <button
          onClick={() => !collapsed && setSettingsOpen(o => !o)}
          className={`w-full flex items-center gap-3 px-3 py-2.5 mb-0.5 rounded-xl text-sm font-medium transition-all duration-150 ${
            isSettingsActive
              ? 'bg-white/10 text-white'
              : 'text-white/55 hover:bg-white/8 hover:text-white'
          }`}
        >
          <Settings size={17} className="shrink-0" />
          {!collapsed && (
            <>
              <span className="truncate flex-1 text-left">Settings</span>
              <ChevronDown
                size={14}
                className={`shrink-0 transition-transform duration-200 ${settingsOpen ? 'rotate-180' : ''}`}
              />
            </>
          )}
        </button>

        {!collapsed && settingsOpen && (
          <div className="ml-3 pl-3 border-l border-white/10 mb-0.5">
            {settingsItems.map(({ to, icon: Icon, label }) => (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2 mb-0.5 rounded-xl text-sm font-medium transition-all duration-150 ${
                    isActive
                      ? 'bg-white text-[#14284b] shadow-sm shadow-black/10'
                      : 'text-white/55 hover:bg-white/8 hover:text-white'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon size={15} className={`shrink-0 ${isActive ? 'text-[#14284b]' : ''}`} />
                    <span className="truncate">{label}</span>
                    {isActive && <span className="ml-auto w-1.5 h-1.5 rounded-full bg-[#14284b]/30" />}
                  </>
                )}
              </NavLink>
            ))}
          </div>
        )}
      </nav>

      {/* Collapse toggle */}
      <button
        onClick={onToggle}
        className="absolute -right-3 top-[72px] w-6 h-6 bg-white rounded-full flex items-center justify-center text-[#14284b] shadow-md border border-gray-100 hover:shadow-lg transition-all z-10"
      >
        {collapsed ? <ChevronRight size={11} /> : <ChevronLeft size={11} />}
      </button>

      {/* Bottom section */}
      <div className="p-3 border-t border-white/8">
        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-white/35 hover:bg-red-500/10 hover:text-red-400 transition-all duration-150 mb-1"
        >
          <LogOut size={16} className="shrink-0" />
          {!collapsed && <span>Sign out</span>}
        </button>

        <div className="flex items-center gap-3 px-3 py-2 rounded-xl bg-white/5 border border-white/8">
          <div className="w-7 h-7 rounded-full bg-white/20 flex items-center justify-center text-xs font-bold text-white shrink-0 border border-white/20">
            {user?.name?.[0] ?? 'A'}
          </div>
          {!collapsed && (
            <div className="overflow-hidden">
              <p className="text-xs font-semibold text-white truncate">{user?.name}</p>
              <p className="text-[10px] text-white/35 truncate">{user?.role}</p>
            </div>
          )}
        </div>
      </div>
    </aside>
  )
}
