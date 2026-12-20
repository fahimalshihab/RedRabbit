import type { ChallengeSummary, LabSession, ProgressData, VM } from "../api/types";
import type { WebCatalogMeta } from "../data/webCatalog";
import { CATEGORY_DEFINITIONS, categoryIdForService, groupServicesByCategory } from "./categories";
import { groupChallengesByService } from "./services";

export type ProgressEntry = ProgressData["challenges"][number];

export type DomainSummary = {
  id: string;
  name: string;
  description: string;
  countLabel: string;
  percent: number;
  status: string;
  planned: boolean;
  href: string;
};

const DIFFICULTY_RANK: Record<string, number> = {
  beginner: 1,
  intermediate: 2,
  advanced: 3,
};

export function percentOf(done: number, total: number): number {
  if (!total) return 0;
  return Math.max(0, Math.min(100, Math.round((done / total) * 100)));
}

export function serviceIdForChallengeSummary(challenge: ChallengeSummary): string {
  return (
    challenge.service_id ||
    (challenge.id.startsWith("ftp-") ? "ftp" : challenge.id.startsWith("ssh-") ? "ssh" : challenge.id)
  );
}

export function domainIdForChallenge(challenge: ChallengeSummary): string {
  return categoryIdForService(serviceIdForChallengeSummary(challenge));
}

export function domainNameForId(domainId: string): string {
  return CATEGORY_DEFINITIONS.find((item) => item.id === domainId)?.name ?? "Services";
}

export function buildDomainSummaries(input: {
  challenges: ChallengeSummary[];
  progress?: ProgressData | null;
  webMeta?: WebCatalogMeta | null;
  webCoreDone?: number;
  webLabsDone?: number;
}): DomainSummary[] {
  const { challenges, progress, webMeta, webCoreDone = 0, webLabsDone = 0 } = input;
  const services = groupChallengesByService(challenges);
  const categories = groupServicesByCategory(services);
  const progressById = new Map((progress?.challenges ?? []).map((entry) => [entry.challenge_id, entry]));
  const buckets = new Map<string, { done: number; total: number; count: number }>();

  for (const challenge of challenges) {
    const domainId = domainIdForChallenge(challenge);
    const entry = progressById.get(challenge.id);
    const total = entry?.objectives_total ?? challenge.objective_count ?? 0;
    const done = entry?.objectives_completed ?? challenge.objectives_completed ?? 0;
    const bucket = buckets.get(domainId) ?? { done: 0, total: 0, count: 0 };
    bucket.done += done;
    bucket.total += total;
    bucket.count += 1;
    buckets.set(domainId, bucket);
  }

  return categories.map((category) => {
    if (category.id === "web") {
      const countLabel = webMeta
        ? `${webMeta.topics} topics · ${webMeta.labs} labs`
        : "PortSwigger Web Security Academy";
      const total = webMeta ? webMeta.coreTopics + webMeta.labs : 0;
      const percent = total ? percentOf(webCoreDone + webLabsDone, total) : 0;
      return {
        id: category.id,
        name: category.name,
        description: category.description,
        countLabel,
        percent,
        status: percent >= 100 && total > 0 ? "Completed" : percent > 0 ? "In progress" : "Not started",
        planned: false,
        href: `/challenges/categories/${category.id}`,
      };
    }
    if (category.services.length > 0) {
      const bucket = buckets.get(category.id) ?? { done: 0, total: 0, count: 0 };
      const percent = percentOf(bucket.done, bucket.total);
      return {
        id: category.id,
        name: category.name,
        description: category.description,
        countLabel: `${bucket.count} lessons`,
        percent,
        status: percent >= 100 && bucket.total > 0 ? "Completed" : percent > 0 ? "In progress" : "Not started",
        planned: false,
        href: `/challenges/categories/${category.id}`,
      };
    }
    const bucket = buckets.get(category.id);
    if (category.topics.length > 0) {
      const percent = bucket ? percentOf(bucket.done, bucket.total) : 0;
      return {
        id: category.id,
        name: category.name,
        description: category.description,
        countLabel: `${category.topics.length} topics`,
        percent,
        status: percent > 0 ? "In progress" : "Planned",
        planned: percent === 0,
        href: `/challenges/categories/${category.id}`,
      };
    }
    return {
      id: category.id,
      name: category.name,
      description: category.description,
      countLabel: "0 lessons",
      percent: 0,
      status: "Not started",
      planned: false,
      href: `/challenges/categories/${category.id}`,
    };
  });
}

export function totalLabTimeSeconds(sessions: LabSession[], now = Date.now()): number {
  let total = 0;
  for (const session of sessions) {
    if (!session.started_at) continue;
    const start = Date.parse(session.started_at);
    if (Number.isNaN(start)) continue;
    let end = start;
    if (session.stopped_at) {
      end = Date.parse(session.stopped_at);
    } else if (session.status === "running" || session.status === "starting") {
      end = now;
    }
    if (!Number.isNaN(end) && end > start) {
      total += (end - start) / 1000;
    }
  }
  return Math.round(total);
}

export function formatLabTime(seconds: number): string {
  if (seconds <= 0) return "0m";
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  if (hours > 0) return `${hours}h ${minutes}m`;
  if (minutes > 0) return `${minutes}m`;
  return `${Math.max(1, Math.round(seconds))}s`;
}

export function getCurrentLearning(
  challenges: ChallengeSummary[],
  progress?: ProgressData | null,
) {
  if (!challenges.length) return null;
  const entries = progress?.challenges ?? [];
  const challengeMap = new Map(challenges.map((item) => [item.id, item]));
  const sorted = [...entries].sort((a, b) => {
    const aTime = a.updated_at ? Date.parse(a.updated_at) : 0;
    const bTime = b.updated_at ? Date.parse(b.updated_at) : 0;
    return bTime - aTime;
  });
  const currentEntry =
    sorted.find((entry) => !entry.completed && entry.objectives_completed > 0) ??
    sorted.find((entry) => !entry.completed && entry.first_started_at) ??
    sorted.find((entry) => !entry.completed);
  const challenge =
    (currentEntry && challengeMap.get(currentEntry.challenge_id)) ??
    challenges.find((item) => item.image_ready) ??
    challenges[0];
  const entry = currentEntry && currentEntry.challenge_id === challenge.id ? currentEntry : progress?.challenges.find((item) => item.challenge_id === challenge.id);
  const total = entry?.objectives_total ?? challenge.objective_count ?? 0;
  const done = entry?.objectives_completed ?? challenge.objectives_completed ?? 0;
  const domainId = domainIdForChallenge(challenge);
  return {
    challenge,
    entry,
    domainId,
    domainName: domainNameForId(domainId),
    done,
    total,
    percent: percentOf(done, total),
    lessonNumber: total > 0 ? Math.min(done + 1, total) : 1,
  };
}

export function getRecommendedChallenges(
  challenges: ChallengeSummary[],
  progress?: ProgressData | null,
  currentDomainId?: string,
  limit = 3,
): ChallengeSummary[] {
  const progressById = new Map((progress?.challenges ?? []).map((entry) => [entry.challenge_id, entry]));
  const pending = challenges.filter((challenge) => !progressById.get(challenge.id)?.completed);
  const ready = pending.filter((challenge) => challenge.image_ready);
  const pool = ready.length > 0 ? ready : pending;
  return [...pool]
    .sort((a, b) => {
      const aSame = currentDomainId && domainIdForChallenge(a) === currentDomainId ? 0 : 1;
      const bSame = currentDomainId && domainIdForChallenge(b) === currentDomainId ? 0 : 1;
      if (aSame !== bSame) return aSame - bSame;
      const diff =
        (DIFFICULTY_RANK[a.difficulty.toLowerCase()] ?? 9) -
        (DIFFICULTY_RANK[b.difficulty.toLowerCase()] ?? 9);
      if (diff !== 0) return diff;
      return a.estimated_minutes - b.estimated_minutes || a.name.localeCompare(b.name);
    })
    .slice(0, limit);
}

export function findActiveSession(
  sessions: LabSession[],
  vms: VM[] = [],
): { session: LabSession | null; vm: VM | null } {
  if (!sessions.length) return { session: null, vm: null };
  const live = sessions.find((session) =>
    session.status === "running" || session.status === "starting" || session.status === "created",
  );
  const session = live ?? sessions[0];
  const vm =
    vms.find((item) => (session.vm_id && item.id === session.vm_id) || item.session_id === session.id) ??
    null;
  return { session, vm };
}
