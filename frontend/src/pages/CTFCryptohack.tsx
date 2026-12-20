import { useMemo } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { ErrorBox, Pill, Skeleton } from "../components/ui";
import { formatCryptoDate, loadCryptoHackCatalog } from "../data/cryptohack";

export default function CTFCryptohack() {
  const catalogQuery = useQuery({
    queryKey: ["cryptohack-catalog"],
    queryFn: loadCryptoHackCatalog,
    staleTime: 10 * 60 * 1000,
  });
  const catalog = catalogQuery.data;

  const categoryCounts = useMemo(
    () =>
      new Map(
        (catalog?.categories ?? []).map((category) => [
          category.id,
          category.stages.reduce((sum, stage) => sum + stage.challenges.length, 0),
        ]),
      ),
    [catalog],
  );

  const logo = catalog?.assets?.logo ?? "/ctf/cryptohack/cryptohack-logo.png";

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
            <span>CryptoHack</span>
          </div>
          <h1 className="flex items-center gap-3 text-[28px] font-semibold leading-tight text-ink">
            <img
              src={logo}
              alt="CryptoHack logo"
              className="h-11 w-11 flex-none rounded-xl border border-line bg-bg object-contain shadow-[0_8px_20px_rgba(0,0,0,0.25)]"
            />
            CryptoHack
          </h1>
          <p className="mt-1 max-w-[80ch] text-sm text-muted">
            CryptoHack directory inside the Cryptography module. Pick a category card below to
            browse its stages and challenges; read descriptions and download public challenge files
            inside RedRabbit, and open CryptoHack only when you are ready to submit a flag.
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            <Pill tone="red">{catalog?.totals.categories ?? 14} categories</Pill>
            <Pill tone="neutral">{catalog?.totals.stages ?? 0} stages</Pill>
            <Pill tone="neutral">{catalog?.totals.challenges ?? 0} challenges</Pill>
            {catalog?.totals.localFiles ? (
              <Pill tone="ok">{catalog.totals.localFiles} local files</Pill>
            ) : null}
            {catalog?.source.scrapedAt ? (
              <Pill tone="neutral">Synced {formatCryptoDate(catalog.source.scrapedAt)}</Pill>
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
              : "Failed to load CryptoHack catalog"
          }
        />
      ) : null}

      {catalogQuery.isLoading && !catalog ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }, (_, index) => (
            <Skeleton key={index} className="h-[190px]" />
          ))}
        </div>
      ) : !catalog ? null : (
        <>
          <div className="rounded-lg border border-blue/30 bg-blue-dim/35 px-4 py-3 text-[11px] leading-relaxed text-muted">
            <span className="font-semibold text-blue">Source & attribution:</span> Challenge
            metadata, public descriptions, category artwork, CryptoHack branding, and public
            challenge files are sourced from{" "}
            <a
              href="https://cryptohack.org/challenges/"
              target="_blank"
              rel="noreferrer"
              className="text-blue no-underline hover:underline"
            >
              CryptoHack
            </a>
            . CryptoHack challenges are its own work and subject to its terms. Flags and solutions
            are not included — you need a CryptoHack account to submit flags. RedRabbit is not
            affiliated with CryptoHack.
          </div>

          <section className="space-y-3">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <div>
                <h2 className="section-title">CryptoHack Categories</h2>
                <p className="mt-0.5 text-xs text-muted">
                  Categories inside CryptoHack. Open a category card to browse its stages and
                  challenges.
                </p>
              </div>
              <Pill tone="neutral">{catalog.categories.length} categories</Pill>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {catalog.categories.map((category) => {
                const challengeCount = categoryCounts.get(category.id) ?? 0;
                return (
                  <Link
                    key={category.id}
                    to={`/ctf/categories/cryptography/cryptohack/category/${category.id}`}
                    className="panel card-hover group flex flex-col p-4 text-ink no-underline"
                  >
                    <div className="mb-3 flex items-start justify-between gap-3">
                      <span className="flex h-16 w-16 flex-none items-center justify-center rounded-xl border border-line bg-bg p-1.5">
                        {category.image ? (
                          <img
                            src={category.image}
                            alt=""
                            loading="lazy"
                            className="h-full w-full object-contain"
                          />
                        ) : (
                          <span className="mono text-xs text-muted">{category.id}</span>
                        )}
                      </span>
                      <div className="flex flex-col items-end gap-1">
                        <Pill tone="neutral">{challengeCount} challenges</Pill>
                        <span className="text-[10px] text-muted">
                          {category.stages.length} stages
                        </span>
                      </div>
                    </div>
                    <h3 className="mb-1.5 text-[15px] font-semibold leading-snug text-ink transition group-hover:text-red">
                      {category.name}
                    </h3>
                    <p className="mb-3 line-clamp-3 text-[11.5px] leading-relaxed text-muted">
                      {category.description}
                    </p>
                    <div className="mt-auto flex items-center justify-between text-[10.5px] text-red">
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

          <div className="rounded-lg border border-line bg-panel2 px-4 py-3 text-[10.5px] leading-relaxed text-muted">
            {catalog.source.note} Catalog last synced {formatCryptoDate(catalog.source.scrapedAt)} via{" "}
            <code className="mono text-ink-soft">./scripts/sync_cryptohack.py</code>. Challenge
            descriptions, category artwork, and public challenge files are stored locally under{" "}
            <code className="mono text-ink-soft">/ctf/cryptohack/</code>.
          </div>
        </>
      )}
    </div>
  );
}
