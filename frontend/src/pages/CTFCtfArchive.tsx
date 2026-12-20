import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, ArrowRight, ExternalLink, Search } from "lucide-react";
import CtfArchiveChallengeCard from "../components/ctf/CtfArchiveChallengeCard";
import { EmptyState, ErrorBox, Pill, Skeleton } from "../components/ui";
import {
  formatCtfArchiveDate,
  loadCtfArchiveCatalog,
  type CtfArchiveYear,
} from "../data/ctfArchive";

export default function CTFCtfArchive() {
  const [query, setQuery] = useState("");
  const catalogQuery = useQuery({
    queryKey: ["ctf-archive-catalog"],
    queryFn: loadCtfArchiveCatalog,
    staleTime: 10 * 60 * 1000,
  });
  const catalog = catalogQuery.data;

  const visibleYears = useMemo<CtfArchiveYear[]>(() => {
    if (!catalog) return [];
    const needle = query.trim().toLowerCase();
    if (!needle) return catalog.years;
    return catalog.years
      .map((year) => ({
        ...year,
        challenges: year.challenges.filter((challenge) =>
          `${challenge.title} ${challenge.originalCtf} ${challenge.authors.join(" ")} ${challenge.summary} ${challenge.id}`
            .toLowerCase()
            .includes(needle),
        ),
      }))
      .filter((year) => year.challenges.length > 0);
  }, [catalog, query]);

  const totalChallenges = catalog?.totals.challenges ?? 0;
  const visibleCount = visibleYears.reduce(
    (sum, year) => sum + year.challenges.length,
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
            <span>CTF Archive</span>
          </div>
          <h1 className="flex items-center gap-3 text-[28px] font-semibold leading-tight text-ink">
            <img
              src="/ctf/cryptohack/categories/ctf-archive.png"
              alt="CTF Archive artwork"
              className="h-11 w-11 flex-none rounded-xl border border-line bg-bg object-contain p-1 shadow-[0_8px_20px_rgba(0,0,0,0.25)]"
            />
            CTF Archive
          </h1>
          <p className="mt-1 max-w-[80ch] text-sm text-muted">
            Past cryptography CTF challenges archived in the CryptoHack CTF Archive repository.
            Read challenge descriptions and download public player files in RedRabbit; use
            CryptoHack to submit flags.
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            <Pill tone="red">{catalog?.totals.challenges ?? 0} challenges</Pill>
            <Pill tone="neutral">{catalog?.totals.ctfs ?? 0} CTFs</Pill>
            <Pill tone="neutral">{catalog?.totals.years ?? 0} years</Pill>
            <Pill tone="ok">{catalog?.totals.static ?? 0} static</Pill>
            <Pill tone="warn">{catalog?.totals.dynamic ?? 0} dynamic</Pill>
            {catalog?.totals.localFiles ? (
              <Pill tone="neutral">{catalog.totals.localFiles} local files</Pill>
            ) : null}
            {catalog?.source.scrapedAt ? (
              <Pill tone="neutral">Synced {formatCtfArchiveDate(catalog.source.scrapedAt)}</Pill>
            ) : null}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/ctf/categories/cryptography" className="btn btn-sm no-underline">
            <ArrowLeft size={12} />
            Cryptography
          </Link>
          <a
            href="https://github.com/cryptohack/ctf_archive"
            target="_blank"
            rel="noreferrer"
            className="btn btn-sm no-underline"
          >
            GitHub repo
            <ExternalLink size={12} />
          </a>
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
              : "Failed to load CTF Archive catalog"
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
            <span className="font-semibold text-blue">Source &amp; attribution:</span> Challenge
            metadata, descriptions, and public player files are sourced from the{" "}
            <a
              href="https://github.com/cryptohack/ctf_archive"
              target="_blank"
              rel="noreferrer"
              className="text-blue no-underline hover:underline"
            >
              CryptoHack CTF Archive
            </a>{" "}
            repository (MIT license), with credit to the challenge authors and original CTFs.
            Flags, solutions, and server-only files are not included. RedRabbit is not affiliated
            with CryptoHack.
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex w-full max-w-xl items-center gap-2.5 rounded-full border border-line bg-panel px-4 py-2 text-muted focus-within:border-red/60">
              <Search size={15} className="flex-none opacity-80" />
              <input
                className="flex-1 bg-transparent text-sm text-ink outline-none placeholder:text-muted"
                placeholder="Search CTF Archive challenges, CTFs, or authors"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                aria-label="Search CTF Archive challenges"
              />
            </div>
            <span className="text-[11px] text-muted">
              Showing <span className="text-ink">{visibleCount}</span> of {totalChallenges}{" "}
              challenges
            </span>
          </div>

          {visibleCount === 0 ? (
            <EmptyState
              title="No challenges match your search"
              hint="Try a different search term."
              action={
                <button type="button" className="btn btn-primary" onClick={() => setQuery("")}>
                  Clear search
                </button>
              }
            />
          ) : (
            <div className="space-y-5">
              {visibleYears.map((year) => (
                <section key={year.id} className="space-y-2.5">
                  <div className="flex items-center gap-2 px-1">
                    <span className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-muted">
                      {year.name}
                    </span>
                    <span className="h-px flex-1 bg-line/60" />
                    <span className="mono text-[10px] text-muted">
                      {year.challenges.length}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
                    {year.challenges.map((challenge) => (
                      <CtfArchiveChallengeCard key={challenge.id} challenge={challenge} />
                    ))}
                  </div>
                </section>
              ))}
            </div>
          )}

          <div className="rounded-lg border border-line bg-panel2 px-4 py-3 text-[10.5px] leading-relaxed text-muted">
            {catalog.source.note} Catalog last synced {formatCtfArchiveDate(catalog.source.scrapedAt)}
            {catalog.source.commit ? (
              <>
                {" "}
                at commit <code className="mono text-ink-soft">{catalog.source.commit.slice(0, 10)}</code>
              </>
            ) : null}{" "}
            via <code className="mono text-ink-soft">./scripts/sync_ctf_archive.py</code>. Public
            challenge files are stored locally under{" "}
            <code className="mono text-ink-soft">/ctf/ctf-archive/files/</code>.
          </div>
        </>
      )}
    </div>
  );
}
