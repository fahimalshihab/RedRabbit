import { useMemo } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  Circle,
  Route,
  Target,
} from "lucide-react";
import { apiGet } from "../api/client";
import type { ChallengeSummary, ProgressData } from "../api/types";
import { CategoryLogoBadge } from "../components/CatalogLogo";
import { ErrorBox, Pill, Skeleton } from "../components/ui";
import { loadWebCatalogMeta } from "../data/webCatalog";
import { buildDomainSummaries, type DomainSummary } from "../lib/dashboard";
import { useWebProgress } from "../lib/webProgress";

const PATH_STAGES = [
  {
    step: "01",
    id: "foundations",
    title: "Foundations & Reconnaissance",
    summary:
      "Map the target, understand exposed network services, and build core enumeration and credential hygiene skills.",
    domainIds: ["services", "reconnaissance", "password-authentication-attacks"],
  },
  {
    step: "02",
    id: "web-api",
    title: "Web & Application Surface",
    summary:
      "Learn web exploitation methodology, API security testing, and source-code review against modern application surfaces.",
    domainIds: ["web", "api-security", "source-code-security-review"],
  },
  {
    step: "03",
    id: "host-identity",
    title: "Host & Identity Systems",
    summary:
      "Move across Linux, Windows, and Active Directory targets: enumeration, permissions, credentials, and privilege paths.",
    domainIds: ["linux-pentesting", "windows-pentesting", "active-directory"],
  },
  {
    step: "04",
    id: "exploit-post",
    title: "Exploitation & Post-Exploitation",
    summary:
      "Validate vulnerabilities, gain initial access, stabilize shells, escalate, pivot, and collect evidence.",
    domainIds: [
      "exploitation-initial-access",
      "post-exploitation",
      "pivoting-lateral-movement",
      "binary-exploitation-reverse-engineering",
    ],
  },
  {
    step: "05",
    id: "specialized",
    title: "Specialized Environments",
    summary:
      "Extend the operator skill set into wireless, cloud/container, and mobile application targets.",
    domainIds: [
      "wireless-security",
      "cloud-container-security",
      "mobile-application-pentesting",
    ],
  },
  {
    step: "06",
    id: "operations",
    title: "Professional Red Team Operations",
    summary:
      "Bring the methodology together with engagement planning, rules of engagement, attack simulation, detection validation, and reporting.",
    domainIds: ["professional-red-team-operations"],
  },
] as const;

function statusTone(status: string) {
  if (status === "Completed") return "ok" as const;
  if (status === "In progress") return "blue" as const;
  if (status === "Up next") return "red" as const;
  return "neutral" as const;
}

export default function LearningPaths() {
  const challengesQuery = useQuery({
    queryKey: ["challenges"],
    queryFn: () => apiGet<ChallengeSummary[]>("/challenges"),
  });
  const progressQuery = useQuery({
    queryKey: ["progress"],
    queryFn: () => apiGet<ProgressData>("/progress"),
  });
  const webMetaQuery = useQuery({
    queryKey: ["web-meta"],
    queryFn: loadWebCatalogMeta,
    staleTime: 5 * 60 * 1000,
  });
  const webProgress = useWebProgress();

  const domains = useMemo(
    () =>
      buildDomainSummaries({
        challenges: challengesQuery.data ?? [],
        progress: progressQuery.data,
        webMeta: webMetaQuery.data,
        webCoreDone: webProgress.coreCompleted.length,
        webLabsDone: webProgress.labsCompleted.length,
      }),
    [
      challengesQuery.data,
      progressQuery.data,
      webMetaQuery.data,
      webProgress.coreCompleted.length,
      webProgress.labsCompleted.length,
    ],
  );

  const domainMap = useMemo(
    () => new Map(domains.map((domain) => [domain.id, domain])),
    [domains],
  );

  const orderedDomains = useMemo(() => {
    const seen = new Set<string>();
    const ordered: DomainSummary[] = [];
    for (const stage of PATH_STAGES) {
      for (const id of stage.domainIds) {
        const domain = domainMap.get(id);
        if (domain && !seen.has(id)) {
          seen.add(id);
          ordered.push(domain);
        }
      }
    }
    for (const domain of domains) {
      if (!seen.has(domain.id)) ordered.push(domain);
    }
    return ordered;
  }, [domainMap, domains]);

  const nextDomain = useMemo(
    () =>
      orderedDomains.find((domain) => domain.status === "In progress") ??
      orderedDomains.find((domain) => !domain.planned && domain.percent < 100) ??
      orderedDomains.find((domain) => domain.percent < 100) ??
      null,
    [orderedDomains],
  );

  const totalPercent = orderedDomains.length
    ? Math.round(
        orderedDomains.reduce((sum, domain) => sum + domain.percent, 0) /
          orderedDomains.length,
      )
    : 0;
  const completedCount = orderedDomains.filter(
    (domain) => domain.status === "Completed",
  ).length;
  const inProgressCount = orderedDomains.filter(
    (domain) => domain.status === "In progress",
  ).length;

  const loading =
    !challengesQuery.data && (challengesQuery.isLoading || progressQuery.isLoading);
  const error = challengesQuery.error ?? progressQuery.error;

  const stages = PATH_STAGES.map((stage) => {
    const stageDomains = stage.domainIds
      .map((id) => domainMap.get(id))
      .filter((domain): domain is DomainSummary => Boolean(domain));
    const percent = stageDomains.length
      ? Math.round(
          stageDomains.reduce((sum, domain) => sum + domain.percent, 0) /
            stageDomains.length,
        )
      : 0;
    const completed = stageDomains.filter(
      (domain) => domain.status === "Completed",
    ).length;
    const active = stageDomains.some((domain) => domain.status === "In progress");
    const isNext = Boolean(
      nextDomain && stageDomains.some((domain) => domain.id === nextDomain.id),
    );
    const allPlanned =
      stageDomains.length > 0 && stageDomains.every((domain) => domain.planned);
    const status =
      stageDomains.length > 0 && completed === stageDomains.length
        ? "Completed"
        : active
          ? "In progress"
          : isNext
            ? "Up next"
            : allPlanned
              ? "Planned"
              : "Queued";
    return { ...stage, domains: stageDomains, percent, completed, status };
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="mb-1 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">
            <span>Workspace</span>
            <span className="opacity-50">/</span>
            <span>Learning Paths</span>
          </div>
          <h1 className="flex items-center gap-2 text-[28px] font-semibold leading-tight text-ink">
            <Route size={22} className="text-red" />
            Learning Paths
          </h1>
          <p className="mt-1 max-w-[75ch] text-sm text-muted">
            A guided Red Team roadmap across RedRabbit's existing learning domains. Follow the
            stages in order, or jump into any module from the path below.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Pill tone="red">{PATH_STAGES.length} stages</Pill>
          <Pill tone="neutral">{orderedDomains.length} domains</Pill>
          <Link to="/challenges" className="btn btn-sm no-underline">
            All modules
            <ArrowUpRight size={12} />
          </Link>
        </div>
      </div>

      {error ? (
        <ErrorBox
          message={error instanceof Error ? error.message : "Failed to load learning path progress"}
        />
      ) : null}

      {loading ? (
        <LearningPathSkeleton />
      ) : (
        <>
          <section className="panel overflow-hidden p-5">
            <div className="grid gap-5 lg:grid-cols-[1fr_360px] lg:items-center">
              <div className="min-w-0">
                <div className="mb-2 flex flex-wrap items-center gap-2">
                  <Pill tone="red">Guided path</Pill>
                  {inProgressCount > 0 ? (
                    <Pill tone="blue">{inProgressCount} in progress</Pill>
                  ) : null}
                  <Pill tone="neutral">
                    {completedCount}/{orderedDomains.length} domains completed
                  </Pill>
                </div>
                <h2 className="section-title">Your Red Team Learning Path</h2>
                <p className="mt-1 max-w-[65ch] text-xs leading-relaxed text-muted">
                  Move through reconnaissance and services, then web and API surface, host and
                  identity systems, exploitation and post-exploitation, specialized environments,
                  and finally professional red-team operations.
                </p>
                <div className="mt-4 max-w-xl">
                  <div className="mb-1.5 flex items-center justify-between text-[11px]">
                    <span className="text-muted">Overall path progress</span>
                    <span className="mono text-ink">{totalPercent}%</span>
                  </div>
                  <div className="sbar">
                    <i className="bg-red" style={{ width: `${totalPercent}%` }} />
                  </div>
                </div>
              </div>

              {nextDomain ? (
                <div className="rounded-xl border border-red/35 bg-bg p-4 shadow-[0_10px_30px_rgba(0,0,0,0.2)]">
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <span className="text-[10.5px] font-semibold uppercase tracking-[0.1em] text-red">
                      Recommended next step
                    </span>
                    <Pill tone={statusTone(nextDomain.status)}>{nextDomain.status}</Pill>
                  </div>
                  <div className="flex items-start gap-3">
                    <CategoryLogoBadge categoryId={nextDomain.id} size={40} />
                    <div className="min-w-0">
                      <div className="text-[13.5px] font-semibold leading-snug text-ink">
                        {nextDomain.name}
                      </div>
                      <div className="mt-0.5 text-[11px] text-muted">
                        {nextDomain.countLabel} · {nextDomain.percent}% complete
                      </div>
                    </div>
                  </div>
                  <div className="sbar mt-3">
                    <i className="bg-red" style={{ width: `${nextDomain.percent}%` }} />
                  </div>
                  <Link
                    to={nextDomain.href}
                    className="btn btn-primary mt-3 w-full no-underline"
                  >
                    {nextDomain.percent > 0 ? "Continue path" : "Start path"}
                    <ArrowRight size={13} />
                  </Link>
                </div>
              ) : (
                <div className="rounded-xl border border-ok/40 bg-okdim/40 p-4 text-center">
                  <CheckCircle2 size={24} className="mx-auto text-ok" />
                  <div className="mt-2 text-sm font-semibold text-ink">Path complete</div>
                  <p className="mt-1 text-[11px] text-muted">
                    Every domain in the learning path is marked complete.
                  </p>
                </div>
              )}
            </div>
          </section>

          <div className="relative space-y-5">
            <div
              aria-hidden="true"
              className="absolute bottom-6 left-[19px] top-4 w-px bg-line sm:left-[23px]"
            />
            {stages.map((stage) => {
              const stageNext = Boolean(
                nextDomain && stage.domains.some((domain) => domain.id === nextDomain.id),
              );
              return (
                <section key={stage.id} className="relative pl-12 sm:pl-16">
                  <div
                    className={`absolute left-0 top-0 z-10 flex h-10 w-10 items-center justify-center rounded-full border text-[11px] font-bold ${
                      stage.status === "Completed"
                        ? "border-ok/60 bg-okdim text-ok"
                        : stageNext
                          ? "border-red bg-panel text-red shadow-[0_0_18px_rgba(224,82,69,0.25)]"
                          : "border-line bg-panel text-muted"
                    }`}
                  >
                    {stage.status === "Completed" ? <CheckCircle2 size={16} /> : stage.step}
                  </div>

                  <div className={`panel p-4 sm:p-5 ${stageNext ? "border-red/40" : ""}`}>
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="mono text-[10.5px] uppercase tracking-wide text-muted">
                            Stage {stage.step}
                          </span>
                          <Pill tone={statusTone(stage.status)}>{stage.status}</Pill>
                        </div>
                        <h2 className="section-title mt-1">{stage.title}</h2>
                        <p className="mt-1 max-w-[80ch] text-xs leading-relaxed text-muted">
                          {stage.summary}
                        </p>
                      </div>
                      <div className="w-full max-w-[180px] shrink-0">
                        <div className="mb-1 flex items-center justify-between text-[10.5px] text-muted">
                          <span>
                            {stage.completed}/{stage.domains.length} complete
                          </span>
                          <span className="mono text-ink">{stage.percent}%</span>
                        </div>
                        <div className="sbar">
                          <i
                            className={stage.status === "Completed" ? "bg-ok" : "bg-red"}
                            style={{ width: `${stage.percent}%` }}
                          />
                        </div>
                      </div>
                    </div>

                    <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
                      {stage.domains.map((domain) => {
                        const isNext = nextDomain?.id === domain.id;
                        return (
                          <Link
                            key={domain.id}
                            to={domain.href}
                            className={`group relative flex flex-col rounded-xl border p-4 text-ink no-underline transition ${
                              isNext
                                ? "border-red/60 bg-red/[0.05] shadow-[0_8px_24px_rgba(224,82,69,0.12)]"
                                : "border-line bg-bg hover:border-red/40"
                            }`}
                          >
                            <div className="mb-3 flex items-start justify-between gap-2">
                              <CategoryLogoBadge categoryId={domain.id} size={38} />
                              <div className="flex flex-col items-end gap-1">
                                {isNext ? <Pill tone="red">Next up</Pill> : null}
                                <Pill tone={statusTone(domain.status)}>{domain.status}</Pill>
                              </div>
                            </div>
                            <h3 className="mb-1 text-[14px] font-semibold leading-snug text-ink transition-colors group-hover:text-red">
                              {domain.name}
                            </h3>
                            <p className="mb-3 line-clamp-2 text-[11.5px] leading-relaxed text-muted">
                              {domain.description}
                            </p>
                            <div className="mt-auto space-y-2">
                              <div className="flex items-center justify-between gap-2 text-[11px] text-muted">
                                <span>{domain.countLabel}</span>
                                <span className="mono text-ink">{domain.percent}%</span>
                              </div>
                              <div className="sbar">
                                <i
                                  className={domain.status === "Completed" ? "bg-ok" : "bg-red"}
                                  style={{ width: `${domain.percent}%` }}
                                />
                              </div>
                              <div className="flex items-center justify-between gap-2 pt-1 text-[10.5px]">
                                <span className="inline-flex items-center gap-1.5 text-muted">
                                  {domain.status === "Completed" ? (
                                    <CheckCircle2 size={11} className="text-ok" />
                                  ) : (
                                    <Circle size={11} />
                                  )}
                                  {domain.planned ? "Curriculum track" : "Open module"}
                                </span>
                                <span className="inline-flex items-center gap-1 text-red">
                                  {isNext ? "Continue" : "Explore"}
                                  <ArrowRight size={11} />
                                </span>
                              </div>
                            </div>
                          </Link>
                        );
                      })}
                    </div>
                  </div>
                </section>
              );
            })}
          </div>

          <div className="rounded-lg border border-line bg-panel2 px-4 py-3 text-[11px] text-muted">
            <Target size={12} className="mr-1.5 inline text-red" />
            This roadmap reuses the existing RedRabbit learning domains. Planned tracks open their
            curriculum preview; available domains open their challenge or Web Security module.
          </div>
        </>
      )}
    </div>
  );
}

function LearningPathSkeleton() {
  return (
    <div className="space-y-5" aria-busy="true">
      <Skeleton className="h-[190px]" />
      {Array.from({ length: 3 }, (_, index) => (
        <div key={index} className="flex gap-4">
          <Skeleton className="h-10 w-10 flex-none rounded-full" />
          <div className="flex-1 space-y-3">
            <Skeleton className="h-5 w-56" />
            <Skeleton className="h-3.5 w-full max-w-xl" />
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
              <Skeleton className="h-[170px]" />
              <Skeleton className="h-[170px]" />
              <Skeleton className="h-[170px]" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
