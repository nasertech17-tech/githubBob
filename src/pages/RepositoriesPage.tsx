import React, { useMemo, useState } from 'react';
import { Plus, Search, Trash2 } from 'lucide-react';
import { getCopy } from '../i18n/translations';
import { Language, PageId, Repository, UserProfile } from '../types';
import { RepoCard } from '../components/RepoCard';

interface RepositoriesPageProps {
  lang: Language;
  currentUser: UserProfile | null;
  myRepos: Repository[];
  onOpenNewRepo: () => void;
  onOpenRepo: (repo: Repository) => void;
  onOpenEditor: (repo: Repository) => void;
  onDeleteRepo: (repoId: string) => Promise<void>;
  onNavigate: (page: PageId) => void;
}

export const RepositoriesPage: React.FC<RepositoriesPageProps> = ({
  lang,
  currentUser,
  myRepos,
  onOpenNewRepo,
  onOpenRepo,
  onOpenEditor,
  onDeleteRepo,
  onNavigate,
}) => {
  const t = getCopy(lang);
  const [filter, setFilter] = useState<'all' | 'public' | 'private' | 'forked'>('all');
  const [query, setQuery] = useState('');
  const [confirmId, setConfirmId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return myRepos
      .filter((r) => {
        if (filter === 'public') return r.visibility === 'public';
        if (filter === 'private') return r.visibility === 'private';
        if (filter === 'forked') return Boolean(r.forkedFromId);
        return true;
      })
      .filter(
        (r) =>
          !q ||
          r.name.toLowerCase().includes(q) ||
          (r.description || '').toLowerCase().includes(q)
      );
  }, [myRepos, filter, query]);

  if (!currentUser) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center space-y-4">
        <h1 className="text-2xl font-bold text-white">{t.repos.title}</h1>
        <p className="text-sm text-slate-400">{t.repoDetails.signInToInteract}</p>
        <button
          onClick={() => onNavigate('auth')}
          className="px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-sm font-medium text-white"
        >
          {t.nav.signIn}
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">{t.repos.title}</h1>
          <p className="text-sm text-slate-400 mt-1">{t.repos.subtitle}</p>
        </div>

        <button
          onClick={onOpenNewRepo}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-sm font-medium text-white transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>{t.repos.createBtn}</span>
        </button>
      </div>

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-500 absolute start-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.explore.searchPlaceholder}
            className="w-full rounded-lg bg-[#10141d] border border-slate-800 focus:border-blue-500 focus:outline-none ps-10 pe-4 py-2 text-sm text-white placeholder:text-slate-500"
          />
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#10141d] border border-slate-800 rounded-lg overflow-x-auto">
          {(
            [
              ['all', t.repos.filterAll],
              ['public', t.repos.filterPublic],
              ['private', t.repos.filterPrivate],
              ['forked', t.repos.filterForked],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              onClick={() => setFilter(key)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                filter === key
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-[#10141d] border border-slate-800 rounded-xl p-10 text-center text-sm text-slate-400">
          {t.repos.empty}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((repo) => (
            <div key={repo.id} className="space-y-2">
              <RepoCard
                repo={repo}
                lang={lang}
                onOpenRepo={onOpenRepo}
                onOpenEditor={onOpenEditor}
              />
              <div className="flex items-center justify-end gap-2 px-1">
                {confirmId === repo.id ? (
                  <div className="flex items-center gap-2 text-xs">
                    <span className="text-rose-400">{t.repos.confirmDelete}</span>
                    <button
                      onClick={async () => {
                        await onDeleteRepo(repo.id);
                        setConfirmId(null);
                      }}
                      className="px-2.5 py-1 rounded bg-rose-600 hover:bg-rose-500 text-white font-medium"
                    >
                      {t.repos.deleteRepo}
                    </button>
                    <button
                      onClick={() => setConfirmId(null)}
                      className="px-2.5 py-1 rounded bg-slate-800 text-slate-300"
                    >
                      {t.common.cancel}
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => setConfirmId(repo.id)}
                    className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-rose-400 transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>{t.repos.deleteRepo}</span>
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
