import { ChevronLeft, ChevronRight, Pause, Play, RefreshCw, RotateCcw } from "lucide-react";

export default function LessonControls({
  stepLabel,
  onPrev,
  onNext,
  prevDisabled = false,
  nextDisabled = false,
  onReplay,
  onReset,
  playing,
  onTogglePlay,
  replayLabel = "Replay animation",
  resetLabel = "Reset visualization",
}: {
  stepLabel?: string;
  onPrev: () => void;
  onNext: () => void;
  prevDisabled?: boolean;
  nextDisabled?: boolean;
  onReplay: () => void;
  onReset: () => void;
  playing?: boolean;
  onTogglePlay?: () => void;
  replayLabel?: string;
  resetLabel?: string;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-bg px-3 py-2.5">
      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          className="btn btn-sm"
          disabled={prevDisabled}
          onClick={onPrev}
        >
          <ChevronLeft size={13} />
          Previous step
        </button>
        <button
          type="button"
          className="btn btn-sm"
          disabled={nextDisabled}
          onClick={onNext}
        >
          Next step
          <ChevronRight size={13} />
        </button>
        {stepLabel ? (
          <span className="ml-1 hidden text-[11px] text-muted sm:inline">{stepLabel}</span>
        ) : null}
      </div>
      <div className="flex flex-wrap items-center gap-1.5">
        <button type="button" className="btn btn-sm" onClick={onReplay}>
          <RotateCcw size={12} />
          {replayLabel}
        </button>
        {onTogglePlay ? (
          <button type="button" className="btn btn-sm" onClick={onTogglePlay}>
            {playing ? <Pause size={12} /> : <Play size={12} />}
            {playing ? "Pause" : "Play"}
          </button>
        ) : null}
        <button type="button" className="btn btn-sm" onClick={onReset}>
          <RefreshCw size={12} />
          {resetLabel}
        </button>
      </div>
    </div>
  );
}
