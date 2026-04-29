import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import api from '../utils/api';
import SolutionViewer from '../components/SolutionViewer';
import QuestionModal  from '../components/QuestionModal';

const cap   = s => s?.charAt(0).toUpperCase()+s?.slice(1);
const DBADGE= { easy:'badge-easy', medium:'badge-medium', hard:'badge-hard' };
const fmtDate = d => { if(!d) return '—'; const[y,m,day]=d.split('-'); return `${day}/${m}/${y.slice(2)}`; };

export default function Favourites() {
  const [questions, setQuestions] = useState([]);
  const [loading,   setLoading]   = useState(true);
  const [viewId,    setViewId]    = useState(null);
  const [editQ,     setEditQ]     = useState(null);
  const [filter,    setFilter]    = useState('all');

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/questions', { params:{ favourite:'true', limit:200 } });
      setQuestions(data.questions);
    } catch { toast.error('Failed to load'); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const markRevised = async q => {
    try {
      const { data } = await api.patch(`/questions/${q._id}/mark-revised`);
      setQuestions(qs => qs.map(x => x._id===q._id ? data.question : x));
      toast.success('Marked as revised ✓');
    } catch { toast.error('Failed'); }
  };

  const removeFav = async q => {
    try {
      const { data } = await api.patch(`/questions/${q._id}/toggle-favourite`);
      setQuestions(qs => qs.filter(x => x._id!==q._id));
      toast.success('Removed from favourites');
    } catch { toast.error('Failed'); }
  };

  const onSaved = saved => {
    setQuestions(qs => {
      const i = qs.findIndex(x => x._id===saved._id);
      if (i!==-1) { const n=[...qs]; n[i]=saved; return n; }
      return qs;
    });
    setEditQ(null);
  };

  const filtered = filter==='all' ? questions : questions.filter(q => q.difficulty===filter);
  const viewQ    = questions.find(q => q._id===viewId);

  const needsRevision = q => {
    if (!q.lastRevisedAt) return true;
    const diff = Date.now() - new Date(q.lastRevisedAt).getTime();
    return diff > 7 * 24 * 60 * 60 * 1000; // older than 7 days
  };

  return (
    <div className="p-4 sm:p-8 space-y-4 sm:space-y-6 animate-fade-up">
      {/* Header */}
      <div className="flex items-start justify-between flex-wrap gap-4">
        <div>
          <h1 className="font-display font-bold text-2xl sm:text-3xl text-ink-base">Favourites</h1>
          <p className="text-ink-muted text-sm mt-0.5 font-mono">{questions.length} starred questions · revision list</p>
        </div>
        <div className="flex gap-1.5">
          {['all','easy','medium','hard'].map(d => (
            <button key={d} onClick={() => setFilter(d)}
              className={`px-3 py-1.5 rounded-lg text-xs font-mono font-semibold border transition-all
                ${filter===d ? 'bg-violet-500/15 text-violet-400 border-violet-500/30' : 'bg-bg-card text-ink-muted border-bg-line hover:border-bg-border'}`}>
              {d==='all'?'All':cap(d)}
            </button>
          ))}
        </div>
      </div>

      {/* Stats banner */}
      {questions.length > 0 && (
        <div className="grid grid-cols-3 gap-4">
          {[
            { label:'Total favourites',    val: questions.length },
            { label:'Need revision',       val: questions.filter(needsRevision).length, warn: true },
            { label:'Revised this week',   val: questions.filter(q => !needsRevision(q)).length },
          ].map(({ label, val, warn }) => (
            <div key={label} className={`card p-4 ${warn && val>0 ? 'border-warning/30' : ''}`}>
              <div className="label mb-1">{label}</div>
              <div className={`font-mono font-bold text-2xl ${warn && val>0 ? 'text-warning' : 'text-ink-base'}`}>{val}</div>
            </div>
          ))}
        </div>
      )}

      {/* Cards grid */}
      {loading ? (
        <div className="flex justify-center py-20">
          <div className="w-8 h-8 border-2 border-violet-500/30 border-t-violet-500 rounded-full animate-spin" />
        </div>
      ) : !filtered.length ? (
        <div className="card p-16 text-center">
          <div className="text-5xl mb-4">★</div>
          <div className="font-display font-semibold text-ink-base text-lg mb-2">
            {questions.length===0 ? 'No favourites yet' : 'No matches for this filter'}
          </div>
          <div className="text-ink-muted text-sm font-mono">
            {questions.length===0 ? 'Star questions using the ☆ icon in the Questions page' : 'Try a different difficulty filter'}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map(q => {
            const revisit = needsRevision(q);
            return (
              <div key={q._id} className={`card p-5 flex flex-col gap-3 hover:border-bg-line transition-colors ${revisit ? 'border-warning/20' : ''}`}>
                {/* Top row */}
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <div className="font-display font-semibold text-ink-base text-[14px] leading-snug truncate" title={q.name}>{q.name}</div>
                    <div className="text-[11px] font-mono text-ink-muted mt-0.5">{q.platform} · {fmtDate(q.date)}</div>
                  </div>
                  <button onClick={() => removeFav(q)} title="Remove favourite" className="text-amber-400 hover:text-ink-muted transition-colors shrink-0 text-lg">★</button>
                </div>

                {/* Badges */}
                <div className="flex items-center gap-2 flex-wrap">
                  <span className={DBADGE[q.difficulty]}>{cap(q.difficulty)}</span>
                  <span className={q.status==='done'?'badge-done':'badge-pending'}>{cap(q.status)}</span>
                  {revisit && <span className="badge bg-warning/10 text-warning border border-warning/20">📅 Needs revision</span>}
                </div>

                {/* Hint preview */}
                {q.hint && <p className="text-xs text-ink-muted font-mono line-clamp-2">💡 {q.hint}</p>}

                {/* Revision info */}
                <div className="text-[11px] font-mono text-ink-muted border-t border-bg-border pt-2 mt-auto">
                  {q.lastRevisedAt
                    ? <>Revised {q.revisionCount}x · last {new Date(q.lastRevisedAt).toLocaleDateString()}</>
                    : 'Never revised'}
                </div>

                {/* Actions */}
                <div className="flex gap-2">
                  <button onClick={() => markRevised(q)} className="btn-success flex-1 text-xs">✓ Mark revised</button>
                  <button onClick={() => setViewId(viewId===q._id ? null : q._id)} className="btn-cyan flex-1 text-xs">
                    {viewId===q._id ? '▲ Hide' : '▼ Solution'}
                  </button>
                  <button onClick={() => setEditQ(q)} className="btn-icon w-8 h-8 text-xs shrink-0">✏️</button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {viewQ    && <SolutionViewer question={viewQ} onClose={() => setViewId(null)} />}
      {editQ    && <QuestionModal question={editQ} onClose={() => setEditQ(null)} onSaved={onSaved} />}
    </div>
  );
}
