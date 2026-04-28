import { useState } from 'react';

function FileCard({ file }) {
  const [lb, setLb] = useState(false);
  if (!file) return null;
  const isImg = file.isImage || file.type?.startsWith('image/');
  return isImg ? (
    <>
      <img src={file.url||file.data} alt={file.name} onClick={() => setLb(true)}
        className="max-w-full max-h-72 rounded-2xl border border-bg-line cursor-zoom-in object-contain" />
      {lb && (
        <div className="fixed inset-0 z-[200] bg-black/90 flex items-center justify-center p-4 cursor-zoom-out" onClick={() => setLb(false)}>
          <img src={file.url||file.data} alt={file.name} className="max-w-full max-h-[90vh] rounded-2xl object-contain" />
        </div>
      )}
    </>
  ) : (
    <div className="flex items-center gap-3 px-4 py-3 bg-bg-raised border border-bg-line rounded-xl">
      <span className="text-2xl">📎</span>
      <div className="flex-1 min-w-0">
        <div className="text-sm font-mono text-ink-base truncate">{file.name}</div>
        {file.size && <div className="text-xs text-ink-muted">{(file.size/1024).toFixed(0)} KB</div>}
      </div>
      <a href={file.url||file.data} download={file.name} target="_blank" rel="noopener noreferrer"
        className="text-xs font-semibold text-violet-400 border border-violet-500/30 px-3 py-1.5 rounded-lg hover:bg-violet-500/10 transition-colors">
        Download
      </a>
    </div>
  );
}

const SLabel = ({ children }) => (
  <div className="text-[10px] font-display font-bold text-ink-muted uppercase tracking-[0.1em] mb-2">{children}</div>
);

const DIFF = { easy:'badge-easy', medium:'badge-medium', hard:'badge-hard' };
const cap  = s => s?.charAt(0).toUpperCase()+s?.slice(1);
const fmt  = d => { if (!d) return ''; const [y,m,day]=d.split('-'); return `${day}/${m}/${y.slice(2)}`; };

export default function SolutionViewer({ question, onClose }) {
  if (!question) return null;
  const hasSol  = question.solution || question.solutionFile || question.notionLink;
  const hasHint = question.hint || question.hintFile;

  return (
    <div className="mt-4 card overflow-hidden animate-fade-up">
      {/* Header */}
      <div className="flex items-center justify-between px-6 py-4 bg-bg-raised border-b border-bg-border">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-2 h-2 rounded-full bg-violet-500 shrink-0" />
          <h3 className="font-display font-semibold text-ink-base truncate">{question.name}</h3>
          <span className={DIFF[question.difficulty]}>{cap(question.difficulty)}</span>
          <span className="text-xs font-mono text-ink-muted hidden sm:block">{fmt(question.date)}</span>
          {question.isFavourite && <span className="badge-fav">★ Fav</span>}
        </div>
        <button onClick={onClose} className="btn-secondary px-3 py-1.5 text-xs ml-3 shrink-0">✕ Close</button>
      </div>

      <div className="p-6 space-y-5">
        {question.solution && (
          <div><SLabel>Code</SLabel><pre className="code-block">{question.solution}</pre></div>
        )}
        {question.solutionFile && (
          <div><SLabel>Solution file</SLabel><FileCard file={question.solutionFile} /></div>
        )}
        {question.notionLink && (
          <div>
            <SLabel>Notion page</SLabel>
            <a href={question.notionLink} target="_blank" rel="noopener noreferrer" className="notion-card">
              <div className="w-9 h-9 rounded-lg bg-white flex items-center justify-center font-bold text-black text-sm shrink-0">N</div>
              <div className="flex-1 min-w-0">
                <div className="text-sm font-display font-semibold text-ink-base">Open in Notion</div>
                <div className="text-[11px] text-ink-muted font-mono truncate mt-0.5">{question.notionLink}</div>
              </div>
              <span className="text-ink-muted text-lg">↗</span>
            </a>
          </div>
        )}
        {question.hint && (
          <div className="flex gap-3 p-4 bg-bg-raised border-l-2 border-violet-500/50 rounded-r-2xl">
            <span className="text-lg">💡</span>
            <div>
              <SLabel>Hint / Approach</SLabel>
              <p className="text-sm text-ink-dim">{question.hint}</p>
            </div>
          </div>
        )}
        {question.revisionNotes && (
          <div className="flex gap-3 p-4 bg-bg-raised border-l-2 border-cyan-500/50 rounded-r-2xl">
            <span className="text-lg">📝</span>
            <div>
              <SLabel>Revision notes</SLabel>
              <p className="text-sm text-ink-dim">{question.revisionNotes}</p>
            </div>
          </div>
        )}
        {question.hintFile && (
          <div><SLabel>Hint file</SLabel><FileCard file={question.hintFile} /></div>
        )}
        {!hasSol && !hasHint && (
          <p className="text-ink-muted text-sm font-mono text-center py-6">no solution or hints added yet</p>
        )}
      </div>
    </div>
  );
}
