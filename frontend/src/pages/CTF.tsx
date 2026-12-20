import { Link } from "react-router-dom";
import {
  ArrowUpRight,
  Flag,
  ListChecks,
  Trophy,
} from "lucide-react";
import { Pill } from "../components/ui";
import { CTF_CATEGORIES } from "../data/ctfCategories";

const CTF_WORKFLOW = [
  {
    step: "01",
    title: "Read & classify",
    detail: "Identify the challenge category, provided files, hints, and the expected flag format.",
  },
  {
    step: "02",
    title: "Recon & enumerate",
    detail: "Inspect the target or artifact: requests, strings, symbols, ports, metadata, and encodings.",
  },
  {
    step: "03",
    title: "Analyze or exploit",
    detail: "Build a reproducible path from the vulnerability or hidden logic to the flag.",
  },
  {
    step: "04",
    title: "Capture & verify",
    detail: "Submit only flags obtained from the authorized challenge target and confirm acceptance.",
  },
  {
    step: "05",
    title: "Document",
    detail: "Write down the steps, tools, and defensive lesson so the technique is reusable knowledge.",
  },
];

export default function CTF() {
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="mb-1 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">
            <span>Workspace</span>
            <span className="opacity-50">/</span>
            <span>CTF</span>
          </div>
          <h1 className="flex items-center gap-2 text-[28px] font-semibold leading-tight text-ink">
            <Flag size={22} className="text-red" />
            CTF
          </h1>
          <p className="mt-1 max-w-[75ch] text-sm text-muted">
            Capture The Flag practice hub for RedRabbit. Each CTF category is standalone and keeps
            its own challenges separate from the learning modules, labs, and command tools.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Pill tone="red">CTF Hub</Pill>
          <Pill tone="neutral">{CTF_CATEGORIES.length} categories</Pill>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {CTF_CATEGORIES.map((category) => {
          const content = (
            <>
              <div className="mb-3 flex items-start justify-between gap-2">
                {category.logoSrc ? (
                  <img
                    src={category.logoSrc}
                    alt="CryptoHack logo"
                    className="h-9 w-9 flex-none rounded-lg border border-line bg-bg object-contain"
                  />
                ) : (
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-line bg-bg text-red">
                    <category.icon size={17} />
                  </span>
                )}
              <Pill tone={category.status === "practice" ? "ok" : "neutral"}>
                {category.status === "practice" ? "Practice ready" : "Challenges planned"}
              </Pill>
              </div>
              <h2 className="mb-1.5 text-[15px] font-semibold leading-snug text-ink transition group-hover:text-red">
                {category.name}
              </h2>
              <p className="mb-3 text-[11.5px] leading-relaxed text-muted">
                {category.description}
              </p>
              <div className="mt-auto">
                {category.href ? (
                  <span className="btn btn-sm w-full">
                    {category.actionLabel}
                    <ArrowUpRight size={12} />
                  </span>
                ) : (
                  <span className="inline-flex w-full items-center justify-center rounded-md border border-line bg-bg px-2 py-1.5 text-[11px] text-muted">
                    Preparation resources coming soon
                  </span>
                )}
              </div>
            </>
          );

          return category.href ? (
            <Link
              key={category.id}
              to={category.href}
              className="panel card-hover group flex flex-col p-4 text-ink no-underline"
            >
              {content}
            </Link>
          ) : (
            <article key={category.id} className="panel flex flex-col p-4">
              {content}
            </article>
          );
        })}
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[1.1fr_0.9fr]">
        <section className="panel p-5">
          <div className="mb-4 flex items-center gap-2">
            <Trophy size={16} className="text-red" />
            <h2 className="section-title">CTF Challenges</h2>
          </div>
          <div className="rounded-xl border border-dashed border-line bg-bg p-6 text-center">
            <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-xl border border-line bg-panel text-red">
              <Flag size={20} />
            </div>
            <div className="text-sm font-semibold text-ink">
              No CTF challenges are configured yet
            </div>
            <p className="mx-auto mt-1 max-w-md text-xs leading-relaxed text-muted">
              RedRabbit does not have CTF challenge records in the backend yet, so no flags or fake
              challenges are shown here. When CTF challenges are added, they will appear in this
              section with category, difficulty, and progress tracking.
            </p>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              <Link to="/challenges" className="btn btn-primary btn-sm no-underline">
                Browse Modules
              </Link>
              <Link to="/labs" className="btn btn-sm no-underline">
                Open Labs
              </Link>
              <Link to="/command-playground" className="btn btn-sm no-underline">
                Command Playground
              </Link>
            </div>
          </div>
        </section>

        <section className="panel p-5">
          <div className="mb-3 flex items-center gap-2">
            <ListChecks size={16} className="text-red" />
            <h2 className="section-title">CTF Workflow</h2>
          </div>
          <ol className="space-y-2.5">
            {CTF_WORKFLOW.map((item) => (
              <li key={item.step} className="flex items-start gap-2.5">
                <span className="mono mt-0.5 flex h-6 w-6 flex-none items-center justify-center rounded-md border border-line bg-bg text-[9.5px] text-red">
                  {item.step}
                </span>
                <span className="min-w-0">
                  <span className="block text-[12px] font-semibold text-ink">{item.title}</span>
                  <span className="mt-0.5 block text-[11px] leading-relaxed text-muted">
                    {item.detail}
                  </span>
                </span>
              </li>
            ))}
          </ol>
        </section>
      </div>

      <div className="rounded-lg border border-amber/30 bg-amberdim/25 px-4 py-3 text-[11px] leading-relaxed text-muted">
        <span className="font-semibold text-amber">Ethics & scope:</span> Practice only against
        authorized CTF targets and isolated RedRabbit labs. Do not use these techniques against
        real-world systems without explicit permission.
      </div>
    </div>
  );
}
