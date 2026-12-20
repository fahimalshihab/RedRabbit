import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Bot, Lightbulb, Send } from "lucide-react";
import { apiGet, apiPost } from "../api/client";
import type { HintOut, LabSession, TutorResponse } from "../api/types";
import { EmptyState, ErrorBox, Pill, Skeleton } from "../components/ui";

export default function AiMentor() {
  const sessionsQuery = useQuery({
    queryKey: ["sessions"],
    queryFn: () => apiGet<LabSession[]>("/sessions"),
  });
  const sessions = sessionsQuery.data ?? [];
  const [sessionId, setSessionId] = useState("");
  const [objectiveId, setObjectiveId] = useState("");
  const [question, setQuestion] = useState("");
  const [result, setResult] = useState<TutorResponse | null>(null);
  const [hint, setHint] = useState<HintOut | null>(null);

  useEffect(() => {
    if (sessionId || !sessions.length) return;
    const preferred =
      sessions.find((session) => session.status === "running") ?? sessions[0];
    setSessionId(preferred.id);
  }, [sessions, sessionId]);

  useEffect(() => {
    setObjectiveId("");
    setResult(null);
    setHint(null);
  }, [sessionId]);

  const session = useMemo(
    () => sessions.find((item) => item.id === sessionId),
    [sessions, sessionId],
  );
  const objectives = (session?.objectives ?? []).filter((item) => !item.internal);

  const explainMutation = useMutation({
    mutationFn: () =>
      apiPost<TutorResponse>("/tutor/explain", {
        session_id: sessionId,
        objective_id: objectiveId || null,
        question: question.trim(),
        terminal_output: "",
      }),
    onSuccess: (data) => setResult(data),
  });

  const hintMutation = useMutation({
    mutationFn: () =>
      apiPost<HintOut>("/tutor/hint", {
        session_id: sessionId,
        objective_id: objectiveId || null,
      }),
    onSuccess: (data) => setHint(data),
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="mb-1 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">
            <span>Assistance</span>
            <span className="opacity-50">/</span>
            <span>AI Mentor</span>
          </div>
          <h1 className="flex items-center gap-2 text-[28px] font-semibold leading-tight text-ink">
            <Bot size={22} className="text-red" />
            AI Mentor
          </h1>
          <p className="mt-1 max-w-[75ch] text-sm text-muted">
            Ask the local learning assistant about an active lab objective. Structured hints and
            explanations work with the local assistant even when no external AI endpoint is
            configured.
          </p>
        </div>
        {sessionId ? (
          <Link to={`/lab/${sessionId}`} className="btn btn-sm no-underline">
            Open Lab Workspace
          </Link>
        ) : null}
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
        <Skeleton className="h-[320px]" />
      ) : sessions.length === 0 ? (
        <EmptyState
          title="Start a lab to use the AI Mentor"
          hint="The AI Mentor answers questions in the context of a real lab session and its objectives. Choose a challenge and launch a target first."
          action={
            <Link to="/challenges" className="btn btn-primary no-underline">
              Browse Challenges
            </Link>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-[380px_1fr]">
          <section className="panel space-y-4 p-5">
            <label className="block text-[11px] font-semibold uppercase tracking-wide text-muted">
              Lab session
              <select
                className="input mt-1"
                value={sessionId}
                onChange={(event) => setSessionId(event.target.value)}
              >
                {sessions.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.challenge_name} · {item.status} · {item.id.slice(0, 8)}
                  </option>
                ))}
              </select>
            </label>
            {session ? (
              <div className="flex flex-wrap gap-1.5">
                <Pill tone="neutral">Provider: {session.provider}</Pill>
                <Pill tone={session.target_ip ? "blue" : "neutral"}>
                  Target: {session.target_ip ?? "pending"}
                </Pill>
                <Pill tone="neutral">{objectives.length} objectives</Pill>
              </div>
            ) : null}
            <label className="block text-[11px] font-semibold uppercase tracking-wide text-muted">
              Objective
              <select
                className="input mt-1"
                value={objectiveId}
                onChange={(event) => setObjectiveId(event.target.value)}
              >
                <option value="">General session context</option>
                {objectives.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.title} ({item.status.replace("_", " ")})
                  </option>
                ))}
              </select>
            </label>
            <div className="rounded-lg border border-line bg-bg p-3 text-[11px] leading-relaxed text-muted">
              The mentor uses the selected session, objective, validation status, and your question.
              It never runs commands on the target.
            </div>
            <button
              type="button"
              className="btn w-full"
              disabled={hintMutation.isPending || !sessionId}
              onClick={() => hintMutation.mutate()}
            >
              <Lightbulb size={13} />
              {hintMutation.isPending ? "Unlocking hint…" : "Request progressive hint"}
            </button>
            {hintMutation.error ? (
              <ErrorBox
                message={
                  hintMutation.error instanceof Error
                    ? hintMutation.error.message
                    : "No hint available"
                }
              />
            ) : null}
            {hint ? (
              <div className="rounded-lg border border-amber/40 bg-amberdim/60 p-3 text-xs text-ink-soft">
                <div className="mb-1 flex items-center justify-between gap-2">
                  <span className="font-semibold text-amber">Hint {hint.level}</span>
                  <span className="text-[10.5px] text-muted">
                    {hint.remaining} remaining
                  </span>
                </div>
                {hint.text}
              </div>
            ) : null}
          </section>

          <section className="panel flex flex-col p-5">
            <form
              className="space-y-3"
              onSubmit={(event) => {
                event.preventDefault();
                if (!question.trim() || !sessionId) return;
                setResult(null);
                explainMutation.mutate();
              }}
            >
              <label className="block text-[11px] font-semibold uppercase tracking-wide text-muted">
                Ask a question
                <textarea
                  className="input mt-1 min-h-[92px] resize-y"
                  placeholder="What should I check first? Explain the output of this objective..."
                  value={question}
                  onChange={(event) => setQuestion(event.target.value)}
                />
              </label>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10.5px] text-muted">
                  Uses the existing local tutor endpoint.
                </span>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={explainMutation.isPending || !question.trim() || !sessionId}
                >
                  <Send size={13} />
                  {explainMutation.isPending ? "Thinking…" : "Ask Mentor"}
                </button>
              </div>
            </form>

            {explainMutation.error ? (
              <div className="mt-4">
                <ErrorBox
                  message={
                    explainMutation.error instanceof Error
                      ? explainMutation.error.message
                      : "The mentor could not answer"
                  }
                />
              </div>
            ) : null}

            {result ? (
              <div className="mt-4 space-y-3 border-t border-line pt-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="section-title">Mentor Response</h2>
                  <Pill tone={result.source === "llm" ? "blue" : "neutral"}>
                    source: {result.source}
                  </Pill>
                </div>
                <p className="text-sm leading-relaxed text-ink-soft">{result.summary}</p>
                {result.observations.length ? (
                  <div>
                    <div className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-muted">
                      Observations
                    </div>
                    <ul className="list-inside list-disc space-y-1 text-xs text-muted">
                      {result.observations.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  </div>
                ) : null}
                {result.unknowns.length ? (
                  <div>
                    <div className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-muted">
                      Unknowns
                    </div>
                    <ul className="list-inside list-disc space-y-1 text-xs text-muted">
                      {result.unknowns.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  </div>
                ) : null}
                {result.next_step.guidance || result.next_step.objective ? (
                  <div className="rounded-lg border border-blue/35 bg-blue-dim/50 p-3 text-xs">
                    <div className="mb-1 font-semibold text-blue">Next step</div>
                    {result.next_step.objective ? (
                      <div className="mb-1 font-medium text-ink">
                        {result.next_step.objective}
                      </div>
                    ) : null}
                    <div className="text-ink-soft">{result.next_step.guidance}</div>
                  </div>
                ) : null}
                {result.defensive_lesson ? (
                  <div className="rounded-lg border border-line bg-bg p-3 text-xs text-muted">
                    <div className="mb-1 font-semibold text-ink-soft">Defensive lesson</div>
                    {result.defensive_lesson}
                  </div>
                ) : null}
              </div>
            ) : null}
          </section>
        </div>
      )}
    </div>
  );
}
