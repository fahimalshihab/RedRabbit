export type CryptoHackFile = {
  name: string;
  url: string;
  path: string | null;
  localName?: string;
};

export type CryptoHackChallenge = {
  id: string;
  title: string;
  points: number | null;
  solves: number | null;
  solutions: number | null;
  summary: string;
  description: string;
  url: string;
  files: CryptoHackFile[];
};

export type CryptoHackStage = {
  id: string;
  name: string;
  challenges: CryptoHackChallenge[];
};

export type CryptoHackCategory = {
  id: string;
  name: string;
  description: string;
  url: string;
  imageUrl: string | null;
  image: string | null;
  stages: CryptoHackStage[];
};

export type CryptoHackAssets = {
  logo: string;
  banner: string;
  categoryDir: string;
  filesDir: string;
};

export type CryptoHackCatalog = {
  source: {
    name: string;
    url: string;
    scrapedAt: string;
    note: string;
  };
  assets: CryptoHackAssets;
  totals: {
    categories: number;
    stages: number;
    challenges: number;
    localFiles?: number;
  };
  categories: CryptoHackCategory[];
};

export type CryptoHackChallengeContext = {
  category: CryptoHackCategory;
  stage: CryptoHackStage;
  challenge: CryptoHackChallenge;
  previous: { stage: CryptoHackStage; challenge: CryptoHackChallenge } | null;
  next: { stage: CryptoHackStage; challenge: CryptoHackChallenge } | null;
};

let cachedCatalog: CryptoHackCatalog | null = null;

export async function loadCryptoHackCatalog(): Promise<CryptoHackCatalog> {
  if (cachedCatalog) return cachedCatalog;
  const response = await fetch("/ctf/cryptohack.json");
  if (!response.ok) throw new Error(`Failed to load CryptoHack catalog (${response.status})`);
  cachedCatalog = (await response.json()) as CryptoHackCatalog;
  return cachedCatalog;
}

export function formatCryptoNumber(value: number | null): string {
  if (value === null || value === undefined) return "—";
  return value.toLocaleString();
}

export function formatCryptoDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
}

export function findCryptoHackChallenge(
  catalog: CryptoHackCatalog,
  challengeId: string,
): CryptoHackChallengeContext | null {
  for (const category of catalog.categories) {
    const ordered = category.stages.flatMap((stage) =>
      stage.challenges.map((challenge) => ({ stage, challenge })),
    );
    const index = ordered.findIndex((item) => item.challenge.id === challengeId);
    if (index === -1) continue;
    const item = ordered[index];
    return {
      category,
      stage: item.stage,
      challenge: item.challenge,
      previous: index > 0 ? ordered[index - 1] : null,
      next: index < ordered.length - 1 ? ordered[index + 1] : null,
    };
  }
  return null;
}
