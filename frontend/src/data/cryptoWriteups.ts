export type CryptoWriteupFile = {
  name: string;
  path: string | null;
  size: number;
  githubUrl: string;
};

export type CryptoWriteupEntry = {
  id: string;
  repoId: string;
  title: string;
  ctf: string;
  year: number;
  category: string;
  points: number | null;
  solves: number | null;
  subtitle: string | null;
  summary: string;
  path: string;
  sourceUrl: string;
  content: string;
  files: CryptoWriteupFile[];
  fileCount: number;
  filesOmitted: boolean;
};

export type CryptoWriteupGroup = {
  id: string;
  name: string;
  entries: CryptoWriteupEntry[];
};

export type CryptoWriteupRepo = {
  id: string;
  name: string;
  owner: string;
  url: string;
  kind: "writeups" | "toolkit";
  description: string;
  branch: string;
  commit: string | null;
  groups: CryptoWriteupGroup[];
};

export type CryptoWriteupsCatalog = {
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
    writeupRepos: number;
    toolkitRepos: number;
  };
  repos: CryptoWriteupRepo[];
};

export type CryptoWriteupEntryContext = {
  repo: CryptoWriteupRepo;
  group: CryptoWriteupGroup;
  entry: CryptoWriteupEntry;
  previous: { repo: CryptoWriteupRepo; entry: CryptoWriteupEntry } | null;
  next: { repo: CryptoWriteupRepo; entry: CryptoWriteupEntry } | null;
};

let cachedCatalog: CryptoWriteupsCatalog | null = null;

export async function loadCryptoWriteupsCatalog(): Promise<CryptoWriteupsCatalog> {
  if (cachedCatalog) return cachedCatalog;
  const response = await fetch("/ctf/crypto-writeups.json");
  if (!response.ok) throw new Error(`Failed to load crypto writeups catalog (${response.status})`);
  cachedCatalog = (await response.json()) as CryptoWriteupsCatalog;
  return cachedCatalog;
}

export function formatCryptoWriteupsDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
}

export function formatWriteupSize(bytes: number): string {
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

export function findCryptoWriteupEntry(
  catalog: CryptoWriteupsCatalog,
  entryId: string,
): CryptoWriteupEntryContext | null {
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
