export type ForensicsFile = {
  name: string;
  path: string | null;
  size: number;
  githubUrl: string;
};

export type ForensicsEntry = {
  id: string;
  repoId: string;
  title: string;
  ctf: string;
  year: number | null;
  category: string;
  summary: string;
  path: string;
  sourceUrl: string;
  content: string;
  files: ForensicsFile[];
  fileCount: number;
  filesOmitted: boolean;
};

export type ForensicsGroup = {
  id: string;
  name: string;
  entries: ForensicsEntry[];
};

export type ForensicsRepo = {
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
  groups: ForensicsGroup[];
};

export type ForensicsResource = {
  id: string;
  name: string;
  url: string;
  kind?: string;
  description: string;
};

export type ForensicsRoadmapStep = {
  id: string;
  step: string;
  title: string;
  tools: string[];
  practice: string;
};

export type ForensicsPriorityItem = {
  name: string;
  url: string;
  kind: string;
};

export type ForensicsToolkit = {
  apt: string[];
  pip: string[];
  note: string;
};

export type ForensicsCatalog = {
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
    platforms: number;
    datasets: number;
    collections: number;
  };
  repos: ForensicsRepo[];
  resources: {
    platforms: ForensicsResource[];
    datasets: ForensicsResource[];
    collections: ForensicsResource[];
    toolkit: ForensicsToolkit;
    roadmap: ForensicsRoadmapStep[];
    priority: ForensicsPriorityItem[];
  };
};

export type ForensicsEntryContext = {
  repo: ForensicsRepo;
  group: ForensicsGroup;
  entry: ForensicsEntry;
  previous: { repo: ForensicsRepo; entry: ForensicsEntry } | null;
  next: { repo: ForensicsRepo; entry: ForensicsEntry } | null;
};

let cachedCatalog: ForensicsCatalog | null = null;

export async function loadForensicsCatalog(): Promise<ForensicsCatalog> {
  if (cachedCatalog) return cachedCatalog;
  const response = await fetch("/ctf/forensics.json");
  if (!response.ok) {
    throw new Error(`Failed to load Forensics catalog (${response.status})`);
  }
  cachedCatalog = (await response.json()) as ForensicsCatalog;
  return cachedCatalog;
}

export function formatForensicsDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
}

export function formatForensicsSize(bytes: number): string {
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

export function findForensicsEntry(
  catalog: ForensicsCatalog,
  entryId: string,
): ForensicsEntryContext | null {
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
