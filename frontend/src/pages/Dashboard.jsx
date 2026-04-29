import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';

const fmtTime = s => `${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`;

const BADGE_META = {
  Newcomer: { color:'text-ink-muted',   bg:'bg-bg-raised',    border:'border-bg-line',         emoji:'🌱' },
  Bronze  : { color:'text-amber-700',   bg:'bg-amber-900/20',    border:'border-amber-800/40',    emoji:'🥉' },
  Silver  : { color:'text-slate-300',   bg:'bg-slate-700/20',    border:'border-slate-500/40',    emoji:'🥈' },
  Gold    : { color:'text-yellow-400',  bg:'bg-yellow-900/20',   border:'border-yellow-600/40',   emoji:'🥇' },
  Platinum: { color:'text-cyan-300',    bg:'bg-cyan-900/20',     border:'border-cyan-500/40',     emoji:'💎' },
  Legend  : { color:'text-violet-400',  bg:'bg-violet-900/20',   border:'border-violet-500/40',   emoji:'👑' },
};

const ChartTip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-bg-card border border-bg-line rounded-xl px-4 py-3 text-xs font-mono">
      <p className="text-ink-dim font-semibold mb-1">{label}</p>
      {payload.map(p => <p key={p.name} style={{ color:p.color }}>{p.name}: {p.value}</p>)}
    </div>
  );
};

const StatCard = ({ label, value, sub, accent }) => (
  <div className={`card p-5 relative overflow-hidden hover:border-bg-line transition-colors ${accent ? 'border-violet-500/30' : ''}`}>
    {accent && <div className="absolute inset-x-0 top-0 h-[1px] bg-gradient-to-r from-violet-500 to-cyan-500" />}
    <div className="label mb-2">{label}</div>
    <div className={`font-mono font-bold text-3xl tracking-tight ${accent ? 'gradient-text' : 'text-ink-base'}`}>{value}</div>
    {sub && <div className="text-[11px] font-mono text-ink-muted mt-1">{sub}</div>}
  </div>
);

export default function Dashboard() {
  const { user } = useAuth();
  const [stats,   setStats]   = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/stats').then(r => setStats(r.data)).catch(console.error).finally(() => setLoading(false));
  }, []);

  if (loading) return (
    <div className="flex items-center justify-center min-h-screen">
      <div className="w-8 h-8 border-2 border-violet-500/30 border-t-violet-500 rounded-full animate-spin" />
    </div>
  );

  const pct      = stats?.total ? Math.round((stats.done / stats.total) * 100) : 0;
  const ts       = stats?.testSummary || {};
  const badge    = ts.badge || 'Newcomer';
  const bm       = BADGE_META[badge] || BADGE_META.Newcomer;
  const diffData = [
    { name:'Easy',   done: stats?.diffStats?.easy?.done   || 0, total: stats?.diffStats?.easy?.total   || 0 },
    { name:'Medium', done: stats?.diffStats?.medium?.done || 0, total: stats?.diffStats?.medium?.total || 0 },
    { name:'Hard',   done: stats?.diffStats?.hard?.done   || 0, total: stats?.diffStats?.hard?.total   || 0 },
  ];
  const COLORS = { Easy:'#34d399', Medium:'#fbbf24', Hard:'#f87171' };

  return (
    <div className="p-4 sm:p-8 space-y-5 sm:space-y-8 animate-fade-up">

      {/* Header */}
      <div className="flex items-start justify-between flex-wrap gap-4">
        <div>
          <p className="text-ink-muted text-sm font-mono mb-1">
            {new Date().toLocaleDateString('en-US', { weekday:'long', month:'long', day:'numeric' })}
          </p>
          <h1 className="font-display font-bold text-3xl text-ink-base">
            Hey, {user?.name?.split(' ')[0]} 👋
          </h1>
          <p className="text-ink-muted mt-1 text-sm">Here's your DSA progress.</p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <Link to="/weekly-test" className="btn-cyan">⚡ Weekly Test</Link>
          <Link to="/questions"   className="btn-primary">+ Add question</Link>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-3 sm:gap-4">
        <StatCard label="Total solved"  value={stats?.done        ?? 0} accent sub={`of ${stats?.total ?? 0} total`} />
        <StatCard label="Today"         value={stats?.todayCount  ?? 0} sub="logged today" />
        <StatCard label="Streak"        value={`${stats?.streak   ?? 0}🔥`} sub="consecutive days" />
        <StatCard label="Favourites"    value={stats?.favouriteCount ?? 0} sub="starred" />
        <StatCard label="Pending"       value={stats?.pending     ?? 0} sub="to solve" />
        <StatCard label="Tests done"    value={ts.totalTests      ?? 0} sub={`avg ${ts.avgScore ?? 0}%`} />
      </div>

      {/* ── Badge + Test summary card ── */}
      <div className={`card p-6 flex items-center justify-between flex-wrap gap-5 border ${bm.border}`}>
        {/* Badge */}
        <div className="flex items-center gap-4">
          <div className={`w-16 h-16 rounded-2xl ${bm.bg} border ${bm.border} flex items-center justify-center text-3xl`}>
            {bm.emoji}
          </div>
          <div>
            <div className="text-[11px] font-mono text-ink-muted uppercase tracking-wider mb-1">Your badge</div>
            <div className={`font-display font-bold text-2xl ${bm.color}`}>{badge}</div>
            {ts.badgeDemoted && (
              <div className="text-[11px] font-mono text-danger mt-1">
                ⚠️ Demoted — you skipped {ts.skippedThisMonth} tests this month
              </div>
            )}
            {!ts.badgeDemoted && ts.skippedThisMonth >= 1 && (
              <div className="text-[11px] font-mono text-warning mt-1">
                ⚠️ {ts.skippedThisMonth} skip{ts.skippedThisMonth > 1 ? 's' : ''} this month — {2 - ts.skippedThisMonth} more and badge drops
              </div>
            )}
          </div>
        </div>

        {/* Test stats */}
        <div className="flex items-center gap-8 flex-wrap">
          <div className="text-center">
            <div className="font-mono font-bold text-3xl text-ink-base">{ts.totalTests ?? 0}</div>
            <div className="text-[11px] font-mono text-ink-muted mt-1">tests taken</div>
          </div>
          <div className="text-center">
            <div className={`font-mono font-bold text-3xl ${
              (ts.avgScore ?? 0) >= 80 ? 'text-success' :
              (ts.avgScore ?? 0) >= 40 ? 'text-warning' : 'text-danger'}`}>
              {ts.avgScore ?? 0}%
            </div>
            <div className="text-[11px] font-mono text-ink-muted mt-1">avg score</div>
          </div>
          {/* Mini avg bar */}
          <div className="w-28 hidden md:block">
            <div className="flex justify-between text-[10px] font-mono text-ink-muted mb-1.5">
              <span>Avg score</span><span>{ts.avgScore ?? 0}%</span>
            </div>
            <div className="h-2 bg-bg-raised rounded-full overflow-hidden">
              <div className={`h-full rounded-full transition-all duration-700 ${
                (ts.avgScore ?? 0) >= 80 ? 'bg-success' :
                (ts.avgScore ?? 0) >= 40 ? 'bg-warning' : 'bg-danger'}`}
                style={{ width:`${ts.avgScore ?? 0}%` }} />
            </div>
          </div>
          <div className="flex gap-2">
            <Link to="/weekly-test"  className="btn-secondary text-xs px-3 py-2">Take test →</Link>
            <Link to="/test-history" className="btn-secondary text-xs px-3 py-2">All records →</Link>
          </div>
        </div>
      </div>

      {/* ── Demote warning if skipped 2+ ── */}
      {ts.skippedThisMonth >= 2 && (
        <div className="card p-4 border-danger/30 flex items-center gap-4">
          <div className="text-2xl">⚠️</div>
          <div className="flex-1">
            <div className="font-display font-semibold text-danger text-sm">Badge demoted this month</div>
            <div className="text-xs font-mono text-ink-muted mt-0.5">
              You skipped {ts.skippedThisMonth} tests this month. Take this Sunday's test to stop the streak.
            </div>
          </div>
          <Link to="/weekly-test" className="btn-danger shrink-0">Give test now</Link>
        </div>
      )}

      {/* ── Charts ── */}
      <div className="grid grid-cols-1 xl:grid-cols-5 gap-4 sm:gap-6">
        <div className="xl:col-span-3 card p-6">
          <h2 className="font-display font-semibold text-ink-base mb-5">By difficulty</h2>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={diffData} barGap={6} barCategoryGap="38%">
              <XAxis dataKey="name" tick={{ fill:'#4a5878', fontSize:12, fontFamily:'Space Grotesk', fontWeight:600 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill:'#4a5878', fontSize:11, fontFamily:'JetBrains Mono' }} axisLine={false} tickLine={false} />
              <Tooltip content={<ChartTip />} cursor={{ fill:'rgba(139,92,246,0.04)' }} />
              <Bar dataKey="total" name="Total"  radius={[6,6,0,0]} fill="#1e2736" />
              <Bar dataKey="done"  name="Solved" radius={[6,6,0,0]}>
                {diffData.map(d => <Cell key={d.name} fill={COLORS[d.name]} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="xl:col-span-2 space-y-4">
          {/* Circular progress */}
          <div className="card p-6">
            <h2 className="font-display font-semibold text-ink-base mb-4">Progress</h2>
            <div className="flex items-center gap-5">
              <div className="relative w-20 h-20 shrink-0">
                <svg viewBox="0 0 80 80" className="w-full h-full -rotate-90">
                  <circle cx="40" cy="40" r="30" fill="none" stroke="#1e2736" strokeWidth="8"/>
                  <circle cx="40" cy="40" r="30" fill="none" stroke="url(#pg)" strokeWidth="8"
                    strokeLinecap="round"
                    strokeDasharray={`${2 * Math.PI * 30}`}
                    strokeDashoffset={`${2 * Math.PI * 30 * (1 - pct / 100)}`}
                    style={{ transition:'stroke-dashoffset 1s ease' }}
                  />
                  <defs>
                    <linearGradient id="pg" x1="0%" y1="0%" x2="100%" y2="0%">
                      <stop offset="0%"   stopColor="#8b5cf6" />
                      <stop offset="100%" stopColor="#22d3ee" />
                    </linearGradient>
                  </defs>
                </svg>
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="font-mono font-bold text-lg gradient-text">{pct}%</span>
                </div>
              </div>
              <div className="space-y-1.5 flex-1 font-mono text-xs">
                {[
                  ['Solved',  stats?.done,                  'text-success'],
                  ['Pending', stats?.pending,               'text-ink-dim'],
                  ['Easy',    stats?.diffStats?.easy?.done,   'text-success'],
                  ['Medium',  stats?.diffStats?.medium?.done, 'text-warning'],
                  ['Hard',    stats?.diffStats?.hard?.done,   'text-danger'],
                ].map(([l, v, c]) => (
                  <div key={l} className="flex justify-between">
                    <span className="text-ink-muted">{l}</span>
                    <span className={c}>{v ?? 0}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Platforms */}
          <div className="card p-6">
            <h2 className="font-display font-semibold text-ink-base mb-4">Platforms</h2>
            {stats?.byPlatform?.length ? (
              <div className="space-y-3">
                {stats.byPlatform.slice(0,5).map(p => (
                  <div key={p._id}>
                    <div className="flex justify-between text-xs font-mono mb-1">
                      <span className="text-ink-dim">{p._id}</span>
                      <span className="text-ink-muted">{p.done}/{p.count}</span>
                    </div>
                    <div className="h-1 bg-bg-raised rounded-full overflow-hidden">
                      <div className="h-full rounded-full bg-gradient-to-r from-violet-500 to-cyan-500 transition-all duration-700"
                        style={{ width:`${p.count?(p.done/p.count)*100:0}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            ) : <p className="text-ink-muted text-sm font-mono text-center py-4">no data yet</p>}
          </div>
        </div>
      </div>
    </div>
  );
}
