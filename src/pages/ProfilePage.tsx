import React, { useState } from 'react';
import { ExternalLink, MapPin, Pencil, UserCheck, UserPlus } from 'lucide-react';
import { AVATAR_PRESETS } from '../data/seedCatalog';
import { getCopy } from '../i18n/translations';
import { ActivityEvent, Language, PageId, Repository, UserProfile } from '../types';
import { Avatar } from '../components/Avatar';
import { RepoCard } from '../components/RepoCard';

interface ProfilePageProps {
  lang: Language;
  profile: UserProfile | null;
  currentUser: UserProfile | null;
  repos: Repository[];
  activities: ActivityEvent[];
  isFollowing: boolean;
  onToggleFollow: (target: UserProfile) => Promise<void>;
  onSaveProfile: (updates: {
    displayName: string;
    username: string;
    bio: string;
    location: string;
    portfolioUrl: string;
    avatarUrl: string;
  }) => Promise<void>;
  onOpenRepo: (repo: Repository) => void;
  onOpenEditor: (repo: Repository) => void;
  onNavigate: (page: PageId) => void;
}

export const ProfilePage: React.FC<ProfilePageProps> = ({
  lang,
  profile,
  currentUser,
  repos,
  activities,
  isFollowing,
  onToggleFollow,
  onSaveProfile,
  onOpenRepo,
  onOpenEditor,
  onNavigate,
}) => {
  const t = getCopy(lang);
  const [editing, setEditing] = useState(false);
  const [displayName, setDisplayName] = useState(profile?.displayName || '');
  const [username, setUsername] = useState(profile?.username || '');
  const [bio, setBio] = useState(profile?.bio || '');
  const [location, setLocation] = useState(profile?.location || '');
  const [portfolioUrl, setPortfolioUrl] = useState(profile?.portfolioUrl || '');
  const [avatarUrl, setAvatarUrl] = useState(profile?.avatarUrl || '');
  const [saving, setSaving] = useState(false);

  if (!profile) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center space-y-4">
        <h1 className="text-2xl font-bold text-white">{t.profile.title}</h1>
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

  const isOwn = currentUser?.uid === profile.uid;
  const userRepos = repos.filter((r) => r.ownerId === profile.uid);
  const userActivities = activities.filter((a) => a.actorId === profile.uid);

  const startEdit = () => {
    setDisplayName(profile.displayName);
    setUsername(profile.username);
    setBio(profile.bio || '');
    setLocation(profile.location || '');
    setPortfolioUrl(profile.portfolioUrl || '');
    setAvatarUrl(profile.avatarUrl || AVATAR_PRESETS[0]);
    setEditing(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSaveProfile({
        displayName,
        username,
        bio,
        location,
        portfolioUrl,
        avatarUrl,
      });
      setEditing(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-8">
      <section className="bg-[#10141d] border border-slate-800/80 rounded-xl p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Avatar src={profile.avatarUrl} alt={profile.displayName} size="xl" />
            <div className="space-y-1">
              <h1 className="text-2xl font-bold text-white">{profile.displayName}</h1>
              <p className="text-sm font-mono text-slate-400">@{profile.username}</p>
              <div className="flex flex-wrap items-center gap-3 text-xs text-slate-400 tabular-nums pt-1">
                <span>
                  <strong className="text-white">{profile.followersCount}</strong>{' '}
                  {t.profile.followers}
                </span>
                <span>·</span>
                <span>
                  <strong className="text-white">{profile.followingCount}</strong>{' '}
                  {t.profile.following}
                </span>
                <span>·</span>
                <span>
                  <strong className="text-white">{userRepos.length}</strong>{' '}
                  {t.profile.repositories}
                </span>
              </div>
            </div>
          </div>

          {isOwn ? (
            <button
              onClick={startEdit}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-700 bg-[#090b10] hover:border-slate-600 text-xs font-medium text-white whitespace-nowrap self-start"
            >
              <Pencil className="w-3.5 h-3.5" />
              <span>{t.profile.editProfile}</span>
            </button>
          ) : (
            !profile.isCatalog && (
              <button
                onClick={() => onToggleFollow(profile)}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-medium whitespace-nowrap self-start ${
                  isFollowing
                    ? 'border border-slate-700 bg-slate-800 text-white'
                    : 'bg-blue-600 hover:bg-blue-500 text-white'
                }`}
              >
                {isFollowing ? (
                  <UserCheck className="w-4 h-4" />
                ) : (
                  <UserPlus className="w-4 h-4" />
                )}
                <span>{isFollowing ? t.developers.following : t.developers.follow}</span>
              </button>
            )
          )}
        </div>

        {profile.bio && <p className="text-sm text-slate-300 max-w-2xl">{profile.bio}</p>}

        <div className="flex flex-wrap items-center gap-4 text-xs text-slate-400">
          {profile.location && (
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5" />
              {profile.location}
            </span>
          )}
          {profile.portfolioUrl && (
            <a
              href={profile.portfolioUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-blue-400 hover:underline"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>{profile.portfolioUrl}</span>
            </a>
          )}
        </div>

        {editing && (
          <form
            onSubmit={handleSave}
            className="pt-5 border-t border-slate-800 space-y-4 max-w-2xl"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-xs text-slate-400">{t.profile.displayName}</label>
                <input
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="w-full rounded-lg bg-[#090b10] border border-slate-800 px-3 py-2 text-sm text-white"
                  required
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs text-slate-400">{t.profile.username}</label>
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  dir="ltr"
                  className="w-full rounded-lg bg-[#090b10] border border-slate-800 px-3 py-2 text-sm text-white font-mono"
                  required
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs text-slate-400">{t.profile.bio}</label>
              <textarea
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                rows={2}
                className="w-full rounded-lg bg-[#090b10] border border-slate-800 px-3 py-2 text-sm text-white"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-xs text-slate-400">{t.profile.location}</label>
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className="w-full rounded-lg bg-[#090b10] border border-slate-800 px-3 py-2 text-sm text-white"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs text-slate-400">{t.profile.portfolio}</label>
                <input
                  type="url"
                  value={portfolioUrl}
                  onChange={(e) => setPortfolioUrl(e.target.value)}
                  dir="ltr"
                  placeholder="https://..."
                  className="w-full rounded-lg bg-[#090b10] border border-slate-800 px-3 py-2 text-sm text-white"
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-xs text-slate-400 block">{t.profile.avatarPreset}</label>
              <div className="flex items-center gap-3">
                {AVATAR_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setAvatarUrl(preset)}
                    className={`rounded-full p-0.5 border-2 transition-colors ${
                      avatarUrl === preset ? 'border-blue-500' : 'border-transparent'
                    }`}
                  >
                    <Avatar src={preset} alt="preset avatar" size="md" />
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-xs font-medium text-white"
              >
                {saving ? t.common.loading : t.profile.saveProfile}
              </button>
              <button
                type="button"
                onClick={() => setEditing(false)}
                className="px-4 py-2 text-xs text-slate-400 hover:text-white"
              >
                {t.common.cancel}
              </button>
            </div>
          </form>
        )}
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-8 space-y-4">
          <h2 className="text-lg font-semibold text-white">{t.profile.repositories}</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {userRepos.map((r) => (
              <RepoCard
                key={r.id}
                repo={r}
                lang={lang}
                onOpenRepo={onOpenRepo}
                onOpenEditor={onOpenEditor}
              />
            ))}
          </div>
        </div>

        <aside className="lg:col-span-4 space-y-4">
          <h2 className="text-lg font-semibold text-white">{t.profile.activity}</h2>
          <div className="bg-[#10141d] border border-slate-800/80 rounded-xl divide-y divide-slate-800/70">
            {userActivities.length === 0 ? (
              <div className="p-6 text-xs text-slate-500">—</div>
            ) : (
              userActivities.map((a) => (
                <div key={a.id} className="p-4 space-y-1">
                  <p className="text-xs font-mono text-blue-400">{a.repoName}</p>
                  <p className="text-xs text-slate-300">{a.summary}</p>
                </div>
              ))
            )}
          </div>
        </aside>
      </div>
    </div>
  );
};
