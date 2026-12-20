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
  Trophy,
} from "lucide-react";
import {
  findCryptoHackChallenge,
  formatCryptoDate,
  formatCryptoNumber,
  loadCryptoHackCatalog,
  type CryptoHackCatalog,
} from "../data/cryptohack";
import { EmptyState, ErrorBox, Pill, Skeleton } from "../components/ui";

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
            <ul key={index} className="list-inside list-disc space-y-1 text-[13px] leading-relaxed text-ink-soft">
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

export default function CTFCryptoChallenge() {
  const { challengeId } = useParams<{ challengeId: string }>();
  const catalogQuery = useQuery({
    queryKey: ["cryptohack-catalog"],
    queryFn: loadCryptoHackCatalog,
    staleTime: 10 * 60 * 1000,
  });
  const catalog: CryptoHackCatalog | undefined = catalogQuery.data;
  const result =
    catalog && challengeId ? findCryptoHackChallenge(catalog, challengeId) : null;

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
              : "Failed to load CryptoHack catalog"
          }
        />
        <Link to="/ctf/categories/cryptography/cryptohack" className="btn no-underline">
          <ArrowLeft size={13} />
          Back to CryptoHack directory
        </Link>
      </div>
    );
  }

  if (!result) {
    return (
      <EmptyState
        title="CryptoHack challenge not found"
        hint="This challenge is not in the local CryptoHack catalog. It may have been renamed or removed since the last sync."
        action={
          <Link to="/ctf/categories/cryptography/cryptohack" className="btn btn-primary no-underline">
            Back to CryptoHack directory
          </Link>
        }
      />
    );
  }

  const { category, stage, challenge, previous, next } = result;
  const description = challenge.description || challenge.summary;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <Link to="/ctf/categories/cryptography/cryptohack" className="btn btn-sm no-underline">
            <ArrowLeft size={13} />
            CryptoHack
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
              to={`/ctf/categories/cryptography/cryptohack/challenge/${encodeURIComponent(previous.challenge.id)}`}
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
              to={`/ctf/categories/cryptography/cryptohack/challenge/${encodeURIComponent(next.challenge.id)}`}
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
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0 flex-1">
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <Pill tone="blue">{category.name}</Pill>
              <Pill tone="neutral">{stage.name}</Pill>
              {challenge.points !== null ? (
                <Pill tone="red">{challenge.points} pts</Pill>
              ) : (
                <Pill tone="neutral">CTF Archive</Pill>
              )}
              {challenge.solves !== null ? (
                <span className="inline-flex items-center gap-1 text-[10.5px] text-muted">
                  <Trophy size={10} />
                  {formatCryptoNumber(challenge.solves)} solves
                </span>
              ) : null}
              {challenge.solutions !== null ? (
                <span className="text-[10.5px] text-muted">
                  · {formatCryptoNumber(challenge.solutions)} solutions
                </span>
              ) : null}
            </div>
            <h1 className="flex items-start gap-2 text-[28px] font-semibold leading-tight text-ink">
              <Lock size={22} className="mt-1.5 flex-none text-red" />
              {challenge.title}
            </h1>
            <div className="mono mt-1 text-[10.5px] text-muted">{challenge.id}</div>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[1fr_320px]">
        <article className="panel p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="section-title">Challenge Description</h2>
            <span className="text-[10.5px] text-muted">Public CryptoHack description</span>
          </div>
          {renderDescription(description) ?? (
            <p className="text-xs text-muted">No public description was captured for this challenge.</p>
          )}

          {challenge.files?.length ? (
            <div className="mt-5 border-t border-line pt-4">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-[12px] font-semibold text-ink">Challenge Files</h3>
                <span className="text-[10.5px] text-muted">
                  Public CryptoHack files saved locally
                </span>
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {challenge.files.map((file) => {
                  const hasLocal = Boolean(file.path);
                  const href = hasLocal ? file.path! : file.url;
                  return (
                    <a
                      key={file.url}
                      href={href}
                      download={hasLocal ? file.name : undefined}
                      target={hasLocal ? undefined : "_blank"}
                      rel={hasLocal ? undefined : "noreferrer"}
                      className="flex items-center justify-between gap-2 rounded-lg border border-line bg-bg px-3 py-2 text-[11.5px] text-ink-soft no-underline transition hover:border-red/40 hover:text-ink"
                    >
                      <span className="flex min-w-0 items-center gap-2">
                        <FileText size={12} className="flex-none text-red" />
                        <span className="truncate">{file.name}</span>
                      </span>
                      <Download size={12} className="flex-none text-muted" />
                    </a>
                  );
                })}
              </div>
            </div>
          ) : null}

          <div className="mt-5 border-t border-line pt-3 text-[10.5px] leading-relaxed text-muted">
            This in-tool view shows the public challenge description and files only. CryptoHack
            flags, submit forms, and account-only features remain on CryptoHack. RedRabbit does not
            submit flags or provide solutions.
          </div>
        </article>

        <aside className="space-y-4">
          <section className="panel space-y-3 p-4">
            <h2 className="section-title">Solve This Challenge</h2>
            <a
              href={challenge.url}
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
                You need a CryptoHack account to submit flags. The crypto challenges are hosted by
                CryptoHack, not RedRabbit.
              </span>
            </div>
            <div className="text-[10.5px] text-muted">
              Category:{" "}
              <Link
                to={`/ctf/categories/cryptography/cryptohack/category/${category.id}`}
                className="text-red no-underline hover:underline"
              >
                {category.name}
              </Link>{" "}
              · {category.stages.length} stages ·{" "}
              {category.stages.reduce((sum, item) => sum + item.challenges.length, 0)} challenges
            </div>
          </section>

          <section className="panel space-y-2.5 p-4">
            <h2 className="section-title">Related RedRabbit Practice</h2>
            <Link to="/visual-learning/osi-model" className="btn btn-sm w-full no-underline">
              Core Concepts · OSI encoding &amp; encryption
            </Link>
            <Link to="/ctf" className="btn btn-sm w-full no-underline">
              CTF Hub
            </Link>
            <Link to="/challenges/categories/source-code-security-review" className="btn btn-sm w-full no-underline">
              Source Code Security Review
            </Link>
          </section>

          <section className="panel p-4 text-[10.5px] leading-relaxed text-muted">
            <div className="mb-1 font-semibold text-ink-soft">Source & attribution</div>
            Challenge metadata and public descriptions are scraped from{" "}
            <a
              href="https://cryptohack.org/challenges/"
              target="_blank"
              rel="noreferrer"
              className="text-red no-underline hover:underline"
            >
              CryptoHack
            </a>
            . Catalog last synced {formatCryptoDate(catalog?.source.scrapedAt ?? "")}.
          </section>
        </aside>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {previous ? (
          <Link
            to={`/ctf/categories/cryptography/cryptohack/challenge/${encodeURIComponent(previous.challenge.id)}`}
            className="panel flex items-center gap-3 p-4 no-underline transition hover:border-red/50"
          >
            <ChevronLeft size={18} className="flex-none text-muted" />
            <span className="min-w-0">
              <span className="block text-[10.5px] uppercase tracking-wide text-muted">
                Previous · {previous.stage.name}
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
            to={`/ctf/categories/cryptography/cryptohack/challenge/${encodeURIComponent(next.challenge.id)}`}
            className="panel flex items-center justify-end gap-3 p-4 text-right no-underline transition hover:border-red/50"
          >
            <span className="min-w-0">
              <span className="block text-[10.5px] uppercase tracking-wide text-muted">
                Next · {next.stage.name}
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
        <Link to="/ctf/categories/cryptography/cryptohack" className="text-[11px] text-red no-underline hover:underline">
          Back to CryptoHack directory
          <ArrowRight size={11} className="ml-1 inline" />
        </Link>
      </div>
    </div>
  );
}
