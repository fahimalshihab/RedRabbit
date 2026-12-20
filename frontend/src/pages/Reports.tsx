import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Download, FileText, Trophy } from "lucide-react";
import { apiGet } from "../api/client";
import type { LabSession, ProgressData } from "../api/types";
import {
  EmptyState,
  ErrorBox,
  Pill,
  Skeleton,
  formatDate,
  statusTone,
} from "../components/ui";
import { formatLabTime, totalLabTimeSeconds } from "../lib/dashboard";

export default function Reports() {
  const progressQuery = useQuery({
    queryKey: ["progress"],
    queryFn: () => apiGet<ProgressData>("/progress"),
  });
  const sessionsQuery = useQuery({
    queryKey: ["sessions"],
    queryFn: () => apiGet<LabSession[]>("/sessions"),
  });
  const [toast, setToast] = useState("");

  const progress = progressQuery.data;
  const sessions = sessionsQuery.data ?? [];
  const labTime = totalLabTimeSeconds(sessions);
  const loading =
    !progress && (progressQuery.isLoading || sessionsQuery.isLoading);
  const error = progressQuery.error ?? sessionsQuery.error;

  const activity = useMemo(() => progress?.recent_activity ?? [], [progress?.recent_activity]);

  const downloadReport = () => {
    if (!progress) return;
    const report = {
      generated_at: new Date().toISOString(),
      summary: {
        total_xp: progress.total_xp,
        level: progress.level,
        completed_challenges: progress.completed_challenges,
        total_challenges: progress.total_challenges,
        objectives_completed: progress.objectives_completed,
        objectives_total: progress.objectives_total,
        lab_time_seconds: labTime,
        sessions: sessions.length,
      },
      challenge_progress: progress.challenges,
      lab_sessions: sessions.map((session) => ({
        id: session.id,
        challenge_id: session.challenge_id,
        challenge_name: session.challenge_name,
        status: session.status,
        provider: session.provider,
        vm_name: session.vm_name,
        target_ip: session.target_ip,
        started_at: session.started_at,
        stopped_at: session.stopped_at,
      })),
      recent_activity: activity,
    };
    const blob = new Blob([JSON.stringify(report, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `redrabbit-report-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
    setToast("Report downloaded.");
    window.setTimeout(() => setToast(""), 3000);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="mb-1 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">
            <span>Operations</span>
            <span className="opacity-50">/</span>
            <span>Reports</span>
          </div>
          <h1 className="flex items-center gap-2 text-[28px] font-semibold leading-tight text-ink">
            <FileText size={22} className="text-red" />
            Reports
          </h1>
          <p className="mt-1 max-w-[70ch] text-sm text-muted">
            Operator progress summary built from real backend progress, lab sessions, and recorded
            activity. Export the current report as JSON.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-primary"
          disabled={!progress}
          onClick={downloadReport}
        >
          <Download size={14} />
          Generate Report
        </button>
      </div>

      {error ? (
        <ErrorBox message={error instanceof Error ? error.message : "Failed to load report data"} />
      ) : null}

      {loading ? (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <Skeleton className="h-[96px]" />
            <Skeleton className="h-[96px]" />
            <Skeleton className="h-[96px]" />
            <Skeleton className="h-[96px]" />
          </div>
          <Skeleton className="h-[340px]" />
        </div>
      ) : !progress ? (
        <EmptyState title="No report data available" hint="Progress data will appear here when the backend responds." />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <Metric label="Total XP" value={String(progress.total_xp)} hint={`Level ${progress.level}`} />
            <Metric
              label="Challenges Cleared"
              value={`${progress.completed_challenges}/${progress.total_challenges}`}
              hint={`${progress.objectives_completed}/${progress.objectives_total} objectives`}
            />
            <Metric label="Total Lab Time" value={formatLabTime(labTime)} hint={`${sessions.length} sessions`} />
            <Metric
              label="Activity Events"
              value={String(activity.length)}
              hint="Recorded in backend"
            />
          </div>

          <section className="panel p-5">
            <div className="mb-4 flex items-center gap-2">
              <Trophy size={16} className="text-red" />
              <h2 className="section-title">Challenge Progress</h2>
            </div>
            {progress.challenges.length === 0 ? (
              <EmptyState title="No challenge progress yet" hint="Start a challenge to build your operator report." />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[720px] border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-line text-[10.5px] uppercase tracking-wide text-muted">
                      <th className="pb-2 pr-3 font-semibold">Challenge</th>
                      <th className="pb-2 pr-3 font-semibold">Category</th>
                      <th className="pb-2 pr-3 font-semibold">Difficulty</th>
                      <th className="pb-2 pr-3 font-semibold">Objectives</th>
                      <th className="pb-2 pr-3 font-semibold">XP</th>
                      <th className="pb-2 font-semibold">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {progress.challenges.map((item) => (
                      <tr key={item.challenge_id} className="border-b border-line/60 last:border-0">
                        <td className="py-2.5 pr-3">
                          <Link
                            to={`/challenges/${item.challenge_id}`}
                            className="font-medium text-ink no-underline hover:text-red"
                          >
                            {item.name}
                          </Link>
                        </td>
                        <td className="py-2.5 pr-3 text-muted">{item.category}</td>
                        <td className="py-2.5 pr-3 text-muted">{item.difficulty}</td>
                        <td className="py-2.5 pr-3 mono text-muted">
                          {item.objectives_completed}/{item.objectives_total}
                        </td>
                        <td className="py-2.5 pr-3 mono text-muted">{item.xp_earned}</td>
                        <td className="py-2.5">
                          <Pill tone={item.completed ? "ok" : item.objectives_completed ? "warn" : "neutral"}>
                            {item.completed ? "completed" : item.objectives_completed ? "in_progress" : "not_started"}
                          </Pill>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
            <section className="panel p-5">
              <h2 className="section-title mb-3">Lab Sessions</h2>
              {sessions.length === 0 ? (
                <EmptyState title="No lab sessions recorded" hint="Start a challenge to provision a target environment." />
              ) : (
                <ul className="space-y-2">
                  {sessions.slice(0, 8).map((session) => (
                    <li
                      key={session.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-line bg-bg px-3 py-2.5 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="truncate font-medium text-ink">{session.challenge_name}</div>
                        <div className="mono mt-0.5 text-[10.5px] text-muted">
                          {session.id.slice(0, 8)} · {session.provider} ·{" "}
                          {session.target_ip ?? "no IP"}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Pill tone={statusTone(session.status)}>{session.status}</Pill>
                        <span className="text-[10.5px] text-muted">
                          {formatDate(session.started_at)}
                        </span>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="panel p-5">
              <h2 className="section-title mb-3">Activity Summary</h2>
              {activity.length === 0 ? (
                <EmptyState title="No activity recorded" hint="Validation, hints, evidence, and lab events appear here." />
              ) : (
                <ul className="space-y-2">
                  {activity.slice(0, 8).map((item, index) => (
                    <li
                      key={`${item.timestamp}-${index}`}
                      className="flex flex-wrap items-start justify-between gap-2 border-b border-line/60 pb-2 text-xs last:border-0"
                    >
                      <div>
                        <Pill tone="neutral" className="mr-1.5">
                          {item.category ?? item.type}
                        </Pill>
                        <span className="text-ink-soft">{item.summary}</span>
                      </div>
                      <span className="whitespace-nowrap text-[10.5px] text-muted">
                        {formatDate(item.timestamp)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </>
      )}

      {toast ? (
        <div
          role="status"
          className="fixed bottom-6 right-6 z-50 rounded-lg border border-ok/50 bg-okdim px-4 py-2.5 text-xs text-ok shadow-[0_18px_50px_rgba(0,0,0,0.45)]"
        >
          {toast}
        </div>
      ) : null}
    </div>
  );
}

function Metric({ label, value, hint }: { label: string; value: string; hint: string }) {
  return (
    <div className="panel p-4">
      <div className="text-[10.5px] font-semibold uppercase tracking-[0.1em] text-muted">
        {label}
      </div>
      <div className="cond mt-1 text-3xl font-bold leading-none text-ink">{value}</div>
      <div className="mt-2 text-[11px] text-muted">{hint}</div>
    </div>
  );
}
