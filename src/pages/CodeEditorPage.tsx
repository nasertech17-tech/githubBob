import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bot,
  Eye,
  FileCode2,
  FilePlus,
  GitBranch,
  GitFork,
  Save,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import { CATALOG_FILES } from '../data/seedCatalog';
import { getCopy } from '../i18n/translations';
import {
  requestCodeExplanation,
  requestCodeReview,
} from '../services/aiService';
import {
  deleteRepoFile,
  detectLanguageFromFilename,
  fetchRepoFiles,
  saveRepoFile,
} from '../services/firestoreService';
import { Language, RepoFile, Repository, UserProfile } from '../types';
import { CodeSyntax } from '../components/CodeSyntax';
import { MarkdownViewer } from '../components/MarkdownViewer';

interface CodeEditorPageProps {
  lang: Language;
  repos: Repository[];
  selectedRepo: Repository | null;
  initialFilePath?: string;
  tabSize: number;
  currentUser: UserProfile | null;
  onSelectRepo: (repo: Repository) => void;
  onForkRepo: (repo: Repository, files?: RepoFile[]) => Promise<void>;
  onRequireAuth: () => void;
  onToast: (msg: string) => void;
}

const EDITOR_LANGUAGES = [
  'typescript',
  'javascript',
  'python',
  'rust',
  'go',
  'markdown',
  'json',
  'html',
  'css',
  'sql',
  'bash',
];

export const CodeEditorPage: React.FC<CodeEditorPageProps> = ({
  lang,
  repos,
  selectedRepo,
  initialFilePath,
  tabSize,
  currentUser,
  onSelectRepo,
  onForkRepo,
  onRequireAuth,
  onToast,
}) => {
  const t = getCopy(lang);
  const activeRepo = selectedRepo || repos[0] || null;
  const [branch, setBranch] = useState(activeRepo?.defaultBranch || 'main');
  const [files, setFiles] = useState<RepoFile[]>([]);
  const [activeFile, setActiveFile] = useState<RepoFile | null>(null);
  const [code, setCode] = useState('');
  const [language, setLanguage] = useState('typescript');
  const [dirty, setDirty] = useState(false);
  const [viewMode, setViewMode] = useState<'edit' | 'highlight' | 'markdown'>('edit');
  const [commitMsg, setCommitMsg] = useState('');
  const [saving, setSaving] = useState(false);

  const [newFileOpen, setNewFileOpen] = useState(false);
  const [newFilePath, setNewFilePath] = useState('');

  const [aiOutput, setAiOutput] = useState('');
  const [aiLoading, setAiLoading] = useState(false);

  const uploadRef = useRef<HTMLInputElement>(null);

  const canWrite = Boolean(
    activeRepo &&
      !activeRepo.isCatalog &&
      currentUser &&
      activeRepo.ownerId === currentUser.uid
  );

  useEffect(() => {
    let active = true;
    if (!activeRepo) return;
    setBranch(activeRepo.defaultBranch || 'main');

    async function loadFiles() {
      if (!activeRepo) return;
      const list = activeRepo.isCatalog
        ? CATALOG_FILES[activeRepo.id] || []
        : await fetchRepoFiles(activeRepo.id);
      if (!active) return;
      setFiles(list);
      const match =
        (initialFilePath && list.find((f) => f.path === initialFilePath)) ||
        list[0] ||
        null;
      setActiveFile(match);
      setCode(match?.content || '');
      setLanguage(match?.language || 'typescript');
      setDirty(false);
    }

    loadFiles();
    return () => {
      active = false;
    };
  }, [activeRepo?.id, initialFilePath]);

  const branchFiles = useMemo(
    () => files.filter((f) => f.branch === branch || !f.branch),
    [files, branch]
  );

  const selectFile = (file: RepoFile) => {
    setActiveFile(file);
    setCode(file.content);
    setLanguage(file.language || detectLanguageFromFilename(file.name));
    setDirty(false);
    setViewMode(file.name.endsWith('.md') ? 'markdown' : 'edit');
  };

  const handleSaveCommit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!activeRepo || !activeFile) return;
    if (!currentUser) {
      onRequireAuth();
      return;
    }
    if (!canWrite) {
      onToast(t.editor.readOnlyNotice);
      return;
    }
    setSaving(true);
    try {
      const saved = await saveRepoFile({
        repo: activeRepo,
        user: currentUser,
        existingFile: activeFile,
        path: activeFile.path,
        branch,
        language,
        content: code,
        commitMessage: commitMsg.trim() || `update ${activeFile.path}`,
      });
      setFiles((prev) => prev.map((f) => (f.id === saved.id ? saved : f)));
      setActiveFile(saved);
      setDirty(false);
      setCommitMsg('');
      onToast(t.editor.saved);
    } finally {
      setSaving(false);
    }
  };

  const handleCreateFile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeRepo || !currentUser || !canWrite || !newFilePath.trim()) return;
    const clean = newFilePath.trim().replace(/^\/+/, '');
    const langDetected = detectLanguageFromFilename(clean);
    const saved = await saveRepoFile({
      repo: activeRepo,
      user: currentUser,
      path: clean,
      branch,
      language: langDetected,
      content: `// ${clean}\n`,
      commitMessage: `feat: create ${clean}`,
    });
    setFiles((prev) => [...prev, saved]);
    selectFile(saved);
    setNewFilePath('');
    setNewFileOpen(false);
  };

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const list = e.target.files;
    if (!list || !activeRepo || !currentUser || !canWrite) return;
    for (const file of Array.from(list).slice(0, 5)) {
      const text = await file.text();
      const saved = await saveRepoFile({
        repo: activeRepo,
        user: currentUser,
        path: file.name,
        branch,
        language: detectLanguageFromFilename(file.name),
        content: text,
        commitMessage: `upload: ${file.name}`,
      });
      setFiles((prev) => [...prev, saved]);
      selectFile(saved);
    }
    e.target.value = '';
  };

  const handleDeleteCurrent = async () => {
    if (!activeRepo || !activeFile || !canWrite) return;
    await deleteRepoFile(activeRepo.id, activeFile.id);
    const remaining = files.filter((f) => f.id !== activeFile.id);
    setFiles(remaining);
    if (remaining[0]) {
      selectFile(remaining[0]);
    } else {
      setActiveFile(null);
      setCode('');
    }
    onToast(`Deleted ${activeFile.path}`);
  };

  const handleAiAction = async (mode: 'review' | 'explain' | 'commit') => {
    if (!code.trim()) return;
    setAiLoading(true);
    try {
      if (mode === 'review') {
        const res = await requestCodeReview({
          code,
          filename: activeFile?.path || 'untitled',
          language,
          locale: lang,
        });
        setAiOutput(res);
      } else if (mode === 'explain') {
        const res = await requestCodeExplanation({
          code,
          filename: activeFile?.path || 'untitled',
          mode: 'explain',
          locale: lang,
        });
        setAiOutput(res);
      } else {
        const res = await requestCodeExplanation({
          code,
          filename: activeFile?.path || 'untitled',
          mode: 'commit',
          locale: lang,
        });
        setCommitMsg(res.split('\n')[0].slice(0, 120));
        setAiOutput(res);
      }
    } catch (err) {
      setAiOutput(err instanceof Error ? err.message : 'AI request failed.');
    } finally {
      setAiLoading(false);
    }
  };

  const lineCount = Math.max(code.split('\n').length, 1);

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-4 space-y-4">
      {/* Editor Top Toolbar */}
      <div className="bg-[#10141d] border border-slate-800/80 rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={activeRepo?.id || ''}
            onChange={(e) => {
              const found = repos.find((r) => r.id === e.target.value);
              if (found) onSelectRepo(found);
            }}
            className="rounded-lg bg-[#090b10] border border-slate-800 px-3 py-2 text-xs font-medium text-white focus:border-blue-500 focus:outline-none max-w-[220px]"
          >
            {repos.map((r) => (
              <option key={r.id} value={r.id}>
                {r.ownerUsername}/{r.name}
              </option>
            ))}
          </select>

          {activeRepo && (
            <div className="inline-flex items-center gap-1.5 px-2.5 py-2 rounded-lg bg-[#090b10] border border-slate-800 text-xs text-slate-300 font-mono">
              <GitBranch className="w-3.5 h-3.5 text-blue-400" />
              <select
                value={branch}
                onChange={(e) => setBranch(e.target.value)}
                className="bg-transparent focus:outline-none"
              >
                {(activeRepo.branches?.length ? activeRepo.branches : ['main']).map((b) => (
                  <option key={b} value={b} className="bg-[#10141d]">
                    {b}
                  </option>
                ))}
              </select>
            </div>
          )}

          <select
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
            className="rounded-lg bg-[#090b10] border border-slate-800 px-2.5 py-2 text-xs text-slate-300 font-mono focus:outline-none"
          >
            {EDITOR_LANGUAGES.map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => handleAiAction('review')}
            disabled={aiLoading || !code.trim()}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-blue-500/40 bg-blue-600/10 hover:bg-blue-600/20 text-xs font-medium text-blue-300 transition-colors whitespace-nowrap"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>{t.editor.aiReview}</span>
          </button>

          <button
            onClick={() => handleAiAction('explain')}
            disabled={aiLoading || !code.trim()}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-800 bg-[#090b10] hover:border-slate-700 text-xs font-medium text-slate-200 transition-colors whitespace-nowrap"
          >
            <Bot className="w-3.5 h-3.5 text-blue-400" />
            <span>{t.editor.aiExplain}</span>
          </button>

          {!canWrite && activeRepo && (
            <button
              onClick={() => onForkRepo(activeRepo, files)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-xs font-medium text-white whitespace-nowrap"
            >
              <GitFork className="w-3.5 h-3.5" />
              <span>{t.repoDetails.fork}</span>
            </button>
          )}
        </div>
      </div>

      {!canWrite && (
        <div className="rounded-xl bg-slate-900/90 border border-slate-800 px-4 py-2.5 text-xs text-slate-300 flex items-center justify-between gap-3">
          <span>{t.editor.readOnlyNotice}</span>
        </div>
      )}

      {/* Main 3-Column IDE Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Left File Tree */}
        <aside className="lg:col-span-3 bg-[#10141d] border border-slate-800/80 rounded-xl flex flex-col overflow-hidden">
          <div className="p-3 border-b border-slate-800/80 flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-200">{t.editor.explorer}</span>
            {canWrite && (
              <div className="flex items-center gap-1">
                <button
                  onClick={() => setNewFileOpen((o) => !o)}
                  className="p-1.5 rounded hover:bg-slate-800 text-slate-300"
                  title={t.editor.newFile}
                >
                  <FilePlus className="w-4 h-4" />
                </button>
                <input
                  ref={uploadRef}
                  type="file"
                  multiple
                  className="hidden"
                  onChange={handleUpload}
                />
                <button
                  onClick={() => uploadRef.current?.click()}
                  className="p-1.5 rounded hover:bg-slate-800 text-slate-300"
                  title={t.editor.uploadFile}
                >
                  <Upload className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>

          {newFileOpen && canWrite && (
            <form onSubmit={handleCreateFile} className="p-2.5 border-b border-slate-800 flex gap-1.5">
              <input
                type="text"
                value={newFilePath}
                onChange={(e) => setNewFilePath(e.target.value)}
                placeholder={t.editor.filenamePlaceholder}
                dir="ltr"
                className="flex-1 rounded bg-[#090b10] border border-slate-800 px-2.5 py-1.5 text-xs text-white font-mono focus:outline-none"
                required
              />
              <button
                type="submit"
                className="px-2.5 py-1.5 rounded bg-blue-600 text-xs font-medium text-white"
              >
                {t.common.create}
              </button>
            </form>
          )}

          <div className="flex-1 divide-y divide-slate-800/50 max-h-[320px] lg:max-h-[560px] overflow-y-auto">
            {branchFiles.map((f) => (
              <button
                key={f.id}
                onClick={() => selectFile(f)}
                className={`w-full px-3.5 py-2.5 text-start flex items-center gap-2 text-xs font-mono transition-colors ${
                  activeFile?.id === f.id
                    ? 'bg-blue-600/15 text-white'
                    : 'text-slate-400 hover:bg-slate-800/40 hover:text-slate-200'
                }`}
                dir="ltr"
              >
                <FileCode2 className="w-3.5 h-3.5 shrink-0 text-blue-400" />
                <span className="truncate">{f.path}</span>
              </button>
            ))}
          </div>
        </aside>

        {/* Center Editor / Preview */}
        <section className="lg:col-span-6 bg-[#10141d] border border-slate-800/80 rounded-xl flex flex-col overflow-hidden">
          <div className="px-4 py-2.5 border-b border-slate-800/80 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-xs font-mono text-white truncate" dir="ltr">
                {activeFile?.path || '—'}
              </span>
              {dirty && (
                <span className="text-[11px] text-amber-400 font-medium">
                  · {t.editor.unsaved}
                </span>
              )}
            </div>

            <div className="flex items-center gap-1.5">
              <div className="flex items-center gap-0.5 p-0.5 bg-[#090b10] border border-slate-800 rounded-lg">
                <button
                  onClick={() => setViewMode('edit')}
                  className={`px-2.5 py-1 rounded text-[11px] font-medium ${
                    viewMode === 'edit' ? 'bg-slate-800 text-white' : 'text-slate-400'
                  }`}
                >
                  Edit
                </button>
                <button
                  onClick={() => setViewMode('highlight')}
                  className={`px-2.5 py-1 rounded text-[11px] font-medium ${
                    viewMode === 'highlight' ? 'bg-slate-800 text-white' : 'text-slate-400'
                  }`}
                >
                  Syntax
                </button>
                {activeFile?.name.endsWith('.md') && (
                  <button
                    onClick={() => setViewMode('markdown')}
                    className={`px-2.5 py-1 rounded text-[11px] font-medium inline-flex items-center gap-1 ${
                      viewMode === 'markdown' ? 'bg-slate-800 text-white' : 'text-slate-400'
                    }`}
                  >
                    <Eye className="w-3 h-3" />
                    <span>MD</span>
                  </button>
                )}
              </div>

              {canWrite && activeFile && (
                <button
                  onClick={handleDeleteCurrent}
                  className="p-1.5 text-slate-500 hover:text-rose-400 rounded"
                  title={t.editor.deleteFile}
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {viewMode === 'markdown' ? (
            <div className="p-5 overflow-y-auto h-[440px] lg:h-[500px]">
              <MarkdownViewer content={code} />
            </div>
          ) : viewMode === 'highlight' ? (
            <div className="overflow-y-auto h-[440px] lg:h-[500px]">
              <CodeSyntax code={code} language={language} />
            </div>
          ) : (
            <div dir="ltr" className="flex flex-1 h-[440px] lg:h-[500px] bg-[#090b10] overflow-auto">
              <div className="select-none py-3 px-3 text-end font-mono text-[13px] leading-6 text-slate-600 border-e border-slate-800/60 tabular-nums">
                {Array.from({ length: lineCount }, (_, idx) => (
                  <div key={idx}>{idx + 1}</div>
                ))}
              </div>
              <textarea
                value={code}
                readOnly={!canWrite}
                spellCheck={false}
                onKeyDown={(e) => {
                  if (e.key === 'Tab' && canWrite) {
                    e.preventDefault();
                    const el = e.currentTarget;
                    const start = el.selectionStart;
                    const end = el.selectionEnd;
                    const spaces = ' '.repeat(tabSize);
                    const next = code.slice(0, start) + spaces + code.slice(end);
                    setCode(next);
                    setDirty(true);
                    requestAnimationFrame(() => {
                      el.selectionStart = el.selectionEnd = start + spaces.length;
                    });
                  }
                }}
                onChange={(e) => {
                  setCode(e.target.value);
                  setDirty(true);
                }}
                className="code-input flex-1 w-full bg-transparent p-3 font-mono text-[13px] leading-6 text-slate-100 focus:outline-none resize-none whitespace-pre"
              />
            </div>
          )}

          {canWrite && activeFile && (
            <form
              onSubmit={handleSaveCommit}
              className="p-3 border-t border-slate-800/80 flex flex-col sm:flex-row items-stretch sm:items-center gap-2 bg-[#10141d]"
            >
              <input
                type="text"
                value={commitMsg}
                onChange={(e) => setCommitMsg(e.target.value)}
                placeholder={t.editor.commitPlaceholder}
                className="flex-1 rounded-lg bg-[#090b10] border border-slate-800 focus:border-blue-500 focus:outline-none px-3 py-2 text-xs text-white"
              />
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleAiAction('commit')}
                  disabled={aiLoading}
                  className="px-3 py-2 rounded-lg border border-slate-800 hover:border-slate-700 text-xs text-slate-300 whitespace-nowrap"
                >
                  {t.editor.aiCommit}
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-xs font-medium text-white whitespace-nowrap"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{saving ? t.common.loading : t.editor.commitBtn}</span>
                </button>
              </div>
            </form>
          )}
        </section>

        {/* Right AI Assistant Drawer */}
        <aside className="lg:col-span-3 bg-[#10141d] border border-slate-800/80 rounded-xl flex flex-col overflow-hidden">
          <div className="p-3 border-b border-slate-800/80 flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-blue-400" />
            <span className="text-xs font-semibold text-white">{t.editor.aiPanelTitle}</span>
          </div>
          <div className="p-4 flex-1 overflow-y-auto max-h-[560px]">
            {aiLoading ? (
              <p className="text-xs text-slate-400">{t.common.loading}</p>
            ) : aiOutput ? (
              <MarkdownViewer content={aiOutput} />
            ) : (
              <p className="text-xs text-slate-400 leading-relaxed">{t.editor.aiIdle}</p>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
};
