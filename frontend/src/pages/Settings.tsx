import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiGet, apiPut, clearAuth } from "../api/client";
import type { DashboardData, NetworkConfiguration, TutorSettings, User } from "../api/types";
import { ErrorBox, Pill } from "../components/ui";
import { logConsole } from "../lib/console";

export default function Settings() {
  const client = useQueryClient();
  const meQuery = useQuery({ queryKey: ["me"], queryFn: () => apiGet<User>("/auth/me") });
  const tutorQuery = useQuery({
    queryKey: ["tutor-settings"],
    queryFn: () => apiGet<TutorSettings>("/settings/tutor"),
  });
  const dashboardQuery = useQuery({ queryKey: ["dashboard"], queryFn: () => apiGet<DashboardData>("/dashboard") });
  const configQuery = useQuery({
    queryKey: ["network-configuration"],
    queryFn: () => apiGet<NetworkConfiguration>("/network/configuration"),
  });

  const [provider, setProvider] = useState("");
  const [model, setModel] = useState("");
  const [endpoint, setEndpoint] = useState("");
  const [apiKey, setApiKey] = useState("");
  const [temperature, setTemperature] = useState(0.2);
  const [maxTokens, setMaxTokens] = useState(800);

  useEffect(() => {
    const data = tutorQuery.data;
    if (!data) return;
    setProvider(data.provider);
    setModel(data.model);
    setEndpoint(data.api_endpoint);
    setTemperature(data.temperature);
    setMaxTokens(data.max_tokens);
  }, [tutorQuery.data]);

  const saveMutation = useMutation({
    mutationFn: () =>
      apiPut<TutorSettings>("/settings/tutor", {
        provider,
        model,
        api_endpoint: endpoint,
        api_key: apiKey,
        temperature,
        max_tokens: maxTokens,
      }),
    onSuccess: (data) => {
      client.setQueryData(["tutor-settings"], data);
      setApiKey("");
      logConsole("Saved tutor settings (API key stored server-side)", "ok");
    },
  });

  const me = meQuery.data;
  const host = dashboardQuery.data?.host;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="hero-title">Settings</h1>
        <p className="text-sm text-muted">Local operator profile, connectivity summary, and learning-assistant configuration.</p>
      </div>

      {meQuery.error ? <ErrorBox message={meQuery.error instanceof Error ? meQuery.error.message : "Failed to load profile"} /> : null}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <section className="panel space-y-3 p-5">
          <h2 className="section-title">Operator profile</h2>
          {me ? (
            <dl className="grid grid-cols-1 gap-2 text-sm sm:grid-cols-2">
              <div className="rounded-md border border-line bg-panel2 p-3">
                <dt className="text-[11px] uppercase text-muted">Username</dt>
                <dd className="mono mt-0.5">{me.username}</dd>
              </div>
              <div className="rounded-md border border-line bg-panel2 p-3">
                <dt className="text-[11px] uppercase text-muted">Display name</dt>
                <dd className="mt-0.5">{me.display_name || "—"}</dd>
              </div>
              <div className="rounded-md border border-line bg-panel2 p-3">
                <dt className="text-[11px] uppercase text-muted">Role</dt>
                <dd className="mt-0.5">
                  <Pill tone={me.role === "admin" ? "red" : "neutral"}>{me.role}</Pill>
                </dd>
              </div>
              <div className="rounded-md border border-line bg-panel2 p-3">
                <dt className="text-[11px] uppercase text-muted">Account created</dt>
                <dd className="mt-0.5">{new Date(me.created_at).toLocaleString()}</dd>
              </div>
            </dl>
          ) : (
            <div className="text-xs text-muted">Loading profile…</div>
          )}
          <button
            className="btn btn-danger btn-sm"
            onClick={() => {
              clearAuth();
              window.location.reload();
            }}
          >
            Sign out / clear token
          </button>
        </section>

        <section className="panel space-y-3 p-5">
          <h2 className="section-title">Host and connectivity</h2>
          {host ? (
            <dl className="space-y-1.5 text-xs">
              <Row label="Host OS" value={host.os_name} />
              <Row label="Kernel" value={`${host.kernel} (${host.architecture})`} />
              <Row label="KVM" value={host.kvm_accessible ? "accessible" : "unavailable"} />
              <Row label="Host IP" value={host.host_ip} mono />
              <Row label="Connectivity mode" value={configQuery.data?.mode ?? "—"} />
              <Row
                label="Port forward range"
                value={
                  configQuery.data
                    ? `${configQuery.data.port_forward_range.start}–${configQuery.data.port_forward_range.end}`
                    : "—"
                }
              />
            </dl>
          ) : (
            <div className="text-xs text-muted">Loading host information…</div>
          )}
          {host?.host_os_recommendation ? (
            <div className="callout text-xs">{host.host_os_recommendation}</div>
          ) : null}
          <div className="rounded-md border border-line bg-panel2 p-3 text-xs text-muted">
            Learner commands are never executed by RedRabbit. There is no embedded terminal: use your own
            external Kali/Linux machine and connect through the displayed forwarded ports or an approved route.
          </div>
        </section>
      </div>

      <section className="panel space-y-4 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="section-title">Learning assistant (AI tutor)</h2>
            <p className="text-xs text-muted">
              Optional OpenAI-compatible endpoint. Structured progressive hints always work without an API key.
            </p>
          </div>
          <Pill tone={tutorQuery.data?.has_api_key ? "ok" : "neutral"}>
            {tutorQuery.data?.has_api_key ? "API KEY CONFIGURED" : "NO API KEY"}
          </Pill>
        </div>
        {tutorQuery.error ? <ErrorBox message={tutorQuery.error instanceof Error ? tutorQuery.error.message : "Failed to load tutor settings"} /> : null}
        {saveMutation.error ? <ErrorBox message={saveMutation.error instanceof Error ? saveMutation.error.message : "Failed to save settings"} /> : null}
        <form
          className="grid grid-cols-1 gap-3 sm:grid-cols-2"
          onSubmit={(event) => {
            event.preventDefault();
            saveMutation.mutate();
          }}
        >
          <label className="text-xs text-muted">
            Provider name
            <input className="input mt-1" value={provider} onChange={(e) => setProvider(e.target.value)} placeholder="openai-compatible" />
          </label>
          <label className="text-xs text-muted">
            Model
            <input className="input mt-1" value={model} onChange={(e) => setModel(e.target.value)} placeholder="model-name" />
          </label>
          <label className="text-xs text-muted sm:col-span-2">
            API endpoint
            <input className="input mt-1" value={endpoint} onChange={(e) => setEndpoint(e.target.value)} placeholder="https://api.example.com/v1" />
          </label>
          <label className="text-xs text-muted sm:col-span-2">
            API key {tutorQuery.data?.has_api_key ? "(leave blank to keep existing key)" : ""}
            <input
              className="input mt-1"
              type="password"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder={tutorQuery.data?.has_api_key ? "•••••••• (stored encrypted server-side)" : "Not configured"}
              autoComplete="off"
            />
          </label>
          <label className="text-xs text-muted">
            Temperature
            <input
              className="input mt-1"
              type="number"
              min={0}
              max={2}
              step={0.1}
              value={temperature}
              onChange={(e) => setTemperature(Number(e.target.value))}
            />
          </label>
          <label className="text-xs text-muted">
            Max response tokens
            <input
              className="input mt-1"
              type="number"
              min={64}
              max={4096}
              value={maxTokens}
              onChange={(e) => setMaxTokens(Number(e.target.value))}
            />
          </label>
          <div className="sm:col-span-2">
            <button className="btn btn-primary" type="submit" disabled={saveMutation.isPending}>
              {saveMutation.isPending ? "Saving…" : "Save tutor settings"}
            </button>
            {saveMutation.isSuccess ? (
              <span className="ml-3 text-xs text-ok">Saved. API keys are never returned to the browser.</span>
            ) : null}
          </div>
        </form>
      </section>
    </div>
  );
}

function Row({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="flex justify-between gap-3 border-b border-line pb-1 last:border-0">
      <span className="text-muted">{label}</span>
      <span className={mono ? "mono break-all text-right" : "text-right"}>{value}</span>
    </div>
  );
}
