import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, ExternalLink, FileText, Search } from "lucide-react";
import CryptoWriteupCard from "../components/ctf/CryptoWriteupCard";
import { EmptyState, ErrorBox, Pill, Skeleton } from "../components/ui";
import {
  formatCryptoWriteupsDate,
  loadCryptoWriteupsCatalog,
  type CryptoWriteupRepo,
} from "../data/cryptoWriteups";

export default function CTFCryptoWriteups() {
  const [query, setQuery] = useState("");
  const catalogQuery = useQuery({
    queryKey: ["crypto-writeups-catalog"],
    queryFn: loadCryptoWriteupsCatalog,
    staleTime: 10 * 60 * 1000,
  });
  const catalog = catalogQuery.data;

  const visibleRepos = useMemo<CryptoWriteupRepo[]>(() => {
    if (!catalog) return [];
    const needle = query.trim().toLowerCase();
    if (!needle) return catalog.repos;
    return catalog.repos
      .map((repo) => ({
        ...repo,
        groups: repo.groups
          .map((group) => ({
            ...group,
            entries: group.entries.filter((entry) =>
              `${entry.title} ${entry.ctf} ${entry.category} ${entry.summary} ${entry.subtitle ?? ""} ${entry.id}`
                .toLowerCase()
                .includes(needle),
            ),
          }))
          .filter((group) => group.entries.length > 0),
      }))
      .filter((repo) => repo.groups.length > 0);
  }, [catalog, query]);

  const totalEntries = catalog?.totals.entries ?? 0;
  const visibleCount = visibleRepos.reduce(
    (sum, repo) => sum + repo.groups.reduce((acc, group) => acc + group.entries.length, 0),
    0,
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="mb-1 flex flex-wrap items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">
            <span>Workspace</span>
            <span className="opacity-50">/</span>
            <Link to="/ctf" className="text-muted no-underline hover:text-ink">
              CTF
            </Link>
            <span className="opacity-50">/</span>
            <Link
              to="/ctf/categories/cryptography"
              className="text-muted no-underline hover:text-ink"
            >
              Cryptography
            </Link>
            <span className="opacity-50">/</span>
            <span>Write-ups</span>
          </div>
          <h1 className="flex items-center gap-3 text-[28px] font-semibold leading-tight text-ink">
            <FileText size={24} className="text-red" />
            Crypto Write-ups
          </h1>
          <p className="mt-1 max-w-[80ch] text-sm text-muted">
            Community cryptography CTF write-ups and attack-script references. Read the markdown
            write-ups and download public challenge files in RedRabbit; each entry links back to
            its source repository.
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            <Pill tone="red">{catalog?.totals.repos ?? 0} repositories</Pill>
            <Pill tone="neutral">{catalog?.totals.entries ?? 0} entries</Pill>
            <Pill tone="neutral">{catalog?.totals.writeupRepos ?? 0} write-up repos</Pill>
            <Pill tone="neutral">{catalog?.totals.toolkitRepos ?? 0} toolkit repo</Pill>
            {catalog?.totals.files ? (
              <Pill tone="ok">{catalog.totals.files} local files</Pill>
            ) : null}
            {catalog?.source.scrapedAt ? (
              <Pill tone="neutral">
                Synced {formatCryptoWriteupsDate(catalog.source.scrapedAt)}
              </Pill>
            ) : null}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/ctf/categories/cryptography" className="btn btn-sm no-underline">
            <ArrowLeft size={12} />
            Cryptography
          </Link>
          <Link to="/ctf" className="btn btn-sm no-underline">
            CTF
          </Link>
        </div>
      </div>

      {catalogQuery.error ? (
        <ErrorBox
          message={
            catalogQuery.error instanceof Error
              ? catalogQuery.error.message
              : "Failed to load crypto writeups catalog"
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
          <div className="rounded-lg border border-blue/30 bg-blue-dim/35 px-4 py-3 text-[11px] leading-relaxed text-muted">
            <span className="font-semibold text-blue">Source &amp; attribution:</span> Write-ups,
            notes, and attack scripts are synced from public GitHub repositories with credit to
            their authors:{" "}
            {catalog.repos.map((repo, index) => (
              <span key={repo.id}>
                {index > 0 ? ", " : ""}
                <a
                  href={repo.url}
                  target="_blank"
                  rel="noreferrer"
                  className="text-blue no-underline hover:underline"
                >
                  {repo.owner}/{repo.name}
                </a>
              </span>
            ))}
            . Content remains subject to each repository's license and may include solutions or
            flags as published by the authors. RedRabbit is not affiliated with these authors.
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex w-full max-w-xl items-center gap-2.5 rounded-full border border-line bg-panel px-4 py-2 text-muted focus-within:border-red/60">
              <Search size={15} className="flex-none opacity-80" />
              <input
                className="flex-1 bg-transparent text-sm text-ink outline-none placeholder:text-muted"
                placeholder="Search write-ups, CTFs, categories, or topics"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                aria-label="Search crypto write-ups"
              />
            </div>
            <span className="text-[11px] text-muted">
              Showing <span className="text-ink">{visibleCount}</span> of {totalEntries} entries
            </span>
          </div>

          {visibleCount === 0 ? (
            <EmptyState
              title="No entries match your search"
              hint="Try a different search term."
              action={
                <button type="button" className="btn btn-primary" onClick={() => setQuery("")}>
                  Clear search
                </button>
              }
            />
          ) : (
            <div className="space-y-7">
              {visibleRepos.map((repo) => {
                const repoEntries = repo.groups.reduce(
                  (sum, group) => sum + group.entries.length,
                  0,
                );
                return (
                  <section key={repo.id} className="space-y-3">
                    <div className="panel flex flex-wrap items-start justify-between gap-3 p-4">
                      <div className="min-w-0">
                        <div className="mb-1 flex flex-wrap items-center gap-2">
                          <h2 className="section-title">{repo.name}</h2>
                          <Pill tone={repo.kind === "toolkit" ? "warn" : "red"}>
                            {repo.kind === "toolkit" ? "Attack toolkit" : "Write-ups"}
                          </Pill>
                          <Pill tone="neutral">{repoEntries} entries</Pill>
                          <span className="text-[10.5px] text-muted">by {repo.owner}</span>
                        </div>
                        <p className="max-w-[85ch] text-[12px] leading-relaxed text-muted">
                          {repo.description}
                        </p>
                      </div>
                      <a
                        href={repo.url}
                        target="_blank"
                        rel="noreferrer"
                        className="btn btn-sm no-underline"
                      >
                        GitHub repo
                        <ExternalLink size={12} />
                      </a>
                    </div>

                    <div className="space-y-4">
                      {repo.groups.map((group) => (
                        <div key={group.id} className="space-y-2.5">
                          <div className="flex items-center gap-2 px-1">
                            <span className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-muted">
                              {group.name}
                            </span>
                            <span className="h-px flex-1 bg-line/60" />
                            <span className="mono text-[10px] text-muted">
                              {group.entries.length}
                            </span>
                          </div>
                          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
                            {group.entries.map((entry) => (
                              <CryptoWriteupCard
                                key={entry.id}
                                entry={entry}
                                showCtf={repo.kind === "writeups"}
                              />
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </section>
                );
              })}
            </div>
          )}

          <div className="rounded-lg border border-line bg-panel2 px-4 py-3 text-[10.5px] leading-relaxed text-muted">
            {catalog.source.note} Catalog last synced{" "}
            {formatCryptoWriteupsDate(catalog.source.scrapedAt)} via{" "}
            <code className="mono text-ink-soft">./scripts/sync_crypto_writeups.py</code>. Public
            challenge files are stored locally under{" "}
            <code className="mono text-ink-soft">/ctf/crypto-writeups/files/</code>.
          </div>
        </>
      )}
    </div>
  );
}
