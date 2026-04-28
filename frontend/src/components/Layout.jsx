import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

const BADGE_COLORS = {
  Newcomer: 'text-ink-muted',
  Bronze  : 'text-amber-700',
  Silver  : 'text-slate-300',
  Gold    : 'text-yellow-400',
  Platinum: 'text-cyan-300',
  Legend  : 'text-violet-400',
};

const NAV = [
  {
    to: '/dashboard', label: 'Dashboard',
    icon: <svg width="15" height="15" viewBox="0 0 15 15" fill="none"><rect x="1" y="1" width="5.5" height="5.5" rx="1" stroke="currentColor" strokeWidth="1.4"/><rect x="8.5" y="1" width="5.5" height="5.5" rx="1" stroke="currentColor" strokeWidth="1.4"/><rect x="1" y="8.5" width="5.5" height="5.5" rx="1" stroke="currentColor" strokeWidth="1.4"/><rect x="8.5" y="8.5" width="5.5" height="5.5" rx="1" stroke="currentColor" strokeWidth="1.4"/></svg>,
  },
  {
    to: '/questions', label: 'Questions',
    icon: <svg width="15" height="15" viewBox="0 0 15 15" fill="none"><path d="M2 4h11M2 7.5h7M2 11h9" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/></svg>,
  },
  {
    to: '/favourites', label: 'Favourites',
    icon: <svg width="15" height="15" viewBox="0 0 15 15" fill="none"><path d="M7.5 1.5l1.545 3.13 3.455.502-2.5 2.437.59 3.44L7.5 9.385l-3.09 1.624.59-3.44L2.5 5.132l3.455-.502L7.5 1.5z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round"/></svg>,
  },
  {
    to: '/weekly-test', label: 'Weekly Test',
    icon: <svg width="15" height="15" viewBox="0 0 15 15" fill="none"><path d="M7.5 1v2M7.5 12v2M1 7.5h2M12 7.5h2M3.1 3.1l1.4 1.4M10.5 10.5l1.4 1.4M10.5 4.5l1.4-1.4M3.1 11.9l1.4-1.4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/><circle cx="7.5" cy="7.5" r="2.5" stroke="currentColor" strokeWidth="1.4"/></svg>,
  },
  {
    to: '/test-history', label: 'Test Records',
    icon: <svg width="15" height="15" viewBox="0 0 15 15" fill="none"><path d="M2 2h11v11H2z" stroke="currentColor" strokeWidth="1.4" rx="1"/><path d="M5 7.5h5M5 5h3M5 10h4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/></svg>,
  },
];

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const handleLogout = () => { logout(); toast.success('Signed out'); navigate('/login'); };
  const initials = user?.name?.split(' ').map(n => n[0]).join('').slice(0,2).toUpperCase() || 'U';

  return (
    <div className="min-h-screen bg-bg-base flex">
      <aside className="w-[220px] shrink-0 flex flex-col bg-bg-raised border-r border-bg-border relative">
        <div className="absolute top-0 inset-x-0 h-[1px] bg-gradient-to-r from-transparent via-violet-500/50 to-transparent" />

        {/* Brand */}
        <div className="px-5 py-5 border-b border-bg-border">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-violet-500/15 border border-violet-500/30 flex items-center justify-center shadow-glow-violet">
              <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                <path d="M3 5.5l4.5 4.5L3 14.5" stroke="#a78bfa" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                <path d="M10 14h5" stroke="#22d3ee" strokeWidth="2" strokeLinecap="round"/>
              </svg>
            </div>
            <div>
              <div className="font-display font-bold text-[15px] text-ink-base">DSA Tracker</div>
              <div className="text-[10px] font-mono text-ink-muted mt-0.5">solve · log · repeat</div>
            </div>
          </div>
        </div>

        {/* Nav */}
        <nav className="flex-1 p-3 space-y-0.5 pt-4">
          {NAV.map(({ to, label, icon }) => (
            <NavLink key={to} to={to}
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              <span className="w-5 flex items-center justify-center shrink-0">{icon}</span>
              {label}
            </NavLink>
          ))}
        </nav>

        {/* User */}
        <div className="p-3 border-t border-bg-border space-y-2">
          <div className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl bg-bg-card border border-bg-border">
            <div className="w-8 h-8 rounded-lg bg-violet-500/15 border border-violet-500/25 flex items-center justify-center text-violet-400 font-display font-bold text-xs shrink-0">
              {initials}
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-[13px] font-display font-semibold text-ink-base truncate">{user?.name}</div>
              <div className="text-[10px] font-mono text-ink-muted truncate">{user?.email}</div>
            </div>
          </div>
          <button onClick={handleLogout}
            className="w-full text-left px-3 py-1.5 text-[11px] font-mono text-ink-muted hover:text-danger transition-colors">
            ↩ sign out
          </button>
        </div>
      </aside>

      <main className="flex-1 overflow-auto min-h-screen bg-grid">
        <Outlet />
      </main>
    </div>
  );
}
