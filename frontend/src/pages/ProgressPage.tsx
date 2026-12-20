import { useQuery } from "@tanstack/react-query";
import { apiGet } from "../api/client";
import type { ProgressData } from "../api/types";
import { EmptyState, ErrorBox, Pill, formatDate } from "../components/ui";

export default function ProgressPage() {
  const query = useQuery({ queryKey: ["progress"], queryFn: () => apiGet<ProgressData>("/progress") });
  if (query.isLoading) return <div className="p-6 text-sm text-muted">Loading progress…</div>;
  if (query.error)
    return <ErrorBox message={query.error instanceof Error ? query.error.message : "Failed to load progress"} />;
  const data = query.data;
  if (!data) return null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="hero-title">Learning Progress</h1>
        <p className="text-sm text-muted">
          Progress is derived from trusted validation results stored in the local RedRabbit database.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <Metric label="Total XP" value={String(data.total_xp)} />
        <Metric label="Operator level" value={String(data.level)} />
        <Metric label="Challenges cleared" value={`${data.completed_challenges}/${data.total_challenges}`} />
        <Metric label="Objectives" value={`${data.objectives_completed}/${data.objectives_total}`} />
        <Metric label="Activity events" value={String(data.recent_activity.length)} />
      </div>

      <section className="panel space-y-3 p-5">
        <h2 className="section-title">Challenge progress</h2>
        {data.challenges.length === 0 ? (
          <EmptyState title="No challenges available" />
        ) : (
          <div className="space-y-3">
            {data.challenges.map((item) => {
              const percent = item.objectives_total
                ? (item.objectives_completed / item.objectives_total) * 100
                : 0;
              return (
                <div key={item.challenge_id} className="rounded-lg border border-line bg-panel2 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2 text-sm font-semibold">
                        {item.name}
                        <Pill tone={item.completed ? "ok" : item.objectives_completed ? "warn" : "neutral"}>
                          {item.completed ? "CLEARED" : item.objectives_completed ? "IN PROGRESS" : "NOT STARTED"}
                        </Pill>
                      </div>
                      <div className="mt-1 text-xs text-muted">
                        {item.category} · {item.difficulty} · {item.xp_earned} XP
                      </div>
                    </div>
                    <div className="mono text-xs text-muted">
                      {item.objectives_completed}/{item.objectives_total} objectives
                    </div>
                  </div>
                  <div className="sbar mt-3">
                    <i className="bg-red" style={{ width: `${percent}%` }} />
                  </div>
                  <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-muted">
                    <span>Started: {formatDate(item.first_started_at)}</span>
                    <span>Completed: {formatDate(item.completed_at)}</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <section className="panel space-y-3 p-5">
        <h2 className="section-title">Recent learning activity</h2>
        {data.recent_activity.length === 0 ? (
          <EmptyState title="No recorded activity yet" />
        ) : (
          <ul className="space-y-2">
            {data.recent_activity.map((item, index) => (
              <li
                key={`${item.timestamp}-${index}`}
                className="flex flex-wrap items-start justify-between gap-2 border-b border-line pb-2 text-xs last:border-0"
              >
                <div>
                  <Pill tone="neutral" className="mr-2">
                    {item.type}
                  </Pill>
                  {item.summary}
                </div>
                <span className="text-muted">{formatDate(item.timestamp)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="panel p-4">
      <div className="text-[11px] font-semibold uppercase tracking-wide text-muted">{label}</div>
      <div className="cond mt-1 text-3xl font-bold leading-none">{value}</div>
    </div>
  );
}
