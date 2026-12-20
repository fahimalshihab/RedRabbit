import { useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, ArrowRight, Lock, Search } from "lucide-react";
import CryptoHackChallengeCard from "../components/ctf/CryptoHackChallengeCard";
import { EmptyState, ErrorBox, Pill, Skeleton } from "../components/ui";
import {
  formatCryptoDate,
  loadCryptoHackCatalog,
  type CryptoHackCategory,
} from "../data/cryptohack";

export default function CTFCryptohackCategory() {
  const { categoryId } = useParams<{ categoryId: string }>();
  const [query, setQuery] = useState("");
  const catalogQuery = useQuery({
    queryKey: ["cryptohack-catalog"],
    queryFn: loadCryptoHackCatalog,
    staleTime: 10 * 60 * 1000,
  });
  const catalog = catalogQuery.data;
  const category: CryptoHackCategory | undefined = catalog?.categories.find(
    (item) => item.id === categoryId,
  );

  const visibleStages = useMemo(() => {
    if (!category) return [];
    const needle = query.trim().toLowerCase();
    if (!needle) return category.stages;
    return category.stages
      .map((stage) => ({
        ...stage,
        challenges: stage.challenges.filter((challenge) =>
          `${challenge.title} ${challenge.summary} ${challenge.id}`
            .toLowerCase()
            .includes(needle),
        ),
      }))
      .filter((stage) => stage.challenges.length > 0);
  }, [category, query]);

  const totalChallenges = category
    ? category.stages.reduce((sum, stage) => sum + stage.challenges.length, 0)
    : 0;
  const visibleCount = visibleStages.reduce((sum, stage) => sum + stage.challenges.length, 0);

  if (catalogQuery.isLoading && !catalog) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-9 w-48" />
        <Skeleton className="h-[180px]" />
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }, (_, index) => (
            <Skeleton key={index} className="h-[145px]" />
          ))}
        </div>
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

  if (!category) {
    return (
      <EmptyState
        title="CryptoHack category not found"
        hint="This category is not in the local CryptoHack catalog."
        action={
          <Link to="/ctf/categories/cryptography/cryptohack" className="btn btn-primary no-underline">
            Back to CryptoHack directory
          </Link>
        }
      />
    );
  }

  const categoryIndex = catalog?.categories.findIndex((item) => item.id === category.id) ?? -1;
  const previousCategory =
    catalog && categoryIndex > 0 ? catalog.categories[categoryIndex - 1] : null;
  const nextCategory =
    catalog && categoryIndex >= 0 && categoryIndex < catalog.categories.length - 1
      ? catalog.categories[categoryIndex + 1]
      : null;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <Link to="/ctf/categories/cryptography/cryptohack" className="btn btn-sm no-underline">
            <ArrowLeft size={13} />
            CryptoHack
          </Link>
          <Link to="/ctf" className="btn btn-sm no-underline">
            CTF
          </Link>
        </div>
        <div className="flex flex-wrap gap-2">
          {previousCategory ? (
            <Link
              to={`/ctf/categories/cryptography/cryptohack/category/${previousCategory.id}`}
              className="btn btn-sm no-underline"
            >
              <ArrowLeft size={12} />
              {previousCategory.name}
            </Link>
          ) : null}
          {nextCategory ? (
            <Link
              to={`/ctf/categories/cryptography/cryptohack/category/${nextCategory.id}`}
              className="btn btn-sm no-underline"
            >
              {nextCategory.name}
              <ArrowRight size={12} />
            </Link>
          ) : null}
        </div>
      </div>

      <section className="panel p-5">
        <div className="flex flex-wrap items-start gap-4">
          {category.image ? (
            <span className="flex h-20 w-20 flex-none items-center justify-center rounded-xl border border-line bg-bg p-2">
              <img
                src={category.image}
                alt=""
                className="h-full w-full object-contain"
                loading="lazy"
              />
            </span>
          ) : (
            <span className="flex h-20 w-20 flex-none items-center justify-center rounded-xl border border-line bg-bg text-red">
              <Lock size={26} />
            </span>
          )}
          <div className="min-w-0 flex-1">
            <div className="mb-1.5 flex flex-wrap items-center gap-2">
              <Pill tone="red">CryptoHack category</Pill>
              <Pill tone="neutral">{totalChallenges} challenges</Pill>
              <Pill tone="neutral">{category.stages.length} stages</Pill>
            </div>
            <h1 className="text-[28px] font-semibold leading-tight text-ink">{category.name}</h1>
            {category.description ? (
              <p className="mt-1 max-w-[90ch] text-sm leading-relaxed text-muted">
                {category.description}
              </p>
            ) : null}
            <div className="mt-2 text-[10.5px] text-muted">
              Synced from CryptoHack {formatCryptoDate(catalog?.source.scrapedAt ?? "")}. Read
              challenge descriptions here; use CryptoHack only to submit flags.
            </div>
          </div>
        </div>
      </section>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex w-full max-w-xl items-center gap-2.5 rounded-full border border-line bg-panel px-4 py-2 text-muted focus-within:border-red/60">
          <Search size={15} className="flex-none opacity-80" />
          <input
            className="flex-1 bg-transparent text-sm text-ink outline-none placeholder:text-muted"
            placeholder={`Search ${category.name} challenges`}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            aria-label={`Search ${category.name} challenges`}
          />
        </div>
        <span className="text-[11px] text-muted">
          Showing <span className="text-ink">{visibleCount}</span> of {totalChallenges} challenges
        </span>
      </div>

      {visibleCount === 0 ? (
        <EmptyState
          title="No challenges match your search"
          hint="Try a different search term."
          action={
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => setQuery("")}
            >
              Clear search
            </button>
          }
        />
      ) : (
        <div className="space-y-5">
          {visibleStages.map((stage) => (
            <section key={stage.id} className="space-y-2.5">
              <div className="flex items-center gap-2 px-1">
                <span className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-muted">
                  {stage.name}
                </span>
                <span className="h-px flex-1 bg-line/60" />
                <span className="mono text-[10px] text-muted">{stage.challenges.length}</span>
              </div>
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
                {stage.challenges.map((challenge) => (
                  <CryptoHackChallengeCard key={challenge.id} challenge={challenge} />
                ))}
              </div>
            </section>
          ))}
        </div>
      )}

      <div className="flex justify-end">
        <Link to="/ctf/categories/cryptography/cryptohack" className="text-[11px] text-red no-underline hover:underline">
          Back to CryptoHack directory
          <ArrowRight size={11} className="ml-1 inline" />
        </Link>
      </div>
    </div>
  );
}
