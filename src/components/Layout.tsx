import { NavLink, Outlet, useLocation } from 'react-router-dom'
import {
  LayoutDashboard,
  Upload,
  Shield,
  Copy,
  CheckSquare,
  GitBranch,
  ClipboardList,
  BarChart3,
  ChevronLeft,
  ChevronRight,
  Bell,
  User,
} from 'lucide-react'
import { useStore } from '@/store'

const NAV_ITEMS = [
  { to: '/', icon: LayoutDashboard, label: '工作台' },
  { to: '/import', icon: Upload, label: '线索导入' },
  { to: '/rules', icon: Shield, label: '判重规则' },
  { to: '/duplicates', icon: Copy, label: '疑似重复池' },
  { to: '/confirm', icon: CheckSquare, label: '人工确认' },
  { to: '/attribution', icon: GitBranch, label: '渠道归因' },
  { to: '/records', icon: ClipboardList, label: '分配记录' },
  { to: '/reports', icon: BarChart3, label: '每日报表' },
]

const PAGE_NAMES: Record<string, string> = {
  '/': '工作台',
  '/import': '线索导入',
  '/rules': '判重规则',
  '/duplicates': '疑似重复池',
  '/confirm': '人工确认',
  '/attribution': '渠道归因',
  '/records': '分配记录',
  '/reports': '每日报表',
}

export default function Layout() {
  const { sidebarCollapsed, toggleSidebar } = useStore()
  const location = useLocation()
  const currentPageName = PAGE_NAMES[location.pathname] || '页面'

  return (
    <div className="flex h-screen overflow-hidden bg-[#F0F4F8]">
      <aside
        className={`${
          sidebarCollapsed ? 'w-16' : 'w-56'
        } flex flex-col bg-[#1B2A4A] text-white transition-all duration-300 flex-shrink-0`}
      >
        <div className="flex h-14 items-center justify-between px-4 border-b border-white/10">
          {!sidebarCollapsed && (
            <span className="text-base font-semibold tracking-wide truncate">
              线索判重工作台
            </span>
          )}
          <button
            onClick={toggleSidebar}
            className="flex items-center justify-center w-7 h-7 rounded-md hover:bg-white/10 transition-colors flex-shrink-0"
          >
            {sidebarCollapsed ? (
              <ChevronRight size={16} />
            ) : (
              <ChevronLeft size={16} />
            )}
          </button>
        </div>

        <nav className="flex-1 py-3 overflow-y-auto">
          {NAV_ITEMS.map(({ to, icon: Icon, label }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={({ isActive }) =>
                `flex items-center gap-3 mx-2 my-0.5 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors duration-150 ${
                  isActive
                    ? 'bg-coral-500/15 text-coral-400 border-l-[3px] border-coral-500 -ml-[3px] pl-[18px]'
                    : 'text-gray-300 hover:bg-white/8 hover:text-white'
                }`
              }
            >
              <Icon size={18} className="flex-shrink-0" />
              {!sidebarCollapsed && <span className="truncate">{label}</span>}
            </NavLink>
          ))}
        </nav>
      </aside>

      <div className="flex flex-1 flex-col overflow-hidden">
        <header className="flex h-14 items-center justify-between border-b border-gray-200 bg-white px-6 flex-shrink-0">
          <div className="flex items-center gap-2 text-sm text-gray-500">
            <span>首页</span>
            <span>/</span>
            <span className="text-gray-800 font-medium">{currentPageName}</span>
          </div>
          <div className="flex items-center gap-4">
            <button className="relative flex items-center justify-center w-8 h-8 rounded-full hover:bg-gray-100 transition-colors">
              <Bell size={18} className="text-gray-500" />
              <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-coral-500" />
            </button>
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-brand-100 flex items-center justify-center">
                <User size={16} className="text-brand-500" />
              </div>
            </div>
          </div>
        </header>

        <main className="flex-1 overflow-auto p-6">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
