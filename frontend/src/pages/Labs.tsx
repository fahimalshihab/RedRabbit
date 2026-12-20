import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowUpRight, Clock, FlaskConical, Monitor, Play, Server } from "lucide-react";
import { apiGet } from "../api/client";
import type { LabSession } from "../api/types";
import ActiveLabEnvironment from "../components/ActiveLabEnvironment";
import {
  EmptyState,
  ErrorBox,
  Pill,
  Skeleton,
  formatDate,
  statusTone,
} from "../components/ui";

export default function Labs() {
  const sessionsQuery = useQuery({
    queryKey: ["sessions"],
    queryFn: () => apiGet<LabSession[]>("/sessions"),
    refetchInterval: 15000,
  });

  const sessions = sessionsQuery.data ?? [];
  const activeCount = sessions.filter((session) =>
    ["running", "starting", "created"].includes(session.status),
  ).length;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="mb-1 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">
            <span>Workspace</span>
            <span className="opacity-50">/</span>
            <span>Labs</span>
          </div>
          <h1 className="flex items-center gap-2 text-[28px] font-semibold leading-tight text-ink">
            <FlaskConical size={22} className="text-red" />
            Labs
          </h1>
          <p className="mt-1 max-w-[70ch] text-sm text-muted">
            Isolated vulnerable target environments managed by RedRabbit. You attack from your own
            external machine; no attacker VM is created or managed here.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Pill tone={activeCount ? "ok" : "neutral"}>{activeCount} active</Pill>
          <Pill tone="neutral">{sessions.length} total sessions</Pill>
          <Link to="/vms" className="btn btn-sm no-underline">
            <Monitor size={12} />
            VM Manager
          </Link>
        </div>
      </div>

      <ActiveLabEnvironment />

      <section className="panel p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Server size={16} className="text-red" />
            <h2 className="section-title">Lab Sessions</h2>
          </div>
          <Link to="/challenges" className="btn btn-sm no-underline">
            Start a Challenge
            <ArrowUpRight size={12} />
          </Link>
        </div>

        {sessionsQuery.error ? (
          <ErrorBox
            message={
              sessionsQuery.error instanceof Error
                ? sessionsQuery.error.message
                : "Failed to load lab sessions"
            }
          />
        ) : null}

        {sessionsQuery.isLoading && !sessions.length ? (
          <div className="space-y-2.5">
            <Skeleton className="h-[88px]" />
            <Skeleton className="h-[88px]" />
          </div>
        ) : sessions.length === 0 ? (
          <EmptyState
            title="No lab sessions yet"
            hint="Open a challenge and start a lab to provision an isolated target environment."
            action={
              <Link to="/challenges" className="btn btn-primary no-underline">
                Browse Challenges
              </Link>
            }
          />
        ) : (
          <div className="space-y-2.5">
            {sessions.map((session) => {
              const ports = Object.entries(session.forwarded_ports ?? {});
              return (
                <article
                  key={session.id}
                  className="rounded-lg border border-line bg-bg p-4 transition hover:border-red/40"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-sm font-semibold text-ink">
                          {session.challenge_name}
                        </h3>
                        <Pill tone={statusTone(session.status)}>{session.status}</Pill>
                        <Pill tone="neutral">{session.provider}</Pill>
                      </div>
                      <div className="mono mt-1 text-[10.5px] text-muted">
                        session {session.id.slice(0, 8)} · {session.target_image} ·{" "}
                        {session.vm_name || "VM pending"}
                      </div>
                      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-muted">
                        <span>
                          Target IP:{" "}
                          <span className="mono text-ink-soft">
                            {session.target_ip ?? "pending"}
                          </span>
                        </span>
                        <span>
                          Host:{" "}
                          <span className="mono text-ink-soft">
                            {session.host_address ?? "—"}
                          </span>
                        </span>
                        {ports.length ? (
                          <span>
                            Ports:{" "}
                            <span className="mono text-ink-soft">
                              {ports
                                .map(([target, hostPort]) => `${target}→${hostPort}`)
                                .join(", ")}
                            </span>
                          </span>
                        ) : null}
                        <span className="inline-flex items-center gap-1">
                          <Clock size={10} />
                          Started {formatDate(session.started_at)}
                        </span>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Link
                        to={`/lab/${session.id}`}
                        state={{ scrollToLab: true }}
                        className="btn btn-primary btn-sm no-underline"
                      >
                        <Play size={11} />
                        Open Lab
                      </Link>
                      <Link to="/vms" className="btn btn-sm no-underline">
                        Details
                      </Link>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
