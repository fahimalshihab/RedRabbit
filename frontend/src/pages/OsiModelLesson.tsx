import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import type { LucideIcon } from "lucide-react";
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Circle,
  Globe,
  Layers,
  ListChecks,
  ShieldAlert,
  Table2,
} from "lucide-react";
import {
  OSI_KEY_CONCEPTS,
  OSI_LAYERS,
  OSI_LESSON,
  OSI_LAYER_BY_NUMBER,
  type OsiLayerNumber,
} from "../data/osiLesson";
import { prefersReducedMotion } from "../lib/playback";
import { useVisualProgress } from "../lib/visualProgress";
import { Pill } from "../components/ui";
import LessonControls from "../components/visual/LessonControls";
import { OsiStack, PacketBridge } from "../components/visual/OsiStack";
import LayerDetailPanel from "../components/visual/LayerDetailPanel";
import ProtocolMapping from "../components/visual/ProtocolMapping";
import {
  DecapsulationVisualizer,
  EncapsulationVisualizer,
} from "../components/visual/PacketFlowVisualizer";
import NetworkCommunicationDiagram from "../components/visual/NetworkCommunicationDiagram";
import AttackMapping from "../components/visual/AttackMapping";
import KnowledgeCheck from "../components/visual/KnowledgeCheck";
import QuickReference from "../components/visual/QuickReference";

type LessonMode =
  | "stack"
  | "encapsulation"
  | "decapsulation"
  | "website"
  | "attacks"
  | "quiz"
  | "reference";

const MODE_TABS: { id: LessonMode; label: string; icon: LucideIcon }[] = [
  { id: "stack", label: "OSI Stack", icon: Layers },
  { id: "encapsulation", label: "Encapsulation", icon: ArrowDown },
  { id: "decapsulation", label: "Decapsulation", icon: ArrowUp },
  { id: "website", label: "Website Flow", icon: Globe },
  { id: "attacks", label: "Attack Mapping", icon: ShieldAlert },
  { id: "quiz", label: "Knowledge Check", icon: ListChecks },
  { id: "reference", label: "Quick Reference", icon: Table2 },
];

export default function OsiModelLesson() {
  const visual = useVisualProgress();
  const progress = visual.progress;
  const [mode, setMode] = useState<LessonMode>("stack");
  const [selectedLayer, setSelectedLayer] = useState<OsiLayerNumber>(7);
  const [hoveredLayer, setHoveredLayer] = useState<number | null>(null);
  const [bridgePlaying, setBridgePlaying] = useState(() => !prefersReducedMotion());
  const [bridgeReplayKey, setBridgeReplayKey] = useState(0);
  const [attackSeed, setAttackSeed] = useState<string | undefined>(undefined);

  useEffect(() => {
    visual.markLayerExplored(selectedLayer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedLayer]);

  const layer = OSI_LAYER_BY_NUMBER[selectedLayer];
  const hovered = hoveredLayer ? OSI_LAYER_BY_NUMBER[hoveredLayer as OsiLayerNumber] : null;
  const checklistById = Object.fromEntries(
    progress.checklist.map((item) => [item.id, item]),
  );

  const selectLayer = (layerNumber: number) => {
    setSelectedLayer(layerNumber as OsiLayerNumber);
  };

  const openAttack = (attackId: string) => {
    setAttackSeed(attackId);
    setMode("attacks");
    document.getElementById("osi-lesson-top")?.scrollIntoView({ block: "start" });
  };

  const revisitLesson = () => {
    setMode("stack");
    setSelectedLayer(7);
    setHoveredLayer(null);
    document
      .getElementById("osi-lesson-top")
      ?.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth", block: "start" });
  };

  return (
    <div id="osi-lesson-top" className="scroll-mt-24 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-panel px-4 py-3">
        <div className="flex min-w-0 items-center gap-3">
          <Link to="/visual-learning" className="btn btn-sm no-underline">
            <ArrowLeft size={13} />
            Core Concepts
          </Link>
          <div className="hidden h-6 w-px bg-line sm:block" />
          <div className="min-w-0">
            <div className="truncate text-[13px] font-semibold text-ink">{OSI_LESSON.title}</div>
            <div className="text-[10px] text-muted">
              {OSI_LESSON.category} · Lesson {OSI_LESSON.number}
            </div>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Pill tone="warn">{OSI_LESSON.difficulty}</Pill>
          <span className="hidden text-[11px] text-muted sm:inline">{OSI_LESSON.duration}</span>
          <div className="flex items-center gap-2">
            <div className="hidden h-1.5 w-24 overflow-hidden rounded-full bg-line sm:block">
              <div
                className={`h-full ${progress.completed ? "bg-ok" : "bg-red"}`}
                style={{ width: `${progress.percent}%` }}
              />
            </div>
            <span className="mono text-[11px] text-ink-soft">
              {progress.done}/{progress.total}
            </span>
          </div>
          <button
            type="button"
            className="btn btn-sm"
            disabled
            title="No previous lesson"
            aria-label="Previous lesson"
          >
            <ChevronLeft size={13} />
            <span className="hidden sm:inline">Previous</span>
          </button>
          <button
            type="button"
            className="btn btn-sm"
            disabled
            title="Next lesson is coming soon"
            aria-label="Next lesson"
          >
            <span className="hidden sm:inline">Next</span>
            <ChevronRight size={13} />
          </button>
        </div>
      </div>

      <section className="panel p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0 flex-1">
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <Pill tone="red">{OSI_LESSON.category}</Pill>
              <Pill tone="neutral">Lesson {OSI_LESSON.number}</Pill>
              <Pill tone="warn">{OSI_LESSON.difficulty}</Pill>
              {progress.completed ? (
                <Pill tone="ok">Completed</Pill>
              ) : progress.done > 0 ? (
                <Pill tone="blue">In progress</Pill>
              ) : null}
            </div>
            <h1 className="text-[30px] font-semibold leading-tight tracking-[-0.015em] text-ink">
              {OSI_LESSON.title}
            </h1>
            <p className="mt-1 max-w-[75ch] text-sm text-muted">{OSI_LESSON.subtitle}</p>
            <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-muted">
              <span>Estimated duration: {OSI_LESSON.duration}</span>
              <span>Prerequisites: {OSI_LESSON.prerequisites}</span>
              <span>Interactive visual lesson</span>
            </div>
          </div>
          <div className="w-full max-w-[290px] rounded-xl border border-line bg-bg p-3">
            <div className="mb-2 text-[10.5px] font-semibold uppercase tracking-[0.1em] text-muted">
              Lesson objectives
            </div>
            <ul className="space-y-1">
              {OSI_LESSON.objectives.map((objective) => (
                <li key={objective} className="flex items-start gap-1.5 text-[11px] text-muted">
                  <span className="mt-1.5 h-1 w-1 flex-none rounded-full bg-red" />
                  {objective}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <div className="flex gap-1.5 overflow-x-auto rounded-xl border border-line bg-panel p-2">
        {MODE_TABS.map((tab) => {
          const active = mode === tab.id;
          const checkpointId =
            tab.id === "encapsulation"
              ? "encapsulation"
              : tab.id === "decapsulation"
                ? "decapsulation"
                : tab.id === "website"
                  ? "website"
                  : tab.id === "attacks"
                    ? "attacks"
                    : tab.id === "quiz"
                      ? "quiz"
                      : null;
          const done = checkpointId ? Boolean(checklistById[checkpointId]?.done) : false;
          return (
            <button
              key={tab.id}
              type="button"
              aria-pressed={active}
              className={`inline-flex flex-none items-center gap-2 rounded-lg border px-3 py-2 text-[12px] font-medium transition ${
                active
                  ? "border-red bg-red/[0.1] text-ink"
                  : "border-transparent text-muted hover:bg-bg hover:text-ink"
              }`}
              onClick={() => setMode(tab.id)}
            >
              <tab.icon size={14} className={active ? "text-red" : ""} />
              {tab.label}
              {done ? <CheckCircle2 size={11} className="text-ok" aria-hidden="true" /> : null}
            </button>
          );
        })}
      </div>

      {mode === "stack" ? (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-5 xl:grid-cols-[1.02fr_0.98fr]">
            <div className="space-y-4">
              <section className="panel p-5">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="section-title">Interactive OSI Stack</h2>
                    <p className="mt-0.5 text-[11px] text-muted">
                      Click a layer to inspect it. Hover for a quick description. Layer 7 is at the
                      top; Layer 1 is at the bottom.
                    </p>
                  </div>
                  <Pill tone="neutral">7 layers</Pill>
                </div>

                <div className="mb-3 min-h-[42px] rounded-lg border border-line bg-bg px-3 py-2 text-[11px] leading-relaxed text-muted">
                  {hovered ? (
                    <>
                      <span className="font-semibold text-ink">
                        Layer {hovered.number} · {hovered.name}:
                      </span>{" "}
                      {hovered.tagline}
                    </>
                  ) : (
                    <>
                      <span className="font-semibold text-ink">
                        Layer {layer.number} · {layer.name}:
                      </span>{" "}
                      {layer.tagline}
                    </>
                  )}
                </div>

                <div className="mb-4">
                  <PacketBridge
                    selectedLayer={layer}
                    playing={bridgePlaying}
                    replayKey={bridgeReplayKey}
                  />
                </div>

                <OsiStack
                  layers={OSI_LAYERS}
                  selectedLayer={selectedLayer}
                  onSelectLayer={selectLayer}
                  exploredLayers={visual.layers}
                  hoveredLayer={hoveredLayer}
                  onHoverLayer={setHoveredLayer}
                />
              </section>

              <ProtocolMapping onSelectLayer={selectLayer} />
            </div>

            <LayerDetailPanel layer={layer} onOpenAttack={openAttack} />
          </div>

          <LessonControls
            stepLabel={`Layer ${selectedLayer} of 7 (top-down)`}
            onPrev={() => selectLayer(Math.min(7, selectedLayer + 1))}
            onNext={() => selectLayer(Math.max(1, selectedLayer - 1))}
            prevDisabled={selectedLayer === 7}
            nextDisabled={selectedLayer === 1}
            onReplay={() => {
              setBridgeReplayKey((value) => value + 1);
              setBridgePlaying(true);
            }}
            onReset={() => {
              setBridgePlaying(false);
              setBridgeReplayKey((value) => value + 1);
              selectLayer(7);
            }}
            playing={bridgePlaying}
            onTogglePlay={() => setBridgePlaying((value) => !value)}
            replayLabel="Replay communication"
            resetLabel="Reset visualization"
          />
        </div>
      ) : null}

      {mode === "encapsulation" ? (
        <EncapsulationVisualizer onComplete={visual.markEncapsulationDone} />
      ) : null}

      {mode === "decapsulation" ? (
        <DecapsulationVisualizer onComplete={visual.markDecapsulationDone} />
      ) : null}

      {mode === "website" ? (
        <NetworkCommunicationDiagram
          viewedOperations={visual.websiteOperations}
          onOperationViewed={visual.markWebsiteOperation}
        />
      ) : null}

      {mode === "attacks" ? (
        <AttackMapping
          viewedAttacks={visual.attacks}
          onAttackViewed={visual.markAttackExplored}
          initialAttackId={attackSeed}
        />
      ) : null}

      {mode === "quiz" ? (
        <KnowledgeCheck
          onComplete={visual.recordQuiz}
          savedScore={visual.quizScore}
          savedTotal={visual.quizTotal}
        />
      ) : null}

      {mode === "reference" ? <QuickReference /> : null}

      <section
        className={`panel p-5 ${progress.completed ? "border-ok/45" : ""}`}
        aria-label="Lesson completion"
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="mb-1.5 flex flex-wrap items-center gap-2">
              <Pill tone={progress.completed ? "ok" : "red"}>
                {progress.completed ? "Lesson completed" : "Lesson in progress"}
              </Pill>
              <span className="text-[10.5px] uppercase tracking-wide text-muted">
                Completion status
              </span>
            </div>
            <h2 className="section-title">Lesson Completion</h2>
            <p className="mt-1 max-w-[70ch] text-[11.5px] leading-relaxed text-muted">
              Progress is stored locally in this browser. Complete every checkpoint to finish the
              lesson.
            </p>
          </div>
          <div className="text-right">
            <div className="cond text-3xl font-bold leading-none text-ink">
              {progress.percent}%
            </div>
            <div className="mt-1 text-[10.5px] text-muted">
              {progress.done}/{progress.total} checkpoints
            </div>
          </div>
        </div>

        <div className="sbar mt-3">
          <i
            className={progress.completed ? "bg-ok" : "bg-red"}
            style={{ width: `${progress.percent}%` }}
          />
        </div>

        <div className="mt-4 grid grid-cols-1 gap-5 lg:grid-cols-[1fr_1fr]">
          <div>
            <h3 className="mb-2 text-[10.5px] font-semibold uppercase tracking-[0.1em] text-muted">
              Checkpoints
            </h3>
            <ul className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
              {progress.checklist.map((item) => (
                <li
                  key={item.id}
                  className={`flex items-start gap-2 rounded-md border px-2.5 py-1.5 text-[11px] ${
                    item.done
                      ? "border-ok/30 bg-okdim/25 text-ink-soft"
                      : "border-line bg-bg text-muted"
                  }`}
                >
                  {item.done ? (
                    <CheckCircle2 size={12} className="mt-0.5 flex-none text-ok" />
                  ) : (
                    <Circle size={12} className="mt-0.5 flex-none text-muted" />
                  )}
                  <span className="min-w-0">
                    <span className="block">{item.label}</span>
                    {item.hint ? (
                      <span className="mt-0.5 block text-[10px] text-muted">{item.hint}</span>
                    ) : null}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-3">
            <div>
              <h3 className="mb-2 text-[10.5px] font-semibold uppercase tracking-[0.1em] text-muted">
                Key concepts learned
              </h3>
              <ul className="space-y-1 text-[11px] text-muted">
                {OSI_KEY_CONCEPTS.map((concept) => (
                  <li key={concept} className="flex items-start gap-1.5">
                    <span className="mt-1.5 h-1 w-1 flex-none rounded-full bg-red" />
                    {concept}
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-lg border border-line bg-bg p-3">
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span className="text-muted">Knowledge check score</span>
                <span className="mono text-ink">
                  {visual.quizCompleted && visual.quizScore !== null
                    ? `${visual.quizScore}/${visual.quizTotal}`
                    : "Not attempted"}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <button type="button" className="btn btn-primary" onClick={revisitLesson}>
                Revisit lesson
              </button>
              <Link to="/visual-learning" className="btn no-underline">
                Back to Core Concepts
              </Link>
              {progress.completed ? (
                <button
                  type="button"
                  className="btn"
                  disabled
                  title="Next Core Concepts lesson is coming soon"
                >
                  Next lesson
                  <ChevronRight size={13} />
                </button>
              ) : null}
            </div>
            <p className="text-[10.5px] text-muted">
              Next lesson: coming soon. More Core Concepts lessons will be linked here when they are
              added.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
