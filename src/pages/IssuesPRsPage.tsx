import React, { useMemo, useState } from 'react';
import { GitMerge, GitPullRequest, Plus, Sparkles, X } from 'lucide-react';
import { getCopy } from '../i18n/translations';
import { requestIssueTriage } from '../services/aiService';
import {
  createRepoIssue,
  createRepoPullRequest,
  updateRepoIssueStatus,
  updateRepoPullRequestStatus,
} from '../services/firestoreService';
import { Language, RepoIssue, RepoPullRequest, Repository, UserProfile } from '../types';

interface IssuesPRsPageProps {
  lang: Language;
  currentUser: UserProfile | null;
  repos: Repository[];
  issues: RepoIssue[];
  prs: RepoPullRequest[];
  onIssueCreated: (iss: RepoIssue) => void;
  onIssueUpdated: (id: string, status: 'open' | 'closed') => void;
  onPrCreated: (pr: RepoPullRequest) => void;
  onPrUpdated: (id: string, status: 'merged' | 'closed') => void;
  onRequireAuth: () => void;
  onToast: (msg: string) => void;
}

export const IssuesPRsPage: React.FC<IssuesPRsPageProps> = ({
  lang,
  currentUser,
  repos,
  issues,
  prs,
  onIssueCreated,
  onIssueUpdated,
  onPrCreated,
  onPrUpdated,
  onRequireAuth,
  onToast,
}) => {
  const t = getCopy(lang);
  const [activeTab, setActiveTab] = useState<'issues' | 'prs'>('issues');
  const [statusFilter, setStatusFilter] = useState<'all' | 'open' | 'closed' | 'merged'>('all');
  const [modalOpen, setModalOpen] = useState(false);

  const writableRepos = useMemo(
    () => repos.filter((r) => !r.isCatalog && currentUser && r.ownerId === currentUser.uid),
    [repos, currentUser]
  );

  const [targetRepoId, setTargetRepoId] = useState(writableRepos[0]?.id || '');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [priority, setPriority] = useState<'low' | 'medium' | 'high'>('medium');
  const [sourceBranch, setSourceBranch] = useState('feat/update');
  const [aiDiagnosis, setAiDiagnosis] = useState('');
  const [aiBusy, setAiBusy] = useState(false);

  const filteredIssues = useMemo(
    () =>
      issues.filter((i) => statusFilter === 'all' || i.status === statusFilter),
    [issues, statusFilter]
  );

  const filteredPrs = useMemo(
    () =>
      prs.filter((p) => statusFilter === 'all' || p.status === statusFilter),
    [prs, statusFilter]
  );

  const handleOpenModal = () => {
    if (!currentUser) {
      onRequireAuth();
      return;
    }
    if (!writableRepos.length) {
      onToast(
        lang === 'ar'
          ? 'أنشئ مستودعاً أو انسخه أولاً لإنشاء المشكلات وطلبات الدمج.'
          : 'Create or fork a repository first to track issues and pull requests.'
      );
      return;
    }
    setTargetRepoId(writableRepos[0].id);
    setAiDiagnosis('');
    setModalOpen(true);
  };

  const handleAiTriage = async () => {
    if (!title.trim()) return;
    setAiBusy(true);
    try {
      const res = await requestIssueTriage({ title, body, locale: lang });
      if (res.priority === 'low' || res.priority === 'medium' || res.priority === 'high') {
        setPriority(res.priority);
      }
      setAiDiagnosis(res.diagnosis || '');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'AI triage failed.');
    } finally {
      setAiBusy(false);
    }
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const repo = writableRepos.find((r) => r.id === targetRepoId);
    if (!repo || !currentUser || !title.trim()) return;

    if (activeTab === 'issues') {
      const created = await createRepoIssue({
        repo,
        author: currentUser,
        title,
        body: aiDiagnosis ? `${body}\n\nAI Diagnosis: ${aiDiagnosis}` : body,
        priority,
        labels: [priority],
        number: issues.length + 1,
      });
      onIssueCreated(created);
    } else {
      const created = await createRepoPullRequest({
        repo,
        author: currentUser,
        title,
        body,
        sourceBranch: sourceBranch.trim() || 'feat/update',
        targetBranch: repo.defaultBranch || 'main',
        number: prs.length + 1,
      });
      onPrCreated(created);
    }
    setTitle('');
    setBody('');
    setModalOpen(false);
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">{t.issues.title}</h1>
          <p className="text-sm text-slate-400 mt-1">{t.issues.subtitle}</p>
        </div>
        <button
          onClick={handleOpenModal}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-sm font-medium text-white whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>{activeTab === 'issues' ? t.issues.newIssue : t.issues.newPr}</span>
        </button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-[#10141d] border border-slate-800 rounded-lg">
          <button
            onClick={() => {
              setActiveTab('issues');
              setStatusFilter('all');
            }}
            className={`px-3.5 py-1.5 rounded-md text-xs font-medium ${
              activeTab === 'issues' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            {t.issues.tabIssues} ({issues.length})
          </button>
          <button
            onClick={() => {
              setActiveTab('prs');
              setStatusFilter('all');
            }}
            className={`px-3.5 py-1.5 rounded-md text-xs font-medium ${
              activeTab === 'prs' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            {t.issues.tabPrs} ({prs.length})
          </button>
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#10141d] border border-slate-800 rounded-lg">
          {(['all', 'open', 'closed', ...(activeTab === 'prs' ? ['merged'] : [])] as const).map(
            (st) => (
              <button
                key={st}
                onClick={() => setStatusFilter(st as typeof statusFilter)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium ${
                  statusFilter === st
                    ? 'bg-slate-800 text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {st === 'all'
                  ? t.issues.filterAll
                  : st === 'open'
                  ? t.issues.filterOpen
                  : st === 'merged'
                  ? t.issues.filterMerged
                  : t.issues.filterClosed}
              </button>
            )
          )}
        </div>
      </div>

      {activeTab === 'issues' ? (
        <div className="bg-[#10141d] border border-slate-800/80 rounded-xl divide-y divide-slate-800/70">
          {filteredIssues.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-400">{t.issues.emptyIssues}</div>
          ) : (
            filteredIssues.map((iss) => {
              const canManage =
                currentUser &&
                !iss.repoId.startsWith('cat_') &&
                (iss.ownerId === currentUser.uid || iss.authorId === currentUser.uid);

              return (
                <div key={iss.id} className="p-4 flex items-start justify-between gap-4">
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2 text-xs text-slate-400">
                      <span className="font-mono">{iss.repoName}</span>
                      <span>·</span>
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
                      <span
                        className={
                          iss.priority === 'high'
                            ? 'text-rose-400'
                            : iss.priority === 'medium'
                            ? 'text-amber-400'
                            : 'text-slate-400'
                        }
                      >
                        {iss.priority}
                      </span>
                    </div>
                    <h3 className="text-sm font-semibold text-white">{iss.title}</h3>
                    <p className="text-xs text-slate-400 line-clamp-2">{iss.body}</p>
                  </div>

                  {canManage && (
                    <button
                      onClick={async () => {
                        const next = iss.status === 'open' ? 'closed' : 'open';
                        await updateRepoIssueStatus(iss.repoId, iss.id, next);
                        onIssueUpdated(iss.id, next);
                      }}
                      className="px-3 py-1.5 rounded-lg border border-slate-800 hover:border-slate-700 text-xs text-slate-300 shrink-0"
                    >
                      {iss.status === 'open' ? t.issues.close : t.issues.reopen}
                    </button>
                  )}
                </div>
              );
            })
          )}
        </div>
      ) : (
        <div className="bg-[#10141d] border border-slate-800/80 rounded-xl divide-y divide-slate-800/70">
          {filteredPrs.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-400">{t.issues.emptyPrs}</div>
          ) : (
            filteredPrs.map((pr) => {
              const canManage =
                currentUser &&
                !pr.repoId.startsWith('cat_') &&
                pr.ownerId === currentUser.uid &&
                pr.status === 'open';

              return (
                <div key={pr.id} className="p-4 flex items-center justify-between gap-4">
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2 text-xs text-slate-400 font-mono">
                      <span>{pr.repoName}</span>
                      <span>·</span>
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
                    <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                      {pr.status === 'merged' ? (
                        <GitMerge className="w-4 h-4 text-blue-400 shrink-0" />
                      ) : (
                        <GitPullRequest className="w-4 h-4 text-emerald-400 shrink-0" />
                      )}
                      <span className="truncate">{pr.title}</span>
                    </h3>
                  </div>

                  {canManage && (
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        onClick={async () => {
                          await updateRepoPullRequestStatus(pr.repoId, pr.id, 'merged');
                          onPrUpdated(pr.id, 'merged');
                        }}
                        className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-xs font-medium text-white"
                      >
                        {t.issues.merge}
                      </button>
                      <button
                        onClick={async () => {
                          await updateRepoPullRequestStatus(pr.repoId, pr.id, 'closed');
                          onPrUpdated(pr.id, 'closed');
                        }}
                        className="px-3 py-1.5 rounded-lg border border-slate-800 text-xs text-slate-300"
                      >
                        {t.issues.close}
                      </button>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Modal for New Issue / New PR */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
          <div className="w-full max-w-lg bg-[#10141d] border border-slate-800 rounded-xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-white">
                {activeTab === 'issues' ? t.issues.newIssue : t.issues.newPr}
              </h2>
              <button
                onClick={() => setModalOpen(false)}
                className="p-2 text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} className="space-y-4">
              <select
                value={targetRepoId}
                onChange={(e) => setTargetRepoId(e.target.value)}
                className="w-full rounded-lg bg-[#090b10] border border-slate-800 px-3 py-2 text-sm text-white"
              >
                {writableRepos.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
              </select>

              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Title..."
                className="w-full rounded-lg bg-[#090b10] border border-slate-800 px-3.5 py-2.5 text-sm text-white"
                required
              />

              <textarea
                value={body}
                onChange={(e) => setBody(e.target.value)}
                rows={3}
                placeholder="Description..."
                className="w-full rounded-lg bg-[#090b10] border border-slate-800 px-3.5 py-2.5 text-sm text-white"
              />

              {activeTab === 'issues' ? (
                <div className="flex items-center justify-between gap-3">
                  <select
                    value={priority}
                    onChange={(e) =>
                      setPriority(e.target.value as 'low' | 'medium' | 'high')
                    }
                    className="rounded-lg bg-[#090b10] border border-slate-800 px-3 py-2 text-xs text-white"
                  >
                    <option value="low">{t.issues.low}</option>
                    <option value="medium">{t.issues.medium}</option>
                    <option value="high">{t.issues.high}</option>
                  </select>

                  <button
                    type="button"
                    onClick={handleAiTriage}
                    disabled={aiBusy || !title.trim()}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-blue-500/40 bg-blue-600/10 text-xs font-medium text-blue-300"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>{aiBusy ? t.common.loading : t.issues.aiTriage}</span>
                  </button>
                </div>
              ) : (
                <input
                  type="text"
                  value={sourceBranch}
                  onChange={(e) => setSourceBranch(e.target.value)}
                  placeholder={t.issues.sourceBranch}
                  dir="ltr"
                  className="w-full rounded-lg bg-[#090b10] border border-slate-800 px-3.5 py-2 text-xs text-white font-mono"
                />
              )}

              {aiDiagnosis && (
                <p className="text-xs text-blue-300 bg-blue-600/10 border border-blue-500/20 rounded-lg p-3">
                  {aiDiagnosis}
                </p>
              )}

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 text-xs text-slate-300"
                >
                  {t.common.cancel}
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-xs font-medium text-white"
                >
                  {t.common.create}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
