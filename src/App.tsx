import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { auth } from './firebase';
import {
  CATALOG_ACTIVITIES,
  CATALOG_DEVELOPERS,
  CATALOG_FILES,
  CATALOG_ISSUES,
  CATALOG_PRS,
  CATALOG_REPOS,
} from './data/seedCatalog';
import { getCopy } from './i18n/translations';
import {
  createRepository,
  deleteNotification,
  deleteRepository,
  ensureUserProfile,
  fetchDevelopers,
  fetchMyFollowingIds,
  fetchNotifications,
  fetchPublicActivities,
  fetchPublicRepos,
  fetchRepoFiles,
  fetchRepoIssues,
  fetchRepoPullRequests,
  fetchUserRepos,
  forkRepository,
  markNotificationRead,
  toggleFollowDeveloper,
  updateUserPrivateSettings,
  updateUserProfile,
} from './services/firestoreService';
import {
  ActivityEvent,
  Language,
  NotificationItem,
  PageId,
  RepoFile,
  RepoIssue,
  RepoPullRequest,
  Repository,
  UserProfile,
} from './types';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Layout } from './components/Layout';
import { NewRepoModal } from './components/NewRepoModal';
import { OfflineIndicator } from './components/OfflineIndicator';
import { AuthPage } from './pages/AuthPage';
import { CodeEditorPage } from './pages/CodeEditorPage';
import { DashboardPage } from './pages/DashboardPage';
import { DevelopersPage } from './pages/DevelopersPage';
import { ExplorePage } from './pages/ExplorePage';
import { IssuesPRsPage } from './pages/IssuesPRsPage';
import { NotificationsPage } from './pages/NotificationsPage';
import { ProfilePage } from './pages/ProfilePage';
import { RepoDetailsPage } from './pages/RepoDetailsPage';
import { RepositoriesPage } from './pages/RepositoriesPage';
import { SettingsPage } from './pages/SettingsPage';
import { TrendingPage } from './pages/TrendingPage';

function AppShell() {
  const [lang, setLang] = useState<Language>(() => {
    const saved = localStorage.getItem('githubbob_lang');
    return saved === 'ar' ? 'ar' : 'en';
  });
  const [activePage, setActivePage] = useState<PageId>('explore');
  const [authReady, setAuthReady] = useState(false);
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [tabSize, setTabSize] = useState(2);
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);

  const [publicRepos, setPublicRepos] = useState<Repository[]>([]);
  const [myRepos, setMyRepos] = useState<Repository[]>([]);
  const [developers, setDevelopers] = useState<UserProfile[]>([]);
  const [followingIds, setFollowingIds] = useState<string[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [activities, setActivities] = useState<ActivityEvent[]>([]);
  const [liveIssues, setLiveIssues] = useState<RepoIssue[]>([]);
  const [livePrs, setLivePrs] = useState<RepoPullRequest[]>([]);

  const [selectedRepo, setSelectedRepo] = useState<Repository | null>(null);
  const [editorRepo, setEditorRepo] = useState<Repository | null>(null);
  const [editorFilePath, setEditorFilePath] = useState<string | undefined>(undefined);
  const [viewedProfile, setViewedProfile] = useState<UserProfile | null>(null);

  const [newRepoOpen, setNewRepoOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [pendingRegMeta, setPendingRegMeta] = useState<{
    displayName?: string;
    username?: string;
  } | null>(null);

  const t = getCopy(lang);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    localStorage.setItem('githubbob_lang', lang);
  }, [lang]);

  // Load public catalog + Firestore public data
  const refreshData = useCallback(async (uid?: string) => {
    try {
      const [pub, devs, acts] = await Promise.all([
        fetchPublicRepos(),
        fetchDevelopers(),
        fetchPublicActivities(),
      ]);
      setPublicRepos(pub);
      setDevelopers(devs);
      setActivities(acts);

      const reposToScan = [...pub];
      if (uid) {
        const [mine, fIds, notifs] = await Promise.all([
          fetchUserRepos(uid),
          fetchMyFollowingIds(uid),
          fetchNotifications(uid),
        ]);
        setMyRepos(mine);
        setFollowingIds(fIds);
        setNotifications(notifs);
        for (const r of mine) {
          if (!reposToScan.some((x) => x.id === r.id)) reposToScan.push(r);
        }
      } else {
        setMyRepos([]);
        setFollowingIds([]);
        setNotifications([]);
      }

      // Fetch issues & PRs for top Firestore repos
      const topLive = reposToScan.slice(0, 8);
      if (topLive.length) {
        const [issLists, prLists] = await Promise.all([
          Promise.all(topLive.map((r) => fetchRepoIssues(r.id).catch(() => []))),
          Promise.all(topLive.map((r) => fetchRepoPullRequests(r.id).catch(() => []))),
        ]);
        setLiveIssues(issLists.flat());
        setLivePrs(prLists.flat());
      }
    } catch {
      // Offline or unauthenticated graceful fallback to catalog
    }
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      if (fbUser) {
        try {
          const { profile, priv } = await ensureUserProfile(
            fbUser,
            lang,
            pendingRegMeta?.displayName,
            pendingRegMeta?.username
          );
          setCurrentUser(profile);
          setTabSize(priv.editorTabSize || 2);
          setNotificationsEnabled(priv.notificationsEnabled);
          if (profile.preferredLanguage) {
            setLang(profile.preferredLanguage);
          }
          await refreshData(fbUser.uid);
        } catch {
          setCurrentUser(null);
        }
      } else {
        setCurrentUser(null);
        await refreshData();
      }
      setAuthReady(true);
    });
    return unsub;
  }, [refreshData]);

  const allRepos = useMemo(() => {
    const map = new Map<string, Repository>();
    for (const r of myRepos) map.set(r.id, r);
    for (const r of publicRepos) if (!map.has(r.id)) map.set(r.id, r);
    for (const r of CATALOG_REPOS) if (!map.has(r.id)) map.set(r.id, r);
    return Array.from(map.values());
  }, [myRepos, publicRepos]);

  const allDevelopers = useMemo(() => {
    const map = new Map<string, UserProfile>();
    for (const d of developers) map.set(d.uid, d);
    for (const d of CATALOG_DEVELOPERS) if (!map.has(d.uid)) map.set(d.uid, d);
    return Array.from(map.values());
  }, [developers]);

  const allActivities = useMemo(
    () => [...activities, ...CATALOG_ACTIVITIES],
    [activities]
  );

  const allIssues = useMemo(
    () => [...liveIssues, ...CATALOG_ISSUES],
    [liveIssues]
  );

  const allPrs = useMemo(() => [...livePrs, ...CATALOG_PRS], [livePrs]);

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  const handleOpenRepo = (repo: Repository) => {
    setSelectedRepo(repo);
    setActivePage('repo');
  };

  const handleOpenEditor = (repo: Repository, filePath?: string) => {
    setEditorRepo(repo);
    setEditorFilePath(filePath);
    setActivePage('editor');
  };

  const handleCreateRepo = async (data: {
    name: string;
    description: string;
    visibility: 'public' | 'private';
    language: string;
    topics: string[];
    initReadme: boolean;
  }) => {
    if (!currentUser) {
      setActivePage('auth');
      return;
    }
    const created = await createRepository({ owner: currentUser, ...data });
    setMyRepos((prev) => [created, ...prev]);
    if (created.visibility === 'public') {
      setPublicRepos((prev) => [created, ...prev]);
    }
    setSelectedRepo(created);
    setActivePage('repo');
    showToast(`Created ${created.name}`);
  };

  const handleForkRepo = async (repo: Repository, filesArg?: RepoFile[]) => {
    if (!currentUser) {
      setActivePage('auth');
      return;
    }
    const sourceFiles =
      filesArg && filesArg.length
        ? filesArg
        : repo.isCatalog
        ? CATALOG_FILES[repo.id] || []
        : await fetchRepoFiles(repo.id);
    const forked = await forkRepository(repo, sourceFiles, currentUser);
    setMyRepos((prev) => [forked, ...prev]);
    setPublicRepos((prev) => [forked, ...prev]);
    setSelectedRepo(forked);
    setActivePage('repo');
    showToast(`Forked ${repo.name}`);
  };

  const handleDeleteRepo = async (repoId: string) => {
    if (!currentUser) return;
    await deleteRepository(repoId, currentUser.uid);
    setMyRepos((prev) => prev.filter((r) => r.id !== repoId));
    setPublicRepos((prev) => prev.filter((r) => r.id !== repoId));
    showToast('Repository deleted.');
  };

  const handleSeedWorkspace = async () => {
    if (!currentUser) return;
    const starterSpecs = [
      {
        name: 'api-gateway-starter',
        description: 'Typed Express + TypeScript microservice gateway.',
        visibility: 'public' as const,
        language: 'TypeScript',
        topics: ['api', 'express', 'typescript'],
        initReadme: true,
      },
      {
        name: 'ml-feature-store',
        description: 'Lightweight Python feature pipeline for model evaluation.',
        visibility: 'public' as const,
        language: 'Python',
        topics: ['python', 'ml', 'data'],
        initReadme: true,
      },
      {
        name: 'private-infra-notes',
        description: 'Internal architecture decisions and deployment runbooks.',
        visibility: 'private' as const,
        language: 'Markdown',
        topics: ['docs', 'runbook'],
        initReadme: true,
      },
    ];

    const createdList: Repository[] = [];
    for (const spec of starterSpecs) {
      const r = await createRepository({ owner: currentUser, ...spec });
      createdList.push(r);
    }
    setMyRepos((prev) => [...createdList, ...prev]);
    setPublicRepos((prev) => [
      ...createdList.filter((r) => r.visibility === 'public'),
      ...prev,
    ]);
  };

  const handleToggleFollow = async (target: UserProfile) => {
    if (!currentUser) {
      setActivePage('auth');
      return;
    }
    const isCurrently = followingIds.includes(target.uid);
    await toggleFollowDeveloper(currentUser, target, isCurrently);
    setFollowingIds((prev) =>
      isCurrently ? prev.filter((id) => id !== target.uid) : [...prev, target.uid]
    );
    setDevelopers((prev) =>
      prev.map((d) =>
        d.uid === target.uid
          ? { ...d, followersCount: Math.max(0, d.followersCount + (isCurrently ? -1 : 1)) }
          : d
      )
    );
  };

  const handleToggleLang = () => {
    const next: Language = lang === 'en' ? 'ar' : 'en';
    setLang(next);
    if (currentUser) {
      updateUserProfile(currentUser.uid, { preferredLanguage: next }).catch(() => undefined);
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    setCurrentUser(null);
    setActivePage('explore');
  };

  return (
    <Layout
      lang={lang}
      onToggleLang={handleToggleLang}
      activePage={activePage}
      onNavigate={(page) => {
        if (page === 'profile') setViewedProfile(currentUser);
        setActivePage(page);
      }}
      currentUser={currentUser}
      unreadNotifications={unreadCount}
      onOpenNewRepo={() => {
        if (!currentUser) {
          setActivePage('auth');
          return;
        }
        setNewRepoOpen(true);
      }}
      onSignOut={handleSignOut}
    >
      {!authReady ? (
        <div className="p-12 text-center text-sm text-slate-400">{t.common.loading}</div>
      ) : activePage === 'explore' ? (
        <ExplorePage
          lang={lang}
          repos={allRepos}
          activities={allActivities}
          onOpenRepo={handleOpenRepo}
          onOpenEditor={handleOpenEditor}
          onForkRepo={(r) => handleForkRepo(r)}
          onNavigate={setActivePage}
        />
      ) : activePage === 'dashboard' ? (
        <DashboardPage
          lang={lang}
          currentUser={currentUser}
          myRepos={myRepos}
          issues={allIssues}
          activities={allActivities}
          onOpenNewRepo={() => setNewRepoOpen(true)}
          onOpenRepo={handleOpenRepo}
          onOpenEditor={handleOpenEditor}
          onNavigate={setActivePage}
          onSeedWorkspace={handleSeedWorkspace}
        />
      ) : activePage === 'repositories' ? (
        <RepositoriesPage
          lang={lang}
          currentUser={currentUser}
          myRepos={myRepos}
          onOpenNewRepo={() => setNewRepoOpen(true)}
          onOpenRepo={handleOpenRepo}
          onOpenEditor={handleOpenEditor}
          onDeleteRepo={handleDeleteRepo}
          onNavigate={setActivePage}
        />
      ) : activePage === 'repo' && selectedRepo ? (
        <RepoDetailsPage
          lang={lang}
          repo={selectedRepo}
          currentUser={currentUser}
          allIssues={allIssues}
          allPrs={allPrs}
          onOpenEditor={handleOpenEditor}
          onForkRepo={handleForkRepo}
          onRepoUpdated={(updated) => {
            setSelectedRepo(updated);
            setMyRepos((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
            setPublicRepos((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
          }}
          onRequireAuth={() => setActivePage('auth')}
          onToast={showToast}
        />
      ) : activePage === 'editor' ? (
        <CodeEditorPage
          lang={lang}
          repos={allRepos}
          selectedRepo={editorRepo || selectedRepo || allRepos[0] || null}
          initialFilePath={editorFilePath}
          tabSize={tabSize}
          currentUser={currentUser}
          onSelectRepo={(r) => {
            setEditorRepo(r);
            setEditorFilePath(undefined);
          }}
          onForkRepo={handleForkRepo}
          onRequireAuth={() => setActivePage('auth')}
          onToast={showToast}
        />
      ) : activePage === 'developers' ? (
        <DevelopersPage
          lang={lang}
          developers={allDevelopers}
          currentUser={currentUser}
          followingIds={followingIds}
          onToggleFollow={handleToggleFollow}
          onOpenProfile={(dev) => {
            setViewedProfile(dev);
            setActivePage('profile');
          }}
        />
      ) : activePage === 'trending' ? (
        <TrendingPage
          lang={lang}
          repos={allRepos}
          onOpenRepo={handleOpenRepo}
          onOpenEditor={handleOpenEditor}
          onForkRepo={(r) => handleForkRepo(r)}
        />
      ) : activePage === 'issues' ? (
        <IssuesPRsPage
          lang={lang}
          currentUser={currentUser}
          repos={allRepos}
          issues={allIssues}
          prs={allPrs}
          onIssueCreated={(iss) => setLiveIssues((prev) => [iss, ...prev])}
          onIssueUpdated={(id, status) =>
            setLiveIssues((prev) =>
              prev.map((x) => (x.id === id ? { ...x, status } : x))
            )
          }
          onPrCreated={(pr) => setLivePrs((prev) => [pr, ...prev])}
          onPrUpdated={(id, status) =>
            setLivePrs((prev) =>
              prev.map((x) => (x.id === id ? { ...x, status } : x))
            )
          }
          onRequireAuth={() => setActivePage('auth')}
          onToast={showToast}
        />
      ) : activePage === 'notifications' ? (
        <NotificationsPage
          lang={lang}
          currentUser={currentUser}
          notifications={notifications}
          onMarkRead={async (id) => {
            await markNotificationRead(id);
            setNotifications((prev) =>
              prev.map((n) => (n.id === id ? { ...n, read: true } : n))
            );
          }}
          onMarkAllRead={async () => {
            const unread = notifications.filter((n) => !n.read);
            await Promise.all(unread.map((n) => markNotificationRead(n.id)));
            setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
          }}
          onDelete={async (id) => {
            await deleteNotification(id);
            setNotifications((prev) => prev.filter((n) => n.id !== id));
          }}
          onNavigate={setActivePage}
        />
      ) : activePage === 'profile' ? (
        <ProfilePage
          lang={lang}
          profile={viewedProfile || currentUser}
          currentUser={currentUser}
          repos={allRepos}
          activities={allActivities}
          isFollowing={Boolean(
            (viewedProfile || currentUser) &&
              followingIds.includes((viewedProfile || currentUser)!.uid)
          )}
          onToggleFollow={handleToggleFollow}
          onSaveProfile={async (updates) => {
            if (!currentUser) return;
            await updateUserProfile(currentUser.uid, updates);
            const next = { ...currentUser, ...updates };
            setCurrentUser(next);
            setViewedProfile(next);
            showToast('Profile updated.');
          }}
          onOpenRepo={handleOpenRepo}
          onOpenEditor={handleOpenEditor}
          onNavigate={setActivePage}
        />
      ) : activePage === 'settings' ? (
        <SettingsPage
          lang={lang}
          onSetLang={(l) => {
            setLang(l);
            if (currentUser) {
              updateUserProfile(currentUser.uid, { preferredLanguage: l }).catch(() => undefined);
            }
          }}
          tabSize={tabSize}
          notificationsEnabled={notificationsEnabled}
          currentUser={currentUser}
          onSavePreferences={async (prefs) => {
            setTabSize(prefs.tabSize);
            setNotificationsEnabled(prefs.notificationsEnabled);
            setLang(prefs.lang);
            if (currentUser) {
              await Promise.all([
                updateUserPrivateSettings(currentUser.uid, {
                  editorTabSize: prefs.tabSize,
                  notificationsEnabled: prefs.notificationsEnabled,
                }),
                updateUserProfile(currentUser.uid, { preferredLanguage: prefs.lang }),
              ]);
            }
          }}
        />
      ) : (
        <AuthPage
          lang={lang}
          onSuccess={(customDisplayName, customUsername) => {
            if (customDisplayName || customUsername) {
              setPendingRegMeta({ displayName: customDisplayName, username: customUsername });
            }
            setActivePage('dashboard');
          }}
        />
      )}

      <NewRepoModal
        lang={lang}
        isOpen={newRepoOpen}
        onClose={() => setNewRepoOpen(false)}
        onSubmit={handleCreateRepo}
      />

      <OfflineIndicator message={t.common.offlineBanner} />

      {toast && (
        <div
          role="status"
          className="fixed bottom-20 lg:bottom-6 end-4 z-50 rounded-lg bg-[#151b26] border border-blue-500/40 px-4 py-2.5 text-xs font-medium text-white shadow-xl"
        >
          {toast}
        </div>
      )}
    </Layout>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppShell />
    </ErrorBoundary>
  );
}
