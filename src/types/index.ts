export type Language = 'en' | 'ar';

export type PageId =
  | 'explore'
  | 'dashboard'
  | 'repositories'
  | 'repo'
  | 'editor'
  | 'developers'
  | 'trending'
  | 'issues'
  | 'notifications'
  | 'profile'
  | 'settings'
  | 'auth';

export interface UserProfile {
  uid: string;
  username: string;
  displayName: string;
  bio?: string;
  avatarUrl?: string;
  portfolioUrl?: string;
  location?: string;
  role: 'developer' | 'admin';
  followersCount: number;
  followingCount: number;
  reposCount: number;
  preferredLanguage?: Language;
  createdAt?: unknown;
  updatedAt?: unknown;
  isCatalog?: boolean;
}

export interface UserPrivate {
  uid: string;
  email: string;
  notificationsEnabled: boolean;
  editorTabSize: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Repository {
  id: string;
  name: string;
  ownerId: string;
  ownerUsername: string;
  ownerAvatarUrl?: string;
  description?: string;
  visibility: 'public' | 'private';
  defaultBranch: string;
  branches: string[];
  language: string;
  topics?: string[];
  starsCount: number;
  forksCount: number;
  watchersCount: number;
  likesCount: number;
  issuesCount: number;
  prsCount: number;
  forkedFromId?: string;
  forkedFromName?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
  updatedLabel?: string;
  isCatalog?: boolean;
}

export interface RepoFile {
  id: string;
  repoId: string;
  ownerId: string;
  path: string;
  name: string;
  folder: string;
  branch: string;
  language: string;
  content: string;
  updatedBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface RepoCommit {
  id: string;
  repoId: string;
  branch: string;
  message: string;
  authorId: string;
  authorName: string;
  authorAvatarUrl?: string;
  filesChanged: number;
  createdAt?: unknown;
  dateLabel?: string;
}

export interface RepoComment {
  id: string;
  repoId: string;
  authorId: string;
  authorName: string;
  authorAvatarUrl?: string;
  body: string;
  createdAt?: unknown;
  updatedAt?: unknown;
  dateLabel?: string;
}

export interface RepoIssue {
  id: string;
  repoId: string;
  repoName: string;
  ownerId: string;
  authorId: string;
  authorName: string;
  authorAvatarUrl?: string;
  number: number;
  title: string;
  body: string;
  status: 'open' | 'closed';
  priority: 'low' | 'medium' | 'high';
  labels: string[];
  createdAt?: unknown;
  updatedAt?: unknown;
  dateLabel?: string;
}

export interface RepoPullRequest {
  id: string;
  repoId: string;
  repoName: string;
  ownerId: string;
  authorId: string;
  authorName: string;
  authorAvatarUrl?: string;
  number: number;
  title: string;
  body: string;
  sourceBranch: string;
  targetBranch: string;
  status: 'open' | 'merged' | 'closed';
  filesChanged: number;
  createdAt?: unknown;
  updatedAt?: unknown;
  dateLabel?: string;
}

export interface RepoMember {
  uid: string;
  username: string;
  role: 'admin' | 'maintainer' | 'contributor';
  addedBy: string;
  createdAt?: unknown;
}

export interface NotificationItem {
  id: string;
  recipientId: string;
  actorId: string;
  actorName: string;
  actorAvatarUrl?: string;
  type: 'star' | 'fork' | 'follow' | 'issue' | 'pr' | 'comment';
  title: string;
  message: string;
  targetPath?: string;
  read: boolean;
  createdAt?: unknown;
  dateLabel?: string;
}

export interface ActivityEvent {
  id: string;
  actorId: string;
  actorName: string;
  actorAvatarUrl?: string;
  type: 'repo_created' | 'commit' | 'star' | 'fork' | 'issue' | 'pr';
  repoId: string;
  repoName: string;
  summary: string;
  visibility: 'public' | 'private';
  createdAt?: unknown;
  dateLabel?: string;
}
