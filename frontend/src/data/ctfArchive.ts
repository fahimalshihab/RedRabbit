export type CtfArchiveFile = {
  name: string;
  path: string;
  size: number;
};

export type CtfArchiveChallenge = {
  id: string;
  title: string;
  authors: string[];
  originalCtf: string;
  year: number;
  description: string;
  summary: string;
  flagFormat: string | null;
  dynamic: boolean;
  type: "static" | "dynamic";
  repoPath: string;
  repoUrl: string;
  files: CtfArchiveFile[];
};

export type CtfArchiveYear = {
  id: string;
  name: string;
  challenges: CtfArchiveChallenge[];
};

export type CtfArchiveCatalog = {
  source: {
    name: string;
    url: string;
    repoUrl: string;
    scrapedAt: string;
    commit: string | null;
    note: string;
  };
  assets: {
    logo: string;
    banner: string;
    filesDir: string;
  };
  totals: {
    challenges: number;
    ctfs: number;
    years: number;
    dynamic: number;
    static: number;
    localFiles: number;
  };
  years: CtfArchiveYear[];
};

export type CtfArchiveChallengeContext = {
  year: CtfArchiveYear;
  challenge: CtfArchiveChallenge;
  previous: { year: CtfArchiveYear; challenge: CtfArchiveChallenge } | null;
  next: { year: CtfArchiveYear; challenge: CtfArchiveChallenge } | null;
};

let cachedCatalog: CtfArchiveCatalog | null = null;

export async function loadCtfArchiveCatalog(): Promise<CtfArchiveCatalog> {
  if (cachedCatalog) return cachedCatalog;
  const response = await fetch("/ctf/ctf-archive.json");
  if (!response.ok) throw new Error(`Failed to load CTF Archive catalog (${response.status})`);
  cachedCatalog = (await response.json()) as CtfArchiveCatalog;
  return cachedCatalog;
}

export function formatCtfArchiveDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
}

export function formatFileSize(bytes: number): string {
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

export function findCtfArchiveChallenge(
  catalog: CtfArchiveCatalog,
  challengeId: string,
): CtfArchiveChallengeContext | null {
  const ordered = catalog.years.flatMap((year) =>
    year.challenges.map((challenge) => ({ year, challenge })),
  );
  const index = ordered.findIndex((item) => item.challenge.id === challengeId);
  if (index === -1) return null;
  const item = ordered[index];
  return {
    year: item.year,
    challenge: item.challenge,
    previous: index > 0 ? ordered[index - 1] : null,
    next: index < ordered.length - 1 ? ordered[index + 1] : null,
  };
}
