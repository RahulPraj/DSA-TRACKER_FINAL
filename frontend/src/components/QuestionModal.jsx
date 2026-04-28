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
          <button type="button" onClick={onRemove} className="btn-danger">✕</button>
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
        name         : question.name        || '',
        date         : question.date        || new Date().toISOString().slice(0,10),
        difficulty   : question.difficulty  || 'easy',
        status       : question.status      || 'pending',
        platform     : question.platform    || 'LeetCode',
        codeLink     : question.codeLink    || '',
        notionLink   : question.notionLink  || '',
        solution     : question.solution    || '',
        hint         : question.hint        || '',
        isFavourite  : question.isFavourite || false,
        revisionNotes: question.revisionNotes || '',
      });
    }
  }, [question]);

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
    <div className="overlay" onClick={e => e.target===e.currentTarget && onClose()}>
      <div className="w-full max-w-xl my-auto card overflow-hidden animate-slide-in">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-bg-border bg-bg-raised">
          <div className="flex items-center gap-3">
            <div className="w-2 h-2 rounded-full bg-violet-500 animate-pulse-dot" />
            <h2 className="font-display font-bold text-lg text-ink-base">
              {isEdit ? 'Edit question' : 'Add question'}
            </h2>
          </div>
          <button onClick={onClose} className="btn-icon text-sm">✕</button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
          {/* Date + Platform */}
          <div className="grid grid-cols-2 gap-3">
            <div><label className="label">Date</label><input type="date" className="input" value={form.date} onChange={f('date')} /></div>
            <div><label className="label">Platform</label>
              <select className="input" value={form.platform} onChange={f('platform')}>
                {PLATFORMS.map(p => <option key={p}>{p}</option>)}
              </select>
            </div>
          </div>

          {/* Name */}
          <div>
            <label className="label">Question name *</label>
            <input type="text" className="input" placeholder="e.g. Two Sum" required autoFocus value={form.name} onChange={f('name')} />
          </div>

          {/* Difficulty + Status */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Difficulty</label>
              <div className="flex gap-2">
                {DIFFS.map(d => (
                  <button key={d} type="button"
                    onClick={() => setForm(p => ({ ...p, difficulty:d }))}
                    className={`flex-1 py-2 rounded-xl text-xs font-mono font-semibold border transition-all
                      ${form.difficulty===d ? diffStyles[d] : 'bg-bg-raised text-ink-muted border-bg-line hover:border-bg-line/80'}`}>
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
                    className={`flex-1 py-2 rounded-xl text-xs font-mono font-semibold border transition-all
                      ${form.status===s
                        ? s==='done' ? 'bg-success/15 text-success border-success/40' : 'bg-bg-hover text-ink-dim border-bg-line'
                        : 'bg-bg-raised text-ink-muted border-bg-line'}`}>
                    {s[0].toUpperCase()+s.slice(1)}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Favourite toggle */}
          <div className="flex items-center justify-between px-4 py-3 bg-bg-raised border border-bg-line rounded-xl">
            <div>
              <div className="text-sm font-display font-semibold text-ink-base">Mark as favourite ★</div>
              <div className="text-xs font-mono text-ink-muted">Included in weekly revision tests</div>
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
            <input type="text" className="input" placeholder="https://leetcode.com/submissions/…" value={form.codeLink} onChange={f('codeLink')} />
          </div>

          {/* Solution block */}
          <div className="section-block">
            <div className="section-title">
              <span>⌨</span> Solution
            </div>
            <div><label className="label">Paste code</label>
              <textarea className="input-mono" rows={5} placeholder="Paste solution code here…" value={form.solution} onChange={f('solution')} />
            </div>
            <div><label className="label">Notion page link</label>
              <input type="text" className="input" placeholder="https://notion.so/your-page-id" value={form.notionLink} onChange={f('notionLink')} />
              <p className="text-[11px] text-ink-muted mt-1 font-mono">Renders as a Notion card in viewer</p>
            </div>
            <FileZone label="Attach file (code, PDF, image)" icon="📎"
              onFile={f => { setSolFile(f); setRmSol(false); }}
              current={curSol}
              onRemove={() => { setSolFile(null); setRmSol(true); }} />
          </div>

          {/* Hint block */}
          <div className="section-block">
            <div className="section-title"><span>💡</span> Hint / Notes</div>
            <div><label className="label">Approach / hint</label>
              <input type="text" className="input" placeholder="e.g. Sliding window — O(n) time, O(1) space" value={form.hint} onChange={f('hint')} />
            </div>
            <div><label className="label">Revision notes</label>
              <textarea className="input" rows={2} placeholder="Notes for revision…" value={form.revisionNotes} onChange={f('revisionNotes')} />
            </div>
            <FileZone label="Attach image or file" icon="🖼️"
              onFile={f => { setHintFile(f); setRmHint(false); }}
              current={curHint}
              onRemove={() => { setHintFile(null); setRmHint(true); }} />
          </div>

          {/* Actions */}
          <div className="flex gap-3 pt-1">
            <button type="button" onClick={onClose} className="btn-secondary flex-1">Cancel</button>
            <button type="submit" disabled={saving} className="btn-primary flex-1">
              {saving ? <><span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"/>Saving…</> : isEdit ? 'Save changes' : 'Add question'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
