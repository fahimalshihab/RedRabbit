import { useCallback, useEffect, useRef, useState } from "react";

export function prefersReducedMotion(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return false;
  }
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

type PlaybackOptions = {
  autoPlay?: boolean;
  intervalMs?: number;
  onComplete?: () => void;
  onStepChange?: (step: number) => void;
  resetKey?: string | number;
};

export function useStepPlayback(totalSteps: number, options: PlaybackOptions = {}) {
  const { autoPlay = false, intervalMs = 2400, onComplete, onStepChange, resetKey } = options;
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(autoPlay);
  const [replayKey, setReplayKey] = useState(0);
  const completedRef = useRef(false);
  const onCompleteRef = useRef(onComplete);
  const onStepChangeRef = useRef(onStepChange);
  onCompleteRef.current = onComplete;
  onStepChangeRef.current = onStepChange;

  useEffect(() => {
    setStep((current) => Math.min(current, Math.max(0, totalSteps - 1)));
  }, [totalSteps]);

  useEffect(() => {
    completedRef.current = false;
    setStep(0);
    setPlaying(autoPlay);
    setReplayKey((value) => value + 1);
    // Reset when the active scenario changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resetKey]);

  useEffect(() => {
    if (!playing) return;
    if (totalSteps <= 1) {
      setPlaying(false);
      return;
    }
    if (step >= totalSteps - 1) {
      setPlaying(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setStep((current) => Math.min(totalSteps - 1, current + 1));
    }, intervalMs);
    return () => window.clearTimeout(timer);
  }, [playing, step, totalSteps, intervalMs]);

  useEffect(() => {
    onStepChangeRef.current?.(step);
    if (step === totalSteps - 1 && totalSteps > 0) {
      if (!completedRef.current) {
        completedRef.current = true;
        onCompleteRef.current?.();
      }
    } else if (step < totalSteps - 1) {
      completedRef.current = false;
    }
  }, [step, totalSteps]);

  const prev = useCallback(() => {
    setPlaying(false);
    setStep((current) => Math.max(0, current - 1));
  }, []);

  const next = useCallback(() => {
    setPlaying(false);
    setStep((current) => Math.min(Math.max(0, totalSteps - 1), current + 1));
  }, [totalSteps]);

  const replay = useCallback(() => {
    completedRef.current = false;
    setStep(0);
    setPlaying(true);
    setReplayKey((value) => value + 1);
  }, []);

  const reset = useCallback(() => {
    completedRef.current = false;
    setStep(0);
    setPlaying(false);
    setReplayKey((value) => value + 1);
  }, []);

  const togglePlay = useCallback(() => {
    if (playing) {
      setPlaying(false);
      return;
    }
    if (step >= totalSteps - 1) {
      completedRef.current = false;
      setStep(0);
      setReplayKey((value) => value + 1);
    }
    setPlaying(true);
  }, [playing, step, totalSteps]);

  return {
    step,
    playing,
    prev,
    next,
    replay,
    reset,
    togglePlay,
    replayKey,
    setStep,
  };
}
