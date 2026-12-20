import { Link, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowLeft,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Download,
  ExternalLink,
  FileText,
  Info,
  Lock,
  Server,
  Users,
  Zap,
} from "lucide-react";
import { EmptyState, ErrorBox, Pill, Skeleton } from "../components/ui";
import {
  findCtfArchiveChallenge,
  formatCtfArchiveDate,
  formatFileSize,
  loadCtfArchiveCatalog,
  type CtfArchiveCatalog,
} from "../data/ctfArchive";

function renderDescription(description: string) {
  if (!description) return null;
  const paragraphs = description
    .split(/\n{2,}/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);
  return (
    <div className="space-y-3">
      {paragraphs.map((paragraph, index) => {
        const lines = paragraph.split("\n").map((line) => line.trim());
        const allBullets = lines.length > 0 && lines.every((line) => line.startsWith("- "));
        if (allBullets) {
          return (
            <ul
              key={index}
              className="list-inside list-disc space-y-1 text-[13px] leading-relaxed text-ink-soft"
            >
              {lines.map((line) => (
                <li key={line} className="break-words">
                  {line.slice(2)}
                </li>
              ))}
            </ul>
          );
        }
        return (
          <p
            key={index}
            className="whitespace-pre-line break-words text-[13px] leading-relaxed text-ink-soft"
          >
            {paragraph}
          </p>
        );
      })}
    </div>
  );
}

export default function CTFCtfArchiveChallenge() {
  const { challengeId } = useParams<{ challengeId: string }>();
  const catalogQuery = useQuery({
    queryKey: ["ctf-archive-catalog"],
    queryFn: loadCtfArchiveCatalog,
    staleTime: 10 * 60 * 1000,
  });
  const catalog: CtfArchiveCatalog | undefined = catalogQuery.data;
  const result =
    catalog && challengeId ? findCtfArchiveChallenge(catalog, challengeId) : null;

  if (catalogQuery.isLoading && !catalog) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-9 w-44" />
        <Skeleton className="h-[170px]" />
        <Skeleton className="h-[320px]" />
      </div>
    );
  }

  if (catalogQuery.error) {
    return (
      <div className="space-y-4">
        <ErrorBox
          message={
            catalogQuery.error instanceof Error
              ? catalogQuery.error.message
              : "Failed to load CTF Archive catalog"
          }
        />
        <Link to="/ctf/categories/cryptography/ctf-archive" className="btn no-underline">
          <ArrowLeft size={13} />
          Back to CTF Archive
        </Link>
      </div>
    );
  }

  if (!result) {
    return (
      <EmptyState
        title="CTF Archive challenge not found"
        hint="This challenge is not in the local CTF Archive catalog. It may have been renamed or removed since the last sync."
        action={
          <Link
            to="/ctf/categories/cryptography/ctf-archive"
            className="btn btn-primary no-underline"
          >
            Back to CTF Archive
          </Link>
        }
      />
    );
  }

  const { year, challenge, previous, next } = result;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <Link
            to="/ctf/categories/cryptography/ctf-archive"
            className="btn btn-sm no-underline"
          >
            <ArrowLeft size={13} />
            CTF Archive
          </Link>
          <Link to="/ctf/categories/cryptography" className="btn btn-sm no-underline">
            Cryptography
          </Link>
          <Link to="/ctf" className="btn btn-sm no-underline">
            CTF
          </Link>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {previous ? (
            <Link
              to={`/ctf/categories/cryptography/ctf-archive/challenge/${encodeURIComponent(previous.challenge.id)}`}
              className="btn btn-sm no-underline"
            >
              <ChevronLeft size={12} />
              Previous challenge
            </Link>
          ) : (
            <button type="button" className="btn btn-sm" disabled>
              <ChevronLeft size={12} />
              Previous challenge
            </button>
          )}
          {next ? (
            <Link
              to={`/ctf/categories/cryptography/ctf-archive/challenge/${encodeURIComponent(next.challenge.id)}`}
              className="btn btn-sm no-underline"
            >
              Next challenge
              <ChevronRight size={12} />
            </Link>
          ) : (
            <button type="button" className="btn btn-sm" disabled>
              Next challenge
              <ChevronRight size={12} />
            </button>
          )}
        </div>
      </div>

      <section className="panel p-5">
        <div className="min-w-0 flex-1">
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <Pill tone="blue">{challenge.originalCtf}</Pill>
            <Pill tone="neutral">{year.name}</Pill>
            <Pill tone={challenge.dynamic ? "red" : "ok"}>
              {challenge.dynamic ? (
                <>
                  <Zap size={10} className="mr-1 inline" />
                  Dynamic
                </>
              ) : (
                <>
                  <Server size={10} className="mr-1 inline" />
                  Static
                </>
              )}
            </Pill>
            {challenge.flagFormat ? (
              <Pill tone="neutral">Flag format {challenge.flagFormat}</Pill>
            ) : null}
          </div>
          <h1 className="flex items-start gap-2 text-[28px] font-semibold leading-tight text-ink">
            <Lock size={22} className="mt-1.5 flex-none text-red" />
            {challenge.title}
          </h1>
          <div className="mono mt-1 text-[10.5px] text-muted">{challenge.id}</div>
          {challenge.authors.length ? (
            <div className="mt-2 inline-flex items-center gap-1.5 text-[11px] text-muted">
              <Users size={12} />
              {challenge.authors.join(", ")}
            </div>
          ) : null}
        </div>
      </section>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[1fr_320px]">
        <article className="panel p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="section-title">Challenge Description</h2>
            <span className="text-[10.5px] text-muted">CTF Archive description</span>
          </div>
          {renderDescription(challenge.description) ?? (
            <p className="text-xs text-muted">No description was captured for this challenge.</p>
          )}

          {challenge.files?.length ? (
            <div className="mt-5 border-t border-line pt-4">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-[12px] font-semibold text-ink">Challenge Files</h3>
                <span className="text-[10.5px] text-muted">
                  Public player release files saved locally
                </span>
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {challenge.files.map((file) => (
                  <a
                    key={file.path}
                    href={file.path}
                    download={file.name}
                    className="flex items-center justify-between gap-2 rounded-lg border border-line bg-bg px-3 py-2 text-[11.5px] text-ink-soft no-underline transition hover:border-red/40 hover:text-ink"
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      <FileText size={12} className="flex-none text-red" />
                      <span className="truncate">{file.name}</span>
                    </span>
                    <span className="flex flex-none items-center gap-2 text-[10px] text-muted">
                      {formatFileSize(file.size)}
                      <Download size={12} />
                    </span>
                  </a>
                ))}
              </div>
            </div>
          ) : (
            <div className="mt-5 border-t border-line pt-4 text-[11px] text-muted">
              This challenge has no public release files.
            </div>
          )}

          <div className="mt-5 border-t border-line pt-3 text-[10.5px] leading-relaxed text-muted">
            This in-tool view shows the public challenge description and player release files only.
            Flags, solutions, and server-only files are not included. RedRabbit does not submit
            flags or provide solutions.
          </div>
        </article>

        <aside className="space-y-4">
          <section className="panel space-y-3 p-4">
            <h2 className="section-title">Solve &amp; Sources</h2>
            <a
              href="https://cryptohack.org/challenges/ctf-archive/"
              target="_blank"
              rel="noreferrer"
              className="btn btn-primary w-full no-underline"
            >
              Open on CryptoHack to submit flag
              <ExternalLink size={12} />
            </a>
            <div className="flex items-start gap-2 rounded-lg border border-blue/30 bg-blue-dim/35 p-3 text-[11px] leading-relaxed text-muted">
              <Info size={13} className="mt-0.5 flex-none text-blue" />
              <span>
                You need a CryptoHack account to submit flags. The challenges are archived by
                CryptoHack, not RedRabbit.
              </span>
            </div>
            <a
              href={challenge.repoUrl}
              target="_blank"
              rel="noreferrer"
              className="btn btn-sm w-full no-underline"
            >
              View source in GitHub repo
              <ExternalLink size={12} />
            </a>
            <div className="text-[10.5px] text-muted">
              Year: <span className="text-ink-soft">{year.name}</span> · {year.challenges.length}{" "}
              archive challenges
            </div>
          </section>

          <section className="panel space-y-2.5 p-4">
            <h2 className="section-title">Related RedRabbit Practice</h2>
            <Link
              to="/ctf/categories/cryptography/cryptohack"
              className="btn btn-sm w-full no-underline"
            >
              CryptoHack directory
            </Link>
            <Link to="/visual-learning/osi-model" className="btn btn-sm w-full no-underline">
              Core Concepts · OSI encoding &amp; encryption
            </Link>
            <Link to="/ctf" className="btn btn-sm w-full no-underline">
              CTF Hub
            </Link>
          </section>

          <section className="panel p-4 text-[10.5px] leading-relaxed text-muted">
            <div className="mb-1 font-semibold text-ink-soft">Source &amp; attribution</div>
            Challenge metadata, descriptions, and public player files are synced from the{" "}
            <a
              href="https://github.com/cryptohack/ctf_archive"
              target="_blank"
              rel="noreferrer"
              className="text-red no-underline hover:underline"
            >
              CryptoHack CTF Archive
            </a>{" "}
            repository (MIT license), with credit to the authors and original CTFs. Catalog last
            synced {formatCtfArchiveDate(catalog?.source.scrapedAt ?? "")}.
          </section>
        </aside>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {previous ? (
          <Link
            to={`/ctf/categories/cryptography/ctf-archive/challenge/${encodeURIComponent(previous.challenge.id)}`}
            className="panel flex items-center gap-3 p-4 no-underline transition hover:border-red/50"
          >
            <ChevronLeft size={18} className="flex-none text-muted" />
            <span className="min-w-0">
              <span className="block text-[10.5px] uppercase tracking-wide text-muted">
                Previous · {previous.year.name}
              </span>
              <span className="line-clamp-1 text-sm font-medium text-ink">
                {previous.challenge.title}
              </span>
            </span>
          </Link>
        ) : (
          <div />
        )}
        {next ? (
          <Link
            to={`/ctf/categories/cryptography/ctf-archive/challenge/${encodeURIComponent(next.challenge.id)}`}
            className="panel flex items-center justify-end gap-3 p-4 text-right no-underline transition hover:border-red/50"
          >
            <span className="min-w-0">
              <span className="block text-[10.5px] uppercase tracking-wide text-muted">
                Next · {next.year.name}
              </span>
              <span className="line-clamp-1 text-sm font-medium text-ink">
                {next.challenge.title}
              </span>
            </span>
            <ChevronRight size={18} className="flex-none text-muted" />
          </Link>
        ) : null}
      </div>

      <div className="flex justify-end">
        <Link
          to="/ctf/categories/cryptography/ctf-archive"
          className="text-[11px] text-red no-underline hover:underline"
        >
          Back to CTF Archive
          <ArrowRight size={11} className="ml-1 inline" />
        </Link>
      </div>
    </div>
  );
}
