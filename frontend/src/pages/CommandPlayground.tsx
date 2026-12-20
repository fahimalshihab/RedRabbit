import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Search, SquareTerminal } from "lucide-react";
import { apiGet } from "../api/client";
import type { ChallengeDetail, ChallengeSummary } from "../api/types";
import {
  CopyBlock,
  EmptyState,
  ErrorBox,
  Pill,
  Skeleton,
  difficultyTone,
} from "../components/ui";

type PlaygroundCommand = {
  label: string;
  command: string;
  description: string;
  source: string;
};

export default function CommandPlayground() {
  const [selectedId, setSelectedId] = useState("");
  const [query, setQuery] = useState("");

  const challengesQuery = useQuery({
    queryKey: ["challenges"],
    queryFn: () => apiGet<ChallengeSummary[]>("/challenges"),
  });
  const challenges = challengesQuery.data ?? [];

  useEffect(() => {
    if (!selectedId && challenges.length) {
      const preferred =
        challenges.find((item) => item.image_ready) ?? challenges[0];
      setSelectedId(preferred.id);
    }
  }, [challenges, selectedId]);

  const detailQuery = useQuery({
    queryKey: ["challenge", selectedId],
    queryFn: () => apiGet<ChallengeDetail>(`/challenges/${selectedId}`),
    enabled: Boolean(selectedId),
  });
  const detail = detailQuery.data;
  const selectedChallenge = challenges.find((item) => item.id === selectedId);

  const commands = useMemo<PlaygroundCommand[]>(() => {
    if (!detail) return [];
    const out: PlaygroundCommand[] = [];
    const seen = new Set<string>();
    const add = (label: string, command: string, description: string, source: string) => {
      const value = command.trim();
      if (!value || seen.has(value)) return;
      seen.add(value);
      out.push({ label, command: value, description, source });
    };
    for (const item of detail.suggested_commands ?? []) {
      add(
        item.label || "Suggested command",
        item.command,
        item.description ?? "",
        "Suggested commands",
      );
    }
    for (const section of detail.lessons ?? []) {
      for (const block of section.blocks ?? []) {
        if (block.type === "command") {
          add(
            block.label || "Lesson command",
            block.command,
            block.description ?? "",
            section.title,
          );
        }
      }
    }
    return out;
  }, [detail]);

  const filtered = useMemo(() => {
    const value = query.trim().toLowerCase();
    if (!value) return commands;
    return commands.filter((item) =>
      `${item.label} ${item.command} ${item.description} ${item.source}`
        .toLowerCase()
        .includes(value),
    );
  }, [commands, query]);

  const loading = challengesQuery.isLoading || (detailQuery.isLoading && Boolean(selectedId));

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="mb-1 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">
            <span>Operations</span>
            <span className="opacity-50">/</span>
            <span>Command Playground</span>
          </div>
          <h1 className="flex items-center gap-2 text-[28px] font-semibold leading-tight text-ink">
            <SquareTerminal size={22} className="text-red" />
            Command Playground
          </h1>
          <p className="mt-1 max-w-[75ch] text-sm text-muted">
            Search command templates from the real challenge manifests and lessons. Copy any command
            and run it from your own external attack machine — RedRabbit never executes learner
            commands.
          </p>
        </div>
        <Pill tone="neutral">{commands.length} commands</Pill>
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[340px_1fr]">
        <aside className="panel space-y-3 p-4">
          <label className="block text-[11px] font-semibold uppercase tracking-wide text-muted">
            Challenge
            <select
              className="input mt-1"
              value={selectedId}
              onChange={(event) => {
                setSelectedId(event.target.value);
                setQuery("");
              }}
            >
              {challenges.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
          </label>

          {selectedChallenge ? (
            <div className="space-y-2 rounded-lg border border-line bg-bg p-3">
              <div className="flex flex-wrap items-center gap-1.5">
                <Pill tone={difficultyTone(selectedChallenge.difficulty)}>
                  {selectedChallenge.difficulty}
                </Pill>
                <Pill tone="neutral">{selectedChallenge.category}</Pill>
                <Pill tone="neutral">{selectedChallenge.estimated_minutes} min</Pill>
              </div>
              <p className="text-[11.5px] leading-relaxed text-muted">
                {selectedChallenge.description}
              </p>
              <div className="mono text-[10.5px] text-muted">
                {selectedChallenge.id}
              </div>
            </div>
          ) : null}

          <div className="rounded-lg border border-line bg-bg p-3 text-[11px] leading-relaxed text-muted">
            Commands are templates from the local challenge catalog. Use the connection details in
            your Lab Workspace to substitute host, port, and target values.
          </div>
        </aside>

        <section className="min-w-0 space-y-4">
          <div className="flex items-center gap-2.5 rounded-full border border-line bg-panel px-4 py-2 text-muted focus-within:border-red/60">
            <Search size={15} className="flex-none opacity-80" />
            <input
              className="flex-1 bg-transparent text-sm text-ink outline-none placeholder:text-muted"
              placeholder="Filter commands by tool, label, or text"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              aria-label="Filter commands"
            />
          </div>

          {challengesQuery.error || detailQuery.error ? (
            <ErrorBox
              message={
                (challengesQuery.error ?? detailQuery.error) instanceof Error
                  ? ((challengesQuery.error ?? detailQuery.error) as Error).message
                  : "Failed to load command catalog"
              }
            />
          ) : null}

          {loading ? (
            <div className="space-y-2">
              <Skeleton className="h-[82px]" />
              <Skeleton className="h-[82px]" />
              <Skeleton className="h-[82px]" />
            </div>
          ) : !selectedId || challenges.length === 0 ? (
            <EmptyState
              title="No challenge commands available"
              hint="Challenge manifests provide command templates when the challenge catalog is loaded."
            />
          ) : filtered.length === 0 ? (
            <EmptyState
              title="No matching commands"
              hint="Try a different search term, or select another challenge."
            />
          ) : (
            <div className="space-y-2.5">
              {filtered.map((item) => (
                <div key={item.command} className="space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 px-0.5">
                    <span className="text-[12px] font-semibold text-ink">{item.label}</span>
                    <Pill tone="neutral">{item.source}</Pill>
                  </div>
                  <CopyBlock
                    label={item.label}
                    command={item.command}
                    description={item.description}
                  />
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
