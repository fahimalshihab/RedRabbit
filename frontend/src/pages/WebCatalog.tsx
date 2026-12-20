import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  ArrowUpRight,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Circle,
  ExternalLink,
  GraduationCap,
  Layers,
  Search,
  ShieldCheck,
} from "lucide-react";
import { Pill } from "../components/ui";
import {
  CategoryLogoBadge,
  WebTopicLogo,
  WebTopicLogoBadge,
} from "../components/CatalogLogo";
import { loadWebCatalog, type WebLabLevel } from "../data/webCatalog";
import { useWebProgress } from "../lib/webProgress";

const LEVELS: WebLabLevel[] = ["Apprentice", "Practitioner", "Expert"];
const SECTIONS = ["Server-side", "Client-side", "Advanced"] as const;

const levelTone = (level: WebLabLevel) => {
  if (level === "Apprentice") return "ok" as const;
  if (level === "Practitioner") return "warn" as const;
  return "red" as const;
};

const levelCounts = (labs: { level: WebLabLevel }[]) => {
  const counts = { Apprentice: 0, Practitioner: 0, Expert: 0 };
  for (const lab of labs) counts[lab.level] += 1;
  return counts;
};

function PortSwiggerCredit() {
  return (
    <div className="panel p-4 text-[11.5px] leading-relaxed text-muted">
      <span className="font-semibold text-ink">Credits:</span> Core topics, lab titles,
      difficulty levels, ordering, descriptions, and links are sourced from{" "}
      <a
        href="https://portswigger.net/web-security/all-topics"
        target="_blank"
        rel="noreferrer"
        className="text-red no-underline hover:underline"
      >
        PortSwigger Web Security Academy
      </a>
      . Burp Suite and PortSwigger are trademarks of PortSwigger Ltd. RedRabbit is an independent
      study organizer and is not affiliated with or endorsed by PortSwigger. Vendored writeups credit{" "}
      <a
        href="https://github.com/ricardojoserf/Portswigger-Labs"
        target="_blank"
        rel="noreferrer"
        className="text-red no-underline hover:underline"
      >
        ricardojoserf/Portswigger-Labs
      </a>
      ; the BSCP study path credits{" "}
      <a
        href="https://github.com/botesjuan/Burp-Suite-Certified-Practitioner-Exam-Study"
        target="_blank"
        rel="noreferrer"
        className="text-red no-underline hover:underline"
      >
        botesjuan/BSCP Exam Study
      </a>
      . Topic and category icons are vendored from open-source Iconify collections (Material Design
      Icons, Tabler Icons, and SVG Logos) under their respective licenses.
    </div>
  );
}

function ProgressToggle({
  done,
  onToggle,
  label,
  compact = false,
}: {
  done: boolean;
  onToggle: () => void;
  label: string;
  compact?: boolean;
}) {
  if (compact) {
    return (
      <button
        type="button"
        aria-label={done ? `Mark ${label} incomplete` : `Mark ${label} complete`}
        aria-pressed={done}
        title={done ? "Completed — click to undo" : "Mark complete"}
        className={`flex h-7 w-7 flex-none items-center justify-center rounded-full border transition ${
          done
            ? "border-ok bg-ok/15 text-ok"
            : "border-line bg-panel2 text-muted hover:border-red hover:text-red"
        }`}
        onClick={(event) => {
          event.stopPropagation();
          onToggle();
        }}
      >
        {done ? <CheckCircle2 size={16} /> : <Circle size={16} />}
      </button>
    );
  }
  return (
    <button
      type="button"
      aria-pressed={done}
      className={`btn no-underline ${done ? "" : "btn-primary"}`}
      onClick={onToggle}
    >
      {done ? <CheckCircle2 size={14} /> : <Circle size={14} />}
      {done ? "Completed" : "Mark complete"}
    </button>
  );
}

export default function WebCatalog({
  view,
}: {
  view: "home" | "bscp" | "topic" | "lab" | "learn";
}) {
  const { topicId, labId } = useParams<{ topicId: string; labId: string }>();
  const navigate = useNavigate();
  const progress = useWebProgress();

  const catalogQuery = useQuery({
    queryKey: ["web-catalog"],
    queryFn: loadWebCatalog,
    staleTime: 5 * 60 * 1000,
  });
  const coreTopics = catalogQuery.data?.coreTopics ?? [];
  const topics = catalogQuery.data?.topics ?? [];
  const stages = catalogQuery.data?.stages ?? [];
  const sources = catalogQuery.data?.sources ?? [];

  const [lessonHtml, setLessonHtml] = useState("");
  const [lessonError, setLessonError] = useState("");
  const [search, setSearch] = useState("");
  const [levelFilter, setLevelFilter] = useState<"All" | WebLabLevel>("All");

  const labTopic = useMemo(() => topics.find((item) => item.id === topicId), [topics, topicId]);
  const activeLab = labTopic?.labs.find((item) => item.id === labId);
  const coreTopic = useMemo(
    () => coreTopics.find((item) => item.id === topicId),
    [coreTopics, topicId],
  );
  const contentUrl = view === "learn" ? coreTopic?.lessonUrl : activeLab?.lessonUrl;

  useEffect(() => {
    if (!contentUrl) return;
    let cancelled = false;
    setLessonHtml("");
    setLessonError("");
    fetch(contentUrl)
      .then(async (res) => {
        if (!res.ok) throw new Error(`Failed to load lesson (${res.status})`);
        return res.text();
      })
      .then((text) => {
        if (!cancelled) setLessonHtml(text);
      })
      .catch((error) => {
        if (!cancelled) {
          setLessonError(error instanceof Error ? error.message : "Failed to load lesson");
        }
      });
    return () => {
      cancelled = true;
    };
  }, [contentUrl]);

  useEffect(() => {
    setSearch("");
    setLevelFilter("All");
  }, [topicId, labId, view]);

  const totalLabs = topics.reduce((sum, topic) => sum + topic.labs.length, 0);
  const totalWriteups = topics.reduce(
    (sum, topic) => sum + topic.labs.filter((lab) => lab.contentKind === "writeup").length,
    0,
  );
  const totalBriefs = totalLabs - totalWriteups;
  const totalCoreDone = coreTopics.filter((topic) => progress.isCoreDone(topic.id)).length;
  const totalLabsDone = topics.reduce(
    (sum, topic) => sum + topic.labs.filter((lab) => progress.isLabDone(lab.id)).length,
    0,
  );

  const query = search.trim().toLowerCase();
  const filteredCore = coreTopics.filter((topic) => {
    if (!query) return true;
    return (
      topic.name.toLowerCase().includes(query) ||
      topic.description.toLowerCase().includes(query) ||
      topic.section.toLowerCase().includes(query) ||
      topics
        .find((item) => item.id === topic.id)
        ?.labs.some((lab) => lab.title.toLowerCase().includes(query))
    );
  });
  const filteredTopics = topics.filter((topic) => {
    if (!query) return true;
    return (
      topic.name.toLowerCase().includes(query) ||
      topic.labs.some((lab) => lab.title.toLowerCase().includes(query))
    );
  });

  const breadcrumb = (items: { label: string; to?: string }[]) => (
    <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
      {items.map((item, index) => (
        <span key={`${item.label}-${index}`} className="inline-flex items-center gap-2">
          {index > 0 ? <span>/</span> : null}
          {item.to ? (
            <Link to={item.to} className="no-underline hover:text-red">
              {item.label}
            </Link>
          ) : (
            <span className="text-ink">{item.label}</span>
          )}
        </span>
      ))}
    </div>
  );

  if (catalogQuery.isLoading) {
    return <div className="p-6 text-sm text-muted">Loading Web catalog…</div>;
  }
  if (catalogQuery.error) {
    return (
      <div className="space-y-4">
        <div className="text-sm text-red">
          Could not load Web catalog:{" "}
          {catalogQuery.error instanceof Error ? catalogQuery.error.message : "unknown error"}
        </div>
        <Link to="/challenges" className="btn no-underline">
          <ArrowLeft size={13} />
          Back to Modules
        </Link>
      </div>
    );
  }

  if (view === "learn") {
    if (!coreTopic) {
      return (
        <div className="space-y-4">
          <div className="text-sm text-muted">Core learning topic not found.</div>
          <Link to="/challenges/categories/web" className="btn no-underline">
            <ArrowLeft size={13} />
            Back to Web
          </Link>
        </div>
      );
    }
    const practiceTopic = topics.find((item) => item.id === coreTopic.id);
    const done = progress.isCoreDone(coreTopic.id);
    return (
      <div className="space-y-5">
        {breadcrumb([
          { label: "Modules", to: "/challenges" },
          { label: "Web", to: "/challenges/categories/web" },
          { label: "Core Learning" },
          { label: coreTopic.name },
        ])}
        <section className="panel flex flex-wrap items-start justify-between gap-4 p-5">
          <div className="flex min-w-0 flex-1 items-start gap-3">
            <WebTopicLogoBadge topicId={coreTopic.id} size={48} label={coreTopic.name} className="mt-0.5" />
            <div className="min-w-0 flex-1">
              <div className="mb-2 flex flex-wrap items-center gap-2">
                <Pill tone="red">{coreTopic.section}</Pill>
                <Pill tone="neutral">Core lesson</Pill>
                {done ? <Pill tone="ok">Completed</Pill> : null}
                {practiceTopic ? (
                  <Pill tone="ok">{practiceTopic.labs.length} practice labs</Pill>
                ) : null}
              </div>
              <h1 className="hero-title mb-1">{coreTopic.name}</h1>
              <p className="max-w-[75ch] text-sm text-muted">{coreTopic.description}</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link to="/challenges/categories/web" className="btn no-underline">
              <ArrowLeft size={13} />
              Back to Web
            </Link>
            <ProgressToggle
              done={done}
              onToggle={() => progress.toggleCore(coreTopic.id)}
              label={coreTopic.name}
            />
            {practiceTopic && practiceTopic.labs.length > 0 ? (
              <button
                type="button"
                className="btn btn-primary no-underline"
                onClick={() => navigate(`/challenges/categories/web/topics/${coreTopic.id}`)}
              >
                Practice Labs
                <ArrowUpRight size={13} />
              </button>
            ) : null}
          </div>
        </section>
        <article className="panel p-5">
          {lessonError ? (
            <div className="text-sm text-red">Could not load core lesson: {lessonError}</div>
          ) : lessonHtml ? (
            <div dangerouslySetInnerHTML={{ __html: lessonHtml }} />
          ) : (
            <div className="text-sm text-muted">Loading core lesson…</div>
          )}
        </article>
        <PortSwiggerCredit />
      </div>
    );
  }

  if (view === "lab") {
    if (!labTopic || !activeLab) {
      return (
        <div className="space-y-4">
          <div className="text-sm text-muted">Web lab not found.</div>
          <Link to="/challenges/categories/web" className="btn no-underline">
            <ArrowLeft size={13} />
            Back to Web
          </Link>
        </div>
      );
    }
    const labIndex = labTopic.labs.findIndex((item) => item.id === activeLab.id);
    const previousLab = labIndex > 0 ? labTopic.labs[labIndex - 1] : null;
    const nextLab = labIndex < labTopic.labs.length - 1 ? labTopic.labs[labIndex + 1] : null;
    const done = progress.isLabDone(activeLab.id);
    return (
      <div className="space-y-5">
        {breadcrumb([
          { label: "Modules", to: "/challenges" },
          { label: "Web", to: "/challenges/categories/web" },
          { label: labTopic.name, to: `/challenges/categories/web/topics/${labTopic.id}` },
          { label: activeLab.title },
        ])}
        <section className="panel flex flex-wrap items-start justify-between gap-4 p-5">
          <div className="min-w-0 flex-1">
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <Pill tone={levelTone(activeLab.level)}>{activeLab.level}</Pill>
              <Pill tone={activeLab.contentKind === "writeup" ? "live" : "neutral"}>
                {activeLab.contentKind === "writeup" ? "In-tool writeup" : "Lab brief"}
              </Pill>
              <Pill tone="neutral">
                <WebTopicLogo topicId={labTopic.id} size={12} label={labTopic.name} />
                {labTopic.name}
              </Pill>
              {done ? <Pill tone="ok">Completed</Pill> : null}
            </div>
            <h1 className="hero-title mb-1">{activeLab.title}</h1>
            <p className="text-xs text-muted">
              Lesson and walkthrough are stored inside RedRabbit. Only the hosted lab is external.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link
              to={`/challenges/categories/web/topics/${labTopic.id}`}
              className="btn no-underline"
            >
              <ArrowLeft size={13} />
              Back to {labTopic.name}
            </Link>
            <ProgressToggle
              done={done}
              onToggle={() => progress.toggleLab(activeLab.id)}
              label={activeLab.title}
            />
            <a
              href={activeLab.url}
              target="_blank"
              rel="noreferrer"
              className="btn btn-primary no-underline"
            >
              Open Lab
              <ExternalLink size={13} />
            </a>
          </div>
        </section>

        {activeLab.contentKind === "brief" ? (
          <div className="rounded-lg border border-line bg-panel2 px-4 py-3 text-xs text-muted">
            This lab does not have a bundled community writeup yet, so RedRabbit shows a short
            PortSwigger lab brief and study checklist instead. Use the Open Lab button when you are
            ready to launch the hosted instance.
          </div>
        ) : null}

        <article className="panel p-5">
          {lessonError ? (
            <div className="text-sm text-red">Could not load lesson: {lessonError}</div>
          ) : lessonHtml ? (
            <div dangerouslySetInnerHTML={{ __html: lessonHtml }} />
          ) : (
            <div className="text-sm text-muted">Loading lesson…</div>
          )}
        </article>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {previousLab ? (
            <Link
              to={`/challenges/categories/web/topics/${labTopic.id}/labs/${previousLab.id}`}
              className="panel flex items-center gap-3 p-4 no-underline transition hover:border-red"
            >
              <ChevronLeft size={18} className="flex-none text-muted" />
              <span className="min-w-0">
                <span className="block text-[11px] uppercase tracking-wide text-muted">
                  Previous lab
                </span>
                <span className="line-clamp-1 text-sm font-medium text-ink">
                  {previousLab.title}
                </span>
              </span>
            </Link>
          ) : (
            <div />
          )}
          {nextLab ? (
            <Link
              to={`/challenges/categories/web/topics/${labTopic.id}/labs/${nextLab.id}`}
              className="panel flex items-center justify-end gap-3 p-4 text-right no-underline transition hover:border-red"
            >
              <span className="min-w-0">
                <span className="block text-[11px] uppercase tracking-wide text-muted">
                  Next lab
                </span>
                <span className="line-clamp-1 text-sm font-medium text-ink">{nextLab.title}</span>
              </span>
              <ChevronRight size={18} className="flex-none text-muted" />
            </Link>
          ) : null}
        </div>
        <PortSwiggerCredit />
      </div>
    );
  }

  if (view === "topic") {
    const topic = labTopic;
    if (!topic) {
      return (
        <div className="space-y-4">
          <div className="text-sm text-muted">Web topic not found.</div>
          <Link to="/challenges/categories/web" className="btn no-underline">
            <ArrowLeft size={13} />
            Back to Web
          </Link>
        </div>
      );
    }
    const counts = levelCounts(topic.labs);
    const doneCount = topic.labs.filter((lab) => progress.isLabDone(lab.id)).length;
    const filteredLabs = topic.labs.filter((lab) => {
      if (levelFilter !== "All" && lab.level !== levelFilter) return false;
      if (!query) return true;
      return (
        lab.title.toLowerCase().includes(query) ||
        lab.level.toLowerCase().includes(query) ||
        lab.contentKind.toLowerCase().includes(query)
      );
    });
    return (
      <div className="space-y-5">
        {breadcrumb([
          { label: "Modules", to: "/challenges" },
          { label: "Web", to: "/challenges/categories/web" },
          { label: topic.name },
        ])}
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="flex items-start gap-3">
            <WebTopicLogoBadge topicId={topic.id} size={48} label={topic.name} className="mt-0.5" />
            <div>
              <h1 className="hero-title">{topic.name}</h1>
              <p className="max-w-[75ch] text-sm text-muted">
                PortSwigger Web Security Academy labs for {topic.name}, ordered Apprentice →
                Practitioner → Expert. Click a lab to open its in-tool lesson/writeup; use Open Lab
                only when you want to launch the hosted PortSwigger instance.
              </p>
            </div>
          </div>
          <div className="text-right">
            <div className="cond text-3xl font-bold leading-none">
              {doneCount}
              <span className="text-lg text-muted">/{topic.labs.length}</span>
            </div>
            <div className="mt-1 text-xs text-muted">Labs done</div>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
          <Pill tone="ok">{counts.Apprentice} Apprentice</Pill>
          <Pill tone="warn">{counts.Practitioner} Practitioner</Pill>
          <Pill tone="red">{counts.Expert} Expert</Pill>
          <Link to="/challenges/categories/web" className="btn btn-sm no-underline">
            <ArrowLeft size={11} />
            Back to Web
          </Link>
          <Link
            to={`/challenges/categories/web/learn/${topic.id}`}
            className="btn btn-sm no-underline"
          >
            <BookOpen size={11} />
            Read Core Lesson
          </Link>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex w-full max-w-md items-center gap-2.5 rounded-full border border-line bg-panel px-4 py-2 text-muted focus-within:border-red/70">
            <Search size={15} className="flex-none opacity-80" />
            <input
              className="flex-1 bg-transparent text-sm text-ink outline-none placeholder:text-muted"
              placeholder={`Search ${topic.name} labs`}
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              aria-label={`Search ${topic.name} labs`}
            />
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {(["All", ...LEVELS] as const).map((level) => (
              <button
                key={level}
                type="button"
                className={`rounded-md border px-2.5 py-1 text-[11px] transition ${
                  levelFilter === level
                    ? "border-red bg-reddim text-red"
                    : "border-line bg-panel2 text-muted hover:text-ink"
                }`}
                onClick={() => setLevelFilter(level)}
              >
                {level}
              </button>
            ))}
          </div>
        </div>

        {LEVELS.map((level) => {
          const labs = filteredLabs.filter((lab) => lab.level === level);
          if (!labs.length) return null;
          return (
            <section key={level} className="space-y-2.5">
              <div className="flex items-center gap-2">
                <Pill tone={levelTone(level)}>{level}</Pill>
                <span className="text-xs text-muted">{labs.length} labs shown</span>
              </div>
              <div className="space-y-2">
                {labs.map((lab) => {
                  const done = progress.isLabDone(lab.id);
                  return (
                    <article
                      key={lab.id}
                      onClick={() =>
                        navigate(`/challenges/categories/web/topics/${topic.id}/labs/${lab.id}`)
                      }
                      className="panel card-hover flex cursor-pointer flex-wrap items-center justify-between gap-3 px-4 py-3"
                    >
                      <div className="flex min-w-0 flex-1 items-center gap-3">
                        <ProgressToggle
                          compact
                          done={done}
                          label={lab.title}
                          onToggle={() => progress.toggleLab(lab.id)}
                        />
                        <div className="min-w-0 flex-1">
                          <h2
                            className={`text-sm font-semibold leading-snug ${
                              done ? "text-muted" : "text-ink"
                            }`}
                          >
                            {lab.title}
                          </h2>
                          <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-muted">
                            <span>{lab.level}</span>
                            <span>·</span>
                            <span>{lab.contentKind === "writeup" ? "writeup" : "lab brief"}</span>
                            {done ? (
                              <>
                                <span>·</span>
                                <span className="text-ok">completed</span>
                              </>
                            ) : null}
                          </div>
                        </div>
                      </div>
                      <div
                        className="flex flex-wrap items-center gap-2"
                        onClick={(event) => event.stopPropagation()}
                      >
                        <button
                          type="button"
                          className="btn btn-sm no-underline"
                          onClick={() =>
                            navigate(
                              `/challenges/categories/web/topics/${topic.id}/labs/${lab.id}`,
                            )
                          }
                        >
                          <BookOpen size={11} />
                          Open Lesson
                        </button>
                        <a
                          href={lab.url}
                          target="_blank"
                          rel="noreferrer"
                          className="btn btn-sm no-underline"
                        >
                          Open Lab
                          <ExternalLink size={11} />
                        </a>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          );
        })}
        {filteredLabs.length === 0 ? (
          <div className="panel p-6 text-center text-sm text-muted">
            No labs match your search/filter.
          </div>
        ) : null}
        <PortSwiggerCredit />
      </div>
    );
  }

  if (view === "bscp") {
    return (
      <div className="space-y-5">
        {breadcrumb([
          { label: "Modules", to: "/challenges" },
          { label: "Web", to: "/challenges/categories/web" },
          { label: "BSCP Exam Path" },
        ])}
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="hero-title">BSCP Exam Study Path</h1>
            <p className="max-w-[75ch] text-sm text-muted">
              A practical order from the Burp Suite Certified Practitioner study notes: enumerate
              first, get a foothold, escalate to admin, then exfiltrate data. Each stage links to the
              matching PortSwigger topic labs in this catalog.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link to="/challenges/categories/web" className="btn no-underline">
              <ArrowLeft size={13} />
              Back to Web
            </Link>
            <a
              href="https://github.com/botesjuan/Burp-Suite-Certified-Practitioner-Exam-Study"
              target="_blank"
              rel="noreferrer"
              className="btn no-underline"
            >
              Open BSCP Notes
              <ExternalLink size={12} />
            </a>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {stages.map((stage, stageIndex) => {
            const stageTopics = stage.topicIds
              .map((id) => topics.find((topic) => topic.id === id))
              .filter((topic): topic is NonNullable<typeof topic> => Boolean(topic));
            const stageLabs = stageTopics.reduce((sum, topic) => sum + topic.labs.length, 0);
            const stageDone = stageTopics.reduce(
              (sum, topic) =>
                sum + topic.labs.filter((lab) => progress.isLabDone(lab.id)).length,
              0,
            );
            return (
              <section key={stage.id} className="panel flex flex-col p-5">
                <div className="mb-2 flex flex-wrap items-center gap-2">
                  <span className="flex h-7 w-7 items-center justify-center rounded-md bg-reddim text-xs font-bold text-red">
                    {stageIndex + 1}
                  </span>
                  <Pill tone="red">{stage.stage}</Pill>
                  <Pill tone="neutral">{stageLabs} labs</Pill>
                  <Pill tone="ok">
                    {stageDone}/{stageLabs} done
                  </Pill>
                </div>
                <h2 className="mb-1.5 text-lg font-semibold">{stage.title}</h2>
                <p className="mb-4 text-xs leading-relaxed text-muted">{stage.summary}</p>
                <div className="mb-4 flex flex-wrap gap-1.5">
                  {stageTopics.map((topic) => (
                    <button
                      key={topic.id}
                      type="button"
                      className="inline-flex items-center gap-1 rounded-md border border-line bg-panel2 px-2 py-1 text-[11px] text-ink transition hover:border-red hover:text-red"
                      onClick={() =>
                        navigate(`/challenges/categories/web/topics/${topic.id}`)
                      }
                    >
                      <WebTopicLogo topicId={topic.id} size={13} label={topic.name} />
                      {topic.name}
                      <span className="text-muted">({topic.labs.length})</span>
                    </button>
                  ))}
                </div>
                <a
                  href={stage.repoUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-auto inline-flex items-center gap-1 text-xs text-red no-underline hover:underline"
                >
                  Study notes for this stage
                  <ExternalLink size={11} />
                </a>
              </section>
            );
          })}
        </div>
        <PortSwiggerCredit />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {breadcrumb([{ label: "Modules", to: "/challenges" }, { label: "Web" }])}

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex items-start gap-3">
          <CategoryLogoBadge categoryId="web" size={48} className="mt-0.5" />
          <div>
            <h1 className="hero-title">Web Security</h1>
            <p className="max-w-[75ch] text-sm text-muted">
              Start with the core theory lessons from PortSwigger Web Security Academy, then practise
              the matching Apprentice → Practitioner → Expert labs. Lessons and writeups are stored
              inside RedRabbit; only Open Lab goes to the hosted PortSwigger instance.
            </p>
          </div>
        </div>
        <div className="text-right">
          <div className="cond text-3xl font-bold leading-none">{totalLabs}</div>
          <div className="mt-1 text-xs text-muted">PortSwigger labs</div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
        <Pill tone="red">{coreTopics.length} core topics</Pill>
        <Pill tone="neutral">{topics.length} lab topics</Pill>
        <Pill tone="neutral">{totalLabs} labs</Pill>
        <Pill tone="ok">{totalWriteups} writeups</Pill>
        <Pill tone="neutral">{totalBriefs} briefs</Pill>
        <Pill tone="live">
          {totalCoreDone}/{coreTopics.length} core done
        </Pill>
        <Pill tone="live">
          {totalLabsDone}/{totalLabs} labs done
        </Pill>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {sources.map((source) => (
          <a
            key={source.url}
            href={source.url}
            target="_blank"
            rel="noreferrer"
            className="btn btn-sm no-underline"
          >
            {source.label}
            <ExternalLink size={11} />
          </a>
        ))}
      </div>

      <div className="flex justify-center">
        <div className="flex w-full max-w-xl items-center gap-2.5 rounded-full border border-line bg-panel px-5 py-2.5 text-muted focus-within:border-red/70">
          <Search size={16} className="flex-none opacity-80" />
          <input
            className="flex-1 bg-transparent text-sm text-ink outline-none placeholder:text-muted"
            placeholder="Search core topics and labs"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            aria-label="Search Web topics and labs"
          />
        </div>
      </div>

      <div className="space-y-5">
        <div>
          <div className="mb-2 flex items-center gap-2">
            <BookOpen size={16} className="text-red" />
            <h2 className="section-title">Core Learning</h2>
          </div>
          <p className="text-xs text-muted">
            Read the concepts first, then practise the matching labs below.
          </p>
        </div>
        {SECTIONS.map((section) => {
          const items = filteredCore.filter((topic) => topic.section === section);
          if (!items.length) return null;
          return (
            <div key={section} className="space-y-2.5">
              <div className="flex items-center gap-2">
                <Pill
                  tone={
                    section === "Server-side"
                      ? "blue"
                      : section === "Client-side"
                        ? "warn"
                        : "red"
                  }
                >
                  {section}
                </Pill>
                <span className="text-xs text-muted">{items.length} topics</span>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {items.map((topic) => {
                  const labTopicMatch = topics.find((item) => item.id === topic.id);
                  const done = progress.isCoreDone(topic.id);
                  return (
                    <article
                      key={topic.id}
                      role="button"
                      tabIndex={0}
                      aria-label={`Open core lesson for ${topic.name}`}
                      onClick={() => navigate(`/challenges/categories/web/learn/${topic.id}`)}
                      onKeyDown={(event) => {
                        if (event.key === "Enter" || event.key === " ") {
                          event.preventDefault();
                          navigate(`/challenges/categories/web/learn/${topic.id}`);
                        }
                      }}
                      className="panel card-hover flex cursor-pointer flex-col p-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red"
                    >
                      <div className="mb-2 flex items-start justify-between gap-2">
                        <WebTopicLogoBadge topicId={topic.id} size={34} label={topic.name} />
                        <div className="flex items-center gap-1.5">
                          {done ? <CheckCircle2 size={16} className="flex-none text-ok" /> : null}
                          <span className="mono text-[11px] text-muted">
                            {labTopicMatch ? `${labTopicMatch.labs.length} labs` : ""}
                          </span>
                        </div>
                      </div>
                      <h3 className="mb-1.5 text-[15px] font-semibold leading-snug text-ink">
                        {topic.name}
                      </h3>
                      <p className="mb-3 line-clamp-3 text-xs leading-relaxed text-muted">
                        {topic.description}
                      </p>
                      <div className="mt-auto flex items-center justify-between text-xs text-muted">
                        <span>{done ? "Completed — read again" : "Read core lesson"}</span>
                        <ArrowUpRight size={13} />
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          );
        })}
        {filteredCore.length === 0 ? (
          <div className="panel p-5 text-center text-sm text-muted">
            No core topics match your search.
          </div>
        ) : null}
      </div>

      <button
        type="button"
        onClick={() => navigate("/challenges/categories/web/bscp")}
        className="panel card-hover flex w-full items-center gap-4 p-5 text-left"
      >
        <span className="flex h-12 w-12 flex-none items-center justify-center rounded-xl border border-line bg-panel2 text-red">
          <GraduationCap size={24} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-base font-semibold text-ink">BSCP Exam Study Path</span>
          <span className="mt-0.5 block text-xs leading-relaxed text-muted">
            Scanning → Foothold → Privilege Escalation → Data Exfiltration, with the matching labs
            from the BSCP study notes.
          </span>
        </span>
        <ArrowUpRight size={16} className="flex-none text-muted" />
      </button>

      <div>
        <div className="mb-3 flex items-center gap-2">
          <Layers size={16} className="text-red" />
          <h2 className="section-title">Labs by Topic</h2>
        </div>
        {filteredTopics.length === 0 ? (
          <div className="panel p-5 text-center text-sm text-muted">
            No lab topics match your search.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {filteredTopics.map((topic, index) => {
              const counts = levelCounts(topic.labs);
              const doneCount = topic.labs.filter((lab) => progress.isLabDone(lab.id)).length;
              return (
                <article
                  key={topic.id}
                  role="button"
                  tabIndex={0}
                  aria-label={`Open ${topic.name} labs`}
                  onClick={() =>
                    navigate(`/challenges/categories/web/topics/${topic.id}`)
                  }
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      navigate(`/challenges/categories/web/topics/${topic.id}`);
                    }
                  }}
                  className="panel card-hover flex cursor-pointer flex-col p-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red"
                >
                  <div className="mb-2 flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <WebTopicLogoBadge topicId={topic.id} size={36} label={topic.name} />
                      <span className="mono text-[11px] text-muted">
                        {String(index + 1).padStart(2, "0")}
                      </span>
                    </div>
                    <span className="mono text-xs text-muted">
                      {doneCount}/{topic.labs.length} done
                    </span>
                  </div>
                  <h3 className="mb-2 text-[15px] font-semibold leading-snug text-ink">
                    {topic.name}
                  </h3>
                  <div className="mb-3 flex flex-wrap gap-1.5">
                    {counts.Apprentice > 0 ? (
                      <Pill tone="ok">{counts.Apprentice} Apprentice</Pill>
                    ) : null}
                    {counts.Practitioner > 0 ? (
                      <Pill tone="warn">{counts.Practitioner} Practitioner</Pill>
                    ) : null}
                    {counts.Expert > 0 ? <Pill tone="red">{counts.Expert} Expert</Pill> : null}
                  </div>
                  <div className="mt-auto flex items-center justify-between text-xs text-muted">
                    <span>Open ordered labs</span>
                    <ShieldCheck size={14} className="text-muted" />
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
      <PortSwiggerCredit />
    </div>
  );
}
