import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Clock,
  Flame,
  Layers,
  Play,
  Swords,
} from "lucide-react";
import { apiGet, apiPost } from "../api/client";
import type { ChallengeDetail, LabSession } from "../api/types";
import { ErrorBox, Pill, difficultyTone, statusTone } from "../components/ui";
import { ServiceLogoBadge, serviceTheme } from "../components/ServiceLogo";
import { LessonContent } from "../components/Lesson";
import { logConsole } from "../lib/console";
import { serviceIdForChallenge, serviceNameForChallenge } from "../lib/services";
import { CATEGORY_DEFINITIONS, categoryIdForService } from "../lib/categories";

export default function ChallengeDetailPage() {
  const { challengeId } = useParams<{ challengeId: string }>();
  const navigate = useNavigate();
  const client = useQueryClient();
  const [actionError, setActionError] = useState("");

  const detailQuery = useQuery({
    queryKey: ["challenge", challengeId],
    queryFn: () => apiGet<ChallengeDetail>(`/challenges/${challengeId}`),
    enabled: Boolean(challengeId),
  });
  const challenge = detailQuery.data;

  const sessionsQuery = useQuery({
    queryKey: ["sessions"],
    queryFn: () => apiGet<LabSession[]>("/sessions"),
    refetchInterval: 15000,
  });
  const runningSession = useMemo(
    () =>
      (sessionsQuery.data ?? []).find(
        (session) => session.challenge_id === challengeId && session.status === "running",
      ),
    [sessionsQuery.data, challengeId],
  );
  const placeholderValues = useMemo(() => {
    const values: Record<string, string> = {};
    if (!runningSession) return values;
    if (runningSession.host_address) values["{host}"] = runningSession.host_address;
    if (runningSession.target_ip) values["{target_ip}"] = runningSession.target_ip;
    for (const [targetPort, hostPort] of Object.entries(runningSession.forwarded_ports ?? {})) {
      values[`{port_${targetPort}}`] = String(hostPort);
    }
    return values;
  }, [runningSession]);

  const startMutation = useMutation({
    mutationFn: async (id: string) => {
      const created = await apiPost<LabSession>("/sessions", { challenge_id: id });
      logConsole(`[lab] created session ${created.id.slice(0, 8)} for ${id}`, "info");
      return apiPost<LabSession>(`/sessions/${created.id}/start`);
    },
    onSuccess: (session) => {
      client.invalidateQueries({ queryKey: ["dashboard"] });
      client.invalidateQueries({ queryKey: ["progress"] });
      client.invalidateQueries({ queryKey: ["sessions"] });
      navigate(`/lab/${session.id}`, { state: { scrollToLab: true } });
    },
    onError: (error) => {
      setActionError(error instanceof Error ? error.message : "Failed to start lab session");
    },
  });

  if (detailQuery.isLoading) {
    return <div className="p-6 text-sm text-muted">Loading service…</div>;
  }
  if (detailQuery.error || !challenge) {
    return (
      <div className="space-y-4">
        <ErrorBox
          message={
            detailQuery.error instanceof Error ? detailQuery.error.message : "Service not found"
          }
        />
        <Link to="/services" className="btn no-underline">
          <ArrowLeft size={13} />
          Back to Services
        </Link>
      </div>
    );
  }

  const theme = serviceTheme(challenge.id, challenge.category);
  const serviceId = serviceIdForChallenge(challenge.id, challenge.service_id);
  const serviceName = serviceNameForChallenge(challenge.id, challenge.name, challenge.service_name);
  const categoryId = categoryIdForService(serviceId);
  const categoryName =
    CATEGORY_DEFINITIONS.find((item) => item.id === categoryId)?.name ?? "Services";
  const ports = challenge.service_ports ?? [];
  const busy = startMutation.isPending;
  const handlePrimary = () => {
    if (runningSession) {
      navigate(`/lab/${runningSession.id}`, { state: { scrollToLab: true } });
      return;
    }
    setActionError("");
    startMutation.mutate(challenge.id);
  };
  const primaryLabel = runningSession
    ? "Open Running Lab"
    : busy
      ? "Starting target…"
      : "Start Lab / Attack";
  const primaryButton = (extraClass = "") => (
    <button
      className={`btn btn-primary ${extraClass}`}
      disabled={!challenge.image_ready || busy}
      onClick={handlePrimary}
    >
      {busy ? (
        <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white border-t-transparent" />
      ) : runningSession ? (
        <Play size={14} />
      ) : (
        <Swords size={14} />
      )}
      {primaryLabel}
    </button>
  );
  const lessonSidebarFooter = (
    <div className="space-y-2">
      {primaryButton("w-full")}
      <p className="text-[10.5px] leading-relaxed text-muted">
        All commands run from your own external machine.
      </p>
    </div>
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
        <Link to="/challenges" className="inline-flex items-center gap-1.5 no-underline hover:text-red">
          <ArrowLeft size={12} />
          Modules
        </Link>
        <span>/</span>
        <Link to={`/challenges/categories/${categoryId}`} className="no-underline hover:text-red">
          {categoryName}
        </Link>
        <span>/</span>
        <Link to={`/services/${serviceId}`} className="no-underline hover:text-red">
          {serviceName}
        </Link>
        <span>/</span>
        <span className="text-ink">{challenge.name}</span>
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
            <ServiceLogoBadge challengeId={challenge.id} category={challenge.category} size={84} />
            <div className="min-w-0">
              <div className="mb-2 flex flex-wrap items-center gap-2">
                <Pill tone={difficultyTone(challenge.difficulty)}>{challenge.difficulty}</Pill>
                <Pill tone={challenge.image_ready ? "live" : "neutral"}>
                  {challenge.image_ready ? "READY" : "IMAGE MISSING"}
                </Pill>
                <Pill tone={statusTone(challenge.completion_status)}>
                  {challenge.completion_status.replace("_", " ")}
                </Pill>
              </div>
              <h1 className="hero-title mb-2">{challenge.name}</h1>
              <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
                {ports.map((port) => (
                  <span
                    key={port}
                    className="mono rounded border border-line bg-panel2 px-2 py-0.5 text-ink"
                  >
                    TCP :{port}
                  </span>
                ))}
                <span className="inline-flex items-center gap-1">
                  <Flame size={12} className="text-amber" /> {challenge.xp} XP
                </span>
                <span className="inline-flex items-center gap-1">
                  <Clock size={12} /> {challenge.estimated_minutes} min
                </span>
                <span className="inline-flex items-center gap-1">
                  <Layers size={12} /> {challenge.objective_count} objectives
                </span>
              </div>
            </div>
          </div>
          <div className="flex flex-col items-stretch gap-2 sm:items-end">
            <button
              className="btn btn-primary min-w-[190px]"
              disabled={!challenge.image_ready || busy}
              onClick={handlePrimary}
            >
              {busy ? (
                <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white border-t-transparent" />
              ) : runningSession ? (
                <Play size={14} />
              ) : (
                <Swords size={14} />
              )}
              {primaryLabel}
            </button>
            {!challenge.image_ready ? (
              <Link to="/images" className="btn btn-sm no-underline">
                Import target image
              </Link>
            ) : (
              <span className="text-[11px] text-muted">Target image ready</span>
            )}
          </div>
        </div>

        {actionError ? (
          <div className="relative mt-4">
            <ErrorBox message={actionError} />
          </div>
        ) : null}
      </section>

      {runningSession ? (
        <div className="panel flex flex-wrap items-center gap-x-4 gap-y-2 p-3 text-xs">
          <Pill tone="ok">LIVE TARGET</Pill>
          <span className="text-muted">
            Target IP <span className="mono text-ink">{runningSession.target_ip ?? "—"}</span>
          </span>
          <span className="text-muted">
            Host <span className="mono text-ink">{runningSession.host_address ?? "—"}</span>
          </span>
          {Object.entries(runningSession.forwarded_ports ?? {}).map(([targetPort, hostPort]) => (
            <span key={targetPort} className="text-muted">
              TCP {targetPort} → <span className="mono text-ink">:{hostPort}</span>
            </span>
          ))}
          <span className="text-[11px] text-muted">
            Lesson placeholders below are already filled with these live values.
          </span>
          <Link to={`/lab/${runningSession.id}`} className="btn btn-sm ml-auto no-underline">
            <Play size={12} />
            Open Lab Workspace
          </Link>
        </div>
      ) : null}

      {challenge.lessons?.length ? (
        <div className="space-y-3">
          {!runningSession ? (
            <div className="rounded-lg border border-line bg-panel2 px-3 py-2 text-[11.5px] text-muted">
              Start the lab to fill live host, target IP, and forwarded port values into the lesson
              commands below.
            </div>
          ) : null}
          <LessonContent
            sections={challenge.lessons}
            values={placeholderValues}
            sidebarFooter={lessonSidebarFooter}
          />
        </div>
      ) : null}

    </div>
  );
}
