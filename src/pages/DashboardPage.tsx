import React, { useState } from 'react';
import { Code2, FolderPlus, Plus, Sparkles } from 'lucide-react';
import { getCopy } from '../i18n/translations';
import { ActivityEvent, Language, PageId, RepoIssue, Repository, UserProfile } from '../types';
import { RepoCard } from '../components/RepoCard';
import { Avatar } from '../components/Avatar';

interface DashboardPageProps {
  lang: Language;
  currentUser: UserProfile | null;
  myRepos: Repository[];
  issues: RepoIssue[];
  activities: ActivityEvent[];
  onOpenNewRepo: () => void;
  onOpenRepo: (repo: Repository) => void;
  onOpenEditor: (repo: Repository) => void;
  onNavigate: (page: PageId) => void;
  onSeedWorkspace: () => Promise<void>;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({
  lang,
  currentUser,
  myRepos,
  issues,
  activities,
  onOpenNewRepo,
  onOpenRepo,
  onOpenEditor,
  onNavigate,
  onSeedWorkspace,
}) => {
  const t = getCopy(lang);
  const [seeding, setSeeding] = useState(false);
  const [seedDone, setSeedDone] = useState(false);

  if (!currentUser) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center space-y-4">
        <h1 className="text-2xl font-bold text-white">{t.dashboard.title}</h1>
        <p className="text-sm text-slate-400">{t.repoDetails.signInToInteract}</p>
        <button
          onClick={() => onNavigate('auth')}
          className="px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-sm font-medium text-white transition-colors"
        >
          {t.nav.signIn}
        </button>
      </div>
    );
  }

  const totalStars = myRepos.reduce((sum, r) => sum + (r.starsCount || 0), 0);
  const openIssuesCount = issues.filter(
    (i) => i.ownerId === currentUser.uid && i.status === 'open'
  ).length;

  const handleSeed = async () => {
    setSeeding(true);
    try {
      await onSeedWorkspace();
      setSeedDone(true);
    } finally {
      setSeeding(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">{t.dashboard.title}</h1>
          <p className="text-sm text-slate-400 mt-1">{t.dashboard.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={onOpenNewRepo}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-xs font-medium text-white transition-colors whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>{t.nav.newRepo}</span>
          </button>
          <button
            onClick={() => onNavigate('editor')}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-800 bg-[#10141d] hover:border-slate-700 text-xs font-medium text-slate-200 transition-colors whitespace-nowrap"
          >
            <Code2 className="w-4 h-4" />
            <span>{t.nav.editor}</span>
          </button>
          {myRepos.length === 0 && !seedDone && (
            <button
              onClick={handleSeed}
              disabled={seeding}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-blue-500/40 bg-blue-600/10 hover:bg-blue-600/20 text-xs font-medium text-blue-300 transition-colors whitespace-nowrap"
            >
              <Sparkles className="w-4 h-4" />
              <span>{seeding ? t.common.loading : t.dashboard.seedWorkspace}</span>
            </button>
          )}
        </div>
      </div>

      {seedDone && (
        <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/30 px-4 py-3 text-sm text-emerald-300">
          {t.dashboard.seedingDone}
        </div>
      )}

      {/* 4-column KPI Strip with Tabular Numerals */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: t.dashboard.statRepos, value: myRepos.length },
          { label: t.dashboard.statStars, value: totalStars },
          { label: t.dashboard.statIssues, value: openIssuesCount },
          { label: t.dashboard.statFollowers, value: currentUser.followersCount || 0 },
        ].map((stat) => (
          <div
            key={stat.label}
            className="bg-[#10141d] border border-slate-800/80 rounded-xl p-5 space-y-1"
          >
            <span className="text-xs text-slate-400">{stat.label}</span>
            <p className="text-2xl font-bold text-white tabular-nums font-mono">
              {stat.value}
            </p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-8 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-white">{t.dashboard.recentRepos}</h2>
            <button
              onClick={() => onNavigate('repositories')}
              className="text-xs text-blue-400 hover:underline"
            >
              {t.nav.repositories}
            </button>
          </div>

          {myRepos.length === 0 ? (
            <div className="bg-[#10141d] border border-slate-800 rounded-xl p-8 text-center space-y-4">
              <FolderPlus className="w-8 h-8 text-slate-500 mx-auto" />
              <p className="text-sm text-slate-400">{t.dashboard.noReposYet}</p>
              <button
                onClick={onOpenNewRepo}
                className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-xs font-medium text-white"
              >
                {t.repos.createBtn}
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {myRepos.slice(0, 6).map((repo) => (
                <RepoCard
                  key={repo.id}
                  repo={repo}
                  lang={lang}
                  onOpenRepo={onOpenRepo}
                  onOpenEditor={onOpenEditor}
                />
              ))}
            </div>
          )}
        </div>

        <aside className="lg:col-span-4 space-y-4">
          <h2 className="text-lg font-semibold text-white">{t.dashboard.recentActivity}</h2>
          <div className="bg-[#10141d] border border-slate-800/80 rounded-xl divide-y divide-slate-800/70">
            {activities.slice(0, 6).map((act) => (
              <div key={act.id} className="p-4 flex items-start gap-3">
                <Avatar src={act.actorAvatarUrl} alt={act.actorName} size="sm" />
                <div className="min-w-0 space-y-1">
                  <p className="text-xs font-medium text-white truncate">{act.repoName}</p>
                  <p className="text-xs text-slate-400 leading-relaxed">{act.summary}</p>
                </div>
              </div>
            ))}
          </div>
        </aside>
      </div>
    </div>
  );
};
