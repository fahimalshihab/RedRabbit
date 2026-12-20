import { useQuery } from "@tanstack/react-query";
import { apiGet } from "../api/client";
import type { DashboardData, Hypervisor, NetworkConfiguration, NetworkStatus } from "../api/types";
import { ErrorBox, Pill, StatusDot } from "../components/ui";

export default function Architecture() {
  const dashboardQuery = useQuery({ queryKey: ["dashboard"], queryFn: () => apiGet<DashboardData>("/dashboard") });
  const hypervisorsQuery = useQuery({
    queryKey: ["hypervisors"],
    queryFn: () => apiGet<Hypervisor[]>("/hypervisors"),
  });
  const statusQuery = useQuery({ queryKey: ["network-status"], queryFn: () => apiGet<NetworkStatus>("/network/status") });
  const configQuery = useQuery({
    queryKey: ["network-configuration"],
    queryFn: () => apiGet<NetworkConfiguration>("/network/configuration"),
  });

  const hypervisors = hypervisorsQuery.data ?? [];
  const status = statusQuery.data;
  const config = configQuery.data;
  const activeTarget = dashboardQuery.data?.active_target;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="hero-title">System Architecture</h1>
        <p className="max-w-[72ch] text-sm text-muted">
          RedRabbit manages vulnerable target environments only. The learner owns and operates their own
          external attack machine. No attacker VM is created, registered, launched, or managed.
        </p>
      </div>

      {dashboardQuery.error || statusQuery.error || configQuery.error ? (
        <ErrorBox message="One or more architecture data sources failed to load." />
      ) : null}

      <section className="panel overflow-x-auto p-5">
        <h2 className="section-title mb-4">Data and connectivity flow</h2>
        <div className="min-w-[720px] space-y-3">
          <div className="rounded-lg border border-line bg-panel2 p-3 text-center">
            <div className="text-sm font-semibold">Learner's external Kali/Linux machine</div>
            <div className="mt-1 text-xs text-muted">
              External terminal · Nmap / SSH / Hydra / Curl · not managed by RedRabbit
            </div>
          </div>
          <div className="text-center text-xs text-muted">
            ↓ configured lab connectivity ({config?.mode ?? status?.connectivity_mode ?? "unknown"}) ↓
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-lg border border-line bg-panel2 p-3">
              <div className="text-sm font-semibold">Mode A — Direct routed access</div>
              <div className="mt-1 text-xs text-muted">
                Requires an explicitly configured interface, VPN, or route to the isolated target subnet.
                A private target IP is never assumed reachable.
              </div>
            </div>
            <div className="rounded-lg border border-line bg-panel2 p-3">
              <div className="text-sm font-semibold">Mode B — Controlled port forwarding</div>
              <div className="mt-1 text-xs text-muted">
                Allowlisted target service ports only, bound by a host-side TCP forwarder on explicit ports
                ({config ? `${config.port_forward_range.start}–${config.port_forward_range.end}` : "unknown range"}).
              </div>
            </div>
          </div>
          <div className="text-center text-xs text-muted">↓ ↓ ↓</div>
          <div className="rounded-lg border border-red/60 bg-reddim/50 p-4">
            <div className="text-center text-sm font-bold">REDRABBIT PLATFORM (local-first)</div>
            <div className="mt-3 grid gap-2 text-xs sm:grid-cols-3">
              {[
                "FastAPI backend · SQLite · SQLAlchemy",
                "Lab / Target / Network managers",
                "Image manager · qemu-img validation",
                "Validation engine · trusted checks",
                "Hybrid learning assistant · hints + tutor",
                "Progress service · XP and history",
              ].map((item) => (
                <div key={item} className="rounded border border-line bg-panel px-2 py-1.5 text-center">
                  {item}
                </div>
              ))}
            </div>
          </div>
          <div className="text-center text-xs text-muted">↓ provider abstraction (real capability checks) ↓</div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
            {hypervisors.map((hypervisor) => (
              <div
                key={hypervisor.id}
                className={`rounded-lg border p-3 text-xs ${
                  hypervisor.available ? "border-line bg-panel2" : "border-line/60 bg-panel/60 opacity-70"
                }`}
              >
                <div className="flex items-center gap-2 font-semibold">
                  <StatusDot status={hypervisor.available ? "running" : "error"} />
                  {hypervisor.name}
                </div>
                <div className="mt-1 text-muted">
                  {hypervisor.available ? `Connected${hypervisor.version ? ` · ${hypervisor.version}` : ""}` : hypervisor.reason}
                </div>
              </div>
            ))}
          </div>
          <div className="text-center text-xs text-muted">↓ isolated target network ↓</div>
          <div className="rounded-lg border border-line bg-panel2 p-4 text-center">
            <div className="text-sm font-semibold">
              METASPLOITABLE2 TARGET VM{" "}
              <Pill tone={activeTarget?.status === "running" ? "ok" : "neutral"} className="ml-1">
                {activeTarget?.status === "running" ? "RUNNING" : "IDLE"}
              </Pill>
            </div>
            <div className="mono mt-1 text-xs text-muted">
              {activeTarget
                ? `${activeTarget.vm_name} · ${activeTarget.target_ip ?? "pending IP"} · isolated libvirt network`
                : "No target currently running · subnet isolated from physical LAN · no outbound internet forwarding"}
            </div>
          </div>
        </div>
      </section>

      <section className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <div className="panel space-y-3 p-5">
          <h2 className="section-title">Network isolation status</h2>
          {status ? (
            <>
              <div className="grid grid-cols-1 gap-2 text-xs sm:grid-cols-2">
                <KeyValue label="Connectivity mode" value={status.connectivity_mode} />
                <KeyValue label="Host address" value={status.host_address} mono />
                <KeyValue
                  label="Isolated RedRabbit network present"
                  value={status.isolated_network_present ? "yes" : "no"}
                />
                <KeyValue label="Firewall rules enforced" value={status.firewall_enforced ? "yes" : "not enforced by unprivileged API"} />
              </div>
              <div className="rounded-md border border-line bg-panel2 p-3 text-xs">
                <div className="mb-1 font-semibold text-muted">Detected subnets</div>
                <div className="max-h-40 space-y-1 overflow-auto">
                  {status.subnets.map((subnet) => (
                    <div key={`${subnet.cidr}-${subnet.source}`} className="flex justify-between gap-2">
                      <span className="mono">{subnet.cidr}</span>
                      <span className="text-muted">{subnet.source}</span>
                    </div>
                  ))}
                </div>
              </div>
              {status.conflicts.length ? (
                <div className="rounded-md border border-red/50 bg-reddim p-2 text-xs text-red">
                  {status.conflicts.length} subnet conflict(s) detected.
                </div>
              ) : (
                <div className="text-xs text-ok">No subnet conflicts detected.</div>
              )}
              <ul className="list-inside list-disc space-y-1 text-xs text-muted">
                {status.notes.map((note) => (
                  <li key={note}>{note}</li>
                ))}
              </ul>
            </>
          ) : (
            <div className="text-xs text-muted">Loading network status…</div>
          )}
        </div>

        <div className="panel space-y-3 p-5">
          <h2 className="section-title">Mandatory separation</h2>
          <div className="grid grid-cols-1 gap-2 text-xs">
            <div className="rounded-md border border-ok/40 bg-okdim/50 p-3">
              <div className="mb-1 font-semibold text-ok">RedRabbit manages</div>
              <ul className="list-inside list-disc space-y-0.5 text-muted">
                <li>Vulnerable target VMs and target lifecycle</li>
                <li>Target images, snapshots, and cleanup</li>
                <li>Isolated lab networking and allowlisted forwarding</li>
                <li>Challenges, validation, hints, evidence, progress</li>
              </ul>
            </div>
            <div className="rounded-md border border-red/40 bg-reddim/50 p-3">
              <div className="mb-1 font-semibold text-red">RedRabbit does NOT manage</div>
              <ul className="list-inside list-disc space-y-0.5 text-muted">
                <li>Attacker VMs, Kali installations, or learner machines</li>
                <li>Learner commands or terminal activity</li>
                <li>Host shells / arbitrary command execution</li>
              </ul>
            </div>
          </div>
          {config ? (
            <>
              <div className="text-xs font-semibold text-muted">External learner machine requirements</div>
              <ul className="list-inside list-disc space-y-1 text-xs text-muted">
                {config.external_machine_requirements.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </>
          ) : null}
        </div>
      </section>
    </div>
  );
}

function KeyValue({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="rounded-md border border-line bg-panel2 px-3 py-2">
      <div className="text-[10.5px] uppercase tracking-wide text-muted">{label}</div>
      <div className={`mt-0.5 break-all ${mono ? "mono" : ""}`}>{value}</div>
    </div>
  );
}
