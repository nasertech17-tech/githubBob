import React, { useMemo, useState } from 'react';
import { MapPin, Search, UserCheck, UserPlus } from 'lucide-react';
import { getCopy } from '../i18n/translations';
import { Language, UserProfile } from '../types';
import { Avatar } from '../components/Avatar';

interface DevelopersPageProps {
  lang: Language;
  developers: UserProfile[];
  currentUser: UserProfile | null;
  followingIds: string[];
  onToggleFollow: (target: UserProfile) => Promise<void>;
  onOpenProfile: (dev: UserProfile) => void;
}

export const DevelopersPage: React.FC<DevelopersPageProps> = ({
  lang,
  developers,
  currentUser,
  followingIds,
  onToggleFollow,
  onOpenProfile,
}) => {
  const t = getCopy(lang);
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return developers.filter(
      (d) =>
        !q ||
        d.displayName.toLowerCase().includes(q) ||
        d.username.toLowerCase().includes(q) ||
        (d.location || '').toLowerCase().includes(q) ||
        (d.bio || '').toLowerCase().includes(q)
    );
  }, [developers, query]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">{t.developers.title}</h1>
          <p className="text-sm text-slate-400 mt-1">{t.developers.subtitle}</p>
        </div>

        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-slate-500 absolute start-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.developers.searchPlaceholder}
            className="w-full rounded-lg bg-[#10141d] border border-slate-800 focus:border-blue-500 focus:outline-none ps-10 pe-4 py-2.5 text-sm text-white placeholder:text-slate-500"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-[#10141d] border border-slate-800 rounded-xl p-8 text-center text-sm text-slate-400">
          {t.developers.empty}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((dev) => {
            const isSelf = currentUser?.uid === dev.uid;
            const isFollowing = followingIds.includes(dev.uid);

            return (
              <article
                key={dev.uid}
                className="bg-[#10141d] border border-slate-800/80 rounded-xl p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <button
                      onClick={() => onOpenProfile(dev)}
                      className="flex items-center gap-3 text-start min-w-0 group"
                    >
                      <Avatar src={dev.avatarUrl} alt={dev.displayName} size="lg" />
                      <div className="min-w-0">
                        <h3 className="text-base font-semibold text-white group-hover:text-blue-400 transition-colors truncate">
                          {dev.displayName}
                        </h3>
                        <p className="text-xs font-mono text-slate-400 truncate">
                          @{dev.username}
                        </p>
                      </div>
                    </button>

                    {!isSelf && !dev.isCatalog && (
                      <button
                        onClick={() => onToggleFollow(dev)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                          isFollowing
                            ? 'border border-slate-700 bg-slate-800 text-slate-200'
                            : 'bg-blue-600 hover:bg-blue-500 text-white'
                        }`}
                      >
                        {isFollowing ? (
                          <UserCheck className="w-3.5 h-3.5" />
                        ) : (
                          <UserPlus className="w-3.5 h-3.5" />
                        )}
                        <span>{isFollowing ? t.developers.following : t.developers.follow}</span>
                      </button>
                    )}
                  </div>

                  <p className="text-sm text-slate-300 leading-relaxed line-clamp-2">
                    {dev.bio || '—'}
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-800/70 flex items-center justify-between text-xs text-slate-400 tabular-nums">
                  <div className="flex items-center gap-2">
                    <span>
                      {dev.followersCount} {t.developers.followers}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {dev.reposCount} {t.developers.repos}
                    </span>
                  </div>
                  {dev.location && (
                    <span className="inline-flex items-center gap-1 truncate max-w-[120px]">
                      <MapPin className="w-3 h-3 shrink-0" />
                      <span className="truncate">{dev.location}</span>
                    </span>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
