import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../utils/api';

const cap    = s => s?.charAt(0).toUpperCase() + s?.slice(1);
const DBADGE = { easy:'badge-easy', medium:'badge-medium', hard:'badge-hard' };
const fmtTime = s => `${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`;
const fmtDate  = d => new Date(d).toLocaleDateString('en-US', { weekday:'short', month:'short', day:'numeric', year:'numeric' });

const BADGE_META = {
  Newcomer: { emoji:'🌱', color:'text-ink-muted',   bg:'bg-bg-raised',       border:'border-bg-line'       },
  Bronze  : { emoji:'🥉', color:'text-amber-700',   bg:'bg-amber-900/20',    border:'border-amber-800/40'  },
  Silver  : { emoji:'🥈', color:'text-slate-300',   bg:'bg-slate-700/20',    border:'border-slate-500/40'  },
  Gold    : { emoji:'🥇', color:'text-yellow-400',  bg:'bg-yellow-900/20',   border:'border-yellow-600/40' },
  Platinum: { emoji:'💎', color:'text-cyan-300',    bg:'bg-cyan-900/20',     border:'border-cyan-500/40'   },
  Legend  : { emoji:'👑', color:'text-violet-400',  bg:'bg-violet-900/20',   border:'border-violet-500/40' },
};

function getMotivation(score, total) {
  const pct = total ? score / total : 0;
  if (pct >= 0.8) return { emoji:'🔥', label:'Excellent',      color:'text-success', bar:'bg-success'  };
  if (pct >= 0.4) return { emoji:'👍', label:'Good',           color:'text-warning', bar:'bg-warning'  };
  return               { emoji:'💪', label:'Keep practicing', color:'text-danger',  bar:'bg-danger'   };
}

/* ── Single Test Record Card ── */
function TestCard({ test, expanded, onToggle }) {
  const pct = test.percentage ?? Math.round((test.score / test.totalQ) * 100);
  const mot = getMotivation(test.score, test.totalQ);
  const bm  = BADGE_META[test.badge || 'Newcomer'] || BADGE_META.Newcomer;

  return (
    <div className={`card overflow-hidden transition-all border ${expanded ? 'border-violet-500/30' : 'hover:border-bg-line'}`}>
      {/* Header row - always visible */}
      <button
        onClick={onToggle}
        className="w-full flex items-center justify-between px-5 py-4 text-left hover:bg-bg-raised transition-colors"
      >
        <div className="flex items-center gap-4">
          {/* Test number */}
          <div className="w-10 h-10 rounded-xl bg-bg-raised border border-bg-line flex items-center justify-center font-mono font-bold text-sm text-ink-base shrink-0">
            #{test.testNumber}
          </div>

          <div>
            <div className="font-display font-semibold text-ink-base text-[14px]">
              Test {test.testNumber}
            </div>
            <div className="text-[11px] font-mono text-ink-muted mt-0.5">
              {test.completedAt ? fmtDate(test.completedAt) : '—'}
              {test.totalTime > 0 && ` · ${fmtTime(test.totalTime)}`}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-5">
          {/* Score */}
          <div className="text-right hidden sm:block">
            <div className="font-mono text-xs text-ink-muted">Score</div>
            <div className="font-mono font-bold text-sm text-ink-base">{test.score}/{test.totalQ}</div>
          </div>

          {/* Percentage */}
          <div className="flex items-center gap-2">
            <div className="w-20 h-1.5 bg-bg-raised rounded-full overflow-hidden hidden md:block">
              <div className={`h-full rounded-full ${mot.bar}`} style={{ width:`${pct}%` }} />
            </div>
            <div className={`font-mono font-bold text-lg min-w-[48px] text-right ${mot.color}`}>{pct}%</div>
          </div>

          {/* Motivation emoji */}
          <span className="text-xl">{mot.emoji}</span>

          {/* Badge earned */}
          <div className="flex items-center gap-1.5 hidden lg:flex">
            <span className="text-base">{bm.emoji}</span>
            <span className={`font-mono text-xs font-semibold ${bm.color}`}>{test.badge || 'Newcomer'}</span>
          </div>

          {/* Expand chevron */}
          <span className={`text-ink-muted text-sm transition-transform ${expanded ? 'rotate-180' : ''}`}>▼</span>
        </div>
      </button>

      {/* Expanded: per-question breakdown */}
      {expanded && (
        <div className="border-t border-bg-border px-5 pb-5 pt-4 animate-fade-in">
          <div className="text-[11px] font-display font-bold text-ink-muted uppercase tracking-wider mb-3">
            Question breakdown
          </div>
          <div className="space-y-2">
            {test.questions.map((q, i) => (
              <div key={i} className={`flex items-center justify-between px-4 py-2.5 rounded-xl border text-sm
                ${q.correct ? 'bg-success/5 border-success/20' : 'bg-danger/5 border-danger/20'}`}>
                <div className="flex items-center gap-2 min-w-0 flex-1">
                  <span className={`font-mono text-xs font-bold shrink-0 ${q.correct ? 'text-success' : 'text-danger'}`}>
                    {q.correct ? '✓' : '✗'}
                  </span>
                  <span className="font-display text-[13px] text-ink-base truncate">{q.name}</span>
                  <span className={`${DBADGE[q.difficulty]} shrink-0`}>{cap(q.difficulty)}</span>
                  {q.platform && (
                    <span className="text-[10px] font-mono text-ink-muted hidden sm:block">{q.platform}</span>
                  )}
                </div>
                <span className="font-mono text-xs text-ink-muted shrink-0 ml-3">
                  {q.timeTaken > 0 ? fmtTime(q.timeTaken) : '—'}
                </span>
              </div>
            ))}
          </div>

          {/* Summary bar */}
          <div className="mt-4 flex items-center gap-4 pt-4 border-t border-bg-border text-xs font-mono">
            <span className="text-success">✓ {test.score} correct</span>
            <span className="text-danger">✗ {test.totalQ - test.score} missed</span>
            {test.totalTime > 0 && <span className="text-ink-muted">⏱ {fmtTime(test.totalTime)} total</span>}
            <span className={`ml-auto font-semibold ${mot.color}`}>{mot.emoji} {mot.label}</span>
          </div>
        </div>
      )}
    </div>
  );
}

/* ── Main Page ── */
export default function TestHistory() {
  const [tests,   setTests]   = useState([]);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState(null);

  useEffect(() => {
    api.get('/weekly-test/history')
      .then(r => setTests(r.data.tests))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  // Summary stats
  const totalTests = tests.length;
  const avgScore   = totalTests ? Math.round(tests.reduce((s, t) => s + (t.percentage ?? 0), 0) / totalTests) : 0;
  const best       = totalTests ? Math.max(...tests.map(t => t.percentage ?? 0)) : 0;
  const latest     = tests[tests.length - 1];
  const latestBadge = latest?.badge || 'Newcomer';
  const bm          = BADGE_META[latestBadge] || BADGE_META.Newcomer;

  const mot = getMotivation(avgScore, 100);

  if (loading) return (
    <div className="flex items-center justify-center min-h-screen">
      <div className="w-8 h-8 border-2 border-violet-500/30 border-t-violet-500 rounded-full animate-spin" />
    </div>
  );

  return (
    <div className="p-4 sm:p-8 space-y-5 sm:space-y-8 animate-fade-up">

      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="font-display font-bold text-2xl sm:text-3xl text-ink-base">Test Records</h1>
          <p className="text-ink-muted text-sm mt-0.5 font-mono">
            All your weekly test history
          </p>
        </div>
        <Link to="/weekly-test" className="btn-primary">⚡ Take this week's test</Link>
      </div>

      {/* No tests yet */}
      {!totalTests && (
        <div className="card p-16 text-center">
          <div className="text-6xl mb-4">📋</div>
          <h2 className="font-display font-bold text-xl text-ink-base mb-2">No tests yet</h2>
          <p className="text-ink-muted text-sm font-mono mb-6">Tests unlock every Sunday. Come back then!</p>
          <Link to="/weekly-test" className="btn-primary inline-flex">Go to Weekly Test</Link>
        </div>
      )}

      {totalTests > 0 && (
        <>
          {/* Summary cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {/* Badge card */}
            <div className={`card p-5 col-span-2 md:col-span-1 flex items-center gap-3 border ${bm.border}`}>
              <div className={`w-12 h-12 rounded-xl ${bm.bg} border ${bm.border} flex items-center justify-center text-2xl shrink-0`}>
                {bm.emoji}
              </div>
              <div>
                <div className="label mb-1">Current badge</div>
                <div className={`font-display font-bold text-xl ${bm.color}`}>{latestBadge}</div>
              </div>
            </div>

            <div className="card p-5">
              <div className="label mb-2">Tests taken</div>
              <div className="font-mono font-bold text-3xl gradient-text">{totalTests}</div>
            </div>

            <div className="card p-5">
              <div className="label mb-2">Avg score</div>
              <div className={`font-mono font-bold text-3xl ${mot.color}`}>{avgScore}%</div>
            </div>

            <div className="card p-5">
              <div className="label mb-2">Best score</div>
              <div className="font-mono font-bold text-3xl text-success">{best}%</div>
            </div>
          </div>

          {/* Score trend bar chart */}
          <div className="card p-6">
            <h2 className="font-display font-semibold text-ink-base mb-5">Score trend</h2>
            <div className="flex items-end gap-3 h-28">
              {tests.map((t, i) => {
                const pct = t.percentage ?? 0;
                const m   = getMotivation(t.score, t.totalQ);
                return (
                  <div key={t._id} className="flex-1 flex flex-col items-center gap-1.5 group">
                    <div className="text-[10px] font-mono text-ink-muted opacity-0 group-hover:opacity-100 transition-opacity">
                      {pct}%
                    </div>
                    <div
                      className={`w-full rounded-t-lg ${m.bar} transition-all duration-500`}
                      style={{ height:`${Math.max(4, pct)}%`, minHeight:4 }}
                    />
                    <div className="text-[10px] font-mono text-ink-muted">#{t.testNumber}</div>
                  </div>
                );
              })}
            </div>
            <div className="flex justify-between text-[10px] font-mono text-ink-muted mt-2">
              <span>Test #1</span>
              <span>Test #{tests[tests.length-1]?.testNumber}</span>
            </div>
          </div>

          {/* Test list */}
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display font-semibold text-ink-base">
                All tests
                <span className="ml-2 text-[11px] font-mono text-ink-muted font-normal">
                  (click to expand)
                </span>
              </h2>
              {expanded !== null && (
                <button onClick={() => setExpanded(null)} className="text-xs font-mono text-ink-muted hover:text-ink-base transition-colors">
                  Collapse all
                </button>
              )}
            </div>

            <div className="space-y-3">
              {[...tests].reverse().map((t) => (
                <TestCard
                  key={t._id}
                  test={t}
                  expanded={expanded === t._id}
                  onToggle={() => setExpanded(expanded === t._id ? null : t._id)}
                />
              ))}
            </div>
          </div>

          {/* Badge ladder */}
          <div className="card p-6">
            <h2 className="font-display font-semibold text-ink-base mb-4">Badge ladder</h2>
            <div className="space-y-3">
              {[
                { badge:'Newcomer', req:'Start taking tests',                emoji:'🌱' },
                { badge:'Bronze',   req:'Avg ≥ 40% · 1+ tests',             emoji:'🥉' },
                { badge:'Silver',   req:'Avg ≥ 60% · 3+ tests',             emoji:'🥈' },
                { badge:'Gold',     req:'Avg ≥ 70% · 4+ tests',             emoji:'🥇' },
                { badge:'Platinum', req:'Avg ≥ 80% · 6+ tests',             emoji:'💎' },
                { badge:'Legend',   req:'Avg ≥ 90% · 8+ tests',             emoji:'👑' },
              ].map(({ badge, req, emoji }) => {
                const bMeta   = BADGE_META[badge];
                const current = latestBadge === badge;
                return (
                  <div key={badge}
                    className={`flex items-center gap-4 px-4 py-3 rounded-xl border transition-all
                      ${current ? `${bMeta.bg} ${bMeta.border}` : 'border-bg-border bg-bg-raised'}`}>
                    <span className="text-2xl">{emoji}</span>
                    <div className="flex-1">
                      <div className={`font-display font-semibold text-sm ${current ? bMeta.color : 'text-ink-dim'}`}>
                        {badge}
                        {current && <span className="ml-2 text-[10px] font-mono bg-bg-card px-2 py-0.5 rounded-full border border-current/30">← YOU</span>}
                      </div>
                      <div className="text-[11px] font-mono text-ink-muted mt-0.5">{req}</div>
                    </div>
                    {current && <span className="text-success text-lg">✓</span>}
                  </div>
                );
              })}
            </div>
            <div className="mt-4 px-4 py-3 bg-danger/5 border border-danger/20 rounded-xl">
              <div className="text-[11px] font-mono text-danger font-semibold mb-1">⚠️ Skip penalty</div>
              <div className="text-[11px] font-mono text-ink-muted">
                If you skip 2 or more Sunday tests in a calendar month, your badge is demoted one level.
                Take every Sunday's test to keep and grow your badge.
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
