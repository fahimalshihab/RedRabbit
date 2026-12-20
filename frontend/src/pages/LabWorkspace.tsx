import { useEffect, useMemo, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { apiDelete, apiGet, apiPost } from "../api/client";
import type {
  ChallengeDetail,
  HintOut,
  LabSession,
  ObjectiveProgress,
  User,
  ValidationResponse,
} from "../api/types";
import { CopyBlock, ErrorBox, Pill, statusTone } from "../components/ui";
import { ServiceLogoBadge } from "../components/ServiceLogo";
import { LessonContent } from "../components/Lesson";
import { logConsole } from "../lib/console";
import { serviceIdForChallenge, serviceNameForChallenge } from "../lib/services";
import { CATEGORY_DEFINITIONS, categoryIdForService } from "../lib/categories";
import {
  Activity,
  ArrowLeft,
  CheckCircle2,
  Play,
  RefreshCw,
  Square,
  Trash2,
} from "lucide-react";

type HintState = Record<string, HintOut[]>;

export default function LabWorkspace() {
  const { sessionId } = useParams<{ sessionId: string }>();
  const client = useQueryClient();
  const navigate = useNavigate();
  const location = useLocation();
  const scrollToLab = Boolean((location.state as { scrollToLab?: boolean } | null)?.scrollToLab);
  const didAutoScroll = useRef(false);

  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [reviewNotes, setReviewNotes] = useState<Record<string, string>>({});
  const [hints, setHints] = useState<HintState>({});
  const [hintErrors, setHintErrors] = useState<Record<string, string>>({});
  const [objectiveErrors, setObjectiveErrors] = useState<Record<string, string>>({});
  const [actionError, setActionError] = useState("");
  const [confirmAction, setConfirmAction] = useState<"reset" | "delete" | null>(null);

  const sessionQuery = useQuery({
    queryKey: ["session", sessionId],
    queryFn: () => apiGet<LabSession>(`/sessions/${sessionId}`),
    enabled: Boolean(sessionId),
    refetchInterval: (query) => {
      const status = query.state.data?.status;
      return status === "starting" ? 3000 : 15000;
    },
  });
  const session = sessionQuery.data;

  const challengeQuery = useQuery({
    queryKey: ["challenge", session?.challenge_id],
    queryFn: () => apiGet<ChallengeDetail>(`/challenges/${session!.challenge_id}`),
    enabled: Boolean(session?.challenge_id),
  });
  const challenge = challengeQuery.data;
  const serviceId = session
    ? serviceIdForChallenge(session.challenge_id, challenge?.service_id)
    : "";
  const serviceName = session
    ? serviceNameForChallenge(
        session.challenge_id,
        session.challenge_name,
        challenge?.service_name,
      )
    : "";
  const categoryId = serviceId ? categoryIdForService(serviceId) : "services";
  const categoryName =
    CATEGORY_DEFINITIONS.find((item) => item.id === categoryId)?.name ?? "Services";

  useEffect(() => {
    if (!scrollToLab || didAutoScroll.current || !session || !challenge) return;
    didAutoScroll.current = true;
    requestAnimationFrame(() => {
      document.getElementById("lab")?.scrollIntoView({ block: "start" });
    });
  }, [scrollToLab, session, challenge]);

  const meQuery = useQuery({ queryKey: ["me"], queryFn: () => apiGet<User>("/auth/me") });

  const invalidateAll = () => {
    client.invalidateQueries({ queryKey: ["session", sessionId] });
    client.invalidateQueries({ queryKey: ["progress"] });
    client.invalidateQueries({ queryKey: ["challenges"] });
    client.invalidateQueries({ queryKey: ["dashboard"] });
    client.invalidateQueries({ queryKey: ["vms"] });
  };

  const startMutation = useMutation({
    mutationFn: () => apiPost<LabSession>(`/sessions/${sessionId}/start`),
    onSuccess: (data) => {
      setActionError("");
      invalidateAll();
      logConsole(`[lab] session ${sessionId?.slice(0, 8)} status: ${data.status}`, "ok");
    },
    onError: (error) => {
      setActionError(error instanceof Error ? error.message : "Failed to start target");
      invalidateAll();
    },
  });

  const stopMutation = useMutation({
    mutationFn: () => apiPost<LabSession>(`/sessions/${sessionId}/stop`),
    onSuccess: (data) => {
      setActionError("");
      invalidateAll();
      logConsole(`[lab] target stopped (${data.status})`, "info");
    },
    onError: (error) => {
      setActionError(error instanceof Error ? error.message : "Failed to stop target");
      invalidateAll();
    },
  });

  const resetMutation = useMutation({
    mutationFn: () => apiPost<LabSession>(`/sessions/${sessionId}/reset`),
    onSuccess: (data) => {
      setActionError("");
      invalidateAll();
      logConsole(`[lab] target reset to clean snapshot (${data.status})`, "ok");
    },
    onError: (error) => {
      setActionError(error instanceof Error ? error.message : "Failed to reset target");
      invalidateAll();
    },
  });

  const deleteMutation = useMutation({
    mutationFn: () => apiDelete(`/sessions/${sessionId}`),
    onSuccess: () => {
      logConsole(`[lab] session ${sessionId?.slice(0, 8)} deleted and resources cleaned`, "ok");
      client.invalidateQueries({ queryKey: ["sessions"] });
      client.invalidateQueries({ queryKey: ["dashboard"] });
      const sid = serviceIdForChallenge(session?.challenge_id ?? "");
      navigate(sid ? `/services/${sid}` : "/services");
    },
    onError: (error) => {
      setActionError(error instanceof Error ? error.message : "Failed to delete session");
    },
  });

  const validateMutation = useMutation({
    mutationFn: ({ objectiveId, answer }: { objectiveId: string; answer?: string }) =>
      apiPost<ValidationResponse>(`/sessions/${sessionId}/validate`, {
        objective_id: objectiveId,
        answer: answer ?? null,
      }),
    onSuccess: (result, variables) => {
      setObjectiveErrors((current) => ({ ...current, [variables.objectiveId]: "" }));
      invalidateAll();
      logConsole(
        `[validation] ${variables.objectiveId} -> ${result.status} via ${result.validation_method}`,
        result.status === "passed" ? "ok" : result.status === "pending_review" ? "warn" : "err",
      );
    },
    onError: (error, variables) => {
      setObjectiveErrors((current) => ({
        ...current,
        [variables.objectiveId]: error instanceof Error ? error.message : "Validation failed",
      }));
    },
  });

  const reviewMutation = useMutation({
    mutationFn: ({ objectiveId, approved }: { objectiveId: string; approved: boolean }) =>
      apiPost<ValidationResponse>(`/sessions/${sessionId}/review`, {
        objective_id: objectiveId,
        approved,
        note: reviewNotes[objectiveId] || (approved ? "Approved via local instructor review" : "Needs more detail"),
      }),
    onSuccess: (result, variables) => {
      invalidateAll();
      logConsole(
        `[review] ${variables.objectiveId} -> ${result.status}`,
        result.status === "passed" ? "ok" : "warn",
      );
    },
    onError: (error, variables) => {
      setObjectiveErrors((current) => ({
        ...current,
        [variables.objectiveId]: error instanceof Error ? error.message : "Review failed",
      }));
    },
  });

  const hintMutation = useMutation({
    mutationFn: (objectiveId: string | null) =>
      apiPost<HintOut>("/tutor/hint", {
        session_id: sessionId,
        objective_id: objectiveId,
      }),
    onSuccess: (hint, variable) => {
      const key = variable ?? "global";
      setHints((current) => ({ ...current, [key]: [...(current[key] ?? []), hint] }));
      setHintErrors((current) => ({ ...current, [key]: "" }));
      logConsole(`[hints] unlocked level ${hint.level}`, "info");
    },
    onError: (error, variable) => {
      const key = variable ?? "global";
      setHintErrors((current) => ({
        ...current,
        [key]: error instanceof Error ? error.message : "No hint available",
      }));
    },
  });

  const instructions = session?.connection_instructions ?? null;
  const commands = useMemo(() => {
    if (!instructions) return [];
    const fromNotes = instructions.commands ?? [];
    const suggested = instructions.suggested_commands ?? [];
    const mode = instructions.mode ?? session?.connection_mode ?? "port_forward";
    const directAllowed = mode === "direct" || mode === "both";
    const seen = new Set<string>();
    return [...fromNotes, ...suggested].filter((item) => {
      if (seen.has(item.command)) return false;
      const text = `${item.label} ${item.description}`.toLowerCase();
      const referencesTargetIp = Boolean(session?.target_ip && item.command.includes(session.target_ip));
      if (!directAllowed && (text.includes("direct routing") || referencesTargetIp)) return false;
      seen.add(item.command);
      return true;
    });
  }, [instructions, session?.connection_mode, session?.target_ip]);

  if (sessionQuery.isLoading) return <div className="p-6 text-sm text-muted">Loading lab workspace…</div>;
  if (sessionQuery.error || !session) {
    return (
      <div className="space-y-4">
        <ErrorBox
          message={
            sessionQuery.error instanceof Error ? sessionQuery.error.message : "Lab session not found"
          }
        />
        <Link to="/services" className="btn no-underline">
          <ArrowLeft size={13} />
          Back to Service Catalog
        </Link>
      </div>
    );
  }

  const isRunning = session.status === "running";
  const busy = startMutation.isPending || stopMutation.isPending || resetMutation.isPending || deleteMutation.isPending;
  const hasLessons = Boolean(challenge?.lessons?.length);
  const learnerObjectives = session.objectives.filter(
    (objective) => !objective.internal && objective.validation_type !== "service_check",
  );
  const lessonValues: Record<string, string> = {};
  if (session.host_address) lessonValues["{host}"] = session.host_address;
  if (session.target_ip) lessonValues["{target_ip}"] = session.target_ip;
  for (const [targetPort, hostPort] of Object.entries(session.forwarded_ports ?? {})) {
    lessonValues[`{port_${targetPort}}`] = String(hostPort);
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-start gap-4">
          <ServiceLogoBadge
            challengeId={session.challenge_id}
            size={60}
            className="mt-1"
          />
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
              <Link
                to="/challenges"
                className="inline-flex items-center gap-1.5 no-underline hover:text-red"
              >
                <ArrowLeft size={12} />
                Modules
              </Link>
              <span>/</span>
              <Link
                to={`/challenges/categories/${categoryId}`}
                className="no-underline hover:text-red"
              >
                {categoryName}
              </Link>
              <span>/</span>
              <Link
                to={serviceId ? `/services/${serviceId}` : "/challenges"}
                className="no-underline hover:text-red"
              >
                {serviceName}
              </Link>
            </div>
            <h1 className="hero-title mt-1.5 mb-1">{session.challenge_name}</h1>
            <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
              <Pill tone={statusTone(session.status)}>{session.status}</Pill>
              <span>Session <span className="mono">{session.id.slice(0, 8)}</span></span>
              <span>·</span>
              <span>Provider <span className="mono">{session.provider}</span></span>
              <span>·</span>
              <span>Isolated lab target</span>
            </div>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {!isRunning ? (
            <button className="btn btn-primary" disabled={busy} onClick={() => startMutation.mutate()}>
              <Play size={13} />
              {startMutation.isPending ? "Starting…" : "Start target"}
            </button>
          ) : null}
          {session.vm_id ? (
            <>
              <button className="btn" disabled={busy || !isRunning} onClick={() => stopMutation.mutate()}>
                <Square size={13} />
                {stopMutation.isPending ? "Stopping…" : "Stop"}
              </button>
              <button className="btn" disabled={busy} onClick={() => setConfirmAction("reset")}>
                <RefreshCw size={13} />
                Reset to clean snapshot
              </button>
            </>
          ) : null}
          <button className="btn btn-danger" disabled={busy} onClick={() => setConfirmAction("delete")}>
            <Trash2 size={13} />
            Delete session
          </button>
        </div>
      </div>

      {actionError ? <ErrorBox message={actionError} /> : null}
      {session.error_message ? <ErrorBox message={session.error_message} /> : null}

      {hasLessons ? (
        <div className="space-y-4">
          {challenge?.lessons?.length ? (
            <LessonContent sections={challenge.lessons} values={lessonValues} />
          ) : (
            <div className="p-4 text-sm text-muted">Lesson content is loading…</div>
          )}
        </div>
      ) : null}

      <div id="lab" className="scroll-mt-24 space-y-5 border-t border-line/70 pt-5">
        <div className="flex items-center gap-2">
          <Activity size={15} className="text-red" />
          <h2 className="section-title">Lab</h2>
        </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[1.15fr_1fr]">
        <section className="panel space-y-4 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="cond text-[19px] font-semibold">Connection</h3>
            <Pill tone={instructions ? "live" : "neutral"}>
              {instructions?.mode ?? session.connection_mode}
            </Pill>
          </div>
          {instructions ? (
            <>
              <div className="grid grid-cols-1 gap-2 text-xs sm:grid-cols-3">
                <Info label="Host address" value={instructions.host ?? "—"} mono />
                <Info
                  label="Forwarded ports"
                  value={
                    Object.keys(session.forwarded_ports).length
                      ? Object.entries(session.forwarded_ports)
                          .map(([target, host]) => `${target} → :${host}`)
                          .join(", ")
                      : "—"
                  }
                  mono
                />
                <Info label="Target IP (internal)" value={instructions.target_ip ?? session.target_ip ?? "—"} mono />
              </div>
              {commands.length ? (
                <div className="space-y-2">
                  {commands.map((item) => (
                    <CopyBlock
                      key={item.command}
                      label={item.label}
                      command={item.command}
                      description={item.description}
                      shellHost={instructions.host}
                    />
                  ))}
                </div>
              ) : (
                <p className="text-xs text-muted">
                  Start the target and connection commands will appear here.
                </p>
              )}
              <details className="rounded-md border border-line bg-panel2 p-3 text-xs">
                <summary className="cursor-pointer text-muted">Connection notes</summary>
                <ul className="mt-2 list-inside list-disc space-y-1 text-muted">
                  {(instructions.notes ?? []).map((note) => (
                    <li key={note}>{note}</li>
                  ))}
                  <li>
                    No embedded terminal — run all commands in your own external terminal. RedRabbit
                    never executes learner commands or observes your terminal.
                  </li>
                </ul>
              </details>
            </>
          ) : (
            <p className="text-xs text-muted">
              Start the target VM to generate real connection instructions from your external machine.
            </p>
          )}
        </section>

        <div className="space-y-5">
          <section className="panel space-y-3 p-5">
            <h2 className="section-title">Your Task</h2>
            <div className="space-y-3">
              {learnerObjectives.map((objective, index) => (
                <ObjectiveCard
                  key={objective.id}
                  index={index}
                  objective={objective}
                  sessionStatus={session.status}
                  answer={answers[objective.id] ?? ""}
                  onAnswer={(value) => setAnswers((current) => ({ ...current, [objective.id]: value }))}
                  note={reviewNotes[objective.id] ?? ""}
                  onNote={(value) => setReviewNotes((current) => ({ ...current, [objective.id]: value }))}
                  hintState={hints[objective.id] ?? []}
                  hintError={hintErrors[objective.id] ?? ""}
                  onHint={() => hintMutation.mutate(objective.id)}
                  hintPending={hintMutation.isPending && hintMutation.variables === objective.id}
                  error={objectiveErrors[objective.id] ?? ""}
                  validating={
                    validateMutation.isPending && validateMutation.variables?.objectiveId === objective.id
                  }
                  reviewing={
                    reviewMutation.isPending && reviewMutation.variables?.objectiveId === objective.id
                  }
                  onValidate={() =>
                    validateMutation.mutate({
                      objectiveId: objective.id,
                      answer: objective.validation_type === "flag_check" ? answers[objective.id] : undefined,
                    })
                  }
                  onReview={(approved) => reviewMutation.mutate({ objectiveId: objective.id, approved })}
                  isAdmin={meQuery.data?.role === "admin"}
                />
              ))}
            </div>
          </section>
        </div>
      </div>
      </div>
      {confirmAction ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4"
          role="dialog"
          aria-modal="true"
          aria-label={confirmAction === "delete" ? "Confirm delete session" : "Confirm reset target"}
        >
          <div className="panel w-full max-w-md space-y-4 p-5">
            <h2 className="section-title">
              {confirmAction === "delete" ? "Delete session?" : "Reset target to clean snapshot?"}
            </h2>
            <p className="text-sm leading-relaxed text-muted">
              {confirmAction === "delete"
                ? "This stops and deletes the target VM, its disk, and the isolated network for this session."
                : "This restores the clean snapshot and restarts the target VM. Any changes you made inside the target will be lost."}
            </p>
            <div className="flex justify-end gap-2">
              <button className="btn" onClick={() => setConfirmAction(null)}>
                Cancel
              </button>
              <button
                className={`btn ${confirmAction === "delete" ? "btn-danger" : "btn-primary"}`}
                onClick={() => {
                  const action = confirmAction;
                  setConfirmAction(null);
                  if (action === "delete") deleteMutation.mutate();
                  else if (action === "reset") resetMutation.mutate();
                }}
              >
                {confirmAction === "delete" ? "Delete session" : "Reset target"}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function Info({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="rounded-md border border-line bg-panel2 px-3 py-2">
      <div className="text-[10.5px] uppercase tracking-wide text-muted">{label}</div>
      <div className={`mt-0.5 break-all text-sm ${mono ? "mono text-xs" : ""}`}>{value}</div>
    </div>
  );
}

function ObjectiveCard({
  index,
  objective,
  sessionStatus,
  answer,
  onAnswer,
  note,
  onNote,
  hintState,
  hintError,
  onHint,
  hintPending,
  error,
  validating,
  reviewing,
  onValidate,
  onReview,
  isAdmin,
}: {
  index: number;
  objective: ObjectiveProgress;
  sessionStatus: string;
  answer: string;
  onAnswer: (value: string) => void;
  note: string;
  onNote: (value: string) => void;
  hintState: HintOut[];
  hintError: string;
  onHint: () => void;
  hintPending: boolean;
  error: string;
  validating: boolean;
  reviewing: boolean;
  onValidate: () => void;
  onReview: (approved: boolean) => void;
  isAdmin: boolean;
}) {
  const passed = objective.status === "passed";
  const autoCheck = objective.validation_type === "service_check";
  const objectiveExplanation =
    objective.validation_type === "flag_check"
      ? passed
        ? "Correct answer — objective complete."
        : objective.explanation
          ? "That answer is not correct. Check the command output and try again."
          : ""
      : objective.explanation;
  return (
    <div className={`rounded-lg border p-4 ${passed ? "border-ok/50 bg-okdim/40" : "border-line bg-panel2"}`}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-2 text-sm font-semibold">
            <span className="mono text-xs text-red">{String(index + 1).padStart(2, "0")}</span>
            <span className={passed ? "text-muted line-through" : ""}>{objective.title}</span>
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-1.5">
            <Pill tone={statusTone(objective.status)}>{objective.status.replace("_", " ")}</Pill>
            <Pill tone="neutral">{objective.xp} XP</Pill>
          </div>
        </div>
        {passed ? <CheckCircle2 size={18} className="flex-none text-ok" /> : null}
      </div>
      <p className="mt-2 text-xs text-muted">{objective.description}</p>
      {autoCheck ? (
        <p className="mt-1 text-[11px] text-muted">
          RedRabbit runs this check automatically to confirm the target service is reachable. You do not
          need to submit anything.
        </p>
      ) : null}
      {objectiveExplanation ? (
        <div className={`mt-2 rounded border px-2 py-1.5 text-xs ${passed ? "border-ok/40 text-ok" : "border-line text-muted"}`}>
          {objectiveExplanation}
        </div>
      ) : null}

      {objective.validation_type === "flag_check" && !passed ? (
        <div className="mt-2 flex gap-2">
          <input
            className="input flex-1"
            placeholder="Enter your answer"
            value={answer}
            onChange={(event) => onAnswer(event.target.value)}
          />
        </div>
      ) : null}

      {objective.validation_type === "instructor_review" && objectCanReview(objective, isAdmin) ? (
        <div className="mt-2 space-y-2">
          <input
            className="input"
            placeholder="Instructor note (optional)"
            value={note}
            onChange={(event) => onNote(event.target.value)}
          />
          <div className="flex gap-2">
            <button className="btn btn-primary btn-sm" disabled={reviewing} onClick={() => onReview(true)}>
              {reviewing ? "Working…" : "Approve objective"}
            </button>
            <button className="btn btn-danger btn-sm" disabled={reviewing} onClick={() => onReview(false)}>
              Reject
            </button>
          </div>
        </div>
      ) : null}

      {error ? <div className="mt-2 text-xs text-red">{error}</div> : null}

      {!autoCheck && hintState.length ? (
        <div className="mt-2 space-y-1.5">
          {hintState.map((hint) => (
            <div key={`${hint.level}-${hint.text}`} className="rounded border border-line bg-bg p-2 text-xs">
              <span className="mr-2 font-semibold text-amber">Hint {hint.level}</span>
              {hint.text}
            </div>
          ))}
        </div>
      ) : null}
      {!autoCheck && hintError ? <div className="mt-1.5 text-xs text-amber">{hintError}</div> : null}

      {!passed ? (
        <div className="mt-3 flex flex-wrap gap-2">
          <button
            className="btn btn-primary btn-sm"
            disabled={validating || sessionStatus !== "running"}
            title={sessionStatus !== "running" ? "Start the target before validating" : undefined}
            onClick={onValidate}
          >
            {validating
              ? "Validating…"
              : objective.validation_type === "instructor_review"
                ? "Submit for instructor review"
                : objective.validation_type === "flag_check"
                  ? "Submit answer"
                  : autoCheck
                    ? "Re-check target"
                    : "Run trusted validation"}
          </button>
          {!autoCheck ? (
            <button className="btn btn-sm" disabled={hintPending} onClick={onHint}>
              {hintPending ? "Unlocking…" : hintState.length ? "Next hint" : "Hint"}
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

function objectCanReview(objective: ObjectiveProgress, isAdmin: boolean): boolean {
  return isAdmin && objective.validation_type === "instructor_review" && objective.status === "pending_review";
}
