import { useMemo } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  ArrowUpRight,
  Award,
  BookOpen,
  Bot,
  CheckCircle2,
  Clock,
  FileText,
  Flame,
  GitBranch,
  Layers,
  Play,
  Server,
  SquareTerminal,
  Target,
  Trophy,
  Wrench,
  Zap,
} from "lucide-react";
import { apiGet } from "../api/client";
import type {
  ActivityItem,
  ChallengeSummary,
  DashboardData,
  LabSession,
  ProgressData,
} from "../api/types";
import ActiveLabEnvironment from "../components/ActiveLabEnvironment";
import LearningDomainGrid from "../components/LearningDomainGrid";
import { ServiceLogoBadge } from "../components/ServiceLogo";
import {
  EmptyState,
  ErrorBox,
  Pill,
  Skeleton,
  difficultyTone,
} from "../components/ui";
import { loadWebCatalogMeta } from "../data/webCatalog";
import { CATEGORY_DEFINITIONS } from "../lib/categories";
import {
  domainIdForChallenge,
  domainNameForId,
  formatLabTime,
  getCurrentLearning,
  getRecommendedChallenges,
  totalLabTimeSeconds,
} from "../lib/dashboard";

const QUICK_ACCESS = [
  {
    to: "/command-playground",
    label: "Command Playground",
    description: "Search lab commands",
    icon: SquareTerminal,
  },
  {
    to: "/tool-academy",
    label: "Tool Academy",
    description: "Operator tool reference",
    icon: Wrench,
  },
  {
    to: "/challenges",
    label: "Modules",
    description: "Browse domains & labs",
    icon: Target,
  },
  {
    to: "/attack-paths",
    label: "Attack Path Simulator",
    description: "BSCP study route",
    icon: GitBranch,
  },
  {
    to: "/ai-mentor",
    label: "AI Mentor",
    description: "Learning assistant",
    icon: Bot,
  },
];

function activityIcon(item: ActivityItem) {
  const key = `${item.type} ${item.category ?? ""}`.toLowerCase();
  if (key.includes("lab")) return Server;
  if (key.includes("challenge") || key.includes("complete") || key.includes("validation"))
    return Trophy;
  if (key.includes("hint")) return BookOpen;
  if (key.includes("evidence")) return FileText;
  return CheckCircle2;
}

function activityTone(item: ActivityItem) {
  const status = (item.status ?? "").toLowerCase();
  if (["passed", "started", "completed", "submitted"].includes(status)) return "ok" as const;
  if (["failed", "error"].includes(status)) return "red" as const;
  if (["pending_review", "stopped", "unlocked"].includes(status)) return "warn" as const;
  return "neutral" as const;
}

function shortTime(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return `${date.toLocaleDateString(undefined, { month: "short", day: "numeric" })} ${date.toLocaleTimeString(
    undefined,
    { hour: "2-digit", minute: "2-digit" },
  )}`;
}

export default function Dashboard() {
  const dashboardQuery = useQuery({
    queryKey: ["dashboard"],
    queryFn: () => apiGet<DashboardData>("/dashboard"),
    refetchInterval: 10000,
  });
  const progressQuery = useQuery({
    queryKey: ["progress"],
    queryFn: () => apiGet<ProgressData>("/progress"),
    refetchInterval: 15000,
  });
  const challengesQuery = useQuery({
    queryKey: ["challenges"],
    queryFn: () => apiGet<ChallengeSummary[]>("/challenges"),
    refetchInterval: 30000,
  });
  const sessionsQuery = useQuery({
    queryKey: ["sessions"],
    queryFn: () => apiGet<LabSession[]>("/sessions"),
    refetchInterval: 15000,
  });
  const webMetaQuery = useQuery({
    queryKey: ["web-meta"],
    queryFn: loadWebCatalogMeta,
    staleTime: 5 * 60 * 1000,
  });

  const data = dashboardQuery.data;
  const progress = progressQuery.data;
  const challenges = challengesQuery.data ?? [];
  const sessions = sessionsQuery.data ?? data?.active_sessions ?? [];

  const initialLoading =
    !data && (dashboardQuery.isLoading || progressQuery.isLoading || challengesQuery.isLoading);

  const currentLearning = useMemo(
    () => getCurrentLearning(challenges, progress),
    [challenges, progress],
  );
  const recommended = useMemo(
    () => getRecommendedChallenges(challenges, progress, currentLearning?.domainId, 3),
    [challenges, progress, currentLearning?.domainId],
  );

  const currentSession = useMemo(() => {
    if (!currentLearning) return null;
    const matching = sessions.filter(
      (session) => session.challenge_id === currentLearning.challenge.id,
    );
    return (
      matching.find((session) =>
        ["running", "starting", "created"].includes(session.status),
      ) ??
      matching[0] ??
      null
    );
  }, [sessions, currentLearning]);

  const recentActivity = useMemo(() => {
    const items = data?.recent_activity ?? progress?.recent_activity ?? [];
    return [...items].sort(
      (a, b) => (Date.parse(b.timestamp) || 0) - (Date.parse(a.timestamp) || 0),
    );
  }, [data?.recent_activity, progress?.recent_activity]);

  const errors = [dashboardQuery.error, progressQuery.error, challengesQuery.error].filter(Boolean);

  if (initialLoading) {
    return <DashboardSkeleton />;
  }

  const modulesAvailable = data?.challenge_counts.total ?? challenges.length;
  const completedChallenges =
    progress?.completed_challenges ?? data?.challenge_counts.cleared ?? 0;
  const labTimeSeconds = totalLabTimeSeconds(sessions);
  const xpEarned = progress?.total_xp ?? 0;
  const objectivesCompleted = progress?.objectives_completed ?? data?.completed_objectives ?? 0;
  const objectivesTotal = progress?.objectives_total ?? 0;

  return (
    <div className="space-y-6">
      <h1 className="sr-only">Dashboard</h1>

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-[28px] font-semibold leading-tight tracking-[-0.01em] text-ink">
            Welcome back, Operator.
          </h2>
          <p className="mt-1 text-sm text-muted">
            Ready to sharpen your offensive security skills?
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-[11px] text-muted">
          <Pill tone="ok">
            {(data?.hypervisors ?? []).filter((item) => item.available).length} hypervisor
            {(data?.hypervisors ?? []).filter((item) => item.available).length === 1 ? "" : "s"} online
          </Pill>
          <Pill tone="neutral">
            {challenges.filter((item) => item.image_ready).length} ready labs
          </Pill>
          <Pill tone="neutral">{CATEGORY_DEFINITIONS.length} domains</Pill>
        </div>
      </div>

      {errors.length > 0 ? (
        <div className="flex flex-wrap items-center gap-3">
          <ErrorBox
            message={
              errors[0] instanceof Error
                ? `Some dashboard data could not be loaded: ${errors[0].message}`
                : "Some dashboard data could not be loaded."
            }
          />
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => {
              dashboardQuery.refetch();
              progressQuery.refetch();
              challengesQuery.refetch();
            }}
          >
            Retry
          </button>
        </div>
      ) : null}

      <section>
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 className="section-title">Overview</h2>
          <span className="text-[11px] text-muted">Live status from the local RedRabbit backend</span>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            label="Modules Available"
            value={String(modulesAvailable)}
            hint={`${CATEGORY_DEFINITIONS.length} learning domains`}
            icon={<Layers size={16} />}
            accent="text-blue"
          />
          <StatCard
            label="Challenges Completed"
            value={String(completedChallenges)}
            hint={
              objectivesTotal
                ? `${objectivesCompleted}/${objectivesTotal} objectives completed`
                : `${data?.challenge_counts.total ?? challenges.length} available`
            }
            icon={<Trophy size={16} />}
            accent="text-ok"
          />
          <StatCard
            label="Total Lab Time"
            value={formatLabTime(labTimeSeconds)}
            hint={`${sessions.length} lab session${sessions.length === 1 ? "" : "s"}`}
            icon={<Clock size={16} />}
            accent="text-amber"
          />
          <StatCard
            label="XP Earned"
            value={String(xpEarned)}
            hint={`Operator level ${progress?.level ?? 1}`}
            icon={<Zap size={16} />}
            accent="text-red"
          />
        </div>
      </section>

      <section className="panel overflow-hidden p-5">
        <div className="mb-4 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <BookOpen size={16} className="text-red" />
            <h2 className="section-title">Continue Learning</h2>
          </div>
          {progressQuery.error ? (
            <span className="text-[11px] text-red">Progress unavailable</span>
          ) : null}
        </div>

        {progressQuery.error ? (
          <ErrorBox
            message={
              progressQuery.error instanceof Error
                ? progressQuery.error.message
                : "Failed to load learning progress"
            }
          />
        ) : currentLearning ? (
          <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="min-w-0 flex-1">
              <div className="mb-2 flex flex-wrap items-center gap-2">
                <Pill tone="blue">{currentLearning.domainName}</Pill>
                <Pill tone="neutral">
                  Lesson {String(currentLearning.lessonNumber).padStart(2, "0")}
                </Pill>
                <Pill tone={difficultyTone(currentLearning.challenge.difficulty)}>
                  {currentLearning.challenge.difficulty}
                </Pill>
              </div>
              <h3 className="text-xl font-semibold leading-snug text-ink">
                {currentLearning.challenge.name}
              </h3>
              <p className="mt-1 line-clamp-2 max-w-[70ch] text-xs leading-relaxed text-muted">
                {currentLearning.challenge.description}
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-muted">
                <span>
                  Current lesson:{" "}
                  <span className="text-ink">
                    Lesson {String(currentLearning.lessonNumber).padStart(2, "0")}
                  </span>
                </span>
                <span>
                  Estimated duration:{" "}
                  <span className="text-ink">{currentLearning.challenge.estimated_minutes} min</span>
                </span>
                <span>
                  Reward: <span className="text-ink">{currentLearning.challenge.xp} XP</span>
                </span>
              </div>
            </div>

            <div className="w-full shrink-0 rounded-xl border border-line bg-bg p-4 lg:w-[320px]">
              <div className="flex items-end justify-between gap-3">
                <div>
                  <div className="cond text-4xl font-bold leading-none text-ink">
                    {currentLearning.percent}%
                  </div>
                  <div className="mt-1 text-[11px] text-muted">module complete</div>
                </div>
                <div className="text-right text-[11px] text-muted">
                  <span className="mono text-sm text-ink">
                    {currentLearning.done}/{currentLearning.total}
                  </span>
                  <div>lessons completed</div>
                </div>
              </div>
              <div className="sbar mt-3">
                <i className="bg-red" style={{ width: `${currentLearning.percent}%` }} />
              </div>
              <Link
                to={
                  currentSession
                    ? `/lab/${currentSession.id}`
                    : `/challenges/${currentLearning.challenge.id}`
                }
                state={currentSession ? { scrollToLab: true } : undefined}
                className="btn btn-primary mt-4 w-full no-underline"
              >
                Continue Learning
                <ArrowRight size={14} />
              </Link>
            </div>
          </div>
        ) : (
          <EmptyState
            title="No modules available yet"
            hint="Import a challenge catalog or browse the challenge library to start a learning path."
            action={
              <Link to="/challenges" className="btn btn-primary no-underline">
                Browse Modules
              </Link>
            }
          />
        )}
      </section>

      <ActiveLabEnvironment />

      <section className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <div className="mb-1 flex items-center gap-2">
              <Layers size={16} className="text-red" />
              <h2 className="section-title">Explore Red Team Domains</h2>
            </div>
            <p className="text-xs text-muted">
              Existing modules from the RedRabbit learning catalog, including Web Security and
              Services.
            </p>
          </div>
          <Link to="/learning-paths" className="btn btn-sm no-underline">
            All learning paths
            <ArrowUpRight size={12} />
          </Link>
        </div>
        {challengesQuery.isLoading && !challenges.length ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
            {Array.from({ length: 8 }, (_, index) => (
              <Skeleton key={index} className="h-[190px]" />
            ))}
          </div>
        ) : (
          <LearningDomainGrid
            challenges={challenges}
            progress={progress}
            webMeta={webMetaQuery.data}
          />
        )}
      </section>

      <section>
        <div className="mb-3 flex items-center gap-2">
          <Zap size={16} className="text-red" />
          <h2 className="section-title">Quick Access</h2>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
          {QUICK_ACCESS.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className="panel card-hover flex items-center gap-3 p-3.5 text-ink no-underline"
            >
              <span className="flex h-9 w-9 flex-none items-center justify-center rounded-lg border border-line bg-bg text-red">
                <item.icon size={16} />
              </span>
              <span className="min-w-0">
                <span className="block truncate text-[12.5px] font-semibold text-ink">
                  {item.label}
                </span>
                <span className="mt-0.5 block truncate text-[10.5px] text-muted">
                  {item.description}
                </span>
              </span>
            </Link>
          ))}
        </div>
      </section>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[1.05fr_1fr]">
        <section className="panel flex flex-col p-5">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Clock size={16} className="text-red" />
              <h2 className="section-title">Recent Activity</h2>
            </div>
            <Link to="/progress" className="text-[11px] text-red no-underline hover:underline">
              View all
            </Link>
          </div>
          {dashboardQuery.error && !progress?.recent_activity.length ? (
            <ErrorBox
              message={
                dashboardQuery.error instanceof Error
                  ? dashboardQuery.error.message
                  : "Failed to load activity"
              }
            />
          ) : recentActivity.length === 0 ? (
            <div className="flex-1">
              <EmptyState
                title="No recent activity yet"
                hint="Start a lab, validate an objective, or complete a challenge to see activity here."
                action={
                  <Link to="/challenges" className="btn btn-primary no-underline">
                    Open Modules
                  </Link>
                }
              />
            </div>
          ) : (
            <ul className="space-y-2.5">
              {recentActivity.slice(0, 8).map((item, index) => {
                const Icon = activityIcon(item);
                return (
                  <li
                    key={`${item.timestamp}-${index}`}
                    className="flex items-start gap-3 rounded-lg border border-line bg-bg px-3 py-2.5"
                  >
                    <span className="mt-0.5 flex h-7 w-7 flex-none items-center justify-center rounded-md border border-line bg-panel text-muted">
                      <Icon size={13} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="text-[12.5px] leading-snug text-ink">{item.summary}</div>
                      <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[10.5px] text-muted">
                        <Pill tone="neutral">{item.category ?? item.type}</Pill>
                        <Pill tone={activityTone(item)}>{item.status ?? item.type}</Pill>
                        <span>{shortTime(item.timestamp)}</span>
                      </div>
                    </div>
                    {item.session_id ? (
                      <Link
                        to={`/lab/${item.session_id}`}
                        className="flex h-7 w-7 flex-none items-center justify-center rounded-md border border-line text-muted no-underline transition hover:border-red/50 hover:text-red"
                        aria-label="Open lab session"
                      >
                        <ArrowUpRight size={13} />
                      </Link>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section className="panel flex flex-col p-5">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Award size={16} className="text-red" />
              <h2 className="section-title">Recommended Challenges</h2>
            </div>
            <Link to="/challenges" className="text-[11px] text-red no-underline hover:underline">
              All modules
            </Link>
          </div>
          {recommended.length === 0 ? (
            <div className="flex-1">
              <EmptyState
                title="No challenges available"
                hint="Challenge records will appear here when the challenge catalog is loaded."
              />
            </div>
          ) : (
            <div className="space-y-2.5">
              {recommended.map((challenge) => {
                const domainId = domainIdForChallenge(challenge);
                const existingSession = sessions.find(
                  (session) => session.challenge_id === challenge.id,
                );
                return (
                  <article
                    key={challenge.id}
                    className="rounded-lg border border-line bg-bg p-3.5 transition hover:border-red/40"
                  >
                    <div className="flex items-start gap-3">
                      <ServiceLogoBadge
                        challengeId={challenge.id}
                        category={challenge.category}
                        size={42}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <h3 className="text-[13.5px] font-semibold leading-snug text-ink">
                            {challenge.name}
                          </h3>
                          <Pill tone={difficultyTone(challenge.difficulty)}>
                            {challenge.difficulty}
                          </Pill>
                        </div>
                        <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10.5px] text-muted">
                          <span>{domainNameForId(domainId)}</span>
                          <span className="inline-flex items-center gap-1">
                            <Clock size={10} />
                            {challenge.estimated_minutes} min
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Flame size={10} className="text-amber" />
                            {challenge.xp} XP
                          </span>
                          <span>{challenge.completion_status.replace("_", " ")}</span>
                        </div>
                        <p className="mt-1.5 line-clamp-2 text-[11px] leading-relaxed text-muted">
                          {challenge.description}
                        </p>
                        <div className="mt-2.5 flex items-center gap-2">
                          <Link
                            to={
                              existingSession
                                ? `/lab/${existingSession.id}`
                                : `/challenges/${challenge.id}`
                            }
                            state={existingSession ? { scrollToLab: true } : undefined}
                            className="btn btn-primary btn-sm no-underline"
                          >
                            {existingSession ? (
                              <>
                                <Play size={11} />
                                Open Lab
                              </>
                            ) : (
                              <>
                                <Target size={11} />
                                Launch
                              </>
                            )}
                          </Link>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

function StatCard({
  label,
  value,
  hint,
  icon,
  accent,
}: {
  label: string;
  value: string;
  hint: string;
  icon: React.ReactNode;
  accent: string;
}) {
  return (
    <div className="panel p-4">
      <div className="flex items-start justify-between gap-2">
        <div className="text-[10.5px] font-semibold uppercase tracking-[0.1em] text-muted">
          {label}
        </div>
        <span
          className={`flex h-7 w-7 flex-none items-center justify-center rounded-lg border border-line bg-bg ${accent}`}
        >
          {icon}
        </span>
      </div>
      <div className="cond mt-1 text-3xl font-bold leading-none text-ink">{value}</div>
      <div className="mt-2 text-[11px] text-muted">{hint}</div>
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true">
      <div className="space-y-2">
        <Skeleton className="h-3 w-36" />
        <Skeleton className="h-8 w-72" />
        <Skeleton className="h-4 w-80" />
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Skeleton className="h-[112px]" />
        <Skeleton className="h-[112px]" />
        <Skeleton className="h-[112px]" />
        <Skeleton className="h-[112px]" />
      </div>
      <Skeleton className="h-[190px]" />
      <Skeleton className="h-[300px]" />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
        <Skeleton className="h-[185px]" />
        <Skeleton className="h-[185px]" />
        <Skeleton className="h-[185px]" />
        <Skeleton className="h-[185px]" />
      </div>
    </div>
  );
}
