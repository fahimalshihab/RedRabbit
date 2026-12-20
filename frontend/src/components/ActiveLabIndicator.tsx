import { useEffect, useMemo, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocation, useNavigate } from "react-router-dom";
import { Activity, Square, Trash2 } from "lucide-react";
import { apiDelete, apiGet, apiPost } from "../api/client";
import type { LabSession } from "../api/types";
import { Pill, statusTone } from "./ui";
import { logConsole } from "../lib/console";
import { serviceIdForChallenge } from "../lib/services";

export default function ActiveLabIndicator() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<LabSession | null>(null);
  const boxRef = useRef<HTMLDivElement | null>(null);

  const sessionsQuery = useQuery({
    queryKey: ["sessions"],
    queryFn: () => apiGet<LabSession[]>("/sessions"),
    refetchInterval: 10000,
  });

  const active = useMemo(
    () =>
      (sessionsQuery.data ?? []).filter(
        (session) => session.status === "running" || session.status === "starting",
      ),
    [sessionsQuery.data],
  );

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, [open]);

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ["sessions"] });
    queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    queryClient.invalidateQueries({ queryKey: ["progress"] });
    queryClient.invalidateQueries({ queryKey: ["challenges"] });
    queryClient.invalidateQueries({ queryKey: ["vms"] });
  };

  const stopMutation = useMutation({
    mutationFn: (sessionId: string) => apiPost<LabSession>(`/sessions/${sessionId}/stop`),
    onSuccess: (session) => {
      invalidate();
      logConsole(`[lab] stopped ${session.id.slice(0, 8)} (${session.challenge_name})`, "info");
    },
    onError: (error) => {
      logConsole(
        `[lab] stop failed: ${error instanceof Error ? error.message : "unknown error"}`,
        "err",
      );
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (session: LabSession) => apiDelete(`/sessions/${session.id}`),
    onSuccess: (_, session) => {
      invalidate();
      logConsole(`[lab] deleted ${session.id.slice(0, 8)} and cleaned resources`, "ok");
      if (location.pathname.startsWith(`/lab/${session.id}`)) {
        const serviceId = serviceIdForChallenge(session.challenge_id);
        navigate(serviceId ? `/services/${serviceId}` : "/challenges");
      }
    },
    onError: (error) => {
      logConsole(
        `[lab] delete failed: ${error instanceof Error ? error.message : "unknown error"}`,
        "err",
      );
    },
  });

  if (!active.length) return null;

  return (
    <div ref={boxRef} className="relative">
      <button
        className="flex h-[34px] items-center gap-2 rounded-lg border border-red/50 bg-reddim px-2.5 text-xs font-semibold text-red transition hover:border-red"
        aria-expanded={open}
        aria-label={`${active.length} active lab${active.length === 1 ? "" : "s"}`}
        onClick={() => setOpen((value) => !value)}
      >
        <span className="h-2 w-2 rounded-full bg-ok" />
        <Activity size={13} />
        <span className="hidden sm:inline">
          {active.length} Active Lab{active.length === 1 ? "" : "s"}
        </span>
        <span className="sm:hidden">{active.length}</span>
      </button>

      {open ? (
        <div className="absolute right-0 top-[42px] z-50 w-[min(92vw,360px)] space-y-3 rounded-xl border border-line bg-panel p-3 shadow-[0_18px_50px_rgba(0,0,0,0.5)]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wide text-muted">
              Active labs
            </span>
            <button className="text-xs text-muted hover:text-ink" onClick={() => setOpen(false)}>
              Close
            </button>
          </div>

          {active.map((session) => {
            const ports = Object.entries(session.forwarded_ports ?? {});
            const stopping =
              stopMutation.isPending && stopMutation.variables === session.id;
            return (
              <div key={session.id} className="space-y-2 rounded-lg border border-line bg-panel2 p-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="truncate text-sm font-semibold text-ink">
                      {session.challenge_name}
                    </div>
                    <div className="mono mt-0.5 text-[10.5px] text-muted">
                      session {session.id.slice(0, 8)} · {session.provider}
                    </div>
                  </div>
                  <Pill tone={statusTone(session.status)}>{session.status}</Pill>
                </div>

                <div className="grid grid-cols-2 gap-2 text-[11px]">
                  <div className="rounded border border-line bg-bg px-2 py-1.5">
                    <div className="text-[9.5px] uppercase tracking-wide text-muted">Target IP</div>
                    <div className="mono mt-0.5 break-all">{session.target_ip ?? "pending"}</div>
                  </div>
                  <div className="rounded border border-line bg-bg px-2 py-1.5">
                    <div className="text-[9.5px] uppercase tracking-wide text-muted">
                      Host / port
                    </div>
                    <div className="mono mt-0.5 break-all">
                      {session.host_address ?? "—"}
                      {ports.length
                        ? ` :${ports.map(([target, host]) => `${target}→${host}`).join(", ")}`
                        : ""}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  <button
                    className="btn btn-primary btn-sm"
                    onClick={() => {
                      setOpen(false);
                      navigate(`/lab/${session.id}`, { state: { scrollToLab: true } });
                    }}
                  >
                    Open Lab
                  </button>
                  <button
                    className="btn btn-sm"
                    disabled={stopping || session.status !== "running"}
                    onClick={() => stopMutation.mutate(session.id)}
                  >
                    <Square size={11} />
                    {stopping ? "Stopping…" : "Stop VM"}
                  </button>
                  <button
                    className="btn btn-danger btn-sm"
                    onClick={() => {
                      setOpen(false);
                      setConfirmDelete(session);
                    }}
                  >
                    <Trash2 size={11} />
                    Delete
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : null}

      {confirmDelete ? (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/65 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Confirm delete active lab"
        >
          <div className="panel w-full max-w-md space-y-4 p-5">
            <h2 className="section-title">Delete active lab?</h2>
            <p className="text-sm leading-relaxed text-muted">
              This stops and deletes the target VM, its disk, and isolated network for{" "}
              <b className="text-ink">{confirmDelete.challenge_name}</b> (session{" "}
              <span className="mono">{confirmDelete.id.slice(0, 8)}</span>).
            </p>
            <div className="flex justify-end gap-2">
              <button className="btn" onClick={() => setConfirmDelete(null)}>
                Cancel
              </button>
              <button
                className="btn btn-danger"
                disabled={deleteMutation.isPending}
                onClick={() => {
                  const target = confirmDelete;
                  setConfirmDelete(null);
                  deleteMutation.mutate(target);
                }}
              >
                {deleteMutation.isPending ? "Deleting…" : "Delete session"}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
