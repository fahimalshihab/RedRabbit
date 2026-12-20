import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowLeft,
  ArrowRight,
  Cpu,
  Database,
  ExternalLink,
  FileText,
  Hash,
  Wrench,
} from "lucide-react";
import { ErrorBox, Pill, Skeleton } from "../components/ui";
import {
  formatReverseEngineeringDate,
  loadReverseEngineeringCatalog,
  type ReverseEngineeringResource,
} from "../data/reverseEngineering";
import { RE_TOOL_GROUPS, RE_TOOLS, reToolsForGroup } from "../data/reverseEngineeringTools";

function ResourceGrid({
  resources,
  showKind,
}: {
  resources: ReverseEngineeringResource[];
  showKind?: boolean;
}) {
  return (
    <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
      {resources.map((resource) => (
        <a
          key={resource.id}
          href={resource.url}
          target="_blank"
          rel="noreferrer"
          className="panel card-hover group flex flex-col p-4 text-ink no-underline"
        >
          <div className="mb-2 flex items-start justify-between gap-2">
            <h3 className="text-[13.5px] font-semibold leading-snug text-ink transition group-hover:text-red">
              {resource.name}
            </h3>
            <ExternalLink
              size={13}
              className="mt-0.5 flex-none text-muted transition group-hover:text-red"
            />
          </div>
          {showKind && resource.kind ? (
            <div className="mb-2">
              <Pill tone="neutral">{resource.kind}</Pill>
            </div>
          ) : null}
          <p className="text-[11.5px] leading-relaxed text-muted">{resource.description}</p>
          <div className="mt-auto pt-3 text-[10.5px] text-red">
            <span className="inline-flex items-center gap-1">
              Open resource
              <ArrowRight size={10} />
            </span>
          </div>
        </a>
      ))}
    </div>
  );
}

export default function CTFReverseEngineeringModule() {
  const catalogQuery = useQuery({
    queryKey: ["reverse-engineering-catalog"],
    queryFn: loadReverseEngineeringCatalog,
    staleTime: 10 * 60 * 1000,
  });
  const catalog = catalogQuery.data;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="mb-1 flex flex-wrap items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">
            <span>Workspace</span>
            <span className="opacity-50">/</span>
            <Link to="/ctf" className="text-muted no-underline hover:text-ink">
              CTF
            </Link>
            <span className="opacity-50">/</span>
            <span>Reverse Engineering</span>
          </div>
          <h1 className="flex items-center gap-2 text-[28px] font-semibold leading-tight text-ink">
            <Cpu size={22} className="text-red" />
            Reverse Engineering
          </h1>
          <p className="mt-1 max-w-[80ch] text-sm text-muted">
            Reverse engineering CTF archives and write-ups, a curated tool directory, challenge
            databases, and additional reversing resources. Read community write-ups and download
            small public attachments in RedRabbit; practice on the linked challenge databases and
            tools.
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            <Pill tone="red">CTF category</Pill>
            <Pill tone="ok">Practice ready</Pill>
            {catalog ? (
              <>
                <Pill tone="neutral">{catalog.totals.repos} repositories</Pill>
                <Pill tone="neutral">{catalog.totals.entries} write-up entries</Pill>
                <Pill tone="ok">{catalog.totals.files} local files</Pill>
              </>
            ) : null}
            <Pill tone="neutral">{RE_TOOL_GROUPS.length} tool categories</Pill>
            <Pill tone="neutral">{Object.keys(RE_TOOLS).length} tools</Pill>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/ctf" className="btn btn-sm no-underline">
            <ArrowLeft size={12} />
            CTF
          </Link>
        </div>
      </div>

      {catalogQuery.error ? (
        <ErrorBox
          message={
            catalogQuery.error instanceof Error
              ? catalogQuery.error.message
              : "Failed to load Reverse Engineering catalog"
          }
        />
      ) : null}

      {catalogQuery.isLoading && !catalog ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }, (_, index) => (
            <Skeleton key={index} className="h-[150px]" />
          ))}
        </div>
      ) : !catalog ? null : (
        <>
          <section className="space-y-3">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <div>
                <h2 className="section-title">1 · CTF Archives &amp; Write-ups</h2>
                <p className="mt-0.5 text-xs text-muted">
                  Community write-up and archive repositories synced into RedRabbit.
                </p>
              </div>
              <Pill tone="neutral">{catalog.repos.length} repositories</Pill>
            </div>

            <div className="panel flex flex-col gap-4 p-5">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="flex items-start gap-4">
                  <span className="flex h-16 w-16 flex-none items-center justify-center rounded-2xl border border-line bg-bg text-red shadow-[0_8px_20px_rgba(0,0,0,0.25)]">
                    <FileText size={26} />
                  </span>
                  <div className="min-w-0">
                    <div className="mb-1.5 flex flex-wrap items-center gap-2">
                      <h3 className="section-title">Reverse Engineering Write-ups</h3>
                      <Pill tone="red">Directory</Pill>
                      <Pill tone="neutral">{catalog.totals.entries} entries</Pill>
                      <Pill tone="neutral">{catalog.totals.repos} repos</Pill>
                      <Pill tone="ok">{catalog.totals.files} local files</Pill>
                    </div>
                    <p className="max-w-[85ch] text-[12px] leading-relaxed text-muted">
                      Browse reverse-engineering write-ups from all synced repositories with
                      search, year/CTF grouping, rendered markdown, and small public attachments.
                    </p>
                  </div>
                </div>
                <Link
                  to="/ctf/categories/reverse-engineering/writeups"
                  className="btn btn-sm no-underline"
                >
                  Open write-ups directory
                  <ArrowRight size={12} />
                </Link>
              </div>

              <div className="grid grid-cols-1 gap-2 md:grid-cols-2 xl:grid-cols-3">
                {catalog.repos.map((repo) => (
                  <a
                    key={repo.id}
                    href={repo.url}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center justify-between gap-2 rounded-lg border border-line bg-bg px-3 py-2 text-[11.5px] text-ink-soft no-underline transition hover:border-red/40 hover:text-ink"
                  >
                    <span className="min-w-0">
                      <span className="block truncate font-medium">{repo.name}</span>
                      <span className="block text-[10px] text-muted">
                        {repo.owner} · {repo.entryCount} entries
                        {repo.license ? ` · ${repo.license}` : ""}
                      </span>
                    </span>
                    <ExternalLink size={12} className="flex-none text-muted" />
                  </a>
                ))}
              </div>
            </div>
          </section>

          <section className="space-y-3">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <div className="flex items-center gap-2">
                <Wrench size={16} className="text-red" />
                <div>
                  <h2 className="section-title">2 · Reverse Engineering Tools</h2>
                  <p className="mt-0.5 text-xs text-muted">
                    Curated disassemblers, debuggers, binary analysis, emulation, instrumentation,
                    and platform-specific reversing tools.
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Pill tone="neutral">{RE_TOOL_GROUPS.length} categories</Pill>
                <Pill tone="neutral">{Object.keys(RE_TOOLS).length} unique tools</Pill>
                <Link
                  to="/ctf/categories/reverse-engineering/tools"
                  className="btn btn-sm no-underline"
                >
                  Open all tools
                  <ArrowRight size={12} />
                </Link>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
              {RE_TOOL_GROUPS.map((group, index) => {
                const tools = reToolsForGroup(group);
                const preview = tools.slice(0, 4);
                const remaining = tools.length - preview.length;
                return (
                  <Link
                    key={group.id}
                    to={`/ctf/categories/reverse-engineering/tools#re-tool-group-${group.id}`}
                    className="panel card-hover group flex flex-col p-4 text-ink no-underline"
                  >
                    <div className="mb-2 flex items-start justify-between gap-2">
                      <span className="mono flex h-7 w-7 flex-none items-center justify-center rounded-md border border-line bg-bg text-[10px] text-red">
                        {String(index + 1).padStart(2, "0")}
                      </span>
                      <Pill tone="neutral">{tools.length} tools</Pill>
                    </div>
                    <h3 className="mb-1.5 text-[14px] font-semibold leading-snug text-ink transition group-hover:text-red">
                      {group.name}
                    </h3>
                    <p className="mb-3 text-[11.5px] leading-relaxed text-muted">
                      {group.description}
                    </p>
                    <div className="mt-auto flex flex-wrap items-center gap-1.5">
                      {preview.map((tool) => (
                        <span
                          key={tool.id}
                          className="rounded-full border border-line bg-bg px-2 py-0.5 text-[10px] text-muted"
                        >
                          {tool.name}
                        </span>
                      ))}
                      {remaining > 0 ? (
                        <span className="text-[10px] text-muted">+{remaining} more</span>
                      ) : null}
                    </div>
                    <div className="mt-3 flex items-center justify-between text-[10.5px] text-red">
                      <span>Open category</span>
                      <ArrowRight
                        size={12}
                        className="transition group-hover:translate-x-0.5"
                      />
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>

          <section className="space-y-3">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <div className="flex items-center gap-2">
                <Database size={16} className="text-red" />
                <div>
                  <h2 className="section-title">3 · Reverse Engineering Challenge Databases</h2>
                  <p className="mt-0.5 text-xs text-muted">
                    External challenge databases, courses, and tooling documentation.
                  </p>
                </div>
              </div>
              <Pill tone="neutral">{catalog.resources.databases.length} resources</Pill>
            </div>
            <ResourceGrid resources={catalog.resources.databases} showKind />
          </section>

          <section className="space-y-3">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <div className="flex items-center gap-2">
                <Hash size={16} className="text-red" />
                <div>
                  <h2 className="section-title">4 · Additional Reversing Resources</h2>
                  <p className="mt-0.5 text-xs text-muted">
                    GitHub topic pages to discover more challenges, tooling, and write-ups.
                  </p>
                </div>
              </div>
              <Pill tone="neutral">{catalog.resources.topics.length} topics</Pill>
            </div>
            <ResourceGrid resources={catalog.resources.topics} />
          </section>

          <div className="rounded-lg border border-line bg-panel2 px-4 py-3 text-[10.5px] leading-relaxed text-muted">
            {catalog.source.note} Catalog last synced{" "}
            {formatReverseEngineeringDate(catalog.source.scrapedAt)} via{" "}
            <code className="mono text-ink-soft">./scripts/sync_reverse_engineering.py</code>. Use
            only on authorized challenges and your own binaries.
          </div>
        </>
      )}
    </div>
  );
}
