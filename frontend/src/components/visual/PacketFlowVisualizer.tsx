import { ArrowDown, ArrowUp, CheckCircle2, Info } from "lucide-react";
import {
  DECAPSULATION_STEPS,
  ENCAPSULATION_STEPS,
  OSI_LAYERS,
  OSI_LAYER_BY_NUMBER,
  type FlowStep,
  type OsiLayerNumber,
  type PacketPiece,
} from "../../data/osiLesson";
import { prefersReducedMotion, useStepPlayback } from "../../lib/playback";
import { Pill } from "../ui";
import LessonControls from "./LessonControls";

const PIECE_STYLES: Record<PacketPiece["kind"], string> = {
  header: "border-solid",
  payload: "border-line bg-panel2",
  trailer: "border-dashed",
  processing: "border-dashed bg-panel2/60",
  bits: "border-line bg-bg",
};

function pieceStyle(piece: PacketPiece) {
  const layer = OSI_LAYER_BY_NUMBER[piece.layerNumber as OsiLayerNumber];
  if (piece.kind === "payload") {
    return {
      borderColor: "#3d4a5c",
      backgroundColor: "#161d27",
      color: "#e6edf3",
    };
  }
  if (piece.kind === "bits") {
    return {
      borderColor: "#3d4a5c",
      backgroundColor: "#0d1117",
      color: "#c1ccd8",
    };
  }
  return {
    borderColor: `${layer?.accent ?? "#3d4a5c"}80`,
    backgroundColor: `${layer?.accent ?? "#3d4a5c"}12`,
    color: "#e6edf3",
  };
}

function MiniLayerRail({
  currentLayer,
  direction,
}: {
  currentLayer: OsiLayerNumber;
  direction: "down" | "up";
}) {
  return (
    <div className="rounded-xl border border-line bg-bg p-3">
      <div className="mb-2 flex items-center justify-between gap-2">
        <span className="text-[10px] font-semibold uppercase tracking-[0.1em] text-muted">
          {direction === "down" ? "Encapsulation · down the stack" : "Decapsulation · up the stack"}
        </span>
        {direction === "down" ? (
          <ArrowDown size={13} className="text-red" />
        ) : (
          <ArrowUp size={13} className="text-ok" />
        )}
      </div>
      <div className="space-y-1">
        {OSI_LAYERS.map((layer) => {
          const active = layer.number === currentLayer;
          return (
            <div
              key={layer.number}
              className={`flex items-center gap-2 rounded-md border px-2 py-1.5 text-[10.5px] transition ${
                active ? "border-red/60 bg-red/[0.07]" : "border-transparent bg-panel2/40"
              }`}
              style={
                active
                  ? { borderLeftWidth: "3px", borderLeftColor: layer.accent }
                  : undefined
              }
            >
              <span
                className={`mono flex h-5 w-5 flex-none items-center justify-center rounded text-[9px] ${
                  active ? "bg-red text-white" : "bg-panel2 text-muted"
                }`}
              >
                {layer.number}
              </span>
              <span className={`min-w-0 flex-1 truncate ${active ? "font-semibold text-ink" : "text-muted"}`}>
                {layer.name}
              </span>
              <span className="mono hidden text-[9px] text-muted sm:inline">
                {layer.dataUnit}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function PacketJourney({
  steps,
  direction,
  title,
  subtitle,
  onComplete,
  autoPlay = true,
  finalSuccessMessage,
}: {
  steps: FlowStep[];
  direction: "down" | "up";
  title: string;
  subtitle: string;
  onComplete: () => void;
  autoPlay?: boolean;
  finalSuccessMessage?: string;
}) {
  const reducedMotion = prefersReducedMotion();
  const playback = useStepPlayback(steps.length, {
    autoPlay: autoPlay && !reducedMotion,
    intervalMs: 2400,
    onComplete,
  });
  const current = steps[playback.step] ?? steps[0];
  const layer = OSI_LAYER_BY_NUMBER[current.layerNumber];
  const isLast = playback.step === steps.length - 1;

  return (
    <div className="space-y-4">
      <section className="panel p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="mb-1 flex flex-wrap items-center gap-2">
              <Pill tone={direction === "down" ? "red" : "ok"}>
                {direction === "down" ? "Encapsulation ↓" : "Decapsulation ↑"}
              </Pill>
              <span className="text-[10.5px] uppercase tracking-wide text-muted">
                Computer A → Computer B
              </span>
            </div>
            <h2 className="section-title">{title}</h2>
            <p className="mt-1 max-w-[75ch] text-xs leading-relaxed text-muted">{subtitle}</p>
          </div>
          <div className="rounded-lg border border-blue/30 bg-blue-dim/40 px-3 py-2 text-[10.5px] leading-relaxed text-ink-soft">
            <span className="inline-flex items-center gap-1.5 font-semibold text-blue">
              <Info size={12} />
              Educational abstraction
            </span>
            <div className="mt-0.5 max-w-[320px]">
              OSI layers 7–5 do not each add a distinct header in a real TCP/IP stack. Headers are
              shown step by step to make the model easier to learn.
            </div>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[230px_1fr]">
        <MiniLayerRail currentLayer={current.layerNumber} direction={direction} />

        <section className="panel space-y-4 p-5">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <div className="mb-1.5 flex flex-wrap items-center gap-2">
                <span className="mono rounded-md border border-line bg-bg px-2 py-0.5 text-[10.5px] text-muted">
                  Step {playback.step + 1} / {steps.length}
                </span>
                <Pill tone="red">
                  Layer {layer.number} · {layer.name}
                </Pill>
                <Pill tone="neutral">{current.dataUnit}</Pill>
              </div>
              <h3 className="text-[16px] font-semibold leading-snug text-ink">{current.title}</h3>
            </div>
            <div
              className="hidden h-9 w-9 flex-none items-center justify-center rounded-lg border sm:flex"
              style={{
                borderColor: `${layer.accent}55`,
                backgroundColor: `${layer.accent}12`,
                color: layer.accent,
              }}
            >
              {direction === "down" ? <ArrowDown size={17} /> : <ArrowUp size={17} />}
            </div>
          </div>

          <div
            className="flex min-h-[92px] flex-wrap items-center gap-2 rounded-xl border border-line bg-bg p-3"
            aria-label="Current data unit pieces"
          >
            {current.pieces.map((piece) => (
              <div
                key={`${playback.replayKey}-${piece.id}`}
                className={`packet-piece-in min-w-[120px] flex-1 rounded-lg border px-3 py-2 ${PIECE_STYLES[piece.kind]}`}
                style={pieceStyle(piece)}
              >
                <div className="text-[10.5px] font-semibold">{piece.label}</div>
                {piece.detail ? (
                  <div className="mono mt-0.5 break-words text-[10px] text-muted">
                    {piece.detail}
                  </div>
                ) : null}
              </div>
            ))}
          </div>
          {current.pieces.some((piece) => piece.kind === "bits") ? (
            <div className="osi-bit-stream h-1.5 w-full rounded-full opacity-70" />
          ) : null}

          <p className="text-[13px] leading-relaxed text-ink-soft">{current.explanation}</p>

          {current.fields.length ? (
            <div>
              <div className="mb-1.5 text-[10.5px] font-semibold uppercase tracking-[0.1em] text-muted">
                {direction === "down" ? "Fields / processing at this step" : "Processing at this step"}
              </div>
              <dl className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {current.fields.map((field) => (
                  <div
                    key={field.label}
                    className="rounded-lg border border-line bg-bg px-3 py-2"
                  >
                    <dt className="text-[10px] uppercase tracking-wide text-muted">
                      {field.label}
                    </dt>
                    <dd className="mono mt-0.5 break-words text-[11.5px] text-ink-soft">
                      {field.value}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          ) : null}

          {current.note && !(isLast && finalSuccessMessage) ? (
            <div className="rounded-lg border border-amber/35 bg-amberdim/40 px-3 py-2 text-[11.5px] text-ink-soft">
              {current.note}
            </div>
          ) : null}

          {isLast && finalSuccessMessage ? (
            <div
              role="status"
              className="flex items-center gap-2.5 rounded-xl border border-ok/45 bg-okdim/50 px-4 py-3 text-sm font-semibold text-ok"
            >
              <CheckCircle2 size={18} className="flex-none" />
              {finalSuccessMessage}
            </div>
          ) : null}

          <LessonControls
            stepLabel={`Step ${playback.step + 1} of ${steps.length}`}
            onPrev={playback.prev}
            onNext={playback.next}
            prevDisabled={playback.step === 0}
            nextDisabled={isLast}
            onReplay={playback.replay}
            onReset={playback.reset}
            playing={playback.playing}
            onTogglePlay={playback.togglePlay}
          />
        </section>
      </div>
    </div>
  );
}

export function EncapsulationVisualizer({
  onComplete,
  autoPlay = true,
}: {
  onComplete: () => void;
  autoPlay?: boolean;
}) {
  return (
    <PacketJourney
      steps={ENCAPSULATION_STEPS}
      direction="down"
      title="Data Encapsulation — HTTP request"
      subtitle="Watch the browser request move down from application data into a TCP segment, IP packet, Ethernet frame, and finally a stream of bits. Use Previous / Next or let it play."
      onComplete={onComplete}
      autoPlay={autoPlay}
      finalSuccessMessage="Frame converted to bits — ready for transmission across the physical medium."
    />
  );
}

export function DecapsulationVisualizer({
  onComplete,
  autoPlay = true,
}: {
  onComplete: () => void;
  autoPlay?: boolean;
}) {
  return (
    <PacketJourney
      steps={DECAPSULATION_STEPS}
      direction="up"
      title="Data Decapsulation — Computer B receives the request"
      subtitle="Follow the received bits back up the stack as Computer B validates and removes each header until the HTTP request reaches the web server application."
      onComplete={onComplete}
      autoPlay={autoPlay}
      finalSuccessMessage="Computer B successfully received the HTTP request."
    />
  );
}
