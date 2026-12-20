import type { ChallengeSummary } from "../api/types";

export type ServiceSummary = {
  id: string;
  name: string;
  category: string;
  description: string;
  challenges: ChallengeSummary[];
  ports: number[];
  xp: number;
  objectiveCount: number;
  objectivesCompleted: number;
  estimatedMinutes: number;
  cleared: boolean;
  imageReady: boolean;
  difficulty: string;
  difficultyLabel: string;
  completionStatus: string;
  environmentType: string;
  requiredImage: string;
};

const DIFFICULTY_RANK: Record<string, number> = {
  beginner: 1,
  intermediate: 2,
  advanced: 3,
};

export function groupChallengesByService(challenges: ChallengeSummary[]): ServiceSummary[] {
  const groups = new Map<string, ChallengeSummary[]>();
  for (const challenge of challenges) {
    const serviceId =
      challenge.service_id ||
      (challenge.id.startsWith("ftp-") ? "ftp" : challenge.id.startsWith("ssh-") ? "ssh" : challenge.id);
    const existing = groups.get(serviceId) ?? [];
    existing.push(challenge);
    groups.set(serviceId, existing);
  }

  return Array.from(groups, ([id, items]) => {
    const first = items[0];
    const difficulties = Array.from(new Set(items.map((item) => item.difficulty))).sort(
      (a, b) => (DIFFICULTY_RANK[a] ?? 99) - (DIFFICULTY_RANK[b] ?? 99),
    );
    const highestDifficulty = difficulties[difficulties.length - 1] ?? first.difficulty;
    const objectivesCompleted = items.reduce((sum, item) => sum + item.objectives_completed, 0);
    const cleared = items.every((item) => item.cleared);
    return {
      id,
      name:
        first.service_name ||
        (id === "ftp" ? "FTP" : id === "ssh" ? "SSH" : first.name),
      category: first.category,
      description: first.description,
      challenges: items,
      ports: Array.from(new Set(items.flatMap((item) => item.service_ports ?? []))).sort(
        (a, b) => a - b,
      ),
      xp: items.reduce((sum, item) => sum + item.xp, 0),
      objectiveCount: items.reduce((sum, item) => sum + item.objective_count, 0),
      objectivesCompleted,
      estimatedMinutes: items.reduce((sum, item) => sum + item.estimated_minutes, 0),
      cleared,
      imageReady: items.every((item) => item.image_ready),
      difficulty: highestDifficulty,
      difficultyLabel:
        difficulties.length > 1 ? `${difficulties[0]} → ${highestDifficulty}` : first.difficulty,
      completionStatus: cleared
        ? "cleared"
        : objectivesCompleted > 0
          ? "in_progress"
          : "not_started",
      environmentType: first.environment_type,
      requiredImage: first.required_image,
    };
  });
}

export function findService(
  challenges: ChallengeSummary[],
  serviceId: string,
): ServiceSummary | undefined {
  return groupChallengesByService(challenges).find((service) => service.id === serviceId);
}

export function serviceIdForChallenge(challengeId: string, serviceId?: string | null): string {
  if (serviceId) return serviceId;
  if (challengeId.startsWith("ftp-")) return "ftp";
  if (challengeId.startsWith("ssh-")) return "ssh";
  return challengeId;
}

export function serviceNameForChallenge(
  challengeId: string,
  challengeName: string,
  serviceName?: string | null,
): string {
  if (serviceName) return serviceName;
  if (challengeId.startsWith("ftp-")) return "FTP";
  if (challengeId.startsWith("ssh-")) return "SSH";
  return challengeName;
}
