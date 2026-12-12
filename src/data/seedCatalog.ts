import {
  ActivityEvent,
  RepoCommit,
  RepoFile,
  RepoIssue,
  RepoPullRequest,
  Repository,
  UserProfile,
} from '../types';

export const AVATAR_PRESETS = [
  '/src/assets/images/avatar_dev_amina_1797113780763.jpg',
  '/src/assets/images/avatar_dev_tariq_1797113780885.jpg',
  '/src/assets/images/avatar_dev_elena_1797113781056.jpg',
  '/src/assets/images/githubbob_app_icon_1797113780179.jpg',
];

export const HERO_WORKSPACE_IMAGE =
  '/src/assets/images/hero_developer_workspace_1797113780824.jpg';

export const CATALOG_DEVELOPERS: UserProfile[] = [
  {
    uid: 'dev_amina',
    username: 'amina-khalid',
    displayName: 'Amina Khalid',
    bio: 'Staff Distributed Systems Engineer building zero-copy edge runtimes and Arabic RTL design systems.',
    avatarUrl: '/src/assets/images/avatar_dev_amina_1797113780763.jpg',
    portfolioUrl: 'https://amina.dev',
    location: 'Dubai, UAE',
    role: 'developer',
    followersCount: 1420,
    followingCount: 84,
    reposCount: 2,
    preferredLanguage: 'ar',
    isCatalog: true,
  },
  {
    uid: 'dev_tariq',
    username: 'tariq-mansour',
    displayName: 'Tariq Mansour',
    bio: 'Compiler & Rust Systems Architect focused on WebAssembly sandboxes and high-throughput telemetry.',
    avatarUrl: '/src/assets/images/avatar_dev_tariq_1797113780885.jpg',
    portfolioUrl: 'https://tariq.systems',
    location: 'Cairo, Egypt',
    role: 'developer',
    followersCount: 980,
    followingCount: 62,
    reposCount: 2,
    preferredLanguage: 'en',
    isCatalog: true,
  },
  {
    uid: 'dev_elena',
    username: 'elena-rostova',
    displayName: 'Elena Rostova',
    bio: 'Open-source maintainer for vector inference pipelines and TypeScript static analysis tooling.',
    avatarUrl: '/src/assets/images/avatar_dev_elena_1797113781056.jpg',
    portfolioUrl: 'https://rostova.io',
    location: 'Zurich, Switzerland',
    role: 'developer',
    followersCount: 2150,
    followingCount: 110,
    reposCount: 1,
    preferredLanguage: 'en',
    isCatalog: true,
  },
];

export const CATALOG_REPOS: Repository[] = [
  {
    id: 'cat_edge_router',
    name: 'bob-edge-router',
    ownerId: 'dev_amina',
    ownerUsername: 'amina-khalid',
    ownerAvatarUrl: '/src/assets/images/avatar_dev_amina_1797113780763.jpg',
    description:
      'Ultra-fast typed HTTP router for edge workers with zero-allocation radix matching and automatic OpenAPI schemas.',
    visibility: 'public',
    defaultBranch: 'main',
    branches: ['main', 'feat/streaming-middleware', 'fix/trie-cache'],
    language: 'TypeScript',
    topics: ['edge', 'router', 'typescript', 'runtime'],
    starsCount: 842,
    forksCount: 114,
    watchersCount: 68,
    likesCount: 390,
    issuesCount: 2,
    prsCount: 1,
    updatedLabel: '2h ago',
    isCatalog: true,
  },
  {
    id: 'cat_rtl_kit',
    name: 'qalam-rtl-ui',
    ownerId: 'dev_amina',
    ownerUsername: 'amina-khalid',
    ownerAvatarUrl: '/src/assets/images/avatar_dev_amina_1797113780763.jpg',
    description:
      'Bidirectional React + Tailwind primitives engineered specifically for Arabic/English developer tools and dashboards.',
    visibility: 'public',
    defaultBranch: 'main',
    branches: ['main', 'v2-tokens'],
    language: 'React',
    topics: ['arabic', 'rtl', 'design-system', 'tailwind'],
    starsCount: 615,
    forksCount: 79,
    watchersCount: 41,
    likesCount: 288,
    issuesCount: 1,
    prsCount: 1,
    updatedLabel: '5h ago',
    isCatalog: true,
  },
  {
    id: 'cat_wasm_sandbox',
    name: 'forge-wasm-vm',
    ownerId: 'dev_tariq',
    ownerUsername: 'tariq-mansour',
    ownerAvatarUrl: '/src/assets/images/avatar_dev_tariq_1797113780885.jpg',
    description:
      'Deterministic WebAssembly execution sandbox in Rust with fuel-based metering and capability-based filesystem mounts.',
    visibility: 'public',
    defaultBranch: 'main',
    branches: ['main', 'simd-lanes'],
    language: 'Rust',
    topics: ['rust', 'webassembly', 'sandbox', 'security'],
    starsCount: 1290,
    forksCount: 164,
    watchersCount: 112,
    likesCount: 540,
    issuesCount: 1,
    prsCount: 0,
    updatedLabel: '1d ago',
    isCatalog: true,
  },
  {
    id: 'cat_vector_eval',
    name: 'tensor-eval-bench',
    ownerId: 'dev_elena',
    ownerUsername: 'elena-rostova',
    ownerAvatarUrl: '/src/assets/images/avatar_dev_elena_1797113781056.jpg',
    description:
      'Reproducible evaluation harness for semantic code retrieval, AST chunking, and latency benchmarking in Python.',
    visibility: 'public',
    defaultBranch: 'main',
    branches: ['main', 'async-batch'],
    language: 'Python',
    topics: ['python', 'ai', 'benchmarks', 'ast'],
    starsCount: 954,
    forksCount: 132,
    watchersCount: 77,
    likesCount: 412,
    issuesCount: 1,
    prsCount: 1,
    updatedLabel: '6h ago',
    isCatalog: true,
  },
  {
    id: 'cat_go_cache',
    name: 'shardkv-go',
    ownerId: 'dev_tariq',
    ownerUsername: 'tariq-mansour',
    ownerAvatarUrl: '/src/assets/images/avatar_dev_tariq_1797113780885.jpg',
    description:
      'Lock-free sharded in-memory cache in Go with consistent hashing, TTL sweeps, and Prometheus metrics export.',
    visibility: 'public',
    defaultBranch: 'main',
    branches: ['main', 'raft-replication'],
    language: 'Go',
    topics: ['go', 'distributed', 'cache'],
    starsCount: 488,
    forksCount: 52,
    watchersCount: 34,
    likesCount: 205,
    issuesCount: 0,
    prsCount: 0,
    updatedLabel: '3d ago',
    isCatalog: true,
  },
];

export const CATALOG_FILES: Record<string, RepoFile[]> = {
  cat_edge_router: [
    {
      id: 'f1',
      repoId: 'cat_edge_router',
      ownerId: 'dev_amina',
      path: 'README.md',
      name: 'README.md',
      folder: '',
      branch: 'main',
      language: 'markdown',
      updatedBy: 'dev_amina',
      content: `# bob-edge-router

A zero-allocation typed HTTP router designed for edge isolates and Node runtimes.

## Features
- **Radix Tree Matching**: O(k) path lookup with zero regex backtracking.
- **Typed Context**: End-to-end TypeScript inference for route params and JSON payloads.
- **Middleware Pipelines**: Composable async guards with sub-millisecond overhead.

\`\`\`ts
import { createRouter } from './src/router';

const app = createRouter();
app.get('/repos/:owner/:name', (ctx) => {
  return ctx.json({ owner: ctx.params.owner, repo: ctx.params.name });
});
\`\`\`
`,
    },
    {
      id: 'f2',
      repoId: 'cat_edge_router',
      ownerId: 'dev_amina',
      path: 'src/router.ts',
      name: 'router.ts',
      folder: 'src',
      branch: 'main',
      language: 'typescript',
      updatedBy: 'dev_amina',
      content: `export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';

export interface RouteContext<P extends Record<string, string> = Record<string, string>> {
  request: Request;
  params: P;
  json: <T>(data: T, status?: number) => Response;
}

type Handler = (ctx: RouteContext) => Promise<Response> | Response;

interface RouteNode {
  segment: string;
  paramName?: string;
  handlers: Partial<Record<HttpMethod, Handler>>;
  children: Map<string, RouteNode>;
  paramChild?: RouteNode;
}

export function createRouter() {
  const root: RouteNode = {
    segment: '',
    handlers: {},
    children: new Map(),
  };

  function register(method: HttpMethod, path: string, handler: Handler) {
    const parts = path.split('/').filter(Boolean);
    let current = root;

    for (const part of parts) {
      if (part.startsWith(':')) {
        if (!current.paramChild) {
          current.paramChild = {
            segment: part,
            paramName: part.slice(1),
            handlers: {},
            children: new Map(),
          };
        }
        current = current.paramChild;
      } else {
        let next = current.children.get(part);
        if (!next) {
          next = { segment: part, handlers: {}, children: new Map() };
          current.children.set(part, next);
        }
        current = next;
      }
    }
    current.handlers[method] = handler;
  }

  async function handle(request: Request): Promise<Response> {
    const url = new URL(request.url);
    const parts = url.pathname.split('/').filter(Boolean);
    const params: Record<string, string> = {};
    let current: RouteNode | undefined = root;

    for (const part of parts) {
      const exact = current.children.get(part);
      if (exact) {
        current = exact;
      } else if (current.paramChild) {
        if (current.paramChild.paramName) {
          params[current.paramChild.paramName] = decodeURIComponent(part);
        }
        current = current.paramChild;
      } else {
        return new Response(JSON.stringify({ error: 'Not Found' }), { status: 404 });
      }
    }

    const handler = current.handlers[request.method as HttpMethod];
    if (!handler) {
      return new Response(JSON.stringify({ error: 'Method Not Allowed' }), { status: 405 });
    }

    return handler({
      request,
      params,
      json: (data, status = 200) =>
        new Response(JSON.stringify(data), {
          status,
          headers: { 'Content-Type': 'application/json' },
        }),
    });
  }

  return {
    get: (path: string, handler: Handler) => register('GET', path, handler),
    post: (path: string, handler: Handler) => register('POST', path, handler),
    handle,
  };
}
`,
    },
    {
      id: 'f3',
      repoId: 'cat_edge_router',
      ownerId: 'dev_amina',
      path: 'package.json',
      name: 'package.json',
      folder: '',
      branch: 'main',
      language: 'json',
      updatedBy: 'dev_amina',
      content: `{
  "name": "bob-edge-router",
  "version": "1.4.2",
  "type": "module",
  "exports": "./src/router.ts",
  "scripts": {
    "test": "vitest run"
  }
}
`,
    },
  ],
  cat_rtl_kit: [
    {
      id: 'f_rtl_1',
      repoId: 'cat_rtl_kit',
      ownerId: 'dev_amina',
      path: 'README.md',
      name: 'README.md',
      folder: '',
      branch: 'main',
      language: 'markdown',
      updatedBy: 'dev_amina',
      content: `# qalam-rtl-ui

Bidirectional developer interface primitives for Arabic (RTL) and English (LTR).

- Logical spacing (\`ms-\`, \`me-\`, \`ps-\`, \`pe-\`)
- Monospace LTR code containment inside RTL layouts
- High-contrast dark obsidian surface tokens
`,
    },
    {
      id: 'f_rtl_2',
      repoId: 'cat_rtl_kit',
      ownerId: 'dev_amina',
      path: 'src/DirectionShell.tsx',
      name: 'DirectionShell.tsx',
      folder: 'src',
      branch: 'main',
      language: 'typescript',
      updatedBy: 'dev_amina',
      content: `import React from 'react';

interface DirectionShellProps {
  dir: 'ltr' | 'rtl';
  children: React.ReactNode;
}

export function DirectionShell({ dir, children }: DirectionShellProps) {
  return (
    <div dir={dir} className="min-h-screen bg-[#090b10] text-slate-100">
      {children}
    </div>
  );
}
`,
    },
  ],
  cat_wasm_sandbox: [
    {
      id: 'f_wasm_1',
      repoId: 'cat_wasm_sandbox',
      ownerId: 'dev_tariq',
      path: 'README.md',
      name: 'README.md',
      folder: '',
      branch: 'main',
      language: 'markdown',
      updatedBy: 'dev_tariq',
      content: `# forge-wasm-vm

Deterministic WebAssembly runtime written in Rust for untrusted plugin isolation.

- Strict instruction fuel limits
- Zero ambient host privileges
- Sub-5ms cold boot per isolate
`,
    },
    {
      id: 'f_wasm_2',
      repoId: 'cat_wasm_sandbox',
      ownerId: 'dev_tariq',
      path: 'src/meter.rs',
      name: 'meter.rs',
      folder: 'src',
      branch: 'main',
      language: 'rust',
      updatedBy: 'dev_tariq',
      content: `#[derive(Debug, Clone, Copy)]
pub struct FuelMeter {
    remaining: u64,
}

impl FuelMeter {
    pub fn new(budget: u64) -> Self {
        Self { remaining: budget }
    }

    pub fn consume(&mut self, cost: u64) -> Result<(), &'static str> {
        if self.remaining < cost {
            return Err("FuelExhausted");
        }
        self.remaining -= cost;
        Ok(())
    }

    pub fn remaining(&self) -> u64 {
        self.remaining
    }
}
`,
    },
  ],
  cat_vector_eval: [
    {
      id: 'f_py_1',
      repoId: 'cat_vector_eval',
      ownerId: 'dev_elena',
      path: 'README.md',
      name: 'README.md',
      folder: '',
      branch: 'main',
      language: 'markdown',
      updatedBy: 'dev_elena',
      content: `# tensor-eval-bench

Benchmark suite for AST-aware code chunking and semantic retrieval latency.
`,
    },
    {
      id: 'f_py_2',
      repoId: 'cat_vector_eval',
      ownerId: 'dev_elena',
      path: 'bench/metrics.py',
      name: 'metrics.py',
      folder: 'bench',
      branch: 'main',
      language: 'python',
      updatedBy: 'dev_elena',
      content: `from dataclasses import dataclass
from typing import List


@dataclass
class RetrievalResult:
    query: str
    relevant_ids: List[str]
    retrieved_ids: List[str]


def mean_reciprocal_rank(results: List[RetrievalResult]) -> float:
    total = 0.0
    for item in results:
        for rank, doc_id in enumerate(item.retrieved_ids, start=1):
            if doc_id in item.relevant_ids:
                total += 1.0 / rank
                break
    return total / max(len(results), 1)
`,
    },
  ],
  cat_go_cache: [
    {
      id: 'f_go_1',
      repoId: 'cat_go_cache',
      ownerId: 'dev_tariq',
      path: 'README.md',
      name: 'README.md',
      folder: '',
      branch: 'main',
      language: 'markdown',
      updatedBy: 'dev_tariq',
      content: `# shardkv-go

Sharded concurrent cache in Go using FNV-1a bucket hashing.
`,
    },
    {
      id: 'f_go_2',
      repoId: 'cat_go_cache',
      ownerId: 'dev_tariq',
      path: 'cache/shard.go',
      name: 'shard.go',
      folder: 'cache',
      branch: 'main',
      language: 'go',
      updatedBy: 'dev_tariq',
      content: `package cache

import "sync"

type Shard struct {
\tmu    sync.RWMutex
\titems map[string][]byte
}

func NewShard() *Shard {
\treturn &Shard{items: make(map[string][]byte)}
}

func (s *Shard) Set(key string, val []byte) {
\ts.mu.Lock()
\tdefer s.mu.Unlock()
\ts.items[key] = val
}

func (s *Shard) Get(key string) ([]byte, bool) {
\ts.mu.RLock()
\tdefer s.mu.RUnlock()
\tv, ok := s.items[key]
\treturn v, ok
}
`,
    },
  ],
};

export const CATALOG_COMMITS: Record<string, RepoCommit[]> = {
  cat_edge_router: [
    {
      id: 'c1',
      repoId: 'cat_edge_router',
      branch: 'main',
      message: 'perf: eliminate string allocation in radix lookup loop',
      authorId: 'dev_amina',
      authorName: 'Amina Khalid',
      authorAvatarUrl: '/src/assets/images/avatar_dev_amina_1797113780763.jpg',
      filesChanged: 2,
      dateLabel: '2 hours ago',
    },
    {
      id: 'c2',
      repoId: 'cat_edge_router',
      branch: 'main',
      message: 'docs: add typed params example to README.md',
      authorId: 'dev_amina',
      authorName: 'Amina Khalid',
      authorAvatarUrl: '/src/assets/images/avatar_dev_amina_1797113780763.jpg',
      filesChanged: 1,
      dateLabel: 'Yesterday',
    },
  ],
  cat_wasm_sandbox: [
    {
      id: 'c3',
      repoId: 'cat_wasm_sandbox',
      branch: 'main',
      message: 'feat(meter): enforce strict fuel boundary on host calls',
      authorId: 'dev_tariq',
      authorName: 'Tariq Mansour',
      authorAvatarUrl: '/src/assets/images/avatar_dev_tariq_1797113780885.jpg',
      filesChanged: 3,
      dateLabel: '1 day ago',
    },
  ],
};

export const CATALOG_ISSUES: RepoIssue[] = [
  {
    id: 'cat_iss_1',
    repoId: 'cat_edge_router',
    repoName: 'bob-edge-router',
    ownerId: 'dev_amina',
    authorId: 'dev_tariq',
    authorName: 'Tariq Mansour',
    authorAvatarUrl: '/src/assets/images/avatar_dev_tariq_1797113780885.jpg',
    number: 14,
    title: 'Support wildcard catch-all routes (*splat) after static prefixes',
    body: 'Currently dynamic routes stop at single `:param` segments. Adding `*splat` trailing matchers would simplify static asset fallback.',
    status: 'open',
    priority: 'high',
    labels: ['enhancement', 'routing'],
    dateLabel: '3h ago',
  },
  {
    id: 'cat_iss_2',
    repoId: 'cat_rtl_kit',
    repoName: 'qalam-rtl-ui',
    ownerId: 'dev_amina',
    authorId: 'dev_elena',
    authorName: 'Elena Rostova',
    authorAvatarUrl: '/src/assets/images/avatar_dev_elena_1797113781056.jpg',
    number: 7,
    title: 'Ensure inline code snippets stay dir="ltr" inside Arabic paragraphs',
    body: 'Punctuation characters at the boundary of inline `<code>` tags flip visually unless `unicode-bidi: isolate` is applied.',
    status: 'open',
    priority: 'medium',
    labels: ['bug', 'rtl'],
    dateLabel: '1d ago',
  },
  {
    id: 'cat_iss_3',
    repoId: 'cat_vector_eval',
    repoName: 'tensor-eval-bench',
    ownerId: 'dev_elena',
    authorId: 'dev_amina',
    authorName: 'Amina Khalid',
    authorAvatarUrl: '/src/assets/images/avatar_dev_amina_1797113780763.jpg',
    number: 22,
    title: 'Add NDCG@10 metric alongside Mean Reciprocal Rank',
    body: 'Multi-file repository queries have graded relevance; MRR alone misses recall depth.',
    status: 'closed',
    priority: 'low',
    labels: ['metrics'],
    dateLabel: '4d ago',
  },
];

export const CATALOG_PRS: RepoPullRequest[] = [
  {
    id: 'cat_pr_1',
    repoId: 'cat_edge_router',
    repoName: 'bob-edge-router',
    ownerId: 'dev_amina',
    authorId: 'dev_elena',
    authorName: 'Elena Rostova',
    authorAvatarUrl: '/src/assets/images/avatar_dev_elena_1797113781056.jpg',
    number: 19,
    title: 'feat: add streaming SSE helper on RouteContext',
    body: 'Adds `ctx.stream()` with proper Backpressure-safe ReadableStream cleanup.',
    sourceBranch: 'feat/streaming-middleware',
    targetBranch: 'main',
    status: 'open',
    filesChanged: 4,
    dateLabel: '4h ago',
  },
  {
    id: 'cat_pr_2',
    repoId: 'cat_vector_eval',
    repoName: 'tensor-eval-bench',
    ownerId: 'dev_elena',
    authorId: 'dev_tariq',
    authorName: 'Tariq Mansour',
    authorAvatarUrl: '/src/assets/images/avatar_dev_tariq_1797113780885.jpg',
    number: 11,
    title: 'perf: async batch embedding runner',
    body: 'Parallelizes batch fixture loading using asyncio.TaskGroup.',
    sourceBranch: 'async-batch',
    targetBranch: 'main',
    status: 'merged',
    filesChanged: 3,
    dateLabel: '2d ago',
  },
];

export const CATALOG_ACTIVITIES: ActivityEvent[] = [
  {
    id: 'act_1',
    actorId: 'dev_amina',
    actorName: 'Amina Khalid',
    actorAvatarUrl: '/src/assets/images/avatar_dev_amina_1797113780763.jpg',
    type: 'commit',
    repoId: 'cat_edge_router',
    repoName: 'amina-khalid/bob-edge-router',
    summary: 'Committed performance optimization to main (2 files changed)',
    visibility: 'public',
    dateLabel: '2 hours ago',
  },
  {
    id: 'act_2',
    actorId: 'dev_elena',
    actorName: 'Elena Rostova',
    actorAvatarUrl: '/src/assets/images/avatar_dev_elena_1797113781056.jpg',
    type: 'pr',
    repoId: 'cat_edge_router',
    repoName: 'amina-khalid/bob-edge-router',
    summary: 'Opened pull request #19: feat: add streaming SSE helper on RouteContext',
    visibility: 'public',
    dateLabel: '4 hours ago',
  },
  {
    id: 'act_3',
    actorId: 'dev_tariq',
    actorName: 'Tariq Mansour',
    actorAvatarUrl: '/src/assets/images/avatar_dev_tariq_1797113780885.jpg',
    type: 'issue',
    repoId: 'cat_edge_router',
    repoName: 'amina-khalid/bob-edge-router',
    summary: 'Opened issue #14: Support wildcard catch-all routes (*splat)',
    visibility: 'public',
    dateLabel: '3 hours ago',
  },
  {
    id: 'act_4',
    actorId: 'dev_tariq',
    actorName: 'Tariq Mansour',
    actorAvatarUrl: '/src/assets/images/avatar_dev_tariq_1797113780885.jpg',
    type: 'commit',
    repoId: 'cat_wasm_sandbox',
    repoName: 'tariq-mansour/forge-wasm-vm',
    summary: 'Enforced strict fuel metering boundaries in src/meter.rs',
    visibility: 'public',
    dateLabel: '1 day ago',
  },
];
