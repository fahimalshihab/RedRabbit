import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, ArrowRight, Clock, Flame, Layers, Target } from "lucide-react";
import { apiGet } from "../api/client";
import type { ChallengeSummary } from "../api/types";
import { ErrorBox, Pill, difficultyTone, statusTone } from "../components/ui";
import { ServiceLogoBadge, serviceTheme } from "../components/ServiceLogo";
import { findService } from "../lib/services";
import { CATEGORY_DEFINITIONS, categoryIdForService } from "../lib/categories";

export default function ServiceDetailPage() {
  const { serviceId } = useParams<{ serviceId: string }>();
  const navigate = useNavigate();

  const challengesQuery = useQuery({
    queryKey: ["challenges"],
    queryFn: () => apiGet<ChallengeSummary[]>("/challenges"),
  });

  const challenges = challengesQuery.data ?? [];
  const service = useMemo(
    () => (serviceId ? findService(challenges, serviceId) : undefined),
    [challenges, serviceId],
  );

  if (challengesQuery.isLoading) {
    return <div className="p-6 text-sm text-muted">Loading service…</div>;
  }
  if (challengesQuery.error || !service) {
    return (
      <div className="space-y-4">
        <ErrorBox
          message={
            challengesQuery.error instanceof Error
              ? challengesQuery.error.message
              : "Service not found"
          }
        />
        <Link to="/challenges" className="btn no-underline">
          <ArrowLeft size={13} />
          Back to Modules
        </Link>
      </div>
    );
  }

  const theme = serviceTheme(service.id, service.category);
  const categoryId = categoryIdForService(service.id);
  const category = CATEGORY_DEFINITIONS.find((item) => item.id === categoryId);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
        <Link to="/challenges" className="inline-flex items-center gap-1.5 no-underline hover:text-red">
          <ArrowLeft size={12} />
          Modules
        </Link>
        <span>/</span>
        <Link to={`/challenges/categories/${categoryId}`} className="no-underline hover:text-red">
          {category?.name ?? "Services"}
        </Link>
        <span>/</span>
        <span className="text-ink">{service.name}</span>
      </div>

      <section
        className="panel relative overflow-hidden border-l-0 p-5 sm:p-6"
        style={{
          background: `radial-gradient(circle at 12% 10%, ${theme.glow}, transparent 40%), var(--panel)`,
        }}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-50"
          style={{
            background:
              "radial-gradient(circle at 92% 120%, rgba(255,255,255,0.05), transparent 35%)",
          }}
        />
        <div className="relative flex flex-wrap items-start justify-between gap-5">
          <div className="flex min-w-0 items-start gap-4 sm:gap-5">
            <ServiceLogoBadge challengeId={service.id} category={service.category} size={84} />
            <div className="min-w-0">
              <div className="mb-2 flex flex-wrap items-center gap-2">
                <Pill tone="live">{service.challenges.length} challenges</Pill>
                <Pill tone={difficultyTone(service.difficulty)}>{service.difficultyLabel}</Pill>
                <Pill tone={service.imageReady ? "live" : "neutral"}>
                  {service.imageReady ? "READY" : "IMAGE MISSING"}
                </Pill>
                <Pill tone={statusTone(service.completionStatus)}>
                  {service.completionStatus.replace("_", " ")}
                </Pill>
              </div>
              <h1 className="hero-title mb-2">{service.name}</h1>
              <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
                {service.ports.map((port) => (
                  <span key={port} className="mono rounded border border-line px-1.5 py-0.5">
                    TCP :{port}
                  </span>
                ))}
                <span>·</span>
                <span>{service.objectiveCount} objectives</span>
                <span>·</span>
                <span>{service.xp} XP</span>
                <span>·</span>
                <span>{service.estimatedMinutes} min total</span>
              </div>
              <p className="mt-3 max-w-[75ch] text-sm leading-relaxed text-[var(--ink-soft)]">
                {service.description}
              </p>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="rounded-lg border border-line bg-panel2/70 px-3 py-2">
              <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-wide text-muted">
                <Layers size={12} /> Challenges
              </div>
              <div className="mono mt-1 text-lg font-semibold text-ink">
                {service.challenges.length}
              </div>
            </div>
            <div className="rounded-lg border border-line bg-panel2/70 px-3 py-2">
              <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-wide text-muted">
                <Target size={12} /> Objectives
              </div>
              <div className="mono mt-1 text-lg font-semibold text-ink">
                {service.objectivesCompleted}/{service.objectiveCount}
              </div>
            </div>
            <div className="col-span-2 rounded-lg border border-line bg-panel2/70 px-3 py-2">
              <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-wide text-muted">
                <Clock size={12} /> Estimated workload
              </div>
              <div className="mono mt-1 flex items-center gap-2 text-sm text-ink">
                <Flame size={14} className="text-amber" />
                {service.estimatedMinutes} min · {service.xp} XP
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="section-title">{service.name} Challenges</h2>
            <p className="mt-0.5 text-xs text-muted">
              Choose a challenge to open its lesson, commands, hints, and lab controls.
            </p>
          </div>
          <span className="text-xs text-muted">{service.challenges.length} available</span>
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {service.challenges.map((challenge, index) => (
            <article
              key={challenge.id}
              role="button"
              tabIndex={0}
              aria-label={`Open ${challenge.name}`}
              onClick={() => navigate(`/challenges/${challenge.id}`)}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault();
                  navigate(`/challenges/${challenge.id}`);
                }
              }}
              className="panel card-hover flex cursor-pointer flex-col p-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red"
            >
              <div className="mb-2 flex flex-wrap items-start justify-between gap-2">
                <div className="flex min-w-0 items-start gap-2.5">
                  <span className="mono mt-0.5 flex h-6 w-6 flex-none items-center justify-center rounded-md border border-red/40 bg-reddim text-[10px] font-semibold text-red">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <h3 className="text-[15px] font-semibold leading-snug text-ink">
                    {challenge.name}
                  </h3>
                </div>
                <Pill tone={statusTone(challenge.completion_status)}>
                  {challenge.completion_status.replace("_", " ")}
                </Pill>
              </div>
              <div className="mb-3 flex flex-wrap items-center gap-1.5">
                <Pill tone={difficultyTone(challenge.difficulty)}>{challenge.difficulty}</Pill>
                <Pill tone={challenge.cleared ? "ok" : "neutral"}>
                  {challenge.objectives_completed}/{challenge.objective_count} objectives
                </Pill>
                <span className="mono text-[11px] text-muted">{challenge.xp} XP</span>
                <span className="text-[11px] text-muted">·</span>
                <span className="text-[11px] text-muted">{challenge.estimated_minutes} min</span>
              </div>
              <p className="mb-4 line-clamp-3 text-xs leading-relaxed text-muted">
                {challenge.description}
              </p>
              <div className="mt-auto flex items-center justify-between gap-2 border-t border-line/70 pt-3">
                <span className="text-[11px] text-muted">
                  {challenge.objective_count} objective{challenge.objective_count === 1 ? "" : "s"}
                </span>
                <button
                  className="btn btn-sm btn-primary"
                  onClick={(event) => {
                    event.stopPropagation();
                    navigate(`/challenges/${challenge.id}`);
                  }}
                >
                  Open Challenge
                  <ArrowRight size={12} />
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
