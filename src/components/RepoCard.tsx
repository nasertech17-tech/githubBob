import React from 'react';
import { GitFork, Lock, Globe, Star, Code2 } from 'lucide-react';
import { Language, Repository } from '../types';
import { getCopy } from '../i18n/translations';
import { Avatar } from './Avatar';

interface RepoCardProps {
  repo: Repository;
  lang: Language;
  onOpenRepo: (repo: Repository) => void;
  onOpenEditor: (repo: Repository) => void;
  onForkRepo?: (repo: Repository) => void;
  onSelectTopic?: (topic: string) => void;
}

export const RepoCard: React.FC<RepoCardProps> = ({
  repo,
  lang,
  onOpenRepo,
  onOpenEditor,
  onForkRepo,
  onSelectTopic,
}) => {
  const t = getCopy(lang);

  return (
    <article className="bg-[#10141d] border border-slate-800/80 hover:border-slate-700 rounded-xl p-5 flex flex-col justify-between gap-4 transition-colors">
      <div className="space-y-2.5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <Avatar src={repo.ownerAvatarUrl} alt={repo.ownerUsername} size="sm" />
            <button
              onClick={() => onOpenRepo(repo)}
              className="text-start min-w-0 group"
            >
              <span className="text-xs text-slate-400 block truncate">
                @{repo.ownerUsername}
              </span>
              <h3 className="text-base font-semibold text-white group-hover:text-blue-400 transition-colors truncate">
                {repo.name}
              </h3>
            </button>
          </div>

          <span className="inline-flex items-center gap-1 text-xs text-slate-400 whitespace-nowrap shrink-0">
            {repo.visibility === 'private' ? (
              <Lock className="w-3.5 h-3.5 text-amber-400" />
            ) : (
              <Globe className="w-3.5 h-3.5 text-slate-500" />
            )}
            <span>{repo.visibility === 'private' ? t.repos.privateLabel : t.repos.publicLabel}</span>
          </span>
        </div>

        {repo.forkedFromName && (
          <p className="text-xs text-slate-500 flex items-center gap-1.5">
            <GitFork className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">
              {t.repos.forkedFrom} {repo.forkedFromName}
            </span>
          </p>
        )}

        <p className="text-sm text-slate-300 leading-relaxed line-clamp-2">
          {repo.description || '—'}
        </p>

        {repo.topics && repo.topics.length > 0 && (
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-400 font-mono">
            {repo.topics.slice(0, 4).map((topic) => (
              <button
                key={topic}
                onClick={() => onSelectTopic?.(topic)}
                className="hover:text-blue-400 transition-colors whitespace-nowrap"
              >
                #{topic}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="pt-3 border-t border-slate-800/70 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs text-slate-400 tabular-nums flex-wrap">
          <span className="text-slate-200 font-medium">{repo.language || 'Code'}</span>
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
          {repo.updatedLabel && (
            <>
              <span aria-hidden="true">·</span>
              <span>{repo.updatedLabel}</span>
            </>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {onForkRepo && (
            <button
              onClick={() => onForkRepo(repo)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-800 hover:border-slate-700 hover:bg-slate-800/60 text-xs font-medium text-slate-300 transition-colors whitespace-nowrap shrink-0"
              title={t.repoDetails.fork}
            >
              <GitFork className="w-3.5 h-3.5" />
              <span>{t.repoDetails.fork}</span>
            </button>
          )}
          <button
            onClick={() => onOpenEditor(repo)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-800/80 hover:bg-blue-600 text-xs font-medium text-slate-100 transition-colors whitespace-nowrap shrink-0"
          >
            <Code2 className="w-3.5 h-3.5" />
            <span>{t.repos.openEditor}</span>
          </button>
        </div>
      </div>
    </article>
  );
};
