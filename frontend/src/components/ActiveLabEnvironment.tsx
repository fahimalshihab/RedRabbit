import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowUpRight, Play, RotateCcw, Server, Square } from "lucide-react";
import { apiGet, apiPost } from "../api/client";
import type { DashboardData, ImageInfo, LabSession, VM } from "../api/types";
import { findActiveSession } from "../lib/dashboard";
import { logConsole } from "../lib/console";
import { ErrorBox, Pill, Skeleton, statusTone } from "./ui";
import { ServiceLogoBadge } from "./ServiceLogo";

type LabView = {
  id: string;
  challengeId: string;
  challengeName: string;
  status: string;
  provider: string;
  targetImage: string;
  vmName: string;
  vmId: string | null;
  targetIp: string | null;
  forwardedPorts: Record<string, number>;
  hostAddress: string | null;
};

type Toast = { message: string; tone: "ok" | "err" };

function statusToneForState(state: string) {
  if (state === "shut off" || state === "shutoff") return statusTone("stopped");
  return statusTone(state);
}

export default function ActiveLabEnvironment() {
  const client = useQueryClient();
  const [confirmAction, setConfirmAction] = useState<"stop" | "restart" | null>(null);
  const [toast, setToast] = useState<Toast | null>(null);
  const [actionError, setActionError] = useState("");

  const dashboardQuery = useQuery({
    queryKey: ["dashboard"],
    queryFn: () => apiGet<DashboardData>("/dashboard"),
    refetchInterval: 15000,
  });
  const sessionsQuery = useQuery({
    queryKey: ["sessions"],
    queryFn: () => apiGet<LabSession[]>("/sessions"),
    refetchInterval: 10000,
  });
  const vmsQuery = useQuery({
    queryKey: ["vms"],
    queryFn: () => apiGet<VM[]>("/vms"),
    refetchInterval: 10000,
  });
  const imagesQuery = useQuery({
    queryKey: ["images"],
    queryFn: () => apiGet<ImageInfo[]>("/images"),
    staleTime: 60000,
    enabled:
      (sessionsQuery.data?.length ?? 0) > 0 ||
      Boolean(dashboardQuery.data?.active_target),
  });

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 4000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const invalidateLab = () => {
    client.invalidateQueries({ queryKey: ["sessions"] });
    client.invalidateQueries({ queryKey: ["dashboard"] });
    client.invalidateQueries({ queryKey: ["vms"] });
    client.invalidateQueries({ queryKey: ["progress"] });
    client.invalidateQueries({ queryKey: ["challenges"] });
  };

  const operation = useMutation({
    mutationFn: ({ sessionId, action }: { sessionId: string; action: "start" | "stop" | "reset" }) =>
      apiPost<LabSession>(`/sessions/${sessionId}/${action}`),
    onSuccess: (session, variables) => {
      setActionError("");
      const label =
        variables.action === "start" ? "Target start requested" : variables.action === "stop" ? "Target stopped" : "Target restarted";
      setToast({ message: `${label} (${session.status}).`, tone: "ok" });
      logConsole(`[lab] ${variables.action} ${variables.sessionId.slice(0, 8)} -> ${session.status}`, "ok");
      invalidateLab();
    },
    onError: (error, variables) => {
      const message = error instanceof Error ? error.message : "VM operation failed";
      setActionError(message);
      setToast({ message, tone: "err" });
      logConsole(`[lab] ${variables.action} failed: ${message}`, "err");
      invalidateLab();
    },
  });

  const sessions = sessionsQuery.data ?? dashboardQuery.data?.active_sessions ?? [];
  const vms = vmsQuery.data ?? [];
  const { session, vm } = findActiveSession(sessions, vms);
  const activeTarget = dashboardQuery.data?.active_target;

  const view: LabView | null = session
    ? {
        id: session.id,
        challengeId: session.challenge_id,
        challengeName: session.challenge_name,
        status: session.status,
        provider: session.provider,
        targetImage: session.target_image,
        vmName: session.vm_name,
        vmId: session.vm_id,
        targetIp: session.target_ip,
        forwardedPorts: session.forwarded_ports ?? {},
        hostAddress: session.host_address,
      }
    : activeTarget
      ? {
          id: activeTarget.session_id,
          challengeId: activeTarget.challenge_id,
          challengeName: activeTarget.challenge_name,
          status: activeTarget.status,
          provider: activeTarget.provider,
          targetImage: "",
          vmName: activeTarget.vm_name,
          vmId: activeTarget.vm_id,
          targetIp: activeTarget.target_ip,
          forwardedPorts: activeTarget.forwarded_ports ?? {},
          hostAddress: null,
        }
      : null;

  const effectiveVm =
    vm ??
    (view
      ? vms.find(
          (item) =>
            (view.vmId && item.id === view.vmId) || item.session_id === view.id,
        ) ?? null
      : null);
  const effectiveState = effectiveVm?.state ?? view?.status ?? "";
  const isRunning = effectiveState === "running";
  const busy = operation.isPending;

  const host = dashboardQuery.data?.host;
  const hypervisors = dashboardQuery.data?.hypervisors ?? [];
  const providerName =
    hypervisors.find((item) => item.id === view?.provider)?.name ??
    hypervisors.find((item) => item.available)?.name ??
    view?.provider ??
    null;
  const image = imagesQuery.data?.find((item) => item.id === view?.targetImage);
  const imageName =
    image?.name ??
    (view?.targetImage
      ? view.targetImage.replace(/^redrabbit-/, "").replace(/^rr-/, "")
      : "Target environment");

  const queryError =
    sessionsQuery.error ?? (view ? vmsQuery.error : null) ?? dashboardQuery.error;

  if (
    !dashboardQuery.data &&
    (dashboardQuery.isLoading || sessionsQuery.isLoading)
  ) {
    return (
      <section className="panel p-5">
        <div className="mb-4 flex items-center justify-between gap-2">
          <Skeleton className="h-5 w-48" />
          <Skeleton className="h-5 w-20" />
        </div>
        <div className="flex items-start gap-4">
          <Skeleton className="h-16 w-16 rounded-2xl" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-5 w-44" />
            <Skeleton className="h-3.5 w-64" />
            <div className="grid grid-cols-2 gap-2 pt-2 sm:grid-cols-4">
              <Skeleton className="h-14" />
              <Skeleton className="h-14" />
              <Skeleton className="h-14" />
              <Skeleton className="h-14" />
            </div>
          </div>
        </div>
      </section>
    );
  }

  return (
    <>
      <section className="panel space-y-4 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Server size={16} className="text-red" />
            <h2 className="section-title">Active Lab Environment</h2>
          </div>
          {view ? (
            <div className="flex flex-wrap items-center gap-2">
              <Pill tone={statusToneForState(effectiveState)}>{effectiveState || "unknown"}</Pill>
              <span className="mono text-[11px] text-muted">
                session {view.id.slice(0, 8)}
              </span>
            </div>
          ) : (
            <Pill tone="neutral">IDLE</Pill>
          )}
        </div>

        {queryError ? (
          <ErrorBox
            message={
              queryError instanceof Error ? queryError.message : "Failed to load lab environment"
            }
          />
        ) : null}
        {actionError ? <ErrorBox message={actionError} /> : null}

        {view ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-start gap-4">
              <ServiceLogoBadge
                challengeId={view.challengeId}
                size={64}
                className="mt-0.5"
              />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-lg font-semibold text-ink">{imageName}</h3>
                  {effectiveVm?.name ? (
                    <span className="mono text-[11px] text-muted">{effectiveVm.name}</span>
                  ) : null}
                </div>
                <p className="mt-0.5 text-xs text-muted">
                  {view.challengeName}
                  {view.vmName ? ` · VM ${view.vmName}` : ""}
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  <Pill tone="neutral">Provider: {view.provider || "—"}</Pill>
                  <Pill tone={effectiveVm?.ip_address || view.targetIp ? "blue" : "neutral"}>
                    Target IP:{" "}
                    <span className="mono">{effectiveVm?.ip_address ?? view.targetIp ?? "pending"}</span>
                  </Pill>
                  <Pill tone="neutral">
                    VM: {effectiveVm?.state ?? view.status ?? "unknown"}
                  </Pill>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-4">
              <Metric
                label="Assigned IP"
                value={effectiveVm?.ip_address ?? view.targetIp ?? "pending"}
                mono
              />
              <Metric
                label="Virtualization"
                value={providerName ?? view.provider ?? "—"}
              />
              <Metric
                label="VM resources"
                value={
                  effectiveVm && (effectiveVm.memory_mb || effectiveVm.vcpus)
                    ? `${effectiveVm.memory_mb ?? "—"} MB · ${effectiveVm.vcpus ?? "—"} vCPU`
                    : "Not reported"
                }
                mono
              />
              <Metric
                label="Forwarded ports"
                value={
                  Object.keys(view.forwardedPorts).length
                    ? Object.entries(view.forwardedPorts)
                        .map(([target, hostPort]) => `${target}→${hostPort}`)
                        .join(", ")
                    : "none"
                }
                mono
              />
            </div>

            {host ? (
              <div className="grid grid-cols-1 gap-3 rounded-lg border border-line bg-panel2 p-3 sm:grid-cols-3">
                <ResourceStat
                  label="Host CPU"
                  value={`${host.cpu_percent}%`}
                  percent={host.cpu_percent}
                  color="bg-ok"
                />
                <ResourceStat
                  label="Host memory"
                  value={`${host.memory_used_mb} / ${host.memory_total_mb} MB`}
                  percent={host.memory_percent}
                  color="bg-blue"
                />
                <ResourceStat
                  label="Host disk"
                  value={`${host.disk_free_gb} GB free`}
                  percent={host.disk_percent}
                  color="bg-amber"
                />
              </div>
            ) : null}

            <div className="flex flex-wrap items-center gap-2">
              <Link
                to={`/lab/${view.id}`}
                state={{ scrollToLab: true }}
                className="btn btn-primary no-underline"
              >
                Open Lab
                <ArrowUpRight size={13} />
              </Link>
              <button
                className="btn"
                disabled={busy || isRunning || effectiveState === "starting"}
                onClick={() => operation.mutate({ sessionId: view.id, action: "start" })}
              >
                <Play size={13} />
                {operation.isPending && operation.variables?.action === "start"
                  ? "Starting…"
                  : "Start VM"}
              </button>
              <button
                className="btn"
                disabled={busy || !isRunning}
                onClick={() => setConfirmAction("stop")}
              >
                <Square size={13} />
                {operation.isPending && operation.variables?.action === "stop"
                  ? "Stopping…"
                  : "Stop VM"}
              </button>
              <button
                className="btn"
                disabled={busy}
                onClick={() => setConfirmAction("restart")}
              >
                <RotateCcw size={13} />
                {operation.isPending && operation.variables?.action === "reset"
                  ? "Restarting…"
                  : "Restart VM"}
              </button>
              <Link to="/vms" className="btn no-underline">
                View Lab Details
              </Link>
            </div>
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-line bg-panel2/60 p-6 text-center">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl border border-line bg-panel text-red">
              <Server size={22} />
            </div>
            <div className="text-sm font-semibold text-ink">No lab environment configured</div>
            <p className="mx-auto mt-1 max-w-md text-xs leading-relaxed text-muted">
              Pick a challenge to configure an isolated target environment. RedRabbit manages only
              vulnerable targets; you connect from your own external attack machine.
            </p>
            <Link to="/challenges" className="btn btn-primary mt-4 no-underline">
              Configure Lab
            </Link>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-line pt-3 text-[11px] text-muted">
          {host ? (
            <span>
              Host: <span className="text-ink-soft">{host.os_name}</span>
            </span>
          ) : null}
          {providerName ? (
            <span>
              Hypervisor: <span className="text-ink-soft">{providerName}</span>
            </span>
          ) : null}
          {host ? (
            <span>
              KVM:{" "}
              <span className={host.kvm_accessible ? "text-ok" : "text-amber"}>
                {host.kvm_accessible ? "accessible" : "unavailable"}
              </span>
            </span>
          ) : null}
        </div>
      </section>

      {confirmAction ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4"
          role="dialog"
          aria-modal="true"
          aria-label={confirmAction === "stop" ? "Confirm stop VM" : "Confirm restart VM"}
        >
          <div className="panel w-full max-w-md space-y-4 p-5">
            <h2 className="section-title">
              {confirmAction === "stop" ? "Stop target VM?" : "Restart target VM?"}
            </h2>
            <p className="text-sm leading-relaxed text-muted">
              {confirmAction === "stop"
                ? "The target VM will be stopped. You can start it again from this dashboard."
                : "The target VM will be restarted from its clean snapshot. Any changes made inside the target will be lost."}
            </p>
            <div className="flex justify-end gap-2">
              <button className="btn" onClick={() => setConfirmAction(null)}>
                Cancel
              </button>
              <button
                className={`btn ${confirmAction === "stop" ? "btn-danger" : "btn-primary"}`}
                onClick={() => {
                  const action = confirmAction;
                  setConfirmAction(null);
                  if (view) {
                    operation.mutate({
                      sessionId: view.id,
                      action: action === "stop" ? "stop" : "reset",
                    });
                  }
                }}
              >
                {confirmAction === "stop" ? "Stop VM" : "Restart VM"}
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {toast ? (
        <div
          role="status"
          className={`fixed bottom-6 right-6 z-[60] max-w-sm rounded-lg border px-4 py-2.5 text-xs shadow-[0_18px_50px_rgba(0,0,0,0.5)] ${
            toast.tone === "ok"
              ? "border-ok/50 bg-okdim text-ok"
              : "border-red/50 bg-reddim text-red"
          }`}
        >
          {toast.message}
        </div>
      ) : null}
    </>
  );
}

function Metric({
  label,
  value,
  mono = false,
}: {
  label: string;
  value: string;
  mono?: boolean;
}) {
  return (
    <div className="rounded-lg border border-line bg-panel2 px-3 py-2">
      <div className="text-[10px] font-semibold uppercase tracking-wide text-muted">{label}</div>
      <div className={`mt-1 break-all text-[12.5px] text-ink ${mono ? "mono" : ""}`}>{value}</div>
    </div>
  );
}

function ResourceStat({
  label,
  value,
  percent,
  color,
}: {
  label: string;
  value: string;
  percent: number;
  color: string;
}) {
  return (
    <div>
      <div className="mb-1 flex justify-between gap-2 text-[11px]">
        <span className="text-muted">{label}</span>
        <span className="mono text-ink-soft">{value}</span>
      </div>
      <div className="sbar">
        <i className={color} style={{ width: `${Math.min(100, Math.max(0, percent))}%` }} />
      </div>
    </div>
  );
}
