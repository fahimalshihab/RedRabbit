import { Link } from "react-router-dom";
import {
  ArrowRight,
  BookOpen,
  Clock,
  Layers,
  MonitorPlay,
  Target,
} from "lucide-react";
import { OSI_KEY_CONCEPTS, OSI_LAYERS, OSI_LESSON } from "../data/osiLesson";
import { useVisualProgress } from "../lib/visualProgress";
import { Pill } from "../components/ui";

function StackPreview() {
  return (
    <svg
      viewBox="0 0 420 250"
      role="img"
      aria-label="Seven-layer OSI model preview"
      className="h-auto w-full"
    >
      <defs>
        <linearGradient id="stack-bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#1b2531" />
          <stop offset="100%" stopColor="#0d1117" />
        </linearGradient>
      </defs>
      <rect x="0" y="0" width="420" height="250" rx="14" fill="url(#stack-bg)" stroke="#2a3442" />
      {OSI_LAYERS.map((layer, index) => {
        const y = 14 + index * 31;
        return (
          <g key={layer.number}>
            <rect
              x="18"
              y={y}
              width="384"
              height="25"
              rx="6"
              fill={`${layer.accent}16`}
              stroke={`${layer.accent}66`}
              strokeWidth="1"
            />
            <rect x="18" y={y} width="4" height="25" rx="2" fill={layer.accent} />
            <text
              x="34"
              y={y + 16.5}
              fill={layer.accent}
              fontSize="11"
              fontWeight="700"
              fontFamily="IBM Plex Mono, monospace"
            >
              {layer.number}
            </text>
            <text
              x="54"
              y={y + 16.5}
              fill="#e6edf3"
              fontSize="11.5"
              fontWeight="600"
              fontFamily="Inter, system-ui, sans-serif"
            >
              {layer.name}
            </text>
            <text
              x="388"
              y={y + 16.5}
              textAnchor="end"
              fill="#8995a5"
              fontSize="9.5"
              fontFamily="IBM Plex Mono, monospace"
            >
              {layer.dataUnit}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

export default function VisualLearning() {
  const visual = useVisualProgress();
  const progress = visual.progress;
  const started = progress.done > 0;
  const completed = progress.completed;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="mb-1 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">
            <span>Workspace</span>
            <span className="opacity-50">/</span>
            <span>Core Concepts</span>
          </div>
          <h1 className="flex items-center gap-2 text-[28px] font-semibold leading-tight text-ink">
            <MonitorPlay size={22} className="text-red" />
            Core Concepts
          </h1>
          <p className="mt-1 max-w-[75ch] text-sm text-muted">
            Interactive, visual lessons that explain networking and security fundamentals through
            diagrams, animations, and knowledge checks.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Pill tone="red">1 lesson available</Pill>
          <Pill tone="neutral">Local progress</Pill>
        </div>
      </div>

      <Link
        to={OSI_LESSON.href}
        className="panel card-hover block overflow-hidden text-ink no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red"
      >
        <div className="grid grid-cols-1 lg:grid-cols-[1.05fr_1fr]">
          <div className="border-b border-line bg-bg p-5 lg:border-b-0 lg:border-r">
            <div className="mb-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Layers size={15} className="text-red" />
                <span className="text-[10.5px] font-semibold uppercase tracking-[0.1em] text-muted">
                  Lesson {OSI_LESSON.number} · {OSI_LESSON.category}
                </span>
              </div>
              <Pill tone="neutral">{OSI_LESSON.difficulty}</Pill>
            </div>
            <StackPreview />
          </div>

          <div className="flex flex-col p-5">
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <Pill tone="red">Networking Fundamentals</Pill>
              <Pill tone="neutral">Lesson {OSI_LESSON.number}</Pill>
              {completed ? <Pill tone="ok">Completed</Pill> : started ? <Pill tone="blue">In progress</Pill> : null}
            </div>
            <h2 className="cond text-[28px] font-bold leading-none text-ink">
              {OSI_LESSON.title}
            </h2>
            <p className="mt-2 text-[13px] leading-relaxed text-muted">{OSI_LESSON.subtitle}</p>

            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-muted">
              <span className="inline-flex items-center gap-1">
                <Clock size={11} /> {OSI_LESSON.duration}
              </span>
              <span>Prerequisites: {OSI_LESSON.prerequisites}</span>
              <span className="inline-flex items-center gap-1">
                <Target size={11} /> {OSI_LESSON.objectives.length} objectives
              </span>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
              {OSI_LESSON.objectives.slice(0, 4).map((objective) => (
                <div key={objective} className="flex items-start gap-1.5 text-[11px] text-muted">
                  <span className="mt-1.5 h-1 w-1 flex-none rounded-full bg-red" />
                  {objective}
                </div>
              ))}
            </div>

            <div className="mt-4 rounded-lg border border-line bg-bg p-3">
              <div className="mb-1.5 flex items-center justify-between text-[11px]">
                <span className="text-muted">Lesson progress</span>
                <span className="mono text-ink">
                  {progress.done}/{progress.total} · {progress.percent}%
                </span>
              </div>
              <div className="sbar">
                <i
                  className={completed ? "bg-ok" : "bg-red"}
                  style={{ width: `${progress.percent}%` }}
                />
              </div>
              {visual.quizCompleted && visual.quizScore !== null ? (
                <div className="mt-2 text-[10.5px] text-muted">
                  Knowledge check score:{" "}
                  <span className="text-ink">
                    {visual.quizScore}/{visual.quizTotal}
                  </span>
                </div>
              ) : null}
            </div>

            <div className="mt-auto flex flex-wrap items-center gap-2 pt-4">
              <span className="btn btn-primary no-underline">
                {completed ? "Revisit lesson" : started ? "Continue lesson" : "Start lesson"}
                <ArrowRight size={13} />
              </span>
              <span className="inline-flex items-center gap-1.5 text-[11px] text-muted">
                <BookOpen size={12} />
                Interactive animations, attack mapping, quiz and reference
              </span>
            </div>
          </div>
        </div>
      </Link>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1.2fr_0.8fr]">
        <section className="panel p-4">
          <h2 className="section-title mb-2">What you will understand</h2>
          <ul className="grid grid-cols-1 gap-1.5 text-[11.5px] text-muted sm:grid-cols-2">
            {OSI_KEY_CONCEPTS.map((concept) => (
              <li key={concept} className="flex items-start gap-1.5">
                <span className="mt-1.5 h-1 w-1 flex-none rounded-full bg-red" />
                {concept}
              </li>
            ))}
          </ul>
        </section>
        <section className="panel p-4 text-[11px] leading-relaxed text-muted">
          <div className="mb-1 font-semibold text-ink-soft">Progress note</div>
          Core Concepts progress is stored locally in this browser using the same localStorage
          pattern as Web study progress. It is not sent to the backend API. More Core Concepts
          lessons will appear here as they are added.
        </section>
      </div>
    </div>
  );
}
