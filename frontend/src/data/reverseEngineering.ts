export type ReverseEngineeringFile = {
  name: string;
  path: string | null;
  size: number;
  githubUrl: string;
};

export type ReverseEngineeringEntry = {
  id: string;
  repoId: string;
  title: string;
  ctf: string;
  year: number | null;
  category: string;
  authors: string[];
  summary: string;
  path: string;
  sourceUrl: string;
  content: string;
  files: ReverseEngineeringFile[];
  fileCount: number;
  filesOmitted: boolean;
};

export type ReverseEngineeringGroup = {
  id: string;
  name: string;
  entries: ReverseEngineeringEntry[];
};

export type ReverseEngineeringRepo = {
  id: string;
  name: string;
  owner: string;
  repo: string;
  url: string;
  branch: string;
  license: string | null;
  description: string;
  groupBy: "year" | "ctf";
  entryCount: number;
  groups: ReverseEngineeringGroup[];
};

export type ReverseEngineeringResource = {
  id: string;
  name: string;
  url: string;
  kind?: string;
  description: string;
};

export type ReverseEngineeringCatalog = {
  source: {
    name: string;
    scrapedAt: string;
    note: string;
  };
  assets: {
    filesDir: string;
  };
  totals: {
    repos: number;
    entries: number;
    files: number;
    databases: number;
    topics: number;
  };
  repos: ReverseEngineeringRepo[];
  resources: {
    databases: ReverseEngineeringResource[];
    topics: ReverseEngineeringResource[];
  };
};

export type ReverseEngineeringEntryContext = {
  repo: ReverseEngineeringRepo;
  group: ReverseEngineeringGroup;
  entry: ReverseEngineeringEntry;
  previous: { repo: ReverseEngineeringRepo; entry: ReverseEngineeringEntry } | null;
  next: { repo: ReverseEngineeringRepo; entry: ReverseEngineeringEntry } | null;
};

let cachedCatalog: ReverseEngineeringCatalog | null = null;

export async function loadReverseEngineeringCatalog(): Promise<ReverseEngineeringCatalog> {
  if (cachedCatalog) return cachedCatalog;
  const response = await fetch("/ctf/reverse-engineering.json");
  if (!response.ok) {
    throw new Error(`Failed to load Reverse Engineering catalog (${response.status})`);
  }
  cachedCatalog = (await response.json()) as ReverseEngineeringCatalog;
  return cachedCatalog;
}

export function formatReverseEngineeringDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
}

export function formatReverseEngineeringSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  let value = bytes;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit += 1;
  }
  return `${value >= 10 || unit === 0 ? Math.round(value) : value.toFixed(1)} ${units[unit]}`;
}

export function findReverseEngineeringEntry(
  catalog: ReverseEngineeringCatalog,
  entryId: string,
): ReverseEngineeringEntryContext | null {
  const ordered = catalog.repos.flatMap((repo) =>
    repo.groups.flatMap((group) =>
      group.entries.map((entry) => ({ repo, group, entry })),
    ),
  );
  const index = ordered.findIndex((item) => item.entry.id === entryId);
  if (index === -1) return null;
  const item = ordered[index];
  const prev = index > 0 ? ordered[index - 1] : null;
  const next = index < ordered.length - 1 ? ordered[index + 1] : null;
  return {
    repo: item.repo,
    group: item.group,
    entry: item.entry,
    previous: prev ? { repo: prev.repo, entry: prev.entry } : null,
    next: next ? { repo: next.repo, entry: next.entry } : null,
  };
}
