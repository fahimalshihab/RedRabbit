import { useEffect, useRef, useState } from "react";
import { CheckCircle2, ExternalLink, Info } from "lucide-react";
import {
  OSI_LAYER_BY_NUMBER,
  WEBSITE_OPERATIONS,
  type NetworkNodeId,
  type OsiLayerNumber,
} from "../../data/osiLesson";
import { prefersReducedMotion, useStepPlayback } from "../../lib/playback";
import { Pill } from "../ui";
import LessonControls from "./LessonControls";

type NodeDef = {
  id: NetworkNodeId;
  label: string;
  sublabel: string;
  x: number;
  y: number;
};

const NODES: NodeDef[] = [
  { id: "browser", label: "Browser", sublabel: "Computer A", x: 24, y: 130 },
  { id: "dns", label: "DNS Resolver", sublabel: "example.com → IP", x: 245, y: 30 },
  { id: "router", label: "Router", sublabel: "Gateway / NAT", x: 245, y: 130 },
  { id: "network", label: "Network", sublabel: "Internet routing", x: 445, y: 130 },
  { id: "server", label: "Web Server", sublabel: "example.com", x: 690, y: 130 },
];

const NODE_BY_ID = Object.fromEntries(NODES.map((node) => [node.id, node])) as Record<
  NetworkNodeId,
  NodeDef
>;

const NODE_W = 140;
const NODE_H = 58;

function edgePath(from: NetworkNodeId, to: NetworkNodeId): string {
  const key = `${from}->${to}`;
  const paths: Record<string, string> = {
    "browser->router": "M 164 159 L 245 159",
    "router->browser": "M 245 159 L 164 159",
    "router->network": "M 385 159 L 445 159",
    "network->router": "M 445 159 L 385 159",
    "network->server": "M 585 159 L 690 159",
    "server->network": "M 690 159 L 585 159",
    "router->dns": "M 315 130 L 315 88",
    "dns->router": "M 315 88 L 315 130",
    "browser->dns": "M 164 150 C 200 100 230 59 245 59",
    "dns->browser": "M 245 59 C 230 59 200 100 164 150",
    "dns->network": "M 385 59 C 425 59 460 100 490 130",
    "network->dns": "M 490 130 C 460 100 425 59 385 59",
    "browser->server": "M 164 182 C 300 238 560 238 690 182",
    "server->browser": "M 690 182 C 560 238 300 238 164 182",
  };
  return paths[key] ?? `M 164 159 L 690 159`;
}

function NodeGlyph({ id }: { id: NetworkNodeId }) {
  if (id === "browser") {
    return (
      <g stroke="currentColor" strokeWidth="1.3" fill="none">
        <rect x="0" y="1" width="16" height="12" rx="2" />
        <line x1="0" y1="5" x2="16" y2="5" />
        <circle cx="3" cy="3" r="0.7" fill="currentColor" />
      </g>
    );
  }
  if (id === "dns") {
    return (
      <g stroke="currentColor" strokeWidth="1.4" fill="none">
        <circle cx="6.5" cy="6.5" r="4.5" />
        <line x1="10" y1="10" x2="15" y2="15" />
      </g>
    );
  }
  if (id === "router") {
    return (
      <g stroke="currentColor" strokeWidth="1.3" fill="none">
        <rect x="0" y="2" width="16" height="10" rx="2" />
        <path d="M3 7h4M9 5l2 2-2 2M13 7h-2" />
      </g>
    );
  }
  if (id === "network") {
    return (
      <g stroke="currentColor" strokeWidth="1.3" fill="none">
        <circle cx="8" cy="8" r="6" />
        <ellipse cx="8" cy="8" rx="2.4" ry="6" />
        <line x1="2" y1="8" x2="14" y2="8" />
      </g>
    );
  }
  return (
    <g stroke="currentColor" strokeWidth="1.3" fill="none">
      <rect x="1" y="0.5" width="14" height="4" rx="1" />
      <rect x="1" y="6" width="14" height="4" rx="1" />
      <rect x="1" y="11.5" width="14" height="4" rx="1" />
      <circle cx="3.5" cy="2.5" r="0.7" fill="currentColor" />
      <circle cx="3.5" cy="8" r="0.7" fill="currentColor" />
    </g>
  );
}

export default function NetworkCommunicationDiagram({
  viewedOperations,
  onOperationViewed,
}: {
  viewedOperations: string[];
  onOperationViewed: (operationId: string) => void;
}) {
  const [operationId, setOperationId] = useState(WEBSITE_OPERATIONS[0].id);
  const operation =
    WEBSITE_OPERATIONS.find((item) => item.id === operationId) ?? WEBSITE_OPERATIONS[0];
  const reducedMotion = prefersReducedMotion();
  const onOperationViewedRef = useRef(onOperationViewed);
  onOperationViewedRef.current = onOperationViewed;

  useEffect(() => {
    onOperationViewedRef.current(operation.id);
  }, [operation.id]);

  const playback = useStepPlayback(operation.steps.length, {
    autoPlay: !reducedMotion,
    intervalMs: 2300,
    resetKey: operation.id,
  });
  const step = operation.steps[Math.min(playback.step, operation.steps.length - 1)];
  const activeNodes = new Set<NetworkNodeId>([step.from, step.to]);

  return (
    <div className="space-y-4">
      <section className="panel p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="mb-1 flex flex-wrap items-center gap-2">
              <Pill tone="red">Real-world flow</Pill>
              <span className="mono rounded-md border border-line bg-bg px-2 py-0.5 text-[11px] text-ink-soft">
                https://example.com
              </span>
            </div>
            <h2 className="section-title">What happens when you open a website?</h2>
            <p className="mt-1 max-w-[75ch] text-xs leading-relaxed text-muted">
              Follow DNS resolution, TCP connection establishment, TLS negotiation, and the HTTP
              request/response — and see which OSI layers are involved in each operation.
            </p>
          </div>
          <div className="rounded-lg border border-blue/30 bg-blue-dim/40 px-3 py-2 text-[10.5px] leading-relaxed text-ink-soft">
            <span className="inline-flex items-center gap-1.5 font-semibold text-blue">
              <Info size={12} />
              Accuracy note
            </span>
            <div className="mt-0.5 max-w-[330px]">
              DNS, TCP, TLS, and HTTP are not a rigid seven-step OSI sequence. Real protocol stacks
              combine and cross conceptual OSI boundaries.
            </div>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          {WEBSITE_OPERATIONS.map((item, index) => {
            const active = item.id === operation.id;
            const viewed = viewedOperations.includes(item.id);
            return (
              <button
                key={item.id}
                type="button"
                className={`inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-left transition ${
                  active
                    ? "border-red bg-red/[0.08] text-ink"
                    : "border-line bg-bg text-muted hover:border-red/40 hover:text-ink"
                }`}
                onClick={() => setOperationId(item.id)}
              >
                <span
                  className={`mono flex h-5 w-5 items-center justify-center rounded text-[10px] ${
                    active ? "bg-red text-white" : "bg-panel2 text-muted"
                  }`}
                >
                  {index + 1}
                </span>
                <span className="leading-tight">
                  <span className="block text-[12px] font-semibold">{item.title}</span>
                  <span className="block text-[10px] text-muted">{item.short}</span>
                </span>
                {viewed ? (
                  <CheckCircle2 size={12} className="ml-1 flex-none text-ok" aria-hidden="true" />
                ) : null}
              </button>
            );
          })}
        </div>
      </section>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[1.15fr_0.85fr]">
        <section className="panel space-y-4 p-5">
          <div className="overflow-x-auto rounded-xl border border-line bg-bg p-2">
            <svg
              viewBox="0 0 860 245"
              role="img"
              aria-label={`Website communication diagram for ${operation.title}`}
              className="h-auto w-full min-w-[620px]"
            >
              <defs>
                <marker
                  id="arrow-base"
                  markerWidth="7"
                  markerHeight="7"
                  refX="6"
                  refY="3.5"
                  orient="auto"
                >
                  <path d="M0,0 L7,3.5 L0,7 Z" fill="#3a4657" />
                </marker>
                <marker
                  id="arrow-active"
                  markerWidth="7"
                  markerHeight="7"
                  refX="6"
                  refY="3.5"
                  orient="auto"
                >
                  <path d="M0,0 L7,3.5 L0,7 Z" fill="#e05245" />
                </marker>
              </defs>

              {[
                ["browser", "router"],
                ["router", "network"],
                ["network", "server"],
                ["router", "dns"],
              ].map(([from, to]) => (
                <path
                  key={`base-${from}-${to}`}
                  d={edgePath(from as NetworkNodeId, to as NetworkNodeId)}
                  fill="none"
                  stroke="#2a3442"
                  strokeWidth="1.5"
                  markerEnd="url(#arrow-base)"
                />
              ))}

              <path
                key={`active-${step.id}`}
                d={edgePath(step.from, step.to)}
                fill="none"
                stroke="#e05245"
                strokeWidth="2.4"
                markerEnd="url(#arrow-active)"
                className={playback.playing ? "osi-dash-flow" : ""}
                strokeDasharray={playback.playing ? undefined : "5 5"}
              />

              {NODES.map((node) => {
                const active = activeNodes.has(node.id);
                const color = active ? "#e05245" : "#3a4657";
                return (
                  <g key={node.id}>
                    <rect
                      x={node.x}
                      y={node.y}
                      width={NODE_W}
                      height={NODE_H}
                      rx="10"
                      fill={active ? "#241a1c" : "#161d27"}
                      stroke={color}
                      strokeWidth={active ? "1.8" : "1.2"}
                    />
                    <g
                      transform={`translate(${node.x + 12}, ${node.y + 16})`}
                      color={active ? "#e05245" : "#8995a5"}
                    >
                      <NodeGlyph id={node.id} />
                    </g>
                    <text
                      x={node.x + 36}
                      y={node.y + 25}
                      fill="#e6edf3"
                      fontSize="12"
                      fontWeight="600"
                      fontFamily="Inter, system-ui, sans-serif"
                    >
                      {node.label}
                    </text>
                    <text
                      x={node.x + 36}
                      y={node.y + 41}
                      fill="#8995a5"
                      fontSize="9.5"
                      fontFamily="Inter, system-ui, sans-serif"
                    >
                      {node.sublabel}
                    </text>
                  </g>
                );
              })}

              <text
                x="430"
                y="228"
                textAnchor="middle"
                fill="#8995a5"
                fontSize="10"
                fontFamily="Inter, system-ui, sans-serif"
              >
                {operation.title} · step {playback.step + 1} of {operation.steps.length}
              </text>
            </svg>
          </div>

          <div className="rounded-xl border border-line bg-bg p-4">
            <div className="mb-1.5 flex flex-wrap items-center gap-2">
              <span className="mono rounded-md border border-line bg-panel px-2 py-0.5 text-[10.5px] text-muted">
                Step {playback.step + 1} / {operation.steps.length}
              </span>
              <Pill tone="red">{step.label}</Pill>
              <span className="text-[10.5px] text-muted">
                {NODE_BY_ID[step.from].label} → {NODE_BY_ID[step.to].label}
              </span>
            </div>
            <p className="text-[13px] leading-relaxed text-ink-soft">{step.explanation}</p>
          </div>

          <LessonControls
            stepLabel={`Step ${playback.step + 1} of ${operation.steps.length}`}
            onPrev={playback.prev}
            onNext={playback.next}
            prevDisabled={playback.step === 0}
            nextDisabled={playback.step === operation.steps.length - 1}
            onReplay={playback.replay}
            onReset={playback.reset}
            playing={playback.playing}
            onTogglePlay={playback.togglePlay}
          />
        </section>

        <section className="panel space-y-4 p-5">
          <div>
            <div className="mb-1 flex items-center gap-2">
              <h3 className="section-title">{operation.title}</h3>
            </div>
            <p className="text-[12.5px] leading-relaxed text-muted">{operation.explanation}</p>
          </div>

          <div>
            <h3 className="mb-2 text-[10.5px] font-semibold uppercase tracking-[0.1em] text-muted">
              OSI layers involved in this operation
            </h3>
            <div className="space-y-2">
              {operation.layers.map((item) => {
                const layer = OSI_LAYER_BY_NUMBER[item.number as OsiLayerNumber];
                return (
                  <div
                    key={item.number}
                    className="rounded-lg border border-line bg-bg px-3 py-2"
                    style={{ borderLeftWidth: "3px", borderLeftColor: layer.accent }}
                  >
                    <div className="flex items-center gap-2 text-[11.5px] font-semibold text-ink">
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: layer.accent }}
                      />
                      Layer {item.number} · {layer.name}
                    </div>
                    <p className="mt-0.5 text-[11px] leading-relaxed text-muted">{item.note}</p>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="rounded-lg border border-line bg-bg p-3 text-[11px] leading-relaxed text-muted">
            <div className="mb-1 flex items-center gap-1.5 font-semibold text-ink-soft">
              <Info size={12} className="text-blue" />
              Practical networking
            </div>
            Each operation uses multiple layers. For example, an HTTP request is application data
            carried inside TLS records over TCP segments, inside IP packets, inside Ethernet frames,
            transmitted as bits. The protocol stack is layered, not a set of unrelated OSI steps.
          </div>

          <button
            type="button"
            className="btn btn-sm w-full"
            onClick={() => setOperationId(WEBSITE_OPERATIONS[0].id)}
          >
            Back to DNS resolution
            <ExternalLink size={11} />
          </button>
        </section>
      </div>
    </div>
  );
}
