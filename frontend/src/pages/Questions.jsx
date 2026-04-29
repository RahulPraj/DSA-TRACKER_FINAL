import { useEffect, useState, useCallback } from 'react';
import toast from 'react-hot-toast';
import api from '../utils/api';
import QuestionModal  from '../components/QuestionModal';
import SolutionViewer from '../components/SolutionViewer';

const PLATFORMS = ['all','LeetCode','Codeforces','HackerRank','GeeksforGeeks','CodeChef','AtCoder','Other'];
const cap       = s => s?.charAt(0).toUpperCase()+s?.slice(1);
const fmtDate   = d => { if(!d) return '—'; const[y,m,day]=d.split('-'); return `${day}/${m}/${y.slice(2)}`; };
const today     = () => new Date().toISOString().slice(0,10);
const CYCLE     = { easy:'medium', medium:'hard', hard:'easy' };
const DBADGE    = { easy:'badge-easy', medium:'badge-medium', hard:'badge-hard' };

function Pill({ label, value, current, onChange }) {
  return (
    <button onClick={() => onChange(value)}
      className={`px-3 py-1.5 rounded-lg text-xs font-mono font-semibold border transition-all
        ${current===value
          ? 'bg-violet-500/15 text-violet-400 border-violet-500/30'
          : 'bg-bg-card text-ink-muted border-bg-line hover:border-bg-border hover:text-ink-dim'}`}>
      {label}
    </button>
  );
}

export default function Questions() {
  const [questions, setQuestions] = useState([]);
  const [total,     setTotal]     = useState(0);
  const [loading,   setLoading]   = useState(true);
  const [filters,   setFilters]   = useState({ search:'', difficulty:'all', status:'all', platform:'all' });
  const [showModal, setShowModal] = useState(false);
  const [editQ,     setEditQ]     = useState(null);
  const [viewId,    setViewId]    = useState(null);
  const [exporting, setExporting] = useState(false);

  const fetchQ = useCallback(async () => {
    setLoading(true);
    try {
      const params = { limit:200, sortBy:'createdAt', order:'desc' };
      if (filters.search)             params.search     = filters.search;
      if (filters.difficulty!=='all') params.difficulty = filters.difficulty;
      if (filters.status!=='all')     params.status     = filters.status;
      if (filters.platform!=='all')   params.platform   = filters.platform;
      const { data } = await api.get('/questions', { params });
      setQuestions(data.questions);
      setTotal(data.pagination.total);
    } catch { toast.error('Failed to load'); }
    finally { setLoading(false); }
  }, [filters]);

  useEffect(() => {
    const t = setTimeout(fetchQ, filters.search ? 350 : 0);
    return () => clearTimeout(t);
  }, [fetchQ]);

  const toggleStatus = async q => {
    try {
      const { data } = await api.patch(`/questions/${q._id}/toggle-status`);
      setQuestions(qs => qs.map(x => x._id===q._id ? data.question : x));
    } catch { toast.error('Update failed'); }
  };

  const toggleFav = async q => {
    try {
      const { data } = await api.patch(`/questions/${q._id}/toggle-favourite`);
      setQuestions(qs => qs.map(x => x._id===q._id ? data.question : x));
      toast.success(data.question.isFavourite ? '★ Added to favourites' : 'Removed from favourites');
    } catch { toast.error('Update failed'); }
  };

  const cycleDiff = async q => {
    try {
      const fd = new FormData(); fd.append('difficulty', CYCLE[q.difficulty]);
      const { data } = await api.patch(`/questions/${q._id}`, fd, { headers:{'Content-Type':'multipart/form-data'} });
      setQuestions(qs => qs.map(x => x._id===q._id ? data.question : x));
    } catch { toast.error('Update failed'); }
  };

  const deleteQ = async q => {
    if (!confirm(`Delete "${q.name}"?`)) return;
    try {
      await api.delete(`/questions/${q._id}`);
      setQuestions(qs => qs.filter(x => x._id!==q._id));
      if (viewId===q._id) setViewId(null);
      toast.success('Deleted');
    } catch { toast.error('Delete failed'); }
  };

  const onSaved = saved => {
    setQuestions(qs => {
      const i = qs.findIndex(x => x._id===saved._id);
      if (i!==-1) { const n=[...qs]; n[i]=saved; return n; }
      return [saved,...qs];
    });
    setShowModal(false); setEditQ(null);
  };

  const exportXL = async () => {
    setExporting(true);
    try {
      const res = await api.get('/questions/export/excel', { responseType:'blob' });
      const url = URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement('a'); a.href=url; a.download=`DSA_${today()}.xlsx`; a.click();
      URL.revokeObjectURL(url); toast.success('Exported!');
    } catch { toast.error('Export failed'); }
    finally { setExporting(false); }
  };

  const sf = k => v => setFilters(f => ({ ...f, [k]:v }));
  const viewQ = questions.find(q => q._id===viewId);
  const hasSol = q => q.solution || q.solutionFile || q.notionLink;

  return (
    <div className="p-4 sm:p-8 space-y-4 sm:space-y-6 animate-fade-up">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="font-display font-bold text-2xl sm:text-3xl text-ink-base">Questions</h1>
          <p className="text-ink-muted text-sm mt-0.5 font-mono">{total} total problems</p>
        </div>
        <div className="flex gap-2">
          <button onClick={exportXL} disabled={exporting}
            className="btn-success">{exporting ? '…' : '↓ Excel'}</button>
          <button onClick={() => { setEditQ(null); setShowModal(true); }} className="btn-primary">+ Add question</button>
        </div>
      </div>

      {/* Filters */}
      <div className="card p-3 sm:p-4 flex flex-wrap gap-2 sm:gap-3 items-center">
        <div className="relative flex-1 min-w-[180px]">
          <svg className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted" width="14" height="14" viewBox="0 0 14 14" fill="none">
            <circle cx="6" cy="6" r="4.5" stroke="currentColor" strokeWidth="1.4"/>
            <path d="M10 10l2.5 2.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/>
          </svg>
          <input type="text" placeholder="Search…" className="input pl-9 text-sm"
            value={filters.search} onChange={e => setFilters(f => ({ ...f, search:e.target.value }))} />
        </div>
        <div className="flex gap-1.5">
          {['all','easy','medium','hard'].map(d => (
            <Pill key={d} label={d==='all'?'All':cap(d)} value={d} current={filters.difficulty} onChange={sf('difficulty')} />
          ))}
        </div>
        <div className="flex gap-1.5">
          <Pill label="All"     value="all"     current={filters.status} onChange={sf('status')} />
          <Pill label="Done"    value="done"    current={filters.status} onChange={sf('status')} />
          <Pill label="Pending" value="pending" current={filters.status} onChange={sf('status')} />
        </div>
        <select className="input w-40 text-sm py-2" value={filters.platform} onChange={e => setFilters(f => ({ ...f, platform:e.target.value }))}>
          {PLATFORMS.map(p => <option key={p} value={p}>{p==='all'?'All platforms':p}</option>)}
        </select>
      </div>

      {/* Table */}
      <div className="card overflow-hidden w-full">
        <div className="overflow-x-auto">
          <table className="w-full" style={{ minWidth:900 }}>
            <colgroup>
              <col style={{width:36}}/><col style={{width:90}}/><col/>
              <col style={{width:88}}/><col style={{width:108}}/><col style={{width:112}}/>
              <col style={{width:56}}/><col style={{width:78}}/><col style={{width:72}}/>
              <col style={{width:170}}/><col style={{width:88}}/>
            </colgroup>
            <thead className="tbl-head">
              <tr>
                {['#','Date','Question','Difficulty','Status','Platform','★','Link','Solution','Hint',''].map((h,i) => <th key={i}>{h}</th>)}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={11} className="py-20 text-center">
                  <div className="w-7 h-7 border-2 border-violet-500/30 border-t-violet-500 rounded-full animate-spin mx-auto" />
                </td></tr>
              ) : !questions.length ? (
                <tr><td colSpan={11}>
                  <div className="text-center py-20">
                    <div className="text-4xl mb-3">✏️</div>
                    <div className="font-display font-semibold text-ink-base mb-1">
                      {filters.search || filters.difficulty!=='all' || filters.status!=='all' ? 'No matches' : 'No questions yet'}
                    </div>
                    <div className="text-ink-muted text-sm font-mono">Click "+ Add question" to get started</div>
                  </div>
                </td></tr>
              ) : questions.map((q,i) => (
                <tr key={q._id} className={`tbl-row group ${viewId===q._id ? 'bg-violet-500/[0.03]' : ''}`}>
                  <td className="font-mono text-ink-muted text-xs">{i+1}</td>
                  <td className="font-mono text-xs text-ink-muted whitespace-nowrap">
                    {q.date===today() && <span className="inline-block w-1.5 h-1.5 rounded-full bg-violet-400 mr-1.5 mb-0.5 align-middle"/>}
                    {fmtDate(q.date)}
                  </td>
                  <td>
                    <div className="font-display font-semibold text-ink-base text-[13px] truncate max-w-[220px]" title={q.name}>{q.name}</div>
                  </td>
                  <td>
                    <span className={`${DBADGE[q.difficulty]} cursor-pointer hover:opacity-75`} onClick={() => cycleDiff(q)} title="Click to cycle">
                      {cap(q.difficulty)}
                    </span>
                  </td>
                  <td>
                    <div className="toggle-wrap" onClick={() => toggleStatus(q)}>
                      <div className={`toggle-track ${q.status==='done'?'on':'off'}`}><div className="toggle-thumb"/></div>
                      <span className={`text-xs font-mono font-semibold ${q.status==='done'?'text-violet-400':'text-ink-muted'}`}>
                        {cap(q.status)}
                      </span>
                    </div>
                  </td>
                  <td><span className="text-[11px] font-mono text-ink-muted bg-bg-raised px-2 py-1 rounded-lg border border-bg-line">{q.platform}</span></td>
                  <td>
                    <button onClick={() => toggleFav(q)} title={q.isFavourite?'Remove favourite':'Add favourite'}
                      className={`text-base transition-colors ${q.isFavourite ? 'text-amber-400' : 'text-ink-faint hover:text-amber-400'}`}>
                      {q.isFavourite ? '★' : '☆'}
                    </button>
                  </td>
                  <td>
                    {q.codeLink
                      ? <a href={q.codeLink} target="_blank" rel="noopener noreferrer" className="text-xs text-violet-400 hover:text-violet-300 font-mono">Open ↗</a>
                      : <span className="text-ink-faint font-mono text-xs">—</span>}
                  </td>
                  <td>
                    {hasSol(q)
                      ? <button onClick={() => setViewId(viewId===q._id ? null : q._id)}
                          className={`text-xs font-mono font-semibold px-2.5 py-1 rounded-lg border transition-all
                            ${viewId===q._id
                              ? 'bg-violet-500/15 text-violet-400 border-violet-500/40'
                              : 'text-violet-400/70 border-violet-500/20 hover:bg-violet-500/10 hover:text-violet-400'}`}>
                          {viewId===q._id ? '▲' : '▼'} view
                        </button>
                      : <span className="text-ink-faint font-mono text-xs">—</span>}
                  </td>
                  <td>
                    <div className="flex items-center gap-1 max-w-[160px]">
                      {q.hintFile && <span className="text-[11px] shrink-0">📎</span>}
                      <span className="text-xs text-ink-muted font-mono truncate" title={q.hint||''}>{q.hint||<span className="opacity-30">—</span>}</span>
                    </div>
                  </td>
                  <td>
                    <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button onClick={() => { setEditQ(q); setShowModal(true); }}
                        className="text-[11px] font-mono px-2.5 py-1.5 border border-bg-line rounded-lg text-ink-muted hover:text-ink-base hover:bg-bg-raised transition-all">Edit</button>
                      <button onClick={() => deleteQ(q)}
                        className="text-[11px] font-mono px-2.5 py-1.5 border border-danger/20 rounded-lg text-danger/70 hover:text-danger hover:bg-danger/10 transition-all">Del</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {viewQ && <SolutionViewer question={viewQ} onClose={() => setViewId(null)} />}
      {showModal && <QuestionModal question={editQ} onClose={() => { setShowModal(false); setEditQ(null); }} onSaved={onSaved} />}
    </div>
  );
}
