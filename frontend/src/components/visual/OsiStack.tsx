import type { LucideIcon } from "lucide-react";
import {
  Braces,
  Cable,
  CheckCircle2,
  ChevronRight,
  Globe,
  Laptop,
  Link2,
  Network,
  Route,
  Server,
  Shuffle,
} from "lucide-react";
import type { LayerIconKey, OsiLayer } from "../../data/osiLesson";

const LAYER_ICONS: Record<LayerIconKey, LucideIcon> = {
  application: Globe,
  presentation: Braces,
  session: Link2,
  transport: Shuffle,
  network: Route,
  datalink: Network,
  physical: Cable,
};

export function OsiStack({
  layers,
  selectedLayer,
  onSelectLayer,
  exploredLayers = [],
  hoveredLayer,
  onHoverLayer,
}: {
  layers: OsiLayer[];
  selectedLayer: number;
  onSelectLayer: (layerNumber: number) => void;
  exploredLayers?: number[];
  hoveredLayer?: number | null;
  onHoverLayer?: (layerNumber: number | null) => void;
}) {
  return (
    <div className="space-y-1.5">
      {layers.map((layer) => {
        const selected = selectedLayer === layer.number;
        const explored = exploredLayers.includes(layer.number);
        const Icon = LAYER_ICONS[layer.iconKey];
        return (
          <button
            key={layer.number}
            type="button"
            aria-pressed={selected}
            aria-label={`Layer ${layer.number} ${layer.name}`}
            onClick={() => onSelectLayer(layer.number)}
            onMouseEnter={() => onHoverLayer?.(layer.number)}
            onMouseLeave={() => onHoverLayer?.(null)}
            onFocus={() => onHoverLayer?.(layer.number)}
            onBlur={() => onHoverLayer?.(null)}
            className={`group relative flex w-full items-center gap-3 rounded-lg border px-3 py-2.5 text-left transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red ${
              selected
                ? "border-red/70 bg-red/[0.06] shadow-[0_6px_20px_rgba(224,82,69,0.12)]"
                : hoveredLayer === layer.number
                  ? "border-line bg-panel2"
                  : "border-line bg-bg hover:border-red/35 hover:bg-panel2"
            }`}
            style={{
              borderLeftWidth: "3px",
              borderLeftColor: selected ? layer.accent : `${layer.accent}66`,
            }}
          >
            <span
              className="flex h-8 w-8 flex-none items-center justify-center rounded-md border"
              style={{
                color: layer.accent,
                borderColor: `${layer.accent}55`,
                backgroundColor: `${layer.accent}12`,
              }}
            >
              <Icon size={16} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="flex flex-wrap items-center gap-1.5">
                <span className="mono text-[10px] text-muted">{layer.number}</span>
                <span className="text-[13px] font-semibold text-ink">{layer.name}</span>
                {explored ? (
                  <CheckCircle2 size={11} className="flex-none text-ok" aria-hidden="true" />
                ) : null}
              </span>
              <span className="mt-0.5 block truncate text-[11px] text-muted">
                {layer.tagline}
              </span>
            </span>
            <span className="hidden flex-none flex-col items-end gap-1 text-right sm:flex">
              <span className="mono rounded border border-line bg-panel2 px-1.5 py-0.5 text-[9.5px] text-ink-soft">
                {layer.dataUnit}
              </span>
              <span className="max-w-[150px] truncate text-[10px] text-muted">
                {layer.protocols.slice(0, 3).join(" · ")}
              </span>
            </span>
            <ChevronRight
              size={14}
              className={`flex-none transition ${selected ? "text-red" : "text-muted/60 group-hover:text-muted"}`}
            />
          </button>
        );
      })}
    </div>
  );
}

export function PacketBridge({
  selectedLayer,
  playing,
  replayKey,
}: {
  selectedLayer: OsiLayer;
  playing: boolean;
  replayKey: number;
}) {
  return (
    <div className="rounded-xl border border-line bg-bg p-3">
      <div className="flex items-center gap-3">
        <div className="flex flex-none items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-md border border-blue/30 bg-blue-dim/50 text-blue">
            <Laptop size={15} />
          </span>
          <div className="hidden leading-tight sm:block">
            <div className="text-[11.5px] font-semibold text-ink">Computer A</div>
            <div className="text-[9.5px] uppercase tracking-wide text-muted">Sender</div>
          </div>
        </div>

        <div className="relative h-12 min-w-0 flex-1 overflow-hidden rounded-lg border border-line/70 bg-panel2/50">
          <svg
            aria-hidden="true"
            className="absolute inset-0 h-full w-full text-line"
            viewBox="0 0 100 24"
            preserveAspectRatio="none"
          >
            <line
              x1="4"
              y1="12"
              x2="96"
              y2="12"
              stroke="currentColor"
              strokeWidth="1"
              strokeDasharray="2.5 3"
            />
            <circle cx="4" cy="12" r="1.5" fill="currentColor" />
            <circle cx="96" cy="12" r="1.5" fill="currentColor" />
          </svg>
          <div
            key={replayKey}
            className={`absolute top-1/2 flex -translate-y-1/2 items-center gap-1 rounded-md border px-2 py-1 text-[9.5px] font-semibold shadow-lg ${
              playing ? "packet-travel" : ""
            }`}
            style={{
              left: playing ? undefined : "50%",
              transform: playing ? "translate(-50%, -50%)" : "translate(-50%, -50%)",
              borderColor: `${selectedLayer.accent}88`,
              backgroundColor: "#1b2531",
              color: selectedLayer.accent,
              animationPlayState: playing ? "running" : "paused",
            }}
          >
            <span
              className="h-1.5 w-1.5 rounded-full"
              style={{ backgroundColor: selectedLayer.accent }}
            />
            L{selectedLayer.number} · {selectedLayer.dataUnit}
          </div>
        </div>

        <div className="flex flex-none items-center gap-2">
          <div className="hidden text-right leading-tight sm:block">
            <div className="text-[11.5px] font-semibold text-ink">Computer B</div>
            <div className="text-[9.5px] uppercase tracking-wide text-muted">Receiver</div>
          </div>
          <span className="flex h-8 w-8 items-center justify-center rounded-md border border-ok/30 bg-okdim/50 text-ok">
            <Server size={15} />
          </span>
        </div>
      </div>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[10.5px] text-muted">
        <span>
          Selected layer:{" "}
          <span className="text-ink">
            Layer {selectedLayer.number} · {selectedLayer.name}
          </span>
        </span>
        <span>
          Moving data unit: <span className="mono text-ink-soft">{selectedLayer.dataUnit}</span>
        </span>
      </div>
    </div>
  );
}
