import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Code2,
  Eye,
  FileCode2,
  Folder,
  GitBranch,
  GitCommit,
  GitFork,
  GitPullRequest,
  Heart,
  MessageSquare,
  Plus,
  ShieldCheck,
  Sparkles,
  Star,
  Trash2,
  Upload,
} from 'lucide-react';
import { CATALOG_COMMITS, CATALOG_FILES } from '../data/seedCatalog';
import { getCopy } from '../i18n/translations';
import { requestReadmeGeneration } from '../services/aiService';
import {
  addRepoComment,
  addRepoMember,
  createRepoIssue,
  createRepoPullRequest,
  deleteRepoFile,
  detectLanguageFromFilename,
  fetchRepoComments,
  fetchRepoCommits,
  fetchRepoFiles,
  fetchRepoIssues,
  fetchRepoMembers,
  fetchRepoPullRequests,
  fetchUserRepoInteractions,
  removeRepoMember,
  saveRepoFile,
  toggleRepoInteraction,
  updateRepoIssueStatus,
  updateRepoPullRequestStatus,
  updateRepositoryMeta,
} from '../services/firestoreService';
import {
  Language,
  RepoComment,
  RepoCommit,
  RepoFile,
  RepoIssue,
  RepoMember,
  RepoPullRequest,
  Repository,
  UserProfile,
} from '../types';
import { Avatar } from '../components/Avatar';
import { CodeSyntax } from '../components/CodeSyntax';
import { MarkdownViewer } from '../components/MarkdownViewer';

interface RepoDetailsPageProps {
  lang: Language;
  repo: Repository;
  currentUser: UserProfile | null;
  allIssues: RepoIssue[];
  allPrs: RepoPullRequest[];
  onOpenEditor: (repo: Repository, filePath?: string) => void;
  onForkRepo: (repo: Repository, files?: RepoFile[]) => Promise<void>;
  onRepoUpdated: (repo: Repository) => void;
  onRequireAuth: () => void;
  onToast: (msg: string) => void;
}

export const RepoDetailsPage: React.FC<RepoDetailsPageProps> = ({
  lang,
  repo,
  currentUser,
  allIssues,
  allPrs,
  onOpenEditor,
  onForkRepo,
  onRepoUpdated,
  onRequireAuth,
  onToast,
}) => {
  const t = getCopy(lang);
  const [tab, setTab] = useState<'code' | 'commits' | 'issues' | 'prs' | 'comments' | 'access'>('code');
  const [branch, setBranch] = useState(repo.defaultBranch || 'main');
  const [files, setFiles] = useState<RepoFile[]>([]);
  const [selectedFile, setSelectedFile] = useState<RepoFile | null>(null);
  const [commits, setCommits] = useState<RepoCommit[]>([]);
  const [comments, setComments] = useState<RepoComment[]>([]);
  const [issues, setIssues] = useState<RepoIssue[]>([]);
  const [prs, setPrs] = useState<RepoPullRequest[]>([]);
  const [members, setMembers] = useState<RepoMember[]>([]);
  const [interactions, setInteractions] = useState({ star: false, watch: false, like: false });
  const [loading, setLoading] = useState(true);

  const [newBranchName, setNewBranchName] = useState('');
  const [commentBody, setCommentBody] = useState('');
  const [newIssueTitle, setNewIssueTitle] = useState('');
  const [newIssueBody, setNewIssueBody] = useState('');
  const [newPrTitle, setNewPrTitle] = useState('');
  const [newPrSource, setNewPrSource] = useState('');
  const [memberUid, setMemberUid] = useState('');
  const [memberUsername, setMemberUsername] = useState('');
  const [memberRole, setMemberRole] = useState<'admin' | 'maintainer' | 'contributor'>('contributor');
  const [aiBusy, setAiBusy] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const isOwner = Boolean(currentUser && currentUser.uid === repo.ownerId);
  const isMember = Boolean(currentUser && members.some((m) => m.uid === currentUser.uid));
  const canEdit = !repo.isCatalog && (isOwner || isMember);

  useEffect(() => {
    let active = true;
    setBranch(repo.defaultBranch || 'main');
    setLoading(true);

    async function load() {
      if (repo.isCatalog) {
        const catFiles = CATALOG_FILES[repo.id] || [];
        const catCommits = CATALOG_COMMITS[repo.id] || [];
        if (active) {
          setFiles(catFiles);
          setSelectedFile(catFiles[0] || null);
          setCommits(catCommits);
          setIssues(allIssues.filter((i) => i.repoId === repo.id));
          setPrs(allPrs.filter((p) => p.repoId === repo.id));
          setComments([]);
          setMembers([]);
          setLoading(false);
        }
        return;
      }

      try {
        const [f, c, cm, iss, pr, mem] = await Promise.all([
          fetchRepoFiles(repo.id),
          fetchRepoCommits(repo.id),
          fetchRepoComments(repo.id),
          fetchRepoIssues(repo.id),
          fetchRepoPullRequests(repo.id),
          fetchRepoMembers(repo.id),
        ]);
        if (active) {
          setFiles(f);
          setSelectedFile(f.find((x) => x.path === 'README.md') || f[0] || null);
          setCommits(c);
          setComments(cm);
          setIssues(iss);
          setPrs(pr);
          setMembers(mem);
        }
        if (currentUser) {
          const inter = await fetchUserRepoInteractions(repo.id, currentUser.uid);
          if (active) setInteractions(inter);
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    load();
    return () => {
      active = false;
    };
  }, [repo.id, repo.isCatalog, repo.defaultBranch, currentUser?.uid]);

  const branchFiles = useMemo(() => {
    const filtered = files.filter((f) => f.branch === branch || !f.branch);
    return filtered.length ? filtered : files;
  }, [files, branch]);

  const readmeFile = useMemo(
    () => branchFiles.find((f) => f.name.toLowerCase() === 'readme.md'),
    [branchFiles]
  );

  const handleInteraction = async (type: 'star' | 'watch' | 'like') => {
    if (!currentUser) {
      onRequireAuth();
      return;
    }
    if (repo.isCatalog) {
      onToast(
        lang === 'ar'
          ? 'انسخ المستودع (Fork) للتفاعل وحفظ التعديلات في حسابك.'
          : 'Fork this catalog repository to your workspace to save live interactions.'
      );
      return;
    }
    const currentlyActive = interactions[type];
    await toggleRepoInteraction(repo, currentUser, type, currentlyActive);
    setInteractions((prev) => ({ ...prev, [type]: !currentlyActive }));
    const delta = currentlyActive ? -1 : 1;
    onRepoUpdated({
      ...repo,
      starsCount: type === 'star' ? Math.max(0, repo.starsCount + delta) : repo.starsCount,
      watchersCount:
        type === 'watch' ? Math.max(0, repo.watchersCount + delta) : repo.watchersCount,
      likesCount: type === 'like' ? Math.max(0, repo.likesCount + delta) : repo.likesCount,
    });
  };

  const handleCreateBranch = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newBranchName.trim().replace(/\s+/g, '-').slice(0, 60);
    if (!cleaned || !canEdit) return;
    if (repo.branches.includes(cleaned)) {
      setBranch(cleaned);
      setNewBranchName('');
      return;
    }
    const nextBranches = [...repo.branches, cleaned].slice(0, 20);
    await updateRepositoryMeta(repo.id, { branches: nextBranches });
    onRepoUpdated({ ...repo, branches: nextBranches });
    setBranch(cleaned);
    setNewBranchName('');
    onToast(`Branch "${cleaned}" created.`);
  };

  const handleUploadFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = e.target.files;
    if (!fileList || !currentUser || !canEdit) return;
    const uploaded: RepoFile[] = [];
    for (const file of Array.from(fileList).slice(0, 10)) {
      const content = await file.text();
      const saved = await saveRepoFile({
        repo,
        user: currentUser,
        path: file.name,
        branch,
        language: detectLanguageFromFilename(file.name),
        content,
        commitMessage: `upload: add ${file.name}`,
      });
      uploaded.push(saved);
    }
    if (uploaded.length) {
      setFiles((prev) => [...uploaded, ...prev]);
      setSelectedFile(uploaded[0]);
      onToast(`Uploaded ${uploaded.length} file(s).`);
    }
    e.target.value = '';
  };

  const handleDeleteFile = async (file: RepoFile) => {
    if (!canEdit) return;
    await deleteRepoFile(repo.id, file.id);
    setFiles((prev) => prev.filter((f) => f.id !== file.id));
    if (selectedFile?.id === file.id) {
      setSelectedFile(null);
    }
    onToast(`Deleted ${file.path}`);
  };

  const handleAiReadme = async () => {
    if (!currentUser || !canEdit) {
      if (!currentUser) onRequireAuth();
      else onToast('Fork this repository first to generate and save a README.md.');
      return;
    }
    setAiBusy(true);
    try {
      const md = await requestReadmeGeneration({
        repoName: repo.name,
        description: repo.description || '',
        language: repo.language,
        files: branchFiles.map((f) => f.path),
        locale: lang,
      });
      const existingReadme = files.find(
        (f) => f.path.toLowerCase() === 'readme.md' && f.branch === branch
      );
      const saved = await saveRepoFile({
        repo,
        user: currentUser,
        existingFile: existingReadme,
        path: 'README.md',
        branch,
        language: 'markdown',
        content: md,
        commitMessage: 'docs: generate README.md with githubBob AI',
      });
      setFiles((prev) => {
        const rest = prev.filter((f) => f.id !== saved.id);
        return [saved, ...rest];
      });
      setSelectedFile(saved);
      onToast('README.md generated and committed.');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Failed to generate README.');
    } finally {
      setAiBusy(false);
    }
  };

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) {
      onRequireAuth();
      return;
    }
    if (repo.isCatalog) {
      onToast('Fork this repository to discuss in your workspace.');
      return;
    }
    if (!commentBody.trim()) return;
    const created = await addRepoComment(repo, currentUser, commentBody);
    setComments((prev) => [created, ...prev]);
    setCommentBody('');
  };

  const handleCreateIssue = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) {
      onRequireAuth();
      return;
    }
    if (repo.isCatalog || !newIssueTitle.trim()) return;
    const created = await createRepoIssue({
      repo,
      author: currentUser,
      title: newIssueTitle,
      body: newIssueBody,
      priority: 'medium',
      labels: ['triage'],
      number: issues.length + 1,
    });
    setIssues((prev) => [created, ...prev]);
    setNewIssueTitle('');
    setNewIssueBody('');
    onRepoUpdated({ ...repo, issuesCount: repo.issuesCount + 1 });
  };

  const handleCreatePr = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) {
      onRequireAuth();
      return;
    }
    if (repo.isCatalog || !newPrTitle.trim()) return;
    const created = await createRepoPullRequest({
      repo,
      author: currentUser,
      title: newPrTitle,
      body: 'Proposed changes ready for review.',
      sourceBranch: newPrSource || repo.branches[repo.branches.length - 1] || 'feat/update',
      targetBranch: repo.defaultBranch || 'main',
      number: prs.length + 1,
    });
    setPrs((prev) => [created, ...prev]);
    setNewPrTitle('');
    setNewPrSource('');
    onRepoUpdated({ ...repo, prsCount: repo.prsCount + 1 });
  };

  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isOwner || !memberUid.trim() || !memberUsername.trim()) return;
    await addRepoMember({
      repoId: repo.id,
      addedByUid: currentUser!.uid,
      memberUid: memberUid.trim(),
      memberUsername: memberUsername.trim(),
      role: memberRole,
    });
    setMembers((prev) => [
      ...prev.filter((m) => m.uid !== memberUid.trim()),
      {
        uid: memberUid.trim(),
        username: memberUsername.trim(),
        role: memberRole,
        addedBy: currentUser!.uid,
      },
    ]);
    setMemberUid('');
    setMemberUsername('');
    onToast('Collaborator added.');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Repo Header */}
      <div className="bg-[#10141d] border border-slate-800/80 rounded-xl p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <Avatar src={repo.ownerAvatarUrl} alt={repo.ownerUsername} size="md" />
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <span>@{repo.ownerUsername}</span>
                <span aria-hidden="true">/</span>
                <span>{repo.visibility === 'private' ? t.repos.privateLabel : t.repos.publicLabel}</span>
                <span aria-hidden="true">·</span>
                <span>{repo.language}</span>
              </div>
              <h1 className="text-xl sm:text-2xl font-bold text-white truncate">{repo.name}</h1>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => handleInteraction('star')}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-medium transition-colors tabular-nums whitespace-nowrap ${
                interactions.star
                  ? 'border-amber-500/50 bg-amber-500/10 text-amber-300'
                  : 'border-slate-800 bg-[#090b10] text-slate-300 hover:border-slate-700'
              }`}
            >
              <Star className="w-3.5 h-3.5" />
              <span>{interactions.star ? t.repoDetails.starred : t.repoDetails.star}</span>
              <span className="font-mono">{repo.starsCount}</span>
            </button>

            <button
              onClick={() => handleInteraction('watch')}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-medium transition-colors tabular-nums whitespace-nowrap ${
                interactions.watch
                  ? 'border-blue-500/50 bg-blue-500/10 text-blue-300'
                  : 'border-slate-800 bg-[#090b10] text-slate-300 hover:border-slate-700'
              }`}
            >
              <Eye className="w-3.5 h-3.5" />
              <span>{interactions.watch ? t.repoDetails.watching : t.repoDetails.watch}</span>
              <span className="font-mono">{repo.watchersCount}</span>
            </button>

            <button
              onClick={() => handleInteraction('like')}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-medium transition-colors tabular-nums whitespace-nowrap ${
                interactions.like
                  ? 'border-rose-500/50 bg-rose-500/10 text-rose-300'
                  : 'border-slate-800 bg-[#090b10] text-slate-300 hover:border-slate-700'
              }`}
            >
              <Heart className="w-3.5 h-3.5" />
              <span>{interactions.like ? t.repoDetails.liked : t.repoDetails.like}</span>
              <span className="font-mono">{repo.likesCount}</span>
            </button>

            <button
              onClick={() => onForkRepo(repo, files)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-800 bg-[#090b10] hover:border-slate-700 text-xs font-medium text-slate-200 transition-colors tabular-nums whitespace-nowrap"
            >
              <GitFork className="w-3.5 h-3.5" />
              <span>{t.repoDetails.fork}</span>
              <span className="font-mono">{repo.forksCount}</span>
            </button>

            <button
              onClick={() => onOpenEditor(repo, selectedFile?.path)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-xs font-medium text-white transition-colors whitespace-nowrap"
            >
              <Code2 className="w-3.5 h-3.5" />
              <span>{t.repoDetails.editInEditor}</span>
            </button>
          </div>
        </div>

        {repo.description && (
          <p className="text-sm text-slate-300">{repo.description}</p>
        )}

        {/* Branch Bar + Sub-tabs */}
        <div className="pt-3 border-t border-slate-800/70 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-1 overflow-x-auto">
            {(
              [
                ['code', t.repoDetails.tabs.code, FileCode2],
                ['commits', `${t.repoDetails.tabs.commits} (${commits.length})`, GitCommit],
                ['issues', `${t.repoDetails.tabs.issues} (${issues.length})`, MessageSquare],
                ['prs', `${t.repoDetails.tabs.prs} (${prs.length})`, GitPullRequest],
                ['comments', `${t.repoDetails.tabs.comments} (${comments.length})`, MessageSquare],
                ['access', t.repoDetails.tabs.access, ShieldCheck],
              ] as const
            ).map(([id, label, Icon]) => (
              <button
                key={id}
                onClick={() => setTab(id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  tab === id
                    ? 'bg-slate-800 text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{label}</span>
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#090b10] border border-slate-800 text-xs text-slate-200">
              <GitBranch className="w-3.5 h-3.5 text-blue-400" />
              <select
                value={branch}
                onChange={(e) => setBranch(e.target.value)}
                className="bg-transparent focus:outline-none font-mono"
              >
                {(repo.branches?.length ? repo.branches : ['main']).map((b) => (
                  <option key={b} value={b} className="bg-[#10141d]">
                    {b}
                  </option>
                ))}
              </select>
            </div>

            {canEdit && (
              <form onSubmit={handleCreateBranch} className="flex items-center gap-1.5">
                <input
                  type="text"
                  value={newBranchName}
                  onChange={(e) => setNewBranchName(e.target.value)}
                  placeholder={t.repoDetails.newBranch}
                  dir="ltr"
                  className="w-36 rounded-lg bg-[#090b10] border border-slate-800 focus:border-blue-500 focus:outline-none px-2.5 py-1.5 text-xs text-white font-mono"
                />
                <button
                  type="submit"
                  className="px-2.5 py-1.5 rounded-lg border border-slate-800 hover:border-slate-700 text-xs text-slate-300 whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </form>
            )}
          </div>
        </div>
      </div>

      {/* Tab Content */}
      {loading ? (
        <div className="bg-[#10141d] border border-slate-800 rounded-xl p-8 text-center text-sm text-slate-400">
          {t.common.loading}
        </div>
      ) : tab === 'code' ? (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* File Explorer */}
            <div className="lg:col-span-4 bg-[#10141d] border border-slate-800/80 rounded-xl overflow-hidden">
              <div className="p-3.5 border-b border-slate-800/80 flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-200">{t.editor.explorer}</span>
                {canEdit && (
                  <div className="flex items-center gap-1.5">
                    <input
                      ref={fileInputRef}
                      type="file"
                      multiple
                      className="hidden"
                      onChange={handleUploadFiles}
                    />
                    <button
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-[11px] font-medium text-slate-200"
                    >
                      <Upload className="w-3 h-3" />
                      <span>{t.repoDetails.uploadFiles}</span>
                    </button>
                    <button
                      onClick={handleAiReadme}
                      disabled={aiBusy}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-blue-600/20 hover:bg-blue-600/30 text-[11px] font-medium text-blue-300"
                    >
                      <Sparkles className="w-3 h-3" />
                      <span>{aiBusy ? '...' : 'AI README'}</span>
                    </button>
                  </div>
                )}
              </div>

              {branchFiles.length === 0 ? (
                <div className="p-6 text-xs text-slate-400">{t.repoDetails.noFiles}</div>
              ) : (
                <div className="divide-y divide-slate-800/60">
                  {branchFiles.map((f) => (
                    <div
                      key={f.id}
                      className={`px-3.5 py-2.5 flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                        selectedFile?.id === f.id
                          ? 'bg-blue-600/10 text-white'
                          : 'hover:bg-slate-800/30 text-slate-300'
                      }`}
                      onClick={() => setSelectedFile(f)}
                    >
                      <div className="flex items-center gap-2 min-w-0 font-mono text-xs" dir="ltr">
                        {f.folder ? (
                          <Folder className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                        ) : (
                          <FileCode2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        )}
                        <span className="truncate">{f.path}</span>
                      </div>
                      {canEdit && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteFile(f);
                          }}
                          className="p-1 text-slate-500 hover:text-rose-400"
                          title={t.common.delete}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Code Viewer */}
            <div className="lg:col-span-8 bg-[#10141d] border border-slate-800/80 rounded-xl overflow-hidden">
              {selectedFile ? (
                <>
                  <div className="px-4 py-3 border-b border-slate-800/80 flex items-center justify-between gap-3">
                    <span className="text-xs font-mono text-slate-200 truncate" dir="ltr">
                      {selectedFile.path}
                    </span>
                    <button
                      onClick={() => onOpenEditor(repo, selectedFile.path)}
                      className="text-xs text-blue-400 hover:underline whitespace-nowrap"
                    >
                      {t.repoDetails.editInEditor}
                    </button>
                  </div>
                  <CodeSyntax code={selectedFile.content} language={selectedFile.language} />
                </>
              ) : (
                <div className="p-8 text-center text-sm text-slate-400">
                  {t.repoDetails.noFiles}
                </div>
              )}
            </div>
          </div>

          {readmeFile && (
            <div className="bg-[#10141d] border border-slate-800/80 rounded-xl p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <h2 className="text-sm font-mono font-semibold text-white">README.md</h2>
                {canEdit && (
                  <button
                    onClick={handleAiReadme}
                    disabled={aiBusy}
                    className="inline-flex items-center gap-1.5 text-xs text-blue-400 hover:underline"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>{t.repoDetails.aiReadme}</span>
                  </button>
                )}
              </div>
              <MarkdownViewer content={readmeFile.content} />
            </div>
          )}
        </div>
      ) : tab === 'commits' ? (
        <div className="bg-[#10141d] border border-slate-800/80 rounded-xl divide-y divide-slate-800/70">
          {commits.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-400">{t.repoDetails.noCommits}</div>
          ) : (
            commits.map((c) => (
              <div key={c.id} className="p-4 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3 min-w-0">
                  <Avatar src={c.authorAvatarUrl} alt={c.authorName} size="sm" />
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-white truncate">{c.message}</p>
                    <p className="text-xs text-slate-400 tabular-nums">
                      {c.authorName} · {c.branch} · {c.filesChanged} file(s)
                    </p>
                  </div>
                </div>
                <span className="text-xs font-mono text-slate-500 whitespace-nowrap">
                  {c.dateLabel || 'committed'}
                </span>
              </div>
            ))
          )}
        </div>
      ) : tab === 'issues' ? (
        <div className="space-y-4">
          {!repo.isCatalog && currentUser && (
            <form
              onSubmit={handleCreateIssue}
              className="bg-[#10141d] border border-slate-800/80 rounded-xl p-4 space-y-3"
            >
              <input
                type="text"
                value={newIssueTitle}
                onChange={(e) => setNewIssueTitle(e.target.value)}
                placeholder="New issue title..."
                className="w-full rounded-lg bg-[#090b10] border border-slate-800 focus:border-blue-500 focus:outline-none px-3.5 py-2 text-sm text-white"
                required
              />
              <textarea
                value={newIssueBody}
                onChange={(e) => setNewIssueBody(e.target.value)}
                placeholder="Describe steps to reproduce or expected behavior..."
                rows={2}
                className="w-full rounded-lg bg-[#090b10] border border-slate-800 focus:border-blue-500 focus:outline-none px-3.5 py-2 text-sm text-white"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-xs font-medium text-white"
              >
                {t.issues.newIssue}
              </button>
            </form>
          )}

          <div className="bg-[#10141d] border border-slate-800/80 rounded-xl divide-y divide-slate-800/70">
            {issues.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-400">{t.issues.emptyIssues}</div>
            ) : (
              issues.map((iss) => (
                <div key={iss.id} className="p-4 flex items-start justify-between gap-4">
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2 text-xs text-slate-400">
                      <span className="font-mono">#{iss.number}</span>
                      <span>·</span>
                      <span
                        className={
                          iss.status === 'open' ? 'text-emerald-400 font-medium' : 'text-slate-500'
                        }
                      >
                        {iss.status}
                      </span>
                      <span>·</span>
                      <span>{iss.priority}</span>
                    </div>
                    <h3 className="text-sm font-semibold text-white">{iss.title}</h3>
                    <p className="text-xs text-slate-400">{iss.body}</p>
                  </div>
                  {canEdit && (
                    <button
                      onClick={async () => {
                        const next = iss.status === 'open' ? 'closed' : 'open';
                        await updateRepoIssueStatus(repo.id, iss.id, next);
                        setIssues((prev) =>
                          prev.map((x) => (x.id === iss.id ? { ...x, status: next } : x))
                        );
                      }}
                      className="px-3 py-1.5 rounded-lg border border-slate-800 hover:border-slate-700 text-xs text-slate-300 shrink-0"
                    >
                      {iss.status === 'open' ? t.issues.close : t.issues.reopen}
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      ) : tab === 'prs' ? (
        <div className="space-y-4">
          {!repo.isCatalog && currentUser && (
            <form
              onSubmit={handleCreatePr}
              className="bg-[#10141d] border border-slate-800/80 rounded-xl p-4 flex flex-col sm:flex-row gap-3"
            >
              <input
                type="text"
                value={newPrTitle}
                onChange={(e) => setNewPrTitle(e.target.value)}
                placeholder="Pull request title..."
                className="flex-1 rounded-lg bg-[#090b10] border border-slate-800 focus:border-blue-500 focus:outline-none px-3.5 py-2 text-sm text-white"
                required
              />
              <input
                type="text"
                value={newPrSource}
                onChange={(e) => setNewPrSource(e.target.value)}
                placeholder="source-branch"
                dir="ltr"
                className="w-40 rounded-lg bg-[#090b10] border border-slate-800 focus:border-blue-500 focus:outline-none px-3 py-2 text-sm text-white font-mono"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-xs font-medium text-white whitespace-nowrap"
              >
                {t.issues.newPr}
              </button>
            </form>
          )}

          <div className="bg-[#10141d] border border-slate-800/80 rounded-xl divide-y divide-slate-800/70">
            {prs.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-400">{t.issues.emptyPrs}</div>
            ) : (
              prs.map((pr) => (
                <div key={pr.id} className="p-4 flex items-center justify-between gap-4">
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2 text-xs text-slate-400 font-mono">
                      <span>#{pr.number}</span>
                      <span>·</span>
                      <span
                        className={
                          pr.status === 'merged'
                            ? 'text-blue-400'
                            : pr.status === 'open'
                            ? 'text-emerald-400'
                            : 'text-slate-500'
                        }
                      >
                        {pr.status}
                      </span>
                      <span>·</span>
                      <span>
                        {pr.sourceBranch} → {pr.targetBranch}
                      </span>
                    </div>
                    <h3 className="text-sm font-semibold text-white">{pr.title}</h3>
                  </div>

                  {canEdit && pr.status === 'open' && (
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        onClick={async () => {
                          await updateRepoPullRequestStatus(repo.id, pr.id, 'merged');
                          setPrs((prev) =>
                            prev.map((x) => (x.id === pr.id ? { ...x, status: 'merged' } : x))
                          );
                        }}
                        className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-xs font-medium text-white"
                      >
                        {t.issues.merge}
                      </button>
                      <button
                        onClick={async () => {
                          await updateRepoPullRequestStatus(repo.id, pr.id, 'closed');
                          setPrs((prev) =>
                            prev.map((x) => (x.id === pr.id ? { ...x, status: 'closed' } : x))
                          );
                        }}
                        className="px-3 py-1.5 rounded-lg border border-slate-800 text-xs text-slate-300"
                      >
                        {t.issues.close}
                      </button>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      ) : tab === 'comments' ? (
        <div className="space-y-4">
          <form
            onSubmit={handleAddComment}
            className="bg-[#10141d] border border-slate-800/80 rounded-xl p-4 space-y-3"
          >
            <textarea
              value={commentBody}
              onChange={(e) => setCommentBody(e.target.value)}
              placeholder={t.repoDetails.commentPlaceholder}
              rows={3}
              className="w-full rounded-lg bg-[#090b10] border border-slate-800 focus:border-blue-500 focus:outline-none px-3.5 py-2.5 text-sm text-white"
            />
            <div className="flex justify-end">
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-xs font-medium text-white"
              >
                {t.repoDetails.addComment}
              </button>
            </div>
          </form>

          <div className="bg-[#10141d] border border-slate-800/80 rounded-xl divide-y divide-slate-800/70">
            {comments.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-400">
                {t.repoDetails.noComments}
              </div>
            ) : (
              comments.map((cm) => (
                <div key={cm.id} className="p-4 flex items-start gap-3">
                  <Avatar src={cm.authorAvatarUrl} alt={cm.authorName} size="sm" />
                  <div className="space-y-1">
                    <span className="text-xs font-semibold text-white">{cm.authorName}</span>
                    <p className="text-sm text-slate-300 leading-relaxed">{cm.body}</p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      ) : (
        /* Role-based Access Control Tab */
        <div className="space-y-4">
          {isOwner && !repo.isCatalog && (
            <form
              onSubmit={handleAddMember}
              className="bg-[#10141d] border border-slate-800/80 rounded-xl p-4 flex flex-col sm:flex-row gap-3"
            >
              <input
                type="text"
                value={memberUid}
                onChange={(e) => setMemberUid(e.target.value)}
                placeholder={t.repoDetails.memberUidPlaceholder}
                dir="ltr"
                className="flex-1 rounded-lg bg-[#090b10] border border-slate-800 px-3 py-2 text-xs text-white font-mono"
                required
              />
              <input
                type="text"
                value={memberUsername}
                onChange={(e) => setMemberUsername(e.target.value)}
                placeholder={t.repoDetails.memberUserPlaceholder}
                dir="ltr"
                className="w-40 rounded-lg bg-[#090b10] border border-slate-800 px-3 py-2 text-xs text-white"
                required
              />
              <select
                value={memberRole}
                onChange={(e) =>
                  setMemberRole(e.target.value as 'admin' | 'maintainer' | 'contributor')
                }
                className="rounded-lg bg-[#090b10] border border-slate-800 px-3 py-2 text-xs text-white"
              >
                <option value="contributor">{t.repoDetails.roleContributor}</option>
                <option value="maintainer">{t.repoDetails.roleMaintainer}</option>
                <option value="admin">{t.repoDetails.roleAdmin}</option>
              </select>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-xs font-medium text-white whitespace-nowrap"
              >
                {t.repoDetails.addMember}
              </button>
            </form>
          )}

          <div className="bg-[#10141d] border border-slate-800/80 rounded-xl divide-y divide-slate-800/70">
            <div className="p-4 flex items-center justify-between">
              <div className="text-sm font-medium text-white">@{repo.ownerUsername}</div>
              <span className="text-xs text-blue-400 font-mono">Owner</span>
            </div>
            {members.map((m) => (
              <div key={m.uid} className="p-4 flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-medium text-white">@{m.username}</p>
                  <p className="text-xs text-slate-500 font-mono">{m.uid}</p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-xs text-slate-300 font-mono">{m.role}</span>
                  {isOwner && (
                    <button
                      onClick={async () => {
                        await removeRepoMember(repo.id, m.uid);
                        setMembers((prev) => prev.filter((x) => x.uid !== m.uid));
                      }}
                      className="text-slate-500 hover:text-rose-400"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
