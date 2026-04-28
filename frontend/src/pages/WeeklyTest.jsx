import { useEffect, useState, useRef, useCallback } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../utils/api';

const cap    = s => s?.charAt(0).toUpperCase() + s?.slice(1);
const DBADGE = { easy:'badge-easy', medium:'badge-medium', hard:'badge-hard' };
const fmtTime = s => `${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`;

const BADGE_META = {
  Newcomer: { emoji:'🌱', color:'text-ink-muted'  },
  Bronze  : { emoji:'🥉', color:'text-amber-700'  },
  Silver  : { emoji:'🥈', color:'text-slate-300'  },
  Gold    : { emoji:'🥇', color:'text-yellow-400' },
  Platinum: { emoji:'💎', color:'text-cyan-300'   },
  Legend  : { emoji:'👑', color:'text-violet-400' },
};

function getMotivation(score, total) {
  const pct = total ? score / total : 0;
  if (pct >= 0.8) return { emoji:'🔥', label:'Excellent',       color:'text-success', bar:'bg-success' };
  if (pct >= 0.4) return { emoji:'👍', label:'Good job',        color:'text-warning', bar:'bg-warning' };
  return               { emoji:'💪', label:'Keep practicing',  color:'text-danger',  bar:'bg-danger'  };
}

/* ─── Global Timer ──────────────────────────────────── */
function GlobalTimer({ running, onStop }) {
  const [elapsed, setElapsed] = useState(0);
  const ref = useRef(null);
  useEffect(() => {
    if (running) { ref.current = setInterval(() => setElapsed(s => s+1), 1000); }
    else { clearInterval(ref.current); if (elapsed > 0) onStop(elapsed); }
    return () => clearInterval(ref.current);
  }, [running]); // eslint-disable-line
  return (
    <div className="flex items-center gap-2 px-4 py-2 bg-bg-raised border border-bg-line rounded-xl">
      <span className={`w-2 h-2 rounded-full ${running ? 'bg-success animate-pulse' : 'bg-ink-muted'}`} />
      <span className="font-mono text-sm font-bold text-ink-base">{fmtTime(elapsed)}</span>
      <span className="text-xs text-ink-muted font-mono">{running ? 'elapsed' : 'stopped'}</span>
    </div>
  );
}

/* ─── Locked Screen ─────────────────────────────────── */
function LockedScreen({ nextSunday, completedThisWeek, testNumber }) {
  const [countdown, setCountdown] = useState('');
  useEffect(() => {
    const tick = () => {
      const now  = new Date();
      const next = new Date(nextSunday);
      const diff = next - now;
      if (diff <= 0) { setCountdown('Unlocking now...'); return; }
      const d = Math.floor(diff / 86400000);
      const h = Math.floor((diff % 86400000) / 3600000);
      const m = Math.floor((diff % 3600000) / 60000);
      const s = Math.floor((diff % 60000) / 1000);
      setCountdown(`${d}d ${h}h ${m}m ${s}s`);
    };
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, [nextSunday]);

  return (
    <div className="min-h-[70vh] flex items-center justify-center">
      <div className="text-center space-y-6 max-w-md">
        {/* Lock icon with animated ring */}
        <div className="relative inline-flex items-center justify-center">
          <div className="absolute w-32 h-32 rounded-full border-2 border-violet-500/20 animate-ping" style={{ animationDuration:'3s' }} />
          <div className="absolute w-24 h-24 rounded-full border border-violet-500/30 animate-pulse" />
          <div className="w-20 h-20 rounded-2xl bg-bg-card border border-bg-line flex items-center justify-center text-4xl z-10">
            🔒
          </div>
        </div>

        <div>
          <h2 className="font-display font-bold text-2xl text-ink-base mb-2">
            Next test locked
          </h2>
          <p className="text-ink-muted text-sm font-mono">
            {completedThisWeek
              ? `You completed Test #${testNumber} this week.`
              : 'Tests are only available on Sundays.'}
            <br />Opens every Sunday.
          </p>
        </div>

        {/* Countdown */}
        <div className="card p-6 inline-block">
          <div className="text-[11px] font-mono text-ink-muted uppercase tracking-wider mb-3">
            Next test opens in
          </div>
          <div className="font-mono font-bold text-3xl gradient-text tracking-tight">
            {countdown}
          </div>
          <div className="text-[11px] font-mono text-ink-muted mt-2">
            {new Date(nextSunday).toLocaleDateString('en-US', { weekday:'long', month:'long', day:'numeric' })}
          </div>
        </div>

        {/* Completed test result summary if done this week */}
        {completedThisWeek && (
          <div className="card p-5">
            <div className="text-[11px] font-mono text-ink-muted uppercase tracking-wider mb-3">This week's result</div>
            <div className="flex items-center justify-center gap-6">
              <div className="text-center">
                <div className={`font-mono font-bold text-3xl ${getMotivation(completedThisWeek.score, completedThisWeek.totalQ).color}`}>
                  {completedThisWeek.percentage ?? Math.round((completedThisWeek.score/completedThisWeek.totalQ)*100)}%
                </div>
                <div className="text-[11px] font-mono text-ink-muted mt-1">score</div>
              </div>
              <div className="text-center">
                <div className="font-mono font-bold text-2xl text-success">{completedThisWeek.score}</div>
                <div className="text-[11px] font-mono text-ink-muted mt-1">correct</div>
              </div>
              <div className="text-center">
                <div className="font-mono font-bold text-2xl text-danger">{completedThisWeek.totalQ - completedThisWeek.score}</div>
                <div className="text-[11px] font-mono text-ink-muted mt-1">missed</div>
              </div>
            </div>
            <div className={`text-center mt-3 font-display font-semibold text-sm ${getMotivation(completedThisWeek.score, completedThisWeek.totalQ).color}`}>
              {getMotivation(completedThisWeek.score, completedThisWeek.totalQ).emoji} {getMotivation(completedThisWeek.score, completedThisWeek.totalQ).label}
            </div>
          </div>
        )}

       
        {/* Actions */}
        <div className="flex gap-3 mt-6 flex-wrap">
         <Link to="/test-history" className="btn-secondary inline-flex">
          📋 View all test records →
          </Link>
          <Link to="/dashboard" className="btn-primary flex-1 justify-center">
            Back to dashboard →
          </Link>
        </div>
      </div>
    </div>
  );
}

/* ─── Question Card ─────────────────────────────────── */
function TestCard({ qEntry, index, isCurrent, isCompleted, onAnswer }) {
  const q        = qEntry.question || {};
  const answered = qEntry.answered;
  const correct  = qEntry.correct;
  const [showHint, setShowHint] = useState(false);
  const [showSol,  setShowSol]  = useState(false);
  const [timer,    setTimer]    = useState(0);
  const ref = useRef(null);

  useEffect(() => {
    if (isCurrent && !answered && !isCompleted) {
      ref.current = setInterval(() => setTimer(s => s+1), 1000);
    } else { clearInterval(ref.current); }
    return () => clearInterval(ref.current);
  }, [isCurrent, answered, isCompleted]);

  const HOMES = { LeetCode:'https://leetcode.com', Codeforces:'https://codeforces.com', HackerRank:'https://hackerrank.com', GeeksforGeeks:'https://geeksforgeeks.org', CodeChef:'https://codechef.com', AtCoder:'https://atcoder.jp' };
  const extLink = qEntry.codeLink || q.codeLink || HOMES[qEntry.platform || q.platform] || null;

  const cls = answered
    ? correct  ? 'test-card answered-correct' : 'test-card answered-wrong'
    : isCurrent ? 'test-card current'          : 'test-card opacity-60';
    
    console.log("hello")
  return (
    <div className={cls}>
      <div className="flex items-start justify-between gap-3 mb-4">
        <div className="flex items-start gap-3">
          <div className={`w-8 h-8 rounded-xl flex items-center justify-center font-mono text-xs font-bold shrink-0 border transition-all
            ${answered && correct  ? 'bg-success/15 border-success/30 text-success'
            : answered && !correct ? 'bg-danger/15  border-danger/30  text-danger'
            : isCurrent            ? 'bg-violet-500/20 border-violet-500/40 text-violet-400'
            :                        'bg-bg-card border-bg-line text-ink-muted'}`}>
            {answered ? (correct ? '✓' : '✗') : index+1}
          </div>
          <div>
            <div className="font-display font-semibold text-ink-base text-[14px] leading-snug">
              {qEntry.name || q.name}
            </div>
            <div className="flex items-center gap-2 mt-1.5 flex-wrap">
              <span className={DBADGE[qEntry.difficulty || q.difficulty]}>{cap(qEntry.difficulty || q.difficulty)}</span>
              {(qEntry.platform || q.platform) && (
                <span className="text-[11px] font-mono text-ink-muted bg-bg-card border border-bg-line px-2 py-0.5 rounded-lg">
                  {qEntry.platform || q.platform}
                </span>
              )}
              {q.isFavourite && <span className="text-amber-400 text-xs font-mono">★ fav</span>}
            </div>
          </div>
        </div>
        <div className="flex flex-col items-end gap-1 shrink-0">
          {isCurrent && !answered && (
            <span className="font-mono text-xs text-ink-muted bg-bg-card border border-bg-line px-2 py-1 rounded-lg">
              ⏱ {fmtTime(timer)}
            </span>
          )}
          {answered && (
            <span className={`text-[11px] font-mono font-semibold ${correct ? 'text-success' : 'text-danger'}`}>
              {correct ? '✓ Solved' : '✗ Missed'}
              {qEntry.timeTaken > 0 && ` · ${fmtTime(qEntry.timeTaken)}`}
            </span>
          )}
        </div>
      </div>

      {/* External link */}
      {extLink && (
        <a href={extLink} target="_blank" rel="noopener noreferrer"
          className="inline-flex items-center gap-2 mb-3 text-xs font-mono text-violet-400 hover:text-violet-300 border border-violet-500/25 hover:border-violet-500/50 px-3 py-1.5 rounded-lg transition-all">
          <svg width="11" height="11" viewBox="0 0 11 11" fill="none"><path d="M6 1h4v4M10 1L4 7M2.5 2H1v8h8V8.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round"/></svg>
          Solve on {qEntry.platform || q.platform || 'Platform'} ↗
        </a>
      )}

      {/* Hint */}
      {(q.hint || qEntry.hint) && (
        <div className="mb-3">
          <button onClick={() => setShowHint(h => !h)}
            className="text-xs font-mono text-amber-400 hover:text-amber-300 transition-colors">
            {showHint ? '▲ Hide hint' : '💡 Show hint'}
          </button>
          {showHint && (
            <div className="mt-2 px-3 py-2.5 bg-amber-500/5 border border-amber-500/20 rounded-xl text-xs font-mono text-amber-300 leading-relaxed">
              {q.hint || qEntry.hint}
            </div>
          )}
        </div>
      )}

      {/* Answer buttons */}
      {isCurrent && !answered && !isCompleted && (
        <div className="flex gap-3 mt-2">
          <button onClick={() => onAnswer(index, true, timer)}
            className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl bg-success/15 border border-success/30 text-success font-display font-semibold text-sm hover:bg-success/25 transition-all">
            ✅ Solved
          </button>
          <button onClick={() => onAnswer(index, false, timer)}
            className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl bg-danger/10 border border-danger/25 text-danger font-display font-semibold text-sm hover:bg-danger/20 transition-all">
            ❌ Didn't solve
          </button>
        </div>
      )}
      

      {/* Solution after answering */}
      {answered && (
        <div className="mt-3 pt-3 border-t border-bg-border">
          <button onClick={() => setShowSol(s => !s)}
            className="text-xs font-mono text-violet-400 hover:text-violet-300 transition-colors">
            {showSol ? '▲ Hide solution' : '▼ View solution'}
          </button>
          {showSol && (
            <div className="mt-3 space-y-3">
              {q.solution && <pre className="code-block text-[11px] max-h-48">{q.solution}</pre>}
              {q.notionLink && (
                <a href={q.notionLink} target="_blank" rel="noopener noreferrer"
                  className="inline-block text-xs text-violet-400 hover:underline font-mono">
                  📄 Open Notion notes ↗
                </a>
              )}
              {!q.solution && !q.notionLink && (
                <p className="text-xs text-ink-muted font-mono">No solution attached yet.</p>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/* ─── Results Panel ─────────────────────────────────── */
function ResultsPanel({ test, totalTime, onViewHistory }) {
  const mot   = getMotivation(test.score, test.totalQ);
  const pct   = test.percentage ?? Math.round((test.score/test.totalQ)*100);
  const time  = totalTime || test.totalTime || 0;
  const badge = test.badge || 'Newcomer';
  const bm    = BADGE_META[badge] || BADGE_META.Newcomer;

  // return (
  //   <div className="card overflow-hidden animate-fade-up">
  //     {/* Motivation header */}
  //     <div className="px-6 py-6 border-b border-bg-border" style={{ background:'rgba(139,92,246,0.04)' }}>
  //       <div className="flex items-center justify-between flex-wrap gap-5">
  //         <div>
  //           <div className="text-[11px] font-mono text-ink-muted uppercase tracking-wider mb-1">
  //             Test #{test.testNumber} complete
  //           </div>
  //           <div className={`font-display font-bold text-3xl ${mot.color}`}>
  //             {mot.emoji} {mot.label}!
  //           </div>
  //           <div className="text-ink-muted text-sm font-mono mt-1">
  //             {new Date(test.completedAt || Date.now()).toLocaleDateString('en-US', { weekday:'long', month:'long', day:'numeric' })}
  //           </div>
  //         </div>

  //         <div className="flex items-center gap-6 flex-wrap">
  //           <div className="text-center">
  //             <div className={`font-mono font-bold text-4xl ${mot.color}`}>{pct}%</div>
  //             <div className="text-[11px] text-ink-muted font-mono mt-1">score</div>
  //           </div>
  //           <div className="text-center">
  //             <div className="font-mono font-bold text-3xl text-success">{test.score}</div>
  //             <div className="text-[11px] text-ink-muted font-mono mt-1">correct</div>
  //           </div>
  //           <div className="text-center">
  //             <div className="font-mono font-bold text-3xl text-danger">{test.totalQ - test.score}</div>
  //             <div className="text-[11px] text-ink-muted font-mono mt-1">missed</div>
  //           </div>
  //           {time > 0 && (
  //             <div className="text-center">
  //               <div className="font-mono font-bold text-3xl text-cyan-400">{fmtTime(time)}</div>
  //               <div className="text-[11px] text-ink-muted font-mono mt-1">total time</div>
  //             </div>
  //           )}
  //           {/* Badge earned */}
  //           <div className="text-center">
  //             <div className="text-3xl">{bm.emoji}</div>
  //             <div className={`font-mono font-bold text-sm mt-1 ${bm.color}`}>{badge}</div>
  //             <div className="text-[10px] text-ink-muted font-mono">badge</div>
  //           </div>
  //         </div>
  //       </div>

  //       {/* Score bar */}
  //       <div className="mt-5">
  //         <div className="h-2.5 bg-black/20 rounded-full overflow-hidden">
  //           <div className={`h-full rounded-full transition-all duration-1000 ${mot.bar}`}
  //             style={{ width:`${pct}%` }} />
  //         </div>
  //       </div>
  //     </div>

  //     {/* Question breakdown */}
  //     {/* <div className="p-6">
  //       <div className="text-[11px] font-display font-bold text-ink-muted uppercase tracking-wider mb-3">
  //         Question breakdown
  //       </div>
  //       <div className="space-y-2">
  //         {test.questions.map((q, i) => (
  //           <div key={i} className={`flex items-center justify-between px-4 py-2.5 rounded-xl border
  //             ${q.correct ? 'bg-success/5 border-success/20' : 'bg-danger/5 border-danger/20'}`}>
  //             <div className="flex items-center gap-2 min-w-0">
  //               <span className={`font-mono text-xs font-bold shrink-0 ${q.correct ? 'text-success' : 'text-danger'}`}>
  //                 {q.correct ? '✓' : '✗'}
  //               </span>
  //               <span className="font-display text-[13px] text-ink-base truncate">{q.name}</span>
  //               <span className={`${DBADGE[q.difficulty]} shrink-0`}>{cap(q.difficulty)}</span>
  //             </div>
  //             <span className="font-mono text-xs text-ink-muted shrink-0 ml-2">
  //               {q.timeTaken > 0 ? fmtTime(q.timeTaken) : '—'}
  //             </span>
  //           </div>
  //         ))}
  //       </div>

  //       <p className="text-xs text-ink-muted font-mono text-center mt-4">
  //         🔒 Next test unlocks next Sunday
  //       </p>
  //     </div> */}
  //   </div>
  // );
}

/* ══════════════════════════════════════════════════════
   Main Page
══════════════════════════════════════════════════════ */
export default function WeeklyTest() {
  const [status,  setStatus]  = useState(null);
  const [loading, setLoading] = useState(true);
  const [genning, setGenning] = useState(false);
  const [count,   setCount]   = useState(5);
  const [current, setCurrent] = useState(0);
  const [timerOn, setTimerOn] = useState(false);
  const [totalTime, setTotalTime] = useState(0);
  const [showResults, setShowResults] = useState(false);
  const navigate = { history: () => window.location.assign('/test-history') };

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/weekly-test/status');
      setStatus(data);
      if (data.activeTest) {
        const first = data.activeTest.questions.findIndex(q => !q.answered);
        setCurrent(first === -1 ? 0 : first);
        setTimerOn(true);
      }
      if (data.completedThisWeek || (!data.isSunday && !data.activeTest)) {
        setShowResults(!!data.completedThisWeek);
      }
    } catch { toast.error('Failed to load'); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  const generate = async () => {
    setGenning(true);
    try {
      const { data } = await api.post('/weekly-test/generate', { count });
      setStatus(s => ({ ...s, activeTest: data.test }));
      setCurrent(0);
      setTimerOn(true);
      toast.success(`Test #${data.test.testNumber} started! Good luck 🚀`);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to generate');
    } finally { setGenning(false); }
  };

  const handleAnswer = async (idx, correct, timeTaken) => {
    try {
      const { data } = await api.patch(`/weekly-test/${status.activeTest._id}/answer`, {
        questionIndex: idx, correct, timeTaken,
      });
      setStatus(s => ({ ...s, activeTest: data.test }));
      if (data.test.status === 'completed') {
        setTimerOn(false);
        setShowResults(true);
        toast.success(`Test complete! ${data.test.score}/${data.test.totalQ} ✓`);
      } else {
        const next = data.test.questions.findIndex((q, i) => i > idx && !q.answered);
        if (next !== -1) setCurrent(next);
      }
    } catch { toast.error('Submit failed'); }
  };

  const finishEarly = async () => {
    if (!confirm('Finish test now? Unanswered = missed.')) return;
    try {
      const { data } = await api.patch(`/weekly-test/${status.activeTest._id}/complete`, { totalTime });
      setStatus(s => ({ ...s, activeTest: data.test }));
      setTimerOn(false);
      setShowResults(true);
      toast.success('Test completed!');
    } catch { toast.error('Failed'); }
  };

  if (loading) return (
    <div className="flex items-center justify-center min-h-screen">
      <div className="w-8 h-8 border-2 border-violet-500/30 border-t-violet-500 rounded-full animate-spin" />
    </div>
  );

  const test       = status?.activeTest;
  const isComplete = test?.status === 'completed';
  const answered   = test?.questions?.filter(q => q.answered).length || 0;
  const progress   = test ? (answered / test.totalQ) * 100 : 0;

  // Show locked screen: not Sunday, or already done this week
  const showLocked = (!status?.isSunday && !test) || (status?.completedThisWeek && !test);

  return (
    <div className="p-8 space-y-6 animate-fade-up max-w-3xl mx-auto">

      {/* Header */}
      <div className="flex items-start justify-between flex-wrap gap-4">
        <div>
          <h1 className="font-display font-bold text-3xl text-ink-base">Weekly Test</h1>
          <p className="text-ink-muted text-sm mt-0.5 font-mono">
            {status?.isSunday ? '📅 Today is Sunday — test available!' : 'Tests unlock every Sunday'}
          </p>
        </div>
        {test && !isComplete && (
          <div className="flex items-center gap-3">
            <GlobalTimer running={timerOn} onStop={t => setTotalTime(t)} />
            <button onClick={finishEarly} className="btn-secondary text-xs px-3 py-2">Finish early</button>
          </div>
        )}
      </div>

      {/* ── Locked ── */}
      {showLocked && (
        <LockedScreen
          nextSunday={status?.nextSunday}
          completedThisWeek={status?.completedThisWeek}
          testNumber={status?.completedThisWeek?.testNumber}
        />
      )}

      {/* ── Sunday: generate ── */}
      {status?.isSunday && !test && !status?.completedThisWeek && (
        <div className="card p-10 text-center space-y-7">
          <div>
            <div className="text-6xl mb-4">⚡</div>
            <h2 className="font-display font-bold text-2xl text-ink-base mb-2">
              Test #{(status?.totalTestsTaken || 0) + 1} — Start now!
            </h2>
            <p className="text-ink-muted text-sm font-mono max-w-sm mx-auto leading-relaxed">
              Questions picked from your solved problems.<br/>
              Starred ★ favourites get priority.
            </p>
          </div>

          {/* Badge reminder */}
          {status?.userBadge && (
            <div className="inline-flex items-center gap-2 px-4 py-2 bg-bg-raised border border-bg-border rounded-xl">
              <span className="text-lg">{(BADGE_META[status.userBadge] || BADGE_META.Newcomer).emoji}</span>
              <span className={`font-mono text-sm font-semibold ${(BADGE_META[status.userBadge] || BADGE_META.Newcomer).color}`}>
                {status.userBadge}
              </span>
              <span className="text-ink-muted text-xs font-mono">· current badge</span>
            </div>
          )}

          {/* Count picker */}
          <div>
            <div className="label text-center mb-3">Questions (3–5)</div>
            <div className="flex items-center justify-center gap-4">
              {[3,4,5].map(n => (
                <button key={n} onClick={() => setCount(n)}
                  className={`w-14 h-14 rounded-2xl font-mono font-bold text-xl border transition-all
                    ${count === n
                      ? 'bg-violet-500/20 border-violet-500/50 text-violet-400 shadow-glow-violet'
                      : 'bg-bg-raised border-bg-line text-ink-muted hover:border-bg-border'}`}>
                  {n}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <button onClick={generate} disabled={genning} className="btn-primary mx-auto px-8 py-3 text-base">
              {genning
                ? <><span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"/>Generating…</>
                : `⚡ Start Test #${(status?.totalTestsTaken || 0) + 1}`}
            </button>
            <p className="text-xs text-ink-muted font-mono">One test per week · locked until next Sunday</p>
          </div>
        </div>
      )}

      {/* ── Active test ── */}
      {test && !isComplete && (
        <>
          <div className="card p-4">
            <div className="flex items-center justify-between mb-2.5">
              <div className="font-display font-semibold text-ink-base text-sm">
                Test #{test.testNumber} · Question {Math.min(current+1, test.totalQ)} of {test.totalQ}
              </div>
              <div className="text-xs font-mono text-ink-muted">{answered}/{test.totalQ} answered</div>
            </div>
            <div className="h-2 bg-bg-raised rounded-full overflow-hidden">
              <div className="h-full rounded-full bg-gradient-to-r from-violet-500 to-cyan-400 transition-all duration-500"
                style={{ width:`${progress}%` }} />
            </div>
            <div className="flex gap-2 mt-3 flex-wrap">
              {test.questions.map((q, i) => (
                <button key={i} onClick={() => setCurrent(i)}
                  className={`w-8 h-8 rounded-lg font-mono text-xs font-bold border transition-all
                    ${i === current             ? 'border-violet-500 bg-violet-500/20 text-violet-400'
                    : q.answered && q.correct   ? 'border-success/40 bg-success/10 text-success'
                    : q.answered && !q.correct  ? 'border-danger/40  bg-danger/10  text-danger'
                    :                            'border-bg-line bg-bg-card text-ink-muted hover:border-bg-border'}`}>
                  {i+1}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-4">
            {test.questions.map((qEntry, i) => (
              <TestCard key={i} qEntry={qEntry} index={i}
                isCurrent={i === current} isCompleted={false}
                onAnswer={handleAnswer} />
            ))}
          </div>
        </>
      )}

      {/* ── Results ── */}
      {(isComplete || showResults) && (test || status?.completedThisWeek) && (
        <ResultsPanel
          test={test?.status === 'completed' ? test : status?.completedThisWeek}
          totalTime={totalTime}
          onViewHistory={() => window.location.assign('/test-history')}
        />
      )}
    </div>
  );
}
