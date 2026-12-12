import React, { useMemo, useState } from 'react';
import { Code2, Flame, GitFork, Star } from 'lucide-react';
import { getCopy } from '../i18n/translations';
import { Language, Repository } from '../types';
import { Avatar } from '../components/Avatar';

interface TrendingPageProps {
  lang: Language;
  repos: Repository[];
  onOpenRepo: (repo: Repository) => void;
  onOpenEditor: (repo: Repository) => void;
  onForkRepo: (repo: Repository) => void;
}

export const TrendingPage: React.FC<TrendingPageProps> = ({
  lang,
  repos,
  onOpenRepo,
  onOpenEditor,
  onForkRepo,
}) => {
  const t = getCopy(lang);
  const [period, setPeriod] = useState<'today' | 'week' | 'month'>('week');
  const [langFilter, setLangFilter] = useState('All');

  const languages = useMemo(() => {
    const set = new Set(repos.map((r) => r.language).filter(Boolean));
    return ['All', ...Array.from(set)];
  }, [repos]);

  const ranked = useMemo(() => {
    const mult = period === 'today' ? 1 : period === 'week' ? 1.2 : 1.5;
    return repos
      .filter((r) => r.visibility === 'public')
      .filter((r) => langFilter === 'All' || r.language === langFilter)
      .slice()
      .sort(
        (a, b) =>
          (b.starsCount + b.forksCount * 2 + b.likesCount) * mult -
          (a.starsCount + a.forksCount * 2 + a.likesCount) * mult
      );
  }, [repos, period, langFilter]);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2.5">
            <Flame className="w-6 h-6 text-blue-500" />
            <span>{t.trending.title}</span>
          </h1>
          <p className="text-sm text-slate-400 mt-1">{t.trending.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1 p-1 bg-[#10141d] border border-slate-800 rounded-lg">
            {(
              [
                ['today', t.trending.today],
                ['week', t.trending.week],
                ['month', t.trending.month],
              ] as const
            ).map(([k, label]) => (
              <button
                key={k}
                onClick={() => setPeriod(k)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                  period === k
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <select
            value={langFilter}
            onChange={(e) => setLangFilter(e.target.value)}
            className="rounded-lg bg-[#10141d] border border-slate-800 px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-blue-500"
          >
            {languages.map((l) => (
              <option key={l} value={l}>
                {l === 'All' ? t.explore.allLanguages : l}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="bg-[#10141d] border border-slate-800/80 rounded-xl divide-y divide-slate-800/70">
        {ranked.map((repo, idx) => (
          <div
            key={repo.id}
            className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-800/20 transition-colors"
          >
            <div className="flex items-start gap-4 min-w-0">
              <span className="text-sm font-mono text-slate-500 tabular-nums pt-0.5 w-7 shrink-0">
                {String(idx + 1).padStart(2, '0')}.
              </span>
              <Avatar src={repo.ownerAvatarUrl} alt={repo.ownerUsername} size="md" />
              <div className="min-w-0 space-y-1">
                <button
                  onClick={() => onOpenRepo(repo)}
                  className="text-base font-semibold text-white hover:text-blue-400 transition-colors text-start block truncate"
                >
                  {repo.ownerUsername} / {repo.name}
                </button>
                <p className="text-sm text-slate-400 line-clamp-2">{repo.description}</p>
                <div className="flex items-center gap-2 text-xs text-slate-400 tabular-nums pt-1">
                  <span className="text-slate-200 font-medium">{repo.language}</span>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1">
                    <Star className="w-3.5 h-3.5 text-amber-400" />
                    {repo.starsCount}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1">
                    <GitFork className="w-3.5 h-3.5 text-slate-400" />
                    {repo.forksCount}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0 sm:ms-4">
              <button
                onClick={() => onForkRepo(repo)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-800 hover:border-slate-700 text-xs font-medium text-slate-300 transition-colors whitespace-nowrap"
              >
                <GitFork className="w-3.5 h-3.5" />
                <span>{t.repoDetails.fork}</span>
              </button>
              <button
                onClick={() => onOpenEditor(repo)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-xs font-medium text-white transition-colors whitespace-nowrap"
              >
                <Code2 className="w-3.5 h-3.5" />
                <span>{t.repos.openEditor}</span>
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
