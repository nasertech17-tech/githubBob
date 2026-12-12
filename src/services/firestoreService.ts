import { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  ActivityEvent,
  Language,
  NotificationItem,
  RepoComment,
  RepoCommit,
  RepoFile,
  RepoIssue,
  RepoMember,
  RepoPullRequest,
  Repository,
  UserPrivate,
  UserProfile,
} from '../types';

export function makeSafeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now()}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120);
}

export function sanitizeUsername(raw: string, fallbackUid: string): string {
  const cleaned = raw
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 32);
  if (cleaned.length >= 2) return cleaned;
  return `dev-${fallbackUid.slice(0, 6)}`;
}

export function sanitizeRepoName(raw: string): string {
  const cleaned = raw
    .trim()
    .replace(/[^a-zA-Z0-9._-]/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 80);
  return cleaned || 'untitled-repo';
}

export function detectLanguageFromFilename(filename: string): string {
  const ext = filename.split('.').pop()?.toLowerCase() || '';
  const map: Record<string, string> = {
    ts: 'typescript',
    tsx: 'typescript',
    js: 'javascript',
    jsx: 'javascript',
    py: 'python',
    rs: 'rust',
    go: 'go',
    md: 'markdown',
    json: 'json',
    html: 'html',
    css: 'css',
    sql: 'sql',
    sh: 'bash',
    yml: 'yaml',
    yaml: 'yaml',
  };
  return map[ext] || 'text';
}

export async function ensureUserProfile(
  firebaseUser: User,
  preferredLang: Language = 'en',
  customDisplayName?: string,
  customUsername?: string
): Promise<{ profile: UserProfile; priv: UserPrivate }> {
  const userRef = doc(db, 'users', firebaseUser.uid);
  const privRef = doc(db, 'users', firebaseUser.uid, 'private', 'info');

  try {
    const snap = await getDoc(userRef);
    let profile: UserProfile;

    if (!snap.exists()) {
      const displayName = (
        customDisplayName ||
        firebaseUser.displayName ||
        firebaseUser.email?.split('@')[0] ||
        'Developer'
      ).slice(0, 80);
      const baseHandle =
        customUsername ||
        firebaseUser.email?.split('@')[0] ||
        firebaseUser.displayName ||
        'dev';
      const username = sanitizeUsername(baseHandle, firebaseUser.uid);

      const newProfile = {
        uid: firebaseUser.uid,
        username,
        displayName,
        bio: 'Software engineer building on githubBob.',
        avatarUrl: firebaseUser.photoURL || '/src/assets/images/githubbob_app_icon_1797113780179.jpg',
        portfolioUrl: '',
        location: '',
        role: 'developer' as const,
        followersCount: 0,
        followingCount: 0,
        reposCount: 0,
        preferredLanguage: preferredLang,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      await setDoc(userRef, newProfile);
      profile = { ...newProfile, createdAt: new Date(), updatedAt: new Date() };
    } else {
      profile = snap.data() as UserProfile;
    }

    const privSnap = await getDoc(privRef);
    let priv: UserPrivate;
    if (!privSnap.exists()) {
      const newPriv = {
        uid: firebaseUser.uid,
        email: (firebaseUser.email || '').slice(0, 160),
        notificationsEnabled: true,
        editorTabSize: 2,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      await setDoc(privRef, newPriv);
      priv = { ...newPriv, createdAt: new Date(), updatedAt: new Date() };
    } else {
      priv = privSnap.data() as UserPrivate;
    }

    return { profile, priv };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${firebaseUser.uid}`);
  }
}

export async function updateUserProfile(
  uid: string,
  updates: Partial<
    Pick<
      UserProfile,
      'username' | 'displayName' | 'bio' | 'avatarUrl' | 'portfolioUrl' | 'location' | 'preferredLanguage'
    >
  >
) {
  const path = `users/${uid}`;
  try {
    const cleanUpdates: Record<string, unknown> = {
      updatedAt: serverTimestamp(),
    };
    if (updates.username !== undefined) {
      cleanUpdates.username = sanitizeUsername(updates.username, uid);
    }
    if (updates.displayName !== undefined) {
      cleanUpdates.displayName = updates.displayName.trim().slice(0, 80) || 'Developer';
    }
    if (updates.bio !== undefined) {
      cleanUpdates.bio = updates.bio.slice(0, 300);
    }
    if (updates.avatarUrl !== undefined) {
      cleanUpdates.avatarUrl = updates.avatarUrl.slice(0, 500);
    }
    if (updates.portfolioUrl !== undefined) {
      cleanUpdates.portfolioUrl = updates.portfolioUrl.slice(0, 250);
    }
    if (updates.location !== undefined) {
      cleanUpdates.location = updates.location.slice(0, 80);
    }
    if (updates.preferredLanguage !== undefined) {
      cleanUpdates.preferredLanguage = updates.preferredLanguage;
    }

    await updateDoc(doc(db, 'users', uid), cleanUpdates);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateUserPrivateSettings(
  uid: string,
  updates: { notificationsEnabled?: boolean; editorTabSize?: number }
) {
  const path = `users/${uid}/private/info`;
  try {
    await updateDoc(doc(db, 'users', uid, 'private', 'info'), {
      ...updates,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchPublicRepos(): Promise<Repository[]> {
  try {
    const q = query(
      collection(db, 'repos'),
      where('visibility', '==', 'public'),
      limit(40)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as Repository);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'repos');
  }
}

export async function fetchUserRepos(uid: string): Promise<Repository[]> {
  try {
    const q = query(
      collection(db, 'repos'),
      where('ownerId', '==', uid),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as Repository);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'repos');
  }
}

export async function fetchDevelopers(): Promise<UserProfile[]> {
  try {
    const q = query(
      collection(db, 'users'),
      where('role', 'in', ['developer', 'admin']),
      limit(40)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as UserProfile);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'users');
  }
}

export async function fetchMyFollowingIds(uid: string): Promise<string[]> {
  try {
    const q = query(
      collection(db, 'follows'),
      where('followerId', '==', uid),
      limit(100)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => (d.data() as { followingId: string }).followingId);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'follows');
  }
}

export async function toggleFollowDeveloper(
  currentUser: UserProfile,
  targetUser: UserProfile,
  currentlyFollowing: boolean
) {
  const followId = `${currentUser.uid}_${targetUser.uid}`;
  const followRef = doc(db, 'follows', followId);
  const currentRef = doc(db, 'users', currentUser.uid);
  const targetRef = doc(db, 'users', targetUser.uid);

  try {
    const batch = writeBatch(db);
    if (currentlyFollowing) {
      batch.delete(followRef);
      batch.update(currentRef, {
        followingCount: increment(-1),
        updatedAt: serverTimestamp(),
      });
      batch.update(targetRef, {
        followersCount: increment(-1),
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.set(followRef, {
        followerId: currentUser.uid,
        followingId: targetUser.uid,
        createdAt: serverTimestamp(),
      });
      batch.update(currentRef, {
        followingCount: increment(1),
        updatedAt: serverTimestamp(),
      });
      batch.update(targetRef, {
        followersCount: increment(1),
        updatedAt: serverTimestamp(),
      });
      const notifId = makeSafeId('notif');
      batch.set(doc(db, 'notifications', notifId), {
        id: notifId,
        recipientId: targetUser.uid,
        actorId: currentUser.uid,
        actorName: currentUser.displayName.slice(0, 80),
        actorAvatarUrl: (currentUser.avatarUrl || '').slice(0, 500),
        type: 'follow',
        title: `${currentUser.displayName} followed you`,
        message: `@${currentUser.username} started following your developer profile.`,
        targetPath: `profile:${currentUser.uid}`,
        read: false,
        createdAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `follows/${followId}`);
  }
}

export async function createRepository(params: {
  owner: UserProfile;
  name: string;
  description: string;
  visibility: 'public' | 'private';
  language: string;
  topics: string[];
  initReadme: boolean;
}): Promise<Repository> {
  const repoId = makeSafeId('repo');
  const safeName = sanitizeRepoName(params.name);
  const cleanTopics = params.topics
    .map((t) => t.trim().slice(0, 40))
    .filter(Boolean)
    .slice(0, 8);

  const repoData = {
    id: repoId,
    name: safeName,
    ownerId: params.owner.uid,
    ownerUsername: params.owner.username.slice(0, 40),
    ownerAvatarUrl: (params.owner.avatarUrl || '').slice(0, 500),
    description: params.description.slice(0, 400),
    visibility: params.visibility,
    defaultBranch: 'main',
    branches: ['main'],
    language: (params.language || 'TypeScript').slice(0, 40),
    topics: cleanTopics,
    starsCount: 0,
    forksCount: 0,
    watchersCount: 0,
    likesCount: 0,
    issuesCount: 0,
    prsCount: 0,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'repos', repoId), repoData);
    batch.update(doc(db, 'users', params.owner.uid), {
      reposCount: increment(1),
      updatedAt: serverTimestamp(),
    });

    if (params.initReadme) {
      const readmeId = makeSafeId('file');
      batch.set(doc(db, 'repos', repoId, 'files', readmeId), {
        id: readmeId,
        repoId,
        ownerId: params.owner.uid,
        path: 'README.md',
        name: 'README.md',
        folder: '',
        branch: 'main',
        language: 'markdown',
        content: `# ${safeName}\n\n${params.description || 'Built on githubBob.'}\n`,
        updatedBy: params.owner.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      const starterId = makeSafeId('file');
      const starterPath =
        params.language === 'Python'
          ? 'src/main.py'
          : params.language === 'Rust'
          ? 'src/main.rs'
          : params.language === 'Go'
          ? 'main.go'
          : 'src/index.ts';
      const starterName = starterPath.split('/').pop() || 'index.ts';
      const starterFolder = starterPath.includes('/') ? starterPath.split('/')[0] : '';
      const starterContent =
        params.language === 'Python'
          ? `def greet(name: str) -> str:\n    return f"Hello from ${safeName}, {name}!"\n\nif __name__ == "__main__":\n    print(greet("githubBob"))\n`
          : params.language === 'Rust'
          ? `fn main() {\n    println!("Hello from ${safeName} on githubBob!");\n}\n`
          : params.language === 'Go'
          ? `package main\n\nimport "fmt"\n\nfunc main() {\n\tfmt.Println("Hello from ${safeName}")\n}\n`
          : `export function main(): string {\n  return 'Hello from ${safeName} on githubBob';\n}\n`;

      batch.set(doc(db, 'repos', repoId, 'files', starterId), {
        id: starterId,
        repoId,
        ownerId: params.owner.uid,
        path: starterPath,
        name: starterName,
        folder: starterFolder,
        branch: 'main',
        language: detectLanguageFromFilename(starterName),
        content: starterContent,
        updatedBy: params.owner.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      const commitId = makeSafeId('commit');
      batch.set(doc(db, 'repos', repoId, 'commits', commitId), {
        id: commitId,
        repoId,
        branch: 'main',
        message: 'chore: initialize repository with README and starter module',
        authorId: params.owner.uid,
        authorName: params.owner.displayName.slice(0, 80),
        authorAvatarUrl: (params.owner.avatarUrl || '').slice(0, 500),
        filesChanged: 2,
        createdAt: serverTimestamp(),
      });
    }

    const actId = makeSafeId('act');
    batch.set(doc(db, 'activities', actId), {
      id: actId,
      actorId: params.owner.uid,
      actorName: params.owner.displayName.slice(0, 80),
      actorAvatarUrl: (params.owner.avatarUrl || '').slice(0, 500),
      type: 'repo_created',
      repoId,
      repoName: `${params.owner.username}/${safeName}`.slice(0, 120),
      summary: `Created ${params.visibility} repository ${safeName}`,
      visibility: params.visibility,
      createdAt: serverTimestamp(),
    });

    await batch.commit();
    return {
      ...repoData,
      createdAt: new Date(),
      updatedAt: new Date(),
      updatedLabel: 'just now',
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `repos/${repoId}`);
  }
}

export async function updateRepositoryMeta(
  repoId: string,
  updates: Partial<Pick<Repository, 'name' | 'description' | 'visibility' | 'defaultBranch' | 'branches' | 'language' | 'topics'>>
) {
  try {
    const clean: Record<string, unknown> = { updatedAt: serverTimestamp() };
    if (updates.name !== undefined) clean.name = sanitizeRepoName(updates.name);
    if (updates.description !== undefined) clean.description = updates.description.slice(0, 400);
    if (updates.visibility !== undefined) clean.visibility = updates.visibility;
    if (updates.defaultBranch !== undefined) clean.defaultBranch = updates.defaultBranch.slice(0, 60);
    if (updates.branches !== undefined) clean.branches = updates.branches.slice(0, 20);
    if (updates.language !== undefined) clean.language = updates.language.slice(0, 40);
    if (updates.topics !== undefined) clean.topics = updates.topics.slice(0, 8);
    await updateDoc(doc(db, 'repos', repoId), clean);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `repos/${repoId}`);
  }
}

export async function deleteRepository(repoId: string, ownerId: string) {
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, 'repos', repoId));
    batch.update(doc(db, 'users', ownerId), {
      reposCount: increment(-1),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `repos/${repoId}`);
  }
}

export async function fetchRepoFiles(repoId: string): Promise<RepoFile[]> {
  try {
    const q = query(collection(db, 'repos', repoId, 'files'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as RepoFile);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `repos/${repoId}/files`);
  }
}

export async function saveRepoFile(params: {
  repo: Repository;
  user: UserProfile;
  existingFile?: RepoFile;
  path: string;
  branch: string;
  language: string;
  content: string;
  commitMessage?: string;
}): Promise<RepoFile> {
  const cleanPath = params.path.replace(/^\/+/, '').slice(0, 240) || 'untitled.txt';
  const parts = cleanPath.split('/');
  const name = (parts.pop() || 'untitled.txt').slice(0, 100);
  const folder = parts.join('/').slice(0, 200);
  const fileId = params.existingFile?.id || makeSafeId('file');
  const fileRef = doc(db, 'repos', params.repo.id, 'files', fileId);

  try {
    const batch = writeBatch(db);
    const payload = {
      id: fileId,
      repoId: params.repo.id,
      ownerId: params.repo.ownerId,
      path: cleanPath,
      name,
      folder,
      branch: params.branch.slice(0, 60),
      language: (params.language || detectLanguageFromFilename(name)).slice(0, 40),
      content: params.content.slice(0, 200000),
      updatedBy: params.user.uid,
      updatedAt: serverTimestamp(),
    };

    if (params.existingFile) {
      batch.update(fileRef, payload);
    } else {
      batch.set(fileRef, {
        ...payload,
        createdAt: serverTimestamp(),
      });
    }

    const commitId = makeSafeId('commit');
    const msg = (
      params.commitMessage?.trim() ||
      `${params.existingFile ? 'update' : 'create'} ${cleanPath}`
    ).slice(0, 200);

    batch.set(doc(db, 'repos', params.repo.id, 'commits', commitId), {
      id: commitId,
      repoId: params.repo.id,
      branch: params.branch.slice(0, 60),
      message: msg,
      authorId: params.user.uid,
      authorName: params.user.displayName.slice(0, 80),
      authorAvatarUrl: (params.user.avatarUrl || '').slice(0, 500),
      filesChanged: 1,
      createdAt: serverTimestamp(),
    });

    const actId = makeSafeId('act');
    batch.set(doc(db, 'activities', actId), {
      id: actId,
      actorId: params.user.uid,
      actorName: params.user.displayName.slice(0, 80),
      actorAvatarUrl: (params.user.avatarUrl || '').slice(0, 500),
      type: 'commit',
      repoId: params.repo.id,
      repoName: `${params.repo.ownerUsername}/${params.repo.name}`.slice(0, 120),
      summary: `${msg} on ${params.branch}`.slice(0, 240),
      visibility: params.repo.visibility,
      createdAt: serverTimestamp(),
    });

    await batch.commit();
    return {
      ...payload,
      createdAt: params.existingFile?.createdAt || new Date(),
      updatedAt: new Date(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `repos/${params.repo.id}/files/${fileId}`);
  }
}

export async function deleteRepoFile(repoId: string, fileId: string) {
  try {
    await deleteDoc(doc(db, 'repos', repoId, 'files', fileId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `repos/${repoId}/files/${fileId}`);
  }
}

export async function fetchRepoCommits(repoId: string): Promise<RepoCommit[]> {
  try {
    const q = query(
      collection(db, 'repos', repoId, 'commits'),
      orderBy('createdAt', 'desc'),
      limit(40)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as RepoCommit);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `repos/${repoId}/commits`);
  }
}

export async function fetchUserRepoInteractions(
  repoId: string,
  userId: string
): Promise<{ star: boolean; watch: boolean; like: boolean }> {
  try {
    const [starSnap, watchSnap, likeSnap] = await Promise.all([
      getDoc(doc(db, 'repos', repoId, 'interactions', `${userId}_star`)),
      getDoc(doc(db, 'repos', repoId, 'interactions', `${userId}_watch`)),
      getDoc(doc(db, 'repos', repoId, 'interactions', `${userId}_like`)),
    ]);
    return {
      star: starSnap.exists(),
      watch: watchSnap.exists(),
      like: likeSnap.exists(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `repos/${repoId}/interactions`);
  }
}

export async function toggleRepoInteraction(
  repo: Repository,
  user: UserProfile,
  type: 'star' | 'watch' | 'like',
  currentlyActive: boolean
) {
  const interactionId = `${user.uid}_${type}`;
  const interRef = doc(db, 'repos', repo.id, 'interactions', interactionId);
  const repoRef = doc(db, 'repos', repo.id);
  const countField =
    type === 'star' ? 'starsCount' : type === 'watch' ? 'watchersCount' : 'likesCount';

  try {
    const batch = writeBatch(db);
    if (currentlyActive) {
      batch.delete(interRef);
      batch.update(repoRef, {
        [countField]: increment(-1),
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.set(interRef, {
        id: interactionId,
        repoId: repo.id,
        userId: user.uid,
        type,
        createdAt: serverTimestamp(),
      });
      batch.update(repoRef, {
        [countField]: increment(1),
        updatedAt: serverTimestamp(),
      });
      if (repo.ownerId !== user.uid) {
        const notifId = makeSafeId('notif');
        batch.set(doc(db, 'notifications', notifId), {
          id: notifId,
          recipientId: repo.ownerId,
          actorId: user.uid,
          actorName: user.displayName.slice(0, 80),
          actorAvatarUrl: (user.avatarUrl || '').slice(0, 500),
          type: type === 'star' ? 'star' : 'comment',
          title: `${user.displayName} ${type === 'star' ? 'starred' : type === 'watch' ? 'watched' : 'liked'} ${repo.name}`,
          message: `@${user.username} interacted with ${repo.ownerUsername}/${repo.name}`,
          targetPath: `repo:${repo.id}`,
          read: false,
          createdAt: serverTimestamp(),
        });
      }
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `repos/${repo.id}/interactions/${interactionId}`);
  }
}

export async function forkRepository(
  sourceRepo: Repository,
  sourceFiles: RepoFile[],
  user: UserProfile
): Promise<Repository> {
  const newRepoId = makeSafeId('repo');
  const forkedData = {
    id: newRepoId,
    name: sanitizeRepoName(sourceRepo.name),
    ownerId: user.uid,
    ownerUsername: user.username.slice(0, 40),
    ownerAvatarUrl: (user.avatarUrl || '').slice(0, 500),
    description: (sourceRepo.description || '').slice(0, 400),
    visibility: 'public' as const,
    defaultBranch: sourceRepo.defaultBranch || 'main',
    branches: sourceRepo.branches?.length ? sourceRepo.branches.slice(0, 20) : ['main'],
    language: (sourceRepo.language || 'TypeScript').slice(0, 40),
    topics: (sourceRepo.topics || []).slice(0, 8),
    starsCount: 0,
    forksCount: 0,
    watchersCount: 0,
    likesCount: 0,
    issuesCount: 0,
    prsCount: 0,
    forkedFromId: sourceRepo.id.slice(0, 128),
    forkedFromName: `${sourceRepo.ownerUsername}/${sourceRepo.name}`.slice(0, 120),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'repos', newRepoId), forkedData);
    batch.update(doc(db, 'users', user.uid), {
      reposCount: increment(1),
      updatedAt: serverTimestamp(),
    });

    for (const file of sourceFiles.slice(0, 25)) {
      const fid = makeSafeId('file');
      batch.set(doc(db, 'repos', newRepoId, 'files', fid), {
        id: fid,
        repoId: newRepoId,
        ownerId: user.uid,
        path: file.path.slice(0, 240),
        name: file.name.slice(0, 100),
        folder: (file.folder || '').slice(0, 200),
        branch: (file.branch || 'main').slice(0, 60),
        language: (file.language || 'text').slice(0, 40),
        content: file.content.slice(0, 200000),
        updatedBy: user.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    const commitId = makeSafeId('commit');
    batch.set(doc(db, 'repos', newRepoId, 'commits', commitId), {
      id: commitId,
      repoId: newRepoId,
      branch: forkedData.defaultBranch,
      message: `fork: cloned from ${forkedData.forkedFromName}`.slice(0, 200),
      authorId: user.uid,
      authorName: user.displayName.slice(0, 80),
      authorAvatarUrl: (user.avatarUrl || '').slice(0, 500),
      filesChanged: Math.min(sourceFiles.length, 25),
      createdAt: serverTimestamp(),
    });

    if (!sourceRepo.isCatalog && sourceRepo.ownerId !== user.uid) {
      batch.update(doc(db, 'repos', sourceRepo.id), {
        forksCount: increment(1),
        updatedAt: serverTimestamp(),
      });
      const notifId = makeSafeId('notif');
      batch.set(doc(db, 'notifications', notifId), {
        id: notifId,
        recipientId: sourceRepo.ownerId,
        actorId: user.uid,
        actorName: user.displayName.slice(0, 80),
        actorAvatarUrl: (user.avatarUrl || '').slice(0, 500),
        type: 'fork',
        title: `${user.displayName} forked ${sourceRepo.name}`,
        message: `@${user.username} forked your repository.`,
        targetPath: `repo:${newRepoId}`,
        read: false,
        createdAt: serverTimestamp(),
      });
    }

    const actId = makeSafeId('act');
    batch.set(doc(db, 'activities', actId), {
      id: actId,
      actorId: user.uid,
      actorName: user.displayName.slice(0, 80),
      actorAvatarUrl: (user.avatarUrl || '').slice(0, 500),
      type: 'fork',
      repoId: newRepoId,
      repoName: `${user.username}/${forkedData.name}`.slice(0, 120),
      summary: `Forked ${forkedData.forkedFromName}`.slice(0, 240),
      visibility: 'public',
      createdAt: serverTimestamp(),
    });

    await batch.commit();
    return { ...forkedData, createdAt: new Date(), updatedAt: new Date(), updatedLabel: 'just now' };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `repos/${newRepoId}`);
  }
}

export async function fetchRepoComments(repoId: string): Promise<RepoComment[]> {
  try {
    const q = query(
      collection(db, 'repos', repoId, 'comments'),
      orderBy('createdAt', 'desc'),
      limit(40)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as RepoComment);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `repos/${repoId}/comments`);
  }
}

export async function addRepoComment(
  repo: Repository,
  user: UserProfile,
  body: string
): Promise<RepoComment> {
  const commentId = makeSafeId('cmt');
  const data = {
    id: commentId,
    repoId: repo.id,
    authorId: user.uid,
    authorName: user.displayName.slice(0, 80),
    authorAvatarUrl: (user.avatarUrl || '').slice(0, 500),
    body: body.trim().slice(0, 2000),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'repos', repo.id, 'comments', commentId), data);
    if (!repo.isCatalog && repo.ownerId !== user.uid) {
      const notifId = makeSafeId('notif');
      batch.set(doc(db, 'notifications', notifId), {
        id: notifId,
        recipientId: repo.ownerId,
        actorId: user.uid,
        actorName: user.displayName.slice(0, 80),
        actorAvatarUrl: (user.avatarUrl || '').slice(0, 500),
        type: 'comment',
        title: `New comment on ${repo.name}`,
        message: data.body.slice(0, 200),
        targetPath: `repo:${repo.id}`,
        read: false,
        createdAt: serverTimestamp(),
      });
    }
    await batch.commit();
    return { ...data, createdAt: new Date(), updatedAt: new Date(), dateLabel: 'just now' };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `repos/${repo.id}/comments/${commentId}`);
  }
}

export async function fetchRepoIssues(repoId: string): Promise<RepoIssue[]> {
  try {
    const q = query(
      collection(db, 'repos', repoId, 'issues'),
      orderBy('createdAt', 'desc'),
      limit(40)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as RepoIssue);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `repos/${repoId}/issues`);
  }
}

export async function createRepoIssue(params: {
  repo: Repository;
  author: UserProfile;
  title: string;
  body: string;
  priority: 'low' | 'medium' | 'high';
  labels: string[];
  number: number;
}): Promise<RepoIssue> {
  const issueId = makeSafeId('iss');
  const data = {
    id: issueId,
    repoId: params.repo.id,
    repoName: params.repo.name.slice(0, 80),
    ownerId: params.repo.ownerId,
    authorId: params.author.uid,
    authorName: params.author.displayName.slice(0, 80),
    authorAvatarUrl: (params.author.avatarUrl || '').slice(0, 500),
    number: Math.max(1, params.number),
    title: params.title.trim().slice(0, 160),
    body: params.body.trim().slice(0, 4000),
    status: 'open' as const,
    priority: params.priority,
    labels: params.labels.slice(0, 5).map((l) => l.slice(0, 40)),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'repos', params.repo.id, 'issues', issueId), data);
    batch.update(doc(db, 'repos', params.repo.id), {
      issuesCount: increment(1),
      updatedAt: serverTimestamp(),
    });
    if (params.repo.ownerId !== params.author.uid) {
      const notifId = makeSafeId('notif');
      batch.set(doc(db, 'notifications', notifId), {
        id: notifId,
        recipientId: params.repo.ownerId,
        actorId: params.author.uid,
        actorName: params.author.displayName.slice(0, 80),
        actorAvatarUrl: (params.author.avatarUrl || '').slice(0, 500),
        type: 'issue',
        title: `Issue #${data.number}: ${data.title}`.slice(0, 140),
        message: `Opened in ${params.repo.name}`,
        targetPath: `repo:${params.repo.id}`,
        read: false,
        createdAt: serverTimestamp(),
      });
    }
    await batch.commit();
    return { ...data, createdAt: new Date(), updatedAt: new Date(), dateLabel: 'just now' };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `repos/${params.repo.id}/issues/${issueId}`);
  }
}

export async function updateRepoIssueStatus(
  repoId: string,
  issueId: string,
  status: 'open' | 'closed'
) {
  try {
    await updateDoc(doc(db, 'repos', repoId, 'issues', issueId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `repos/${repoId}/issues/${issueId}`);
  }
}

export async function fetchRepoPullRequests(repoId: string): Promise<RepoPullRequest[]> {
  try {
    const q = query(
      collection(db, 'repos', repoId, 'pullRequests'),
      orderBy('createdAt', 'desc'),
      limit(40)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as RepoPullRequest);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `repos/${repoId}/pullRequests`);
  }
}

export async function createRepoPullRequest(params: {
  repo: Repository;
  author: UserProfile;
  title: string;
  body: string;
  sourceBranch: string;
  targetBranch: string;
  number: number;
}): Promise<RepoPullRequest> {
  const prId = makeSafeId('pr');
  const data = {
    id: prId,
    repoId: params.repo.id,
    repoName: params.repo.name.slice(0, 80),
    ownerId: params.repo.ownerId,
    authorId: params.author.uid,
    authorName: params.author.displayName.slice(0, 80),
    authorAvatarUrl: (params.author.avatarUrl || '').slice(0, 500),
    number: Math.max(1, params.number),
    title: params.title.trim().slice(0, 160),
    body: params.body.trim().slice(0, 4000),
    sourceBranch: params.sourceBranch.slice(0, 60),
    targetBranch: params.targetBranch.slice(0, 60),
    status: 'open' as const,
    filesChanged: 1,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'repos', params.repo.id, 'pullRequests', prId), data);
    batch.update(doc(db, 'repos', params.repo.id), {
      prsCount: increment(1),
      updatedAt: serverTimestamp(),
    });
    if (params.repo.ownerId !== params.author.uid) {
      const notifId = makeSafeId('notif');
      batch.set(doc(db, 'notifications', notifId), {
        id: notifId,
        recipientId: params.repo.ownerId,
        actorId: params.author.uid,
        actorName: params.author.displayName.slice(0, 80),
        actorAvatarUrl: (params.author.avatarUrl || '').slice(0, 500),
        type: 'pr',
        title: `PR #${data.number}: ${data.title}`.slice(0, 140),
        message: `${data.sourceBranch} -> ${data.targetBranch}`,
        targetPath: `repo:${params.repo.id}`,
        read: false,
        createdAt: serverTimestamp(),
      });
    }
    await batch.commit();
    return { ...data, createdAt: new Date(), updatedAt: new Date(), dateLabel: 'just now' };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `repos/${params.repo.id}/pullRequests/${prId}`);
  }
}

export async function updateRepoPullRequestStatus(
  repoId: string,
  prId: string,
  status: 'merged' | 'closed'
) {
  try {
    await updateDoc(doc(db, 'repos', repoId, 'pullRequests', prId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `repos/${repoId}/pullRequests/${prId}`);
  }
}

export async function fetchRepoMembers(repoId: string): Promise<RepoMember[]> {
  try {
    const q = query(collection(db, 'repos', repoId, 'members'), limit(30));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as RepoMember);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `repos/${repoId}/members`);
  }
}

export async function addRepoMember(params: {
  repoId: string;
  addedByUid: string;
  memberUid: string;
  memberUsername: string;
  role: 'admin' | 'maintainer' | 'contributor';
}) {
  try {
    await setDoc(doc(db, 'repos', params.repoId, 'members', params.memberUid), {
      uid: params.memberUid,
      username: params.memberUsername.slice(0, 40),
      role: params.role,
      addedBy: params.addedByUid,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.CREATE,
      `repos/${params.repoId}/members/${params.memberUid}`
    );
  }
}

export async function removeRepoMember(repoId: string, memberUid: string) {
  try {
    await deleteDoc(doc(db, 'repos', repoId, 'members', memberUid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `repos/${repoId}/members/${memberUid}`);
  }
}

export async function fetchNotifications(uid: string): Promise<NotificationItem[]> {
  try {
    const q = query(
      collection(db, 'notifications'),
      where('recipientId', '==', uid),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as NotificationItem);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'notifications');
  }
}

export async function markNotificationRead(notifId: string) {
  try {
    await updateDoc(doc(db, 'notifications', notifId), { read: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `notifications/${notifId}`);
  }
}

export async function deleteNotification(notifId: string) {
  try {
    await deleteDoc(doc(db, 'notifications', notifId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `notifications/${notifId}`);
  }
}

export async function fetchPublicActivities(): Promise<ActivityEvent[]> {
  try {
    const q = query(
      collection(db, 'activities'),
      where('visibility', '==', 'public'),
      limit(30)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as ActivityEvent);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'activities');
  }
}
