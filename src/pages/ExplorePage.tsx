import React, { useMemo, useState } from 'react';
import { ArrowRight, Code2, GitCommit, GitFork, Search, Star } from 'lucide-react';
import { HERO_WORKSPACE_IMAGE } from '../data/seedCatalog';
import { getCopy } from '../i18n/translations';
import { ActivityEvent, Language, PageId, Repository } from '../types';
import { Avatar } from '../components/Avatar';
import { RepoCard } from '../components/RepoCard';
import { PWAInstallButton } from '../components/PWAInstallButton';

interface ExplorePageProps {
  lang: Language;
  repos: Repository[];
  activities: ActivityEvent[];
  onOpenRepo: (repo: Repository) => void;
  onOpenEditor: (repo: Repository) => void;
  onForkRepo: (repo: Repository) => void;
  onNavigate: (page: PageId) => void;
}

const LANG_FILTERS = ['All', 'TypeScript', 'React', 'Python', 'Rust', 'Go'];

export const ExplorePage: React.FC<ExplorePageProps> = ({
  lang,
  repos,
  activities,
  onOpenRepo,
  onOpenEditor,
  onForkRepo,
  onNavigate,
}) => {
  const t = getCopy(lang);
  const [query, setQuery] = useState('');
  const [selectedLang, setSelectedLang] = useState('All');

  const filteredRepos = useMemo(() => {
    const q = query.trim().toLowerCase();
    return repos
      .filter((r) => r.visibility === 'public')
      .filter((r) => selectedLang === 'All' || r.language.toLowerCase() === selectedLang.toLowerCase())
      .filter(
        (r) =>
          !q ||
          r.name.toLowerCase().includes(q) ||
          r.ownerUsername.toLowerCase().includes(q) ||
          (r.description || '').toLowerCase().includes(q) ||
          (r.topics || []).some((tp) => tp.toLowerCase().includes(q))
      );
  }, [repos, query, selectedLang]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-8">
      {/* Hero Banner with measured scrim and single focal anchor */}
      <section className="relative overflow-hidden rounded-2xl border border-slate-800/80 bg-[#10141d]">
        <img
          src={HERO_WORKSPACE_IMAGE}
          alt="githubBob developer workspace"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover opacity-55"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#090b10] via-[#090b10]/85 to-[#090b10]/45" />

        <div className="relative z-10 p-6 sm:p-10 lg:p-12 max-w-2xl space-y-5">
          <h1
            className="text-3xl sm:text-4xl font-bold text-white tracking-tight leading-tight"
            style={{ textWrap: 'balance' }}
          >
            {t.explore.heroTitle}
          </h1>
          <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-xl">
            {t.explore.heroSubtitle}
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              onClick={() => onNavigate('editor')}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-sm font-medium text-white transition-colors whitespace-nowrap"
            >
              <Code2 className="w-4 h-4" />
              <span>{t.explore.startCoding}</span>
            </button>
            <button
              onClick={() => onNavigate('trending')}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg border border-slate-700/80 bg-[#090b10]/70 hover:bg-slate-800 text-sm font-medium text-slate-200 transition-colors whitespace-nowrap"
            >
              <span>{t.explore.browseTrending}</span>
              <ArrowRight className="w-4 h-4 rtl:rotate-180" />
            </button>
            <PWAInstallButton label={t.common.installApp} />
          </div>
        </div>
      </section>

      {/* Search & Language Filter Controls */}
      <section className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-500 absolute start-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.explore.searchPlaceholder}
            className="w-full rounded-lg bg-[#10141d] border border-slate-800 focus:border-blue-500 focus:outline-none ps-10 pe-4 py-2.5 text-sm text-white placeholder:text-slate-500"
          />
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#10141d] border border-slate-800 rounded-lg overflow-x-auto">
          {LANG_FILTERS.map((l) => (
            <button
              key={l}
              onClick={() => setSelectedLang(l)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                selectedLang === l
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {l === 'All' ? t.explore.allLanguages : l}
            </button>
          ))}
        </div>
      </section>

      {/* Main Content Split: Repositories + Community Feed */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-8 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-white">{t.explore.featuredTitle}</h2>
            <span className="text-xs text-slate-400 font-mono tabular-nums">
              {filteredRepos.length}
            </span>
          </div>

          {filteredRepos.length === 0 ? (
            <div className="bg-[#10141d] border border-slate-800 rounded-xl p-8 text-center text-sm text-slate-400">
              {t.explore.emptySearch}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredRepos.map((repo) => (
                <RepoCard
                  key={repo.id}
                  repo={repo}
                  lang={lang}
                  onOpenRepo={onOpenRepo}
                  onOpenEditor={onOpenEditor}
                  onForkRepo={onForkRepo}
                  onSelectTopic={(topic) => setQuery(topic)}
                />
              ))}
            </div>
          )}
        </div>

        <aside className="lg:col-span-4 space-y-4">
          <h2 className="text-lg font-semibold text-white">{t.explore.activityTitle}</h2>
          <div className="bg-[#10141d] border border-slate-800/80 rounded-xl divide-y divide-slate-800/70">
            {activities.slice(0, 8).map((act) => {
              const targetRepo = repos.find((r) => r.id === act.repoId);
              return (
                <div key={act.id} className="p-4 flex items-start gap-3">
                  <Avatar src={act.actorAvatarUrl} alt={act.actorName} size="sm" />
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-white truncate">
                        {act.actorName}
                      </span>
                      <span className="text-[11px] text-slate-500 whitespace-nowrap">
                        {act.dateLabel || 'recent'}
                      </span>
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed">{act.summary}</p>
                    <button
                      onClick={() => targetRepo && onOpenRepo(targetRepo)}
                      className="inline-flex items-center gap-1.5 text-xs font-mono text-blue-400 hover:underline truncate max-w-full"
                    >
                      {act.type === 'fork' ? (
                        <GitFork className="w-3 h-3 shrink-0" />
                      ) : act.type === 'star' ? (
                        <Star className="w-3 h-3 shrink-0" />
                      ) : (
                        <GitCommit className="w-3 h-3 shrink-0" />
                      )}
                      <span className="truncate">{act.repoName}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </aside>
      </section>
    </div>
  );
};
