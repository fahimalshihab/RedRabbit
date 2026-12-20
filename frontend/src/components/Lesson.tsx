import { Fragment, useEffect, useState, type ReactNode } from "react";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Circle,
  Info,
  ShieldAlert,
  Table2,
  Terminal,
} from "lucide-react";
import type { LessonBlock, LessonSection } from "../api/types";
import { CopyBlock } from "./ui";

function renderInline(text: string): ReactNode[] {
  return text.split(/(`[^`]+`)/g).map((part, index) => {
    if (part.startsWith("`") && part.endsWith("`") && part.length >= 2) {
      return (
        <code
          key={index}
          className="mono rounded border border-line bg-panel2 px-1.5 py-0.5 text-[0.92em] text-ink"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return <Fragment key={index}>{part}</Fragment>;
  });
}

function RichText({ text }: { text: string }) {
  const paragraphs = text.trim().split(/\n{2,}/);
  return (
    <div className="space-y-4 text-[14px] leading-7 text-[var(--ink-soft)]">
      {paragraphs.map((paragraph, pIndex) => (
        <p key={pIndex} className="m-0">
          {paragraph.split("\n").map((line, lIndex, lines) => {
            const bullet = line.match(/^\s*-\s+(.*)$/);
            return (
              <Fragment key={lIndex}>
                {bullet ? (
                  <>
                    <span className="mr-2 text-red">•</span>
                    {renderInline(bullet[1])}
                  </>
                ) : (
                  renderInline(line)
                )}
                {lIndex < lines.length - 1 ? <br /> : null}
              </Fragment>
            );
          })}
        </p>
      ))}
    </div>
  );
}

const CALLOUT_STYLES: Record<
  string,
  { color: string; icon: typeof Info; label: string }
> = {
  info: { color: "var(--blue)", icon: Info, label: "Info" },
  warning: { color: "var(--amber)", icon: AlertTriangle, label: "Warning" },
  success: { color: "var(--ok)", icon: CheckCircle2, label: "Good practice" },
  danger: { color: "var(--red)", icon: ShieldAlert, label: "Important" },
};

function CalloutBlock({
  tone,
  title,
  content,
}: {
  tone: string;
  title: string;
  content: string;
}) {
  const style = CALLOUT_STYLES[tone] ?? CALLOUT_STYLES.info;
  const Icon = style.icon;
  return (
    <div
      className="rounded-md border px-4 py-3"
      style={{
        borderColor: `color-mix(in srgb, ${style.color} 28%, var(--line))`,
        background: `color-mix(in srgb, ${style.color} 6%, var(--panel))`,
      }}
    >
      <div
        className="mb-1 flex items-center gap-2 text-xs font-semibold"
        style={{ color: style.color }}
      >
        <Icon size={14} />
        {title || style.label}
      </div>
      <div className="text-[13.5px] leading-relaxed text-[var(--ink-soft)]">
        {renderInline(content.trim())}
      </div>
    </div>
  );
}

function CommandOutput({ output }: { output: string }) {
  return (
    <div className="space-y-1.5">
      <div className="text-[10.5px] font-semibold uppercase tracking-wide text-muted">
        Expected output
      </div>
      <pre className="mono m-0 overflow-x-auto whitespace-pre-wrap break-words rounded-md border border-line bg-[#060a12] p-3.5 text-[12px] leading-relaxed text-[#dfe8f7]">
        {output.trim()}
      </pre>
    </div>
  );
}

function FlowBlock({ title, nodes }: { title: string; nodes: { label: string; detail: string }[] }) {
  return (
    <div className="space-y-2.5">
      {title ? (
        <div className="text-xs font-semibold uppercase tracking-wide text-muted">{title}</div>
      ) : null}
      <div className="flex flex-wrap items-stretch gap-2">
        {nodes.map((node, index) => (
          <div
            key={`${node.label}-${index}`}
            className="flex min-w-[160px] flex-1 basis-[170px] items-start gap-2 rounded-md border border-line/70 bg-panel2/50 p-3"
          >
            <span className="mono flex h-6 w-6 flex-none items-center justify-center rounded-md border border-red/40 bg-reddim text-[10px] font-semibold text-red">
              {String(index + 1).padStart(2, "0")}
            </span>
            <div className="min-w-0 flex-1">
              <div className="text-[12.5px] font-semibold leading-snug text-ink">{node.label}</div>
              {node.detail ? (
                <div className="mt-0.5 text-[11px] leading-relaxed text-muted">{node.detail}</div>
              ) : null}
            </div>
            {index < nodes.length - 1 ? (
              <ArrowRight size={14} className="mt-1 flex-none text-red/60" />
            ) : null}
          </div>
        ))}
      </div>
    </div>
  );
}

function DiagramBlock({
  title,
  src,
  caption,
  aspect,
  maxWidth,
}: {
  title: string;
  src: string;
  caption: string;
  aspect: string;
  maxWidth?: number | null;
}) {
  return (
    <div
      className="space-y-2.5"
      style={
        maxWidth
          ? { maxWidth: `${maxWidth}px`, marginLeft: "auto", marginRight: "auto" }
          : undefined
      }
    >
      {title ? (
        <div className="text-xs font-semibold uppercase tracking-wide text-muted">{title}</div>
      ) : null}
      <div className="overflow-hidden rounded-md border border-line/70 bg-panel2/50">
        <iframe
          title={title || "Lesson diagram"}
          src={`${src}?embed=1`}
          className="block w-full border-0"
          style={{ aspectRatio: aspect }}
          loading="lazy"
        />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11.5px] text-muted">
        {caption ? <span>{renderInline(caption)}</span> : <span />}
        <a
          href={src}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 text-red no-underline hover:underline"
        >
          Open full diagram <ArrowRight size={12} />
        </a>
      </div>
    </div>
  );
}

function LessonBlockView({ block }: { block: LessonBlock }) {
  switch (block.type) {
    case "text":
      return <RichText text={block.content} />;
    case "command":
      return (
        <div className="space-y-2">
          <CopyBlock
            label={block.label}
            command={block.command}
            description={block.description || undefined}
          />
          {block.expected_output ? <CommandOutput output={block.expected_output} /> : null}
          {block.note ? (
            <div className="flex items-start gap-2 text-[11.5px] leading-relaxed text-muted">
              <Info size={13} className="mt-0.5 flex-none text-blue" />
              <span>{renderInline(block.note)}</span>
            </div>
          ) : null}
        </div>
      );
    case "callout":
      return <CalloutBlock tone={block.tone} title={block.title} content={block.content} />;
    case "flow":
      return <FlowBlock title={block.title} nodes={block.nodes} />;
    case "diagram":
      return (
        <DiagramBlock
          title={block.title}
          src={block.src}
          caption={block.caption}
          aspect={block.aspect}
          maxWidth={block.max_width}
        />
      );
    case "checklist":
      return (
        <div>
          {block.title ? (
            <div className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-muted">
              {block.title}
            </div>
          ) : null}
          <ul className="space-y-2">
            {block.items.map((item) => (
              <li
                key={item}
                className="flex items-start gap-2.5 text-[13.5px] leading-relaxed text-[var(--ink-soft)]"
              >
                <Circle size={13} className="mt-1.5 flex-none text-ok" />
                <span>{renderInline(item)}</span>
              </li>
            ))}
          </ul>
        </div>
      );
    case "steps":
      return (
        <div className="space-y-1">
          {block.title ? (
            <div className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-muted">
              {block.title}
            </div>
          ) : null}
          <ol className="divide-y divide-line/60">
            {block.items.map((item, index) => (
              <li key={`${item.title}-${index}`} className="flex items-start gap-3 py-3.5 first:pt-0 last:pb-0">
                <span className="mono mt-0.5 flex h-6 w-6 flex-none items-center justify-center rounded-full border border-red/40 bg-reddim text-[10px] font-semibold text-red">
                  {index + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="text-[13.5px] font-semibold text-ink">{item.title}</div>
                  {item.description ? (
                    <div className="mt-1 text-[13px] leading-relaxed text-[var(--ink-soft)]">
                      {renderInline(item.description)}
                    </div>
                  ) : null}
                  {item.command ? (
                    <div className="mt-2.5">
                      <CopyBlock label="Command" command={item.command} />
                    </div>
                  ) : null}
                </div>
              </li>
            ))}
          </ol>
        </div>
      );
    case "table":
      return (
        <div className="space-y-2">
          {block.title ? (
            <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wide text-muted">
              <Table2 size={13} className="text-red" />
              {block.title}
            </div>
          ) : null}
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-[12.5px]">
              <thead>
                <tr className="border-y border-line">
                  {block.headers.map((header) => (
                    <th
                      key={header}
                      className="whitespace-nowrap px-3 py-2 text-[11px] font-semibold uppercase tracking-wide text-muted first:pl-0 last:pr-0"
                    >
                      {header}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {block.rows.map((row, rowIndex) => (
                  <tr key={rowIndex} className="border-b border-line/60 last:border-0">
                    {row.map((cell, cellIndex) => (
                      <td
                        key={cellIndex}
                        className={`px-3 py-2 align-top leading-relaxed first:pl-0 last:pr-0 ${
                          cellIndex === 0 ? "text-ink" : "text-[var(--ink-soft)]"
                        }`}
                      >
                        {renderInline(cell)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      );
    default:
      return null;
  }
}

export function substituteText(text: string, values: Record<string, string>): string {
  const keys = Object.keys(values).sort((a, b) => b.length - a.length);
  let result = text;
  for (const key of keys) {
    result = result.split(key).join(values[key]);
  }
  return result;
}

function substituteDeep(value: unknown, values: Record<string, string>): unknown {
  if (typeof value === "string") return substituteText(value, values);
  if (Array.isArray(value)) return value.map((item) => substituteDeep(item, values));
  if (value && typeof value === "object") {
    const output: Record<string, unknown> = {};
    for (const [key, item] of Object.entries(value)) {
      output[key] = substituteDeep(item, values);
    }
    return output;
  }
  return value;
}

export function resolveLessonPlaceholders(
  sections: LessonSection[],
  values: Record<string, string>,
): LessonSection[] {
  if (!Object.keys(values).length) return sections;
  return substituteDeep(sections, values) as LessonSection[];
}

export function LessonContent({
  sections,
  values = {},
  sidebarFooter,
}: {
  sections: LessonSection[];
  values?: Record<string, string>;
  sidebarFooter?: ReactNode;
}) {
  const resolved = sections.length ? resolveLessonPlaceholders(sections, values) : [];
  const idsKey = resolved.map((section) => section.id).join("|");
  const [activeId, setActiveId] = useState(resolved[0]?.id ?? "");

  useEffect(() => {
    setActiveId(resolved[0]?.id ?? "");
  }, [idsKey]);

  useEffect(() => {
    const ids = idsKey.split("|").filter(Boolean);
    if (!ids.length || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible.length > 0) {
          setActiveId(visible[0].target.id.replace(/^lesson-/, ""));
        }
      },
      { rootMargin: "-90px 0px -60% 0px", threshold: 0 },
    );
    for (const id of ids) {
      const element = document.getElementById(`lesson-${id}`);
      if (element) observer.observe(element);
    }
    return () => observer.disconnect();
  }, [idsKey]);

  if (!resolved.length) return null;

  const activeIndex = Math.max(
    0,
    resolved.findIndex((section) => section.id === activeId),
  );
  const prevSection = activeIndex > 0 ? resolved[activeIndex - 1] : null;
  const nextSection = activeIndex < resolved.length - 1 ? resolved[activeIndex + 1] : null;

  const scrollToSection = (id: string) => {
    setActiveId(id);
    document.getElementById(`lesson-${id}`)?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  };

  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_256px]">
      <div className="min-w-0">
        <nav className="mb-4 flex flex-wrap items-center gap-1.5 xl:hidden">
          {resolved.map((section) => (
            <a
              key={section.id}
              href={`#lesson-${section.id}`}
              onClick={(event) => {
                event.preventDefault();
                scrollToSection(section.id);
              }}
              className={`rounded-md border px-2.5 py-1 text-[11px] no-underline transition ${
                activeId === section.id
                  ? "border-red/60 bg-reddim text-red"
                  : "border-line bg-panel text-muted hover:border-red/50 hover:text-ink"
              }`}
            >
              {section.title.replace(/^\d+\s*·\s*/, "")}
            </a>
          ))}
        </nav>

        <article className="panel p-5 sm:p-8">
          {resolved.map((section, index) => {
            const titleMatch = section.title.match(/^(\d+\s*·)\s*(.*)$/);
            return (
              <section
                key={section.id}
                id={`lesson-${section.id}`}
                className={
                  index === 0
                    ? "scroll-mt-24"
                    : "mt-10 scroll-mt-24 border-t border-line/70 pt-10"
                }
              >
                <header className="mb-4">
                  <h2 className="cond text-[26px] font-bold leading-tight tracking-[0.01em]">
                    {titleMatch ? (
                      <>
                        <span className="mono mr-2 align-middle text-[13px] font-medium text-red">
                          {titleMatch[1]}
                        </span>
                        {titleMatch[2]}
                      </>
                    ) : (
                      section.title
                    )}
                  </h2>
                  {section.summary ? (
                    <p className="mt-1.5 max-w-[70ch] text-[13px] leading-relaxed text-muted">
                      {section.summary}
                    </p>
                  ) : null}
                </header>
                <div className="space-y-5">
                  {section.blocks.map((block, blockIndex) => (
                    <LessonBlockView
                      key={`${section.id}-${block.type}-${blockIndex}`}
                      block={block}
                    />
                  ))}
                </div>
              </section>
            );
          })}
        </article>

        <div className="mt-6 flex items-stretch justify-between gap-3 border-t border-line/70 pt-5">
          <button
            className="btn min-w-0 flex-1 justify-start text-left disabled:opacity-30"
            disabled={!prevSection}
            onClick={() => prevSection && scrollToSection(prevSection.id)}
          >
            <ChevronLeft size={16} className="flex-none" />
            <span className="min-w-0">
              <span className="block text-[10px] font-semibold uppercase tracking-wide text-muted">
                Previous
              </span>
              <span className="block truncate text-[12px]">
                {prevSection?.title.replace(/^\d+\s*·\s*/, "") ?? "—"}
              </span>
            </span>
          </button>
          <button
            className="btn min-w-0 flex-1 justify-end text-right disabled:opacity-30"
            disabled={!nextSection}
            onClick={() => nextSection && scrollToSection(nextSection.id)}
          >
            <span className="min-w-0">
              <span className="block text-[10px] font-semibold uppercase tracking-wide text-muted">
                Next
              </span>
              <span className="block truncate text-[12px]">
                {nextSection?.title.replace(/^\d+\s*·\s*/, "") ?? "—"}
              </span>
            </span>
            <ChevronRight size={16} className="flex-none" />
          </button>
        </div>
      </div>

      <aside className="hidden xl:block">
        <div className="sticky top-[76px] max-h-[calc(100vh-92px)] space-y-4 overflow-y-auto pr-1">
          <nav>
            <div className="mb-2 flex items-center justify-between gap-2 px-1">
              <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">
                Lesson contents
              </span>
              <span className="mono text-[10px] text-muted">
                {String(activeIndex + 1).padStart(2, "0")} /{" "}
                {String(resolved.length).padStart(2, "0")}
              </span>
            </div>
            <div className="sbar mb-4">
              <i
                className="bg-red"
                style={{ width: `${((activeIndex + 1) / resolved.length) * 100}%` }}
              />
            </div>
            <ol className="space-y-0.5">
              {resolved.map((section) => (
                <li key={section.id}>
                  <a
                    href={`#lesson-${section.id}`}
                    onClick={(event) => {
                      event.preventDefault();
                      scrollToSection(section.id);
                    }}
                    className={`flex items-start gap-2.5 rounded-md px-2 py-1.5 text-[12px] leading-snug no-underline transition ${
                      activeId === section.id
                        ? "bg-reddim text-red"
                        : "text-muted hover:bg-panel2 hover:text-ink"
                    }`}
                  >
                    <span
                      className={`mt-[7px] h-1.5 w-1.5 flex-none rounded-full ${
                        activeId === section.id ? "bg-red" : "bg-line"
                      }`}
                    />
                    <span>{section.title.replace(/^\d+\s*·\s*/, "")}</span>
                  </a>
                </li>
              ))}
            </ol>
          </nav>
          {sidebarFooter}
        </div>
      </aside>
    </div>
  );
}

export function LessonTerminalHint() {
  return (
    <span className="inline-flex items-center gap-1.5 text-[11px] text-muted">
      <Terminal size={12} /> Run from your own external machine
    </span>
  );
}
