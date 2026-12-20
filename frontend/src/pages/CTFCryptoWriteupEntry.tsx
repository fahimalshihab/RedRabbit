import { Link, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import {
  ArrowLeft,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Download,
  ExternalLink,
  FileText,
  Info,
} from "lucide-react";
import { EmptyState, ErrorBox, Pill, Skeleton } from "../components/ui";
import {
  findCryptoWriteupEntry,
  formatCryptoWriteupsDate,
  formatWriteupSize,
  loadCryptoWriteupsCatalog,
  type CryptoWriteupsCatalog,
} from "../data/cryptoWriteups";

export default function CTFCryptoWriteupEntry() {
  const { entryId } = useParams<{ entryId: string }>();
  const catalogQuery = useQuery({
    queryKey: ["crypto-writeups-catalog"],
    queryFn: loadCryptoWriteupsCatalog,
    staleTime: 10 * 60 * 1000,
  });
  const catalog: CryptoWriteupsCatalog | undefined = catalogQuery.data;
  const result = catalog && entryId ? findCryptoWriteupEntry(catalog, entryId) : null;

  if (catalogQuery.isLoading && !catalog) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-9 w-44" />
        <Skeleton className="h-[170px]" />
        <Skeleton className="h-[340px]" />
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
              : "Failed to load crypto writeups catalog"
          }
        />
        <Link to="/ctf/categories/cryptography/writeups" className="btn no-underline">
          <ArrowLeft size={13} />
          Back to Write-ups
        </Link>
      </div>
    );
  }

  if (!result) {
    return (
      <EmptyState
        title="Write-up entry not found"
        hint="This entry is not in the local write-ups catalog. It may have been renamed or removed since the last sync."
        action={
          <Link
            to="/ctf/categories/cryptography/writeups"
            className="btn btn-primary no-underline"
          >
            Back to Write-ups
          </Link>
        }
      />
    );
  }

  const { repo, entry, previous, next } = result;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <Link
            to="/ctf/categories/cryptography/writeups"
            className="btn btn-sm no-underline"
          >
            <ArrowLeft size={13} />
            Write-ups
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
              to={`/ctf/categories/cryptography/writeups/entry/${encodeURIComponent(previous.entry.id)}`}
              className="btn btn-sm no-underline"
            >
              <ChevronLeft size={12} />
              Previous
            </Link>
          ) : (
            <button type="button" className="btn btn-sm" disabled>
              <ChevronLeft size={12} />
              Previous
            </button>
          )}
          {next ? (
            <Link
              to={`/ctf/categories/cryptography/writeups/entry/${encodeURIComponent(next.entry.id)}`}
              className="btn btn-sm no-underline"
            >
              Next
              <ChevronRight size={12} />
            </Link>
          ) : (
            <button type="button" className="btn btn-sm" disabled>
              Next
              <ChevronRight size={12} />
            </button>
          )}
        </div>
      </div>

      <section className="panel p-5">
        <div className="mb-2 flex flex-wrap items-center gap-2">
          <Pill tone={repo.kind === "toolkit" ? "warn" : "red"}>
            {repo.kind === "toolkit" ? "Attack toolkit" : "Write-up"}
          </Pill>
          <Pill tone="blue">{repo.name}</Pill>
          {entry.ctf && repo.kind === "writeups" ? <Pill tone="neutral">{entry.ctf}</Pill> : null}
          {entry.year ? <Pill tone="neutral">{entry.year}</Pill> : null}
          {entry.category ? <Pill tone="neutral">{entry.category}</Pill> : null}
          {entry.points !== null ? <Pill tone="red">{entry.points} pts</Pill> : null}
          {entry.solves !== null ? (
            <span className="text-[10.5px] text-muted">{entry.solves} solves</span>
          ) : null}
        </div>
        <h1 className="text-[28px] font-semibold leading-tight text-ink">{entry.title}</h1>
        {entry.subtitle ? (
          <p className="mt-1 text-[12px] text-muted">{entry.subtitle}</p>
        ) : null}
        <div className="mono mt-1 text-[10.5px] text-muted">
          {repo.owner} / {entry.path === "." ? repo.id : entry.path}
        </div>
      </section>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[1fr_320px]">
        <article className="panel p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h2 className="section-title">Write-up</h2>
            <span className="text-[10.5px] text-muted">Markdown synced from GitHub</span>
          </div>
          {entry.content ? (
            <div className="article-content">
              <ReactMarkdown
                remarkPlugins={[remarkGfm]}
                components={{
                  a: ({ children, href, ...props }) => {
                    const external = Boolean(href && /^https?:\/\//i.test(href));
                    return (
                      <a
                        href={href}
                        target={external ? "_blank" : undefined}
                        rel={external ? "noreferrer" : undefined}
                        {...props}
                      >
                        {children}
                      </a>
                    );
                  },
                }}
              >
                {entry.content}
              </ReactMarkdown>
            </div>
          ) : (
            <p className="text-xs text-muted">
              This entry has no markdown write-up. See the attached files or the source repository.
            </p>
          )}

          {entry.files?.length ? (
            <div className="mt-6 border-t border-line pt-4">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-[12px] font-semibold text-ink">Challenge Files</h3>
                <span className="text-[10.5px] text-muted">
                  Public repository files saved locally
                </span>
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {entry.files.map((file) => {
                  const hasLocal = Boolean(file.path);
                  const href = hasLocal ? file.path! : file.githubUrl;
                  return (
                    <a
                      key={file.name}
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
                      <span className="flex flex-none items-center gap-2 text-[10px] text-muted">
                        {formatWriteupSize(file.size)}
                        {hasLocal ? <Download size={12} /> : <ExternalLink size={12} />}
                      </span>
                    </a>
                  );
                })}
              </div>
            </div>
          ) : entry.filesOmitted ? (
            <div className="mt-6 flex items-start gap-2 rounded-lg border border-blue/30 bg-blue-dim/35 p-3 text-[11px] leading-relaxed text-muted">
              <Info size={13} className="mt-0.5 flex-none text-blue" />
              <span>
                This entry references {entry.fileCount} files, which are omitted from the local
                mirror to keep it small.{" "}
                <a
                  href={entry.sourceUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-blue no-underline hover:underline"
                >
                  View them on GitHub
                </a>
                .
              </span>
            </div>
          ) : null}
        </article>

        <aside className="space-y-4">
          <section className="panel space-y-3 p-4">
            <h2 className="section-title">Source</h2>
            <a
              href={entry.sourceUrl}
              target="_blank"
              rel="noreferrer"
              className="btn btn-primary w-full no-underline"
            >
              View on GitHub
              <ExternalLink size={12} />
            </a>
            <a
              href={repo.url}
              target="_blank"
              rel="noreferrer"
              className="btn btn-sm w-full no-underline"
            >
              {repo.owner} repository
              <ExternalLink size={12} />
            </a>
            <div className="text-[10.5px] leading-relaxed text-muted">
              By {repo.owner}. {repo.description}
            </div>
          </section>

          <section className="panel space-y-2.5 p-4">
            <h2 className="section-title">Related RedRabbit Practice</h2>
            <Link
              to="/ctf/categories/cryptography/ctf-archive"
              className="btn btn-sm w-full no-underline"
            >
              CTF Archive challenges
            </Link>
            <Link
              to="/ctf/categories/cryptography/cryptohack"
              className="btn btn-sm w-full no-underline"
            >
              CryptoHack directory
            </Link>
            <Link to="/ctf" className="btn btn-sm w-full no-underline">
              CTF Hub
            </Link>
          </section>

          <section className="panel p-4 text-[10.5px] leading-relaxed text-muted">
            <div className="mb-1 font-semibold text-ink-soft">Attribution</div>
            Content synced from the public{" "}
            <a
              href={repo.url}
              target="_blank"
              rel="noreferrer"
              className="text-red no-underline hover:underline"
            >
              {repo.owner}/{repo.name}
            </a>{" "}
            repository and subject to its license. Catalog last synced{" "}
            {formatCryptoWriteupsDate(catalog?.source.scrapedAt ?? "")}.
          </section>
        </aside>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {previous ? (
          <Link
            to={`/ctf/categories/cryptography/writeups/entry/${encodeURIComponent(previous.entry.id)}`}
            className="panel flex items-center gap-3 p-4 no-underline transition hover:border-red/50"
          >
            <ChevronLeft size={18} className="flex-none text-muted" />
            <span className="min-w-0">
              <span className="block text-[10.5px] uppercase tracking-wide text-muted">
                Previous · {previous.repo.name}
              </span>
              <span className="line-clamp-1 text-sm font-medium text-ink">
                {previous.entry.title}
              </span>
            </span>
          </Link>
        ) : (
          <div />
        )}
        {next ? (
          <Link
            to={`/ctf/categories/cryptography/writeups/entry/${encodeURIComponent(next.entry.id)}`}
            className="panel flex items-center justify-end gap-3 p-4 text-right no-underline transition hover:border-red/50"
          >
            <span className="min-w-0">
              <span className="block text-[10.5px] uppercase tracking-wide text-muted">
                Next · {next.repo.name}
              </span>
              <span className="line-clamp-1 text-sm font-medium text-ink">
                {next.entry.title}
              </span>
            </span>
            <ChevronRight size={18} className="flex-none text-muted" />
          </Link>
        ) : null}
      </div>

      <div className="flex justify-end">
        <Link
          to="/ctf/categories/cryptography/writeups"
          className="text-[11px] text-red no-underline hover:underline"
        >
          Back to Write-ups
          <ArrowRight size={11} className="ml-1 inline" />
        </Link>
      </div>
    </div>
  );
}
