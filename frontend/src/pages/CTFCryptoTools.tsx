import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, ExternalLink, Search, Wrench } from "lucide-react";
import { EmptyState, Pill } from "../components/ui";
import {
  CRYPTO_TOOL_GROUPS,
  CRYPTO_TOOLS,
  cryptoToolsForGroup,
  toolHostname,
  type CryptoTool,
} from "../data/cryptoTools";

function ToolCard({ tool }: { tool: CryptoTool }) {
  return (
    <a
      href={tool.url}
      target="_blank"
      rel="noreferrer"
      className="panel card-hover group flex flex-col p-4 text-ink no-underline"
    >
      <div className="mb-1.5 flex items-start justify-between gap-2">
        <h3 className="text-[13.5px] font-semibold leading-snug text-ink transition group-hover:text-red">
          {tool.name}
        </h3>
        <ExternalLink
          size={13}
          className="mt-0.5 flex-none text-muted transition group-hover:text-red"
        />
      </div>
      <div className="mb-2">
        <Pill tone="neutral">{toolHostname(tool.url)}</Pill>
      </div>
      <p className="text-[11.5px] leading-relaxed text-muted">{tool.description}</p>
      <div className="mt-auto pt-3 text-[10.5px] text-red">
        <span className="inline-flex items-center gap-1">Open tool →</span>
      </div>
    </a>
  );
}

export default function CTFCryptoTools() {
  const [query, setQuery] = useState("");
  const totalTools = Object.keys(CRYPTO_TOOLS).length;

  const visibleGroups = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return CRYPTO_TOOL_GROUPS.map((group) => {
      const tools = cryptoToolsForGroup(group);
      const filtered = needle
        ? tools.filter((tool) =>
            `${tool.name} ${tool.description} ${tool.url} ${group.name}`
              .toLowerCase()
              .includes(needle),
          )
        : tools;
      return { group, tools: filtered };
    }).filter((item) => item.tools.length > 0);
  }, [query]);

  const visibleCount = visibleGroups.reduce((sum, item) => sum + item.tools.length, 0);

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
            <span>Tools</span>
          </div>
          <h1 className="flex items-center gap-2 text-[28px] font-semibold leading-tight text-ink">
            <Wrench size={22} className="text-red" />
            Cryptography Tools
          </h1>
          <p className="mt-1 max-w-[80ch] text-sm text-muted">
            Curated online cryptography tools, automated cryptanalysis utilities, RSA and ECC
            tooling, classical cipher solvers, hash cracking tools, symbolic solvers, and PRNG
            analysis resources.
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            <Pill tone="red">{CRYPTO_TOOL_GROUPS.length} categories</Pill>
            <Pill tone="neutral">{totalTools} unique tools</Pill>
            <Pill tone="neutral">External resources</Pill>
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

      <div className="rounded-lg border border-blue/30 bg-blue-dim/35 px-4 py-3 text-[11px] leading-relaxed text-muted">
        <span className="font-semibold text-blue">Note:</span> These tools are external resources
        maintained by their respective authors. RedRabbit is not affiliated with them and does not
        execute them — links open in a new tab. Use them only on authorized challenges and your own
        data.
      </div>

      <div className="flex flex-wrap gap-1.5">
        {CRYPTO_TOOL_GROUPS.map((group, index) => (
          <a
            key={group.id}
            href={`#tool-group-${group.id}`}
            className="rounded-full border border-line bg-panel px-3 py-1 text-[10.5px] text-muted no-underline transition hover:border-red/50 hover:text-ink"
          >
            {index + 1}. {group.name}
          </a>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex w-full max-w-xl items-center gap-2.5 rounded-full border border-line bg-panel px-4 py-2 text-muted focus-within:border-red/60">
          <Search size={15} className="flex-none opacity-80" />
          <input
            className="flex-1 bg-transparent text-sm text-ink outline-none placeholder:text-muted"
            placeholder="Search tools by name, category, or description"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            aria-label="Search cryptography tools"
          />
        </div>
        <span className="text-[11px] text-muted">
          Showing <span className="text-ink">{visibleCount}</span> tool listings
        </span>
      </div>

      {visibleCount === 0 ? (
        <EmptyState
          title="No tools match your search"
          hint="Try a different search term."
          action={
            <button type="button" className="btn btn-primary" onClick={() => setQuery("")}>
              Clear search
            </button>
          }
        />
      ) : (
        <div className="space-y-6">
          {visibleGroups.map(({ group, tools }) => (
            <section key={group.id} id={`tool-group-${group.id}`} className="scroll-mt-24 space-y-2.5">
              <div className="flex flex-wrap items-end justify-between gap-2 px-1">
                <div>
                  <h2 className="section-title">{group.name}</h2>
                  <p className="mt-0.5 text-[11.5px] text-muted">{group.description}</p>
                </div>
                <Pill tone="neutral">{tools.length} tools</Pill>
              </div>
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
                {tools.map((tool) => (
                  <ToolCard key={tool.id} tool={tool} />
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
