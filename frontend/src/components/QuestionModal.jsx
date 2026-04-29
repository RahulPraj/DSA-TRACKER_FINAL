import { useState, useEffect, useRef } from 'react';
import toast from 'react-hot-toast';
import api from '../utils/api';

const PLATFORMS = ['LeetCode','Codeforces','HackerRank','GeeksforGeeks','CodeChef','AtCoder','Other'];
const DIFFS     = ['easy','medium','hard'];
const fmtSize   = b => b > 1048576 ? (b/1048576).toFixed(1)+' MB' : b > 1024 ? (b/1024).toFixed(0)+' KB' : b+' B';

function FileZone({ label, icon, onFile, current, onRemove }) {
  const [drag, setDrag] = useState(false);
  const ref = useRef();
  const handle = f => {
    if (!f) return;
    if (f.size > 5*1024*1024) { toast.error('Max 5 MB'); return; }
    onFile(f);
  };
  return (
    <div>
      <label className="label">{label}</label>
      {current ? (
        <div className="flex items-center gap-3 px-4 py-3 bg-bg-raised border border-bg-line rounded-xl">
          <span className="text-xl">{current.type?.startsWith('image/') ? '🖼️' : '📎'}</span>
          <div className="flex-1 min-w-0">
            <div className="text-sm font-mono text-ink-base truncate">{current.name}</div>
            {current.size && <div className="text-xs text-ink-muted">{fmtSize(current.size)}</div>}
          </div>
          <button type="button" onClick={onRemove} className="btn-danger px-3 py-1.5 text-xs">✕ Remove</button>
        </div>
      ) : (
        <div
          className={`drop-zone ${drag ? 'dragging' : ''}`}
          onClick={() => ref.current.click()}
          onDragOver={e => { e.preventDefault(); setDrag(true); }}
          onDragLeave={() => setDrag(false)}
          onDrop={e => { e.preventDefault(); setDrag(false); handle(e.dataTransfer.files[0]); }}
        >
          <div className="text-2xl mb-1.5">{icon}</div>
          <div className="text-sm font-display font-medium text-ink-dim">Click or drag & drop</div>
          <div className="text-xs text-ink-muted mt-1 font-mono">max 5 MB</div>
          <input ref={ref} type="file" className="hidden" onChange={e => { handle(e.target.files[0]); e.target.value=''; }} />
        </div>
      )}
    </div>
  );
}

export default function QuestionModal({ question=null, onClose, onSaved }) {
  const isEdit = !!question;
  const [form, setForm] = useState({
    name:'', date: new Date().toISOString().slice(0,10),
    difficulty:'easy', status:'pending', platform:'LeetCode',
    codeLink:'', notionLink:'', solution:'', hint:'',
    isFavourite: false, revisionNotes:'',
  });
  const [solFile,  setSolFile]  = useState(null);
  const [hintFile, setHintFile] = useState(null);
  const [rmSol,    setRmSol]    = useState(false);
  const [rmHint,   setRmHint]   = useState(false);
  const [saving,   setSaving]   = useState(false);

  useEffect(() => {
    if (question) {
      setForm({
        name         : question.name         || '',
        date         : question.date         || new Date().toISOString().slice(0,10),
        difficulty   : question.difficulty   || 'easy',
        status       : question.status       || 'pending',
        platform     : question.platform     || 'LeetCode',
        codeLink     : question.codeLink     || '',
        notionLink   : question.notionLink   || '',
        solution     : question.solution     || '',
        hint         : question.hint         || '',
        isFavourite  : question.isFavourite  || false,
        revisionNotes: question.revisionNotes|| '',
      });
    }
  }, [question]);

  // Close on Escape
  useEffect(() => {
    const handler = e => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [onClose]);

  const f = k => e => setForm(p => ({ ...p, [k]: e.target.value }));

  const handleSubmit = async e => {
    e.preventDefault();
    if (!form.name.trim()) { toast.error('Question name required'); return; }
    setSaving(true);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k,v]) => fd.append(k, v));
      if (solFile)  fd.append('solutionFile', solFile,  solFile.name);
      if (hintFile) fd.append('hintFile',     hintFile, hintFile.name);
      if (rmSol)    fd.append('removeSolutionFile', 'true');
      if (rmHint)   fd.append('removeHintFile',     'true');
      const config = { headers: { 'Content-Type': 'multipart/form-data' } };
      const { data } = isEdit
        ? await api.patch(`/questions/${question._id}`, fd, config)
        : await api.post('/questions', fd, config);
      toast.success(isEdit ? 'Updated!' : 'Question added!');
      onSaved(data.question);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Save failed');
    } finally { setSaving(false); }
  };

  const curSol  = rmSol  ? null : (solFile  ? { name:solFile.name,  size:solFile.size,  type:solFile.type  } : question?.solutionFile ?? null);
  const curHint = rmHint ? null : (hintFile ? { name:hintFile.name, size:hintFile.size, type:hintFile.type } : question?.hintFile     ?? null);

  const diffStyles = {
    easy  : 'bg-success/15 text-success border-success/40',
    medium: 'bg-warning/15 text-warning border-warning/40',
    hard  : 'bg-danger/15  text-danger  border-danger/40',
  };

  return (
    /* Full-screen overlay — scrollable on mobile */
    <div
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm "
      onClick={e => e.target === e.currentTarget && onClose()}
    >
      <div className="min-h-full flex items-start justify-center p-3 sm:p-6">
        <div className="w-full max-w-2xl bg-bg-card border border-bg-border rounded-2xl shadow-modal animate-slide-in my-4">

          {/* ── Sticky header ── */}
          <div className="sticky top-0 z-10 flex items-center justify-between px-5 py-4 border-b border-bg-border bg-bg-raised rounded-t-2xl">
            <div className="flex items-center gap-3">
              <div className="w-2 h-2 rounded-full bg-violet-500 animate-pulse-dot" />
              <h2 className="font-display font-bold text-base sm:text-lg text-ink-base">
                {isEdit ? 'Edit question' : 'Add question'}
              </h2>
            </div>
            <button onClick={onClose}
              className="w-8 h-8 rounded-xl border border-bg-line bg-bg-card hover:bg-bg-hover text-ink-muted hover:text-ink-base transition-all flex items-center justify-center text-sm">
              ✕
            </button>
          </div>

          {/* ── Scrollable form body ── */}
          <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-5">

            {/* Date + Platform */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label">Date</label>
                <input type="date" className="input" value={form.date} onChange={f('date')} />
              </div>
              <div>
                <label className="label">Platform</label>
                <select className="input" value={form.platform} onChange={f('platform')}>
                  {PLATFORMS.map(p => <option key={p}>{p}</option>)}
                </select>
              </div>
            </div>

            {/* Question name */}
            <div>
              <label className="label">Question name *</label>
              <input type="text" className="input" placeholder="e.g. Two Sum"
                required autoFocus value={form.name} onChange={f('name')} />
            </div>

            {/* Difficulty + Status */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="label">Difficulty</label>
                <div className="flex gap-2">
                  {DIFFS.map(d => (
                    <button key={d} type="button"
                      onClick={() => setForm(p => ({ ...p, difficulty:d }))}
                      className={`flex-1 py-2.5 rounded-xl text-xs font-mono font-semibold border transition-all
                        ${form.difficulty===d ? diffStyles[d] : 'bg-bg-raised text-ink-muted border-bg-line hover:border-bg-border'}`}>
                      {d[0].toUpperCase()+d.slice(1)}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="label">Status</label>
                <div className="flex gap-2">
                  {['pending','done'].map(s => (
                    <button key={s} type="button"
                      onClick={() => setForm(p => ({ ...p, status:s }))}
                      className={`flex-1 py-2.5 rounded-xl text-xs font-mono font-semibold border transition-all
                        ${form.status===s
                          ? s==='done' ? 'bg-success/15 text-success border-success/40'
                            : 'bg-bg-hover text-ink-dim border-bg-line'
                          : 'bg-bg-raised text-ink-muted border-bg-line'}`}>
                      {s[0].toUpperCase()+s.slice(1)}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Favourite toggle */}
            <div className="flex items-center justify-between px-4 py-3.5 bg-bg-raised border border-bg-line rounded-xl">
              <div>
                <div className="text-sm font-display font-semibold text-ink-base">Mark as favourite ★</div>
                <div className="text-xs font-mono text-ink-muted mt-0.5">Included in weekly revision tests</div>
              </div>
              <div className="toggle-wrap" onClick={() => setForm(p => ({ ...p, isFavourite: !p.isFavourite }))}>
                <div className={`toggle-track ${form.isFavourite ? 'on' : 'off'}`}>
                  <div className="toggle-thumb" />
                </div>
              </div>
            </div>

            {/* Code link */}
            <div>
              <label className="label">Code / submission link</label>
              <input type="text" className="input" placeholder="https://leetcode.com/submissions/…"
                value={form.codeLink} onChange={f('codeLink')} />
            </div>

            {/* ── Solution block ── */}
            <div className="section-block">
              <div className="section-title"><span>⌨</span> Solution</div>
              <div>
                <label className="label">Paste code</label>
                <textarea className="input-mono" rows={6}
                  placeholder="Paste your solution code here…"
                  value={form.solution} onChange={f('solution')} />
              </div>
              <div>
                <label className="label">Notion page link</label>
                <input type="text" className="input"
                  placeholder="https://notion.so/your-page-id"
                  value={form.notionLink} onChange={f('notionLink')} />
                <p className="text-[11px] text-ink-muted mt-1 font-mono">Renders as a Notion card in viewer</p>
              </div>
              <FileZone label="Attach file (code, PDF, image)" icon="📎"
                onFile={fi => { setSolFile(fi); setRmSol(false); }}
                current={curSol}
                onRemove={() => { setSolFile(null); setRmSol(true); }} />
            </div>

            {/* ── Hint block ── */}
            <div className="section-block">
              <div className="section-title"><span>💡</span> Hint / Notes</div>
              <div>
                <label className="label">Approach / hint</label>
                <input type="text" className="input"
                  placeholder="e.g. Sliding window — O(n) time, O(1) space"
                  value={form.hint} onChange={f('hint')} />
              </div>
              <div>
                <label className="label">Revision notes</label>
                <textarea className="input" rows={3}
                  placeholder="Notes for revision…"
                  value={form.revisionNotes} onChange={f('revisionNotes')} />
              </div>
              <FileZone label="Attach image or file" icon="🖼️"
                onFile={fi => { setHintFile(fi); setRmHint(false); }}
                current={curHint}
                onRemove={() => { setHintFile(null); setRmHint(true); }} />
            </div>

            {/* ── Sticky footer actions ── */}
            <div className="flex gap-3 pt-2  bottom-0 pb-2">
              <button type="button" onClick={onClose}
                className="flex-1 py-3 rounded-xl border border-bg-line bg-bg-raised text-ink-dim font-display font-semibold text-sm hover:bg-bg-hover hover:text-ink-base transition-all">
                Cancel
              </button>
              <button type="submit" disabled={saving}
                className="flex-1 py-3 rounded-xl bg-violet-500 hover:bg-violet-600 text-white font-display font-semibold text-sm transition-all disabled:opacity-50 flex items-center justify-center gap-2 shadow-glow-violet">
                {saving
                  ? <><span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"/>Saving…</>
                  : isEdit ? 'Save changes' : 'Add question'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
