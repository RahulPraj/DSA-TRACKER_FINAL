import { useState } from 'react';
import { Outlet, NavLink, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

const NAV = [
  {
    to: '/dashboard', label: 'Dashboard',
    icon: <svg width="18" height="18" viewBox="0 0 18 18" fill="none"><rect x="1" y="1" width="7" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.5"/><rect x="10" y="1" width="7" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.5"/><rect x="1" y="10" width="7" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.5"/><rect x="10" y="10" width="7" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.5"/></svg>,
    mobileIcon: '⬛',
  },
  {
    to: '/questions', label: 'Questions',
    icon: <svg width="18" height="18" viewBox="0 0 18 18" fill="none"><path d="M2 5h14M2 9h9M2 13h11" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/></svg>,
    mobileIcon: '☰',
  },
  {
    to: '/favourites', label: 'Favourites',
    icon: <svg width="18" height="18" viewBox="0 0 18 18" fill="none"><path d="M9 2l1.8 3.6L15 6.3l-3 2.9.7 4.1L9 11.2l-3.7 2.1.7-4.1-3-2.9 4.2-.7L9 2z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round"/></svg>,
    mobileIcon: '★',
  },
  {
    to: '/weekly-test', label: 'Weekly Test',
    icon: <svg width="18" height="18" viewBox="0 0 18 18" fill="none"><circle cx="9" cy="9" r="3" stroke="currentColor" strokeWidth="1.5"/><path d="M9 1v2M9 15v2M1 9h2M15 9h2M3.5 3.5l1.4 1.4M13.1 13.1l1.4 1.4M14.5 3.5l-1.4 1.4M4.9 13.1l-1.4 1.4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/></svg>,
    mobileIcon: '⚡',
  },
  {
    to: '/test-history', label: 'Records',
    icon: <svg width="18" height="18" viewBox="0 0 18 18" fill="none"><rect x="2" y="2" width="14" height="14" rx="2" stroke="currentColor" strokeWidth="1.5"/><path d="M6 9h6M6 6h4M6 12h5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/></svg>,
    mobileIcon: '📋',
  },
];

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate  = useNavigate();
  const location  = useLocation();
  const [sideOpen, setSideOpen] = useState(false);

  const handleLogout = () => { logout(); toast.success('Signed out'); navigate('/login'); };
  const initials = user?.name?.split(' ').map(n => n[0]).join('').slice(0,2).toUpperCase() || 'U';

  return (
    <div className="min-h-screen bg-bg-base flex flex-col md:flex-row">

      {/* ── Mobile top bar ── */}
      <header className="md:hidden flex items-center justify-between px-4 py-3 bg-bg-raised border-b border-bg-border sticky top-0 z-40">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-violet-500/15 border border-violet-500/30 flex items-center justify-center">
            <svg width="16" height="16" viewBox="0 0 18 18" fill="none">
              <path d="M3 5.5l4.5 4.5L3 14.5" stroke="#a78bfa" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              <path d="M10 14h5" stroke="#22d3ee" strokeWidth="2" strokeLinecap="round"/>
            </svg>
          </div>
          <span className="font-display font-bold text-[15px] text-ink-base">DSA Tracker</span>
        </div>
        <button onClick={() => setSideOpen(o => !o)}
          className="w-9 h-9 rounded-xl border border-bg-line bg-bg-card flex items-center justify-center text-ink-muted hover:text-ink-base transition-all">
          {sideOpen ? '✕' : '☰'}
        </button>
      </header>

      {/* ── Mobile slide-out sidebar overlay ── */}
      {sideOpen && (
        <div className="md:hidden fixed inset-0 z-50 flex">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setSideOpen(false)} />
          <aside className="relative w-72 bg-bg-raised border-r border-bg-border flex flex-col h-full z-10">
            <div className="flex items-center justify-between px-5 py-4 border-b border-bg-border">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-violet-500/15 border border-violet-500/30 flex items-center justify-center">
                  <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                    <path d="M3 5.5l4.5 4.5L3 14.5" stroke="#a78bfa" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                    <path d="M10 14h5" stroke="#22d3ee" strokeWidth="2" strokeLinecap="round"/>
                  </svg>
                </div>
                <div>
                  <div className="font-display font-bold text-[15px] text-ink-base">DSA Tracker</div>
                  <div className="text-[10px] font-mono text-ink-muted">solve · log · repeat</div>
                </div>
              </div>
              <button onClick={() => setSideOpen(false)} className="text-ink-muted hover:text-ink-base w-8 h-8 flex items-center justify-center rounded-lg hover:bg-bg-hover">✕</button>
            </div>
            <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
              {NAV.map(({ to, label, icon }) => (
                <NavLink key={to} to={to} onClick={() => setSideOpen(false)}
                  className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                  <span className="w-5 flex items-center justify-center shrink-0">{icon}</span>
                  {label}
                </NavLink>
              ))}
            </nav>
            <div className="p-3 border-t border-bg-border space-y-2">
              <div className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl bg-bg-card border border-bg-border">
                <div className="w-8 h-8 rounded-lg bg-violet-500/15 border border-violet-500/25 flex items-center justify-center text-violet-400 font-display font-bold text-xs shrink-0">{initials}</div>
                <div className="flex-1 min-w-0">
                  <div className="text-[13px] font-display font-semibold text-ink-base truncate">{user?.name}</div>
                  <div className="text-[10px] font-mono text-ink-muted truncate">{user?.email}</div>
                </div>
              </div>
              <button onClick={handleLogout} className="w-full text-left px-3 py-2 text-[11px] font-mono text-ink-muted hover:text-danger transition-colors">↩ sign out</button>
            </div>
          </aside>
        </div>
      )}

      {/* ── Desktop sidebar ── */}
      <aside className="hidden md:flex w-[220px] shrink-0 flex-col bg-bg-raised border-r border-bg-border relative">
        <div className="absolute top-0 inset-x-0 h-[1px] bg-gradient-to-r from-transparent via-violet-500/50 to-transparent" />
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
        <nav className="flex-1 p-3 space-y-0.5 pt-4">
          {NAV.map(({ to, label, icon }) => (
            <NavLink key={to} to={to} className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              <span className="w-5 flex items-center justify-center shrink-0">{icon}</span>
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="p-3 border-t border-bg-border space-y-2">
          <div className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl bg-bg-card border border-bg-border">
            <div className="w-8 h-8 rounded-lg bg-violet-500/15 border border-violet-500/25 flex items-center justify-center text-violet-400 font-display font-bold text-xs shrink-0">{initials}</div>
            <div className="flex-1 min-w-0">
              <div className="text-[13px] font-display font-semibold text-ink-base truncate">{user?.name}</div>
              <div className="text-[10px] font-mono text-ink-muted truncate">{user?.email}</div>
            </div>
          </div>
          <button onClick={handleLogout} className="w-full text-left px-3 py-1.5 text-[11px] font-mono text-ink-muted hover:text-danger transition-colors">↩ sign out</button>
        </div>
      </aside>

      {/* ── Main content ── */}
      <main className="flex-1 overflow-auto min-h-0 md:min-h-screen bg-grid pb-20 md:pb-0">
        <Outlet />
      </main>

      {/* ── Mobile bottom nav ── */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-bg-raised border-t border-bg-border flex items-center justify-around px-2 py-2 safe-area-pb">
        {NAV.map(({ to, label, mobileIcon }) => {
          const isActive = location.pathname === to;
          return (
            <NavLink key={to} to={to}
              className="flex flex-col items-center gap-0.5 px-3 py-1.5 rounded-xl transition-all min-w-0">
              <span className={`text-lg transition-all ${isActive ? 'scale-110' : 'scale-100 opacity-50'}`}>
                {mobileIcon}
              </span>
              <span className={`text-[9px] font-mono font-semibold truncate transition-all
                ${isActive ? 'text-violet-400' : 'text-ink-muted'}`}>
                {label}
              </span>
            </NavLink>
          );
        })}
      </nav>
    </div>
  );
}
