import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { apiGet, apiPost } from "../api/client";
import type { Hypervisor, VM } from "../api/types";
import { EmptyState, ErrorBox, Pill, StatusDot, formatDate, statusTone } from "../components/ui";
import { logConsole } from "../lib/console";

export default function VMManager() {
  const client = useQueryClient();
  const hypervisorsQuery = useQuery({
    queryKey: ["hypervisors"],
    queryFn: () => apiGet<Hypervisor[]>("/hypervisors"),
    refetchInterval: 15000,
  });
  const vmsQuery = useQuery({
    queryKey: ["vms"],
    queryFn: () => apiGet<VM[]>("/vms"),
    refetchInterval: 10000,
  });

  const operation = useMutation({
    mutationFn: ({ vmId, action }: { vmId: string; action: "start" | "stop" | "reset" }) =>
      apiPost<{ id: string; state: string; message: string }>(`/vms/${vmId}/${action}`),
    onSuccess: (result, variables) => {
      logConsole(`[vm] ${variables.action} ${variables.vmId} -> ${result.state}`, "ok");
      client.invalidateQueries({ queryKey: ["vms"] });
      client.invalidateQueries({ queryKey: ["dashboard"] });
      client.invalidateQueries({ queryKey: ["session"] });
    },
    onError: (error) => {
      logConsole(`[vm] operation failed: ${error instanceof Error ? error.message : "unknown"}`, "err");
    },
  });

  const hypervisors = hypervisorsQuery.data ?? [];
  const vms = vmsQuery.data ?? [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="hero-title">VM Manager</h1>
        <p className="max-w-[70ch] text-sm text-muted">
          Detected hypervisors and RedRabbit-managed target machines. Only real provider inventory is shown.
          Existing unmanaged host VMs are never modified, and no attacker VM exists or is managed here.
        </p>
      </div>

      {hypervisorsQuery.error ? (
        <ErrorBox message={hypervisorsQuery.error instanceof Error ? hypervisorsQuery.error.message : "Failed to detect hypervisors"} />
      ) : null}

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {hypervisors.map((hypervisor) => (
          <div key={hypervisor.id} className="panel p-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="flex items-center gap-2 text-sm font-semibold">
                  <StatusDot status={hypervisor.available ? "running" : "error"} />
                  {hypervisor.name}
                </div>
                <div className="mono mt-1 text-[11px] text-muted">{hypervisor.id}</div>
              </div>
              <Pill tone={hypervisor.available ? "ok" : "red"}>
                {hypervisor.available ? "AVAILABLE" : "UNAVAILABLE"}
              </Pill>
            </div>
            <div className="mt-2 text-xs text-muted">
              {hypervisor.available
                ? `${hypervisor.version ? `Version ${hypervisor.version}` : "Connected"}`
                : hypervisor.reason || "Capability check failed"}
            </div>
            {hypervisor.available && Object.keys(hypervisor.details).length ? (
              <dl className="mt-2 space-y-0.5 border-t border-line pt-2 text-[11px] text-muted">
                {Object.entries(hypervisor.details)
                  .slice(0, 5)
                  .map(([key, value]) => (
                    <div key={key} className="flex justify-between gap-2">
                      <span>{key}</span>
                      <span className="mono text-right text-ink">
                        {typeof value === "object" ? JSON.stringify(value) : String(value)}
                      </span>
                    </div>
                  ))}
              </dl>
            ) : null}
          </div>
        ))}
      </section>

      <section className="panel space-y-4 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="section-title">Target VM inventory</h2>
          <span className="text-xs text-muted">{vms.length} managed target VM(s)</span>
        </div>
        {vmsQuery.error ? (
          <ErrorBox message={vmsQuery.error instanceof Error ? vmsQuery.error.message : "Failed to list VMs"} />
        ) : null}
        {operation.error ? (
          <ErrorBox message={operation.error instanceof Error ? operation.error.message : "VM operation failed"} />
        ) : null}
        {vms.length === 0 ? (
          <EmptyState
            title="No RedRabbit target VMs found"
            hint="Start a challenge from the Challenge Catalog to create an isolated target VM."
          />
        ) : (
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
            {vms.map((vm) => {
              const busy =
                operation.isPending && operation.variables?.vmId === vm.id;
              return (
                <article key={`${vm.provider}-${vm.id}`} className="rounded-lg border border-line bg-panel2 p-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2 text-sm font-semibold">
                        <StatusDot status={vm.state} />
                        <span className="mono">{vm.name}</span>
                      </div>
                      <div className="mono mt-1 text-[11px] text-muted">
                        id: {vm.id} · provider: {vm.provider}
                      </div>
                    </div>
                    <Pill tone={statusTone(vm.state)}>{vm.state}</Pill>
                  </div>
                  <dl className="mt-3 grid grid-cols-2 gap-2 text-xs">
                    <div className="rounded border border-line bg-panel px-2 py-1.5">
                      <dt className="text-[10px] uppercase text-muted">Target IP</dt>
                      <dd className="mono mt-0.5">{vm.ip_address ?? "not yet assigned"}</dd>
                    </div>
                    <div className="rounded border border-line bg-panel px-2 py-1.5">
                      <dt className="text-[10px] uppercase text-muted">Memory / vCPU</dt>
                      <dd className="mono mt-0.5">
                        {vm.memory_mb ?? "—"} MB / {vm.vcpus ?? "—"} vCPU
                      </dd>
                    </div>
                    <div className="rounded border border-line bg-panel px-2 py-1.5">
                      <dt className="text-[10px] uppercase text-muted">Network</dt>
                      <dd className="mono mt-0.5 break-all">{vm.network ?? "—"}</dd>
                    </div>
                    <div className="rounded border border-line bg-panel px-2 py-1.5">
                      <dt className="text-[10px] uppercase text-muted">Session</dt>
                      <dd className="mono mt-0.5">
                        {vm.session_id ? (
                          <Link to={`/lab/${vm.session_id}`} className="text-red no-underline hover:underline">
                            {vm.session_id.slice(0, 8)}
                          </Link>
                        ) : (
                          "—"
                        )}
                      </dd>
                    </div>
                  </dl>
                  {vm.disk_paths.length ? (
                    <div className="mono mt-2 break-all text-[10.5px] text-muted">
                      disk: {vm.disk_paths.join(", ")}
                    </div>
                  ) : null}
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button
                      className="btn btn-sm"
                      disabled={busy || vm.state === "running"}
                      onClick={() => operation.mutate({ vmId: vm.id, action: "start" })}
                    >
                      Start
                    </button>
                    <button
                      className="btn btn-sm"
                      disabled={busy || vm.state !== "running"}
                      onClick={() => operation.mutate({ vmId: vm.id, action: "stop" })}
                    >
                      Stop
                    </button>
                    <button
                      className="btn btn-sm"
                      disabled={busy}
                      onClick={() => operation.mutate({ vmId: vm.id, action: "reset" })}
                    >
                      Reset
                    </button>
                    {vm.session_id ? (
                      <Link to={`/lab/${vm.session_id}`} className="btn btn-sm no-underline">
                        Open Lab
                      </Link>
                    ) : null}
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
