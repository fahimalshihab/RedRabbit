import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, ArrowRight, FileText, Lock, Wrench } from "lucide-react";
import { Pill } from "../components/ui";
import { CRYPTO_TOOL_GROUPS, CRYPTO_TOOLS } from "../data/cryptoTools";

type CryptoHackMeta = {
  source: string;
  sourceUrl: string;
  scrapedAt: string;
  categories: number;
  stages: number;
  challenges: number;
  localFiles?: number;
  logo?: string;
};

type CtfArchiveMeta = {
  source: string;
  sourceUrl: string;
  scrapedAt: string;
  challenges: number;
  ctfs: number;
  years: number;
  dynamic: number;
  static: number;
  localFiles?: number;
};

type WriteupsMeta = {
  source: string;
  scrapedAt: string;
  repos: number;
  entries: number;
  files: number;
};

export default function CTFCryptographyModule() {
  const metaQuery = useQuery({
    queryKey: ["ctf-cryptohack-meta"],
    queryFn: async () => {
      const response = await fetch("/ctf/cryptohack-meta.json");
      if (!response.ok) throw new Error("CryptoHack metadata unavailable");
      return (await response.json()) as CryptoHackMeta;
    },
    staleTime: 10 * 60 * 1000,
  });
  const meta = metaQuery.data;

  const archiveMetaQuery = useQuery({
    queryKey: ["ctf-archive-meta"],
    queryFn: async () => {
      const response = await fetch("/ctf/ctf-archive-meta.json");
      if (!response.ok) throw new Error("CTF Archive metadata unavailable");
      return (await response.json()) as CtfArchiveMeta;
    },
    staleTime: 10 * 60 * 1000,
  });
  const archiveMeta = archiveMetaQuery.data;

  const writeupsMetaQuery = useQuery({
    queryKey: ["crypto-writeups-meta"],
    queryFn: async () => {
      const response = await fetch("/ctf/crypto-writeups-meta.json");
      if (!response.ok) throw new Error("Crypto writeups metadata unavailable");
      return (await response.json()) as WriteupsMeta;
    },
    staleTime: 10 * 60 * 1000,
  });
  const writeupsMeta = writeupsMetaQuery.data;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="mb-1 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">
            <span>Workspace</span>
            <span className="opacity-50">/</span>
            <Link to="/ctf" className="text-muted no-underline hover:text-ink">
              CTF
            </Link>
            <span className="opacity-50">/</span>
            <span>Cryptography</span>
          </div>
          <h1 className="flex items-center gap-2 text-[28px] font-semibold leading-tight text-ink">
            <Lock size={22} className="text-red" />
            Cryptography
          </h1>
          <p className="mt-1 max-w-[75ch] text-sm text-muted">
            Cryptography CTF module. Open a directory below to browse CryptoHack categories and
            challenges, archived CTF challenges, or community crypto write-ups and attack scripts.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/ctf" className="btn btn-sm no-underline">
            <ArrowLeft size={12} />
            CTF
          </Link>
        </div>
      </div>

      <section className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="section-title">Challenge Directories</h2>
            <p className="mt-0.5 text-xs text-muted">
              Directories inside the Cryptography module. More challenge directories can be added
              here later.
            </p>
          </div>
          <Pill tone="neutral">4 directories</Pill>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          <Link
            to="/ctf/categories/cryptography/cryptohack"
            className="panel card-hover group flex flex-col p-5 text-ink no-underline"
          >
            <div className="mb-3 flex items-start justify-between gap-3">
              <img
                src="/ctf/cryptohack/cryptohack-logo.png"
                alt="CryptoHack logo"
                className="h-16 w-16 flex-none rounded-2xl border border-line bg-bg object-contain shadow-[0_8px_20px_rgba(0,0,0,0.25)]"
              />
              <div className="flex flex-col items-end gap-1.5">
                <Pill tone="red">Directory</Pill>
                {meta ? (
                  <span className="text-[10px] text-muted">
                    {meta.challenges} challenges · {meta.categories} categories
                  </span>
                ) : null}
              </div>
            </div>

            <h2 className="section-title">CryptoHack</h2>
            <p className="mt-1 max-w-[85ch] text-[12px] leading-relaxed text-muted">
              CryptoHack is the cryptography challenge directory inside this module. Browse its
              categories and challenges in RedRabbit; challenge descriptions and public challenge
              files are stored locally. Use CryptoHack only when you are ready to submit a flag.
            </p>

            <div className="mt-3 flex flex-wrap gap-1.5">
              <Pill tone="neutral">{meta?.stages ?? 66} stages</Pill>
              {meta?.localFiles ? (
                <Pill tone="ok">{meta.localFiles} local files</Pill>
              ) : null}
              <Pill tone="neutral">CryptoHack source</Pill>
            </div>

            <div className="mt-4 flex items-center justify-between text-[11px] text-red">
              <span>Open CryptoHack directory</span>
              <ArrowRight
                size={13}
                className="transition group-hover:translate-x-0.5"
              />
            </div>
          </Link>

          <Link
            to="/ctf/categories/cryptography/ctf-archive"
            className="panel card-hover group flex flex-col p-5 text-ink no-underline"
          >
            <div className="mb-3 flex items-start justify-between gap-3">
              <img
                src="/ctf/cryptohack/categories/ctf-archive.png"
                alt="CTF Archive artwork"
                className="h-16 w-16 flex-none rounded-2xl border border-line bg-bg object-contain p-1 shadow-[0_8px_20px_rgba(0,0,0,0.25)]"
              />
              <div className="flex flex-col items-end gap-1.5">
                <Pill tone="red">Directory</Pill>
                {archiveMeta ? (
                  <span className="text-[10px] text-muted">
                    {archiveMeta.challenges} challenges · {archiveMeta.ctfs} CTFs
                  </span>
                ) : null}
              </div>
            </div>

            <h2 className="section-title">CTF Archive</h2>
            <p className="mt-1 max-w-[85ch] text-[12px] leading-relaxed text-muted">
              The CryptoHack CTF Archive is a collection of past cryptography CTF challenges with
              public descriptions and player release files. Browse challenges by year in RedRabbit;
              use CryptoHack only when you are ready to submit a flag.
            </p>

            <div className="mt-3 flex flex-wrap gap-1.5">
              <Pill tone="neutral">{archiveMeta?.years ?? 6} years</Pill>
              <Pill tone="ok">{archiveMeta?.static ?? 0} static</Pill>
              <Pill tone="warn">{archiveMeta?.dynamic ?? 0} dynamic</Pill>
              {archiveMeta?.localFiles ? (
                <Pill tone="ok">{archiveMeta.localFiles} local files</Pill>
              ) : null}
              <Pill tone="neutral">GitHub archive source</Pill>
            </div>

            <div className="mt-4 flex items-center justify-between text-[11px] text-red">
              <span>Open CTF Archive directory</span>
              <ArrowRight
                size={13}
                className="transition group-hover:translate-x-0.5"
              />
            </div>
          </Link>

          <Link
            to="/ctf/categories/cryptography/writeups"
            className="panel card-hover group flex flex-col p-5 text-ink no-underline"
          >
            <div className="mb-3 flex items-start justify-between gap-3">
              <span className="flex h-16 w-16 flex-none items-center justify-center rounded-2xl border border-line bg-bg text-red shadow-[0_8px_20px_rgba(0,0,0,0.25)]">
                <FileText size={26} />
              </span>
              <div className="flex flex-col items-end gap-1.5">
                <Pill tone="red">Directory</Pill>
                {writeupsMeta ? (
                  <span className="text-[10px] text-muted">
                    {writeupsMeta.entries} entries · {writeupsMeta.repos} repos
                  </span>
                ) : null}
              </div>
            </div>

            <h2 className="section-title">Crypto Write-ups</h2>
            <p className="mt-1 max-w-[85ch] text-[12px] leading-relaxed text-muted">
              Community cryptography write-ups and attack-script references synced from public
              GitHub repositories (pcw109550, sonickun, ValarDragon). Read markdown write-ups and
              download public challenge files locally.
            </p>

            <div className="mt-3 flex flex-wrap gap-1.5">
              <Pill tone="neutral">{writeupsMeta?.repos ?? 3} repositories</Pill>
              <Pill tone="neutral">{writeupsMeta?.entries ?? 0} entries</Pill>
              {writeupsMeta?.files ? (
                <Pill tone="ok">{writeupsMeta.files} local files</Pill>
              ) : null}
              <Pill tone="neutral">GitHub write-up sources</Pill>
            </div>

            <div className="mt-4 flex items-center justify-between text-[11px] text-red">
              <span>Open write-ups directory</span>
              <ArrowRight
                size={13}
                className="transition group-hover:translate-x-0.5"
              />
            </div>
          </Link>

          <Link
            to="/ctf/categories/cryptography/tools"
            className="panel card-hover group flex flex-col p-5 text-ink no-underline"
          >
            <div className="mb-3 flex items-start justify-between gap-3">
              <span className="flex h-16 w-16 flex-none items-center justify-center rounded-2xl border border-line bg-bg text-red shadow-[0_8px_20px_rgba(0,0,0,0.25)]">
                <Wrench size={26} />
              </span>
              <div className="flex flex-col items-end gap-1.5">
                <Pill tone="red">Directory</Pill>
                <span className="text-[10px] text-muted">
                  {Object.keys(CRYPTO_TOOLS).length} tools · {CRYPTO_TOOL_GROUPS.length} categories
                </span>
              </div>
            </div>

            <h2 className="section-title">Crypto Tools</h2>
            <p className="mt-1 max-w-[85ch] text-[12px] leading-relaxed text-muted">
              Curated online tools, automated cryptanalysis utilities, RSA/ECC tooling, classical
              cipher solvers, hash cracking, symbolic math, and PRNG analysis resources.
            </p>

            <div className="mt-3 flex flex-wrap gap-1.5">
              <Pill tone="neutral">{CRYPTO_TOOL_GROUPS.length} tool categories</Pill>
              <Pill tone="neutral">{Object.keys(CRYPTO_TOOLS).length} unique tools</Pill>
              <Pill tone="neutral">External resources</Pill>
            </div>

            <div className="mt-4 flex items-center justify-between text-[11px] text-red">
              <span>Open tools directory</span>
              <ArrowRight
                size={13}
                className="transition group-hover:translate-x-0.5"
              />
            </div>
          </Link>
        </div>
      </section>
    </div>
  );
}
