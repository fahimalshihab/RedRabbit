import { useSyncExternalStore } from "react";
import { OSI_LAYERS, OSI_QUIZ, WEBSITE_OPERATIONS } from "../data/osiLesson";

const STORAGE_KEY = "redrabbit_visual_progress";

export type VisualProgressState = {
  layers: number[];
  encapsulationDone: boolean;
  decapsulationDone: boolean;
  websiteOperations: string[];
  attacks: string[];
  quizCompleted: boolean;
  quizScore: number | null;
  quizTotal: number;
};

const EMPTY: VisualProgressState = {
  layers: [],
  encapsulationDone: false,
  decapsulationDone: false,
  websiteOperations: [],
  attacks: [],
  quizCompleted: false,
  quizScore: null,
  quizTotal: 0,
};

export type OsiChecklistItem = {
  id: string;
  label: string;
  done: boolean;
  hint?: string;
};

export type OsiProgressSummary = {
  checklist: OsiChecklistItem[];
  done: number;
  total: number;
  percent: number;
  completed: boolean;
};

function readStorage(): VisualProgressState {
  if (typeof window === "undefined") return EMPTY;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return EMPTY;
    const parsed = JSON.parse(raw) as Partial<VisualProgressState>;
    return {
      layers: Array.isArray(parsed.layers)
        ? parsed.layers.filter((item): item is number => typeof item === "number")
        : [],
      encapsulationDone: Boolean(parsed.encapsulationDone),
      decapsulationDone: Boolean(parsed.decapsulationDone),
      websiteOperations: Array.isArray(parsed.websiteOperations)
        ? parsed.websiteOperations.filter((item): item is string => typeof item === "string")
        : [],
      attacks: Array.isArray(parsed.attacks)
        ? parsed.attacks.filter((item): item is string => typeof item === "string")
        : [],
      quizCompleted: Boolean(parsed.quizCompleted),
      quizScore: typeof parsed.quizScore === "number" ? parsed.quizScore : null,
      quizTotal: typeof parsed.quizTotal === "number" ? parsed.quizTotal : 0,
    };
  } catch {
    return EMPTY;
  }
}

let state: VisualProgressState = readStorage();
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (typeof window === "undefined") return () => listeners.delete(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY) {
      state = readStorage();
      listener();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

function persist(next: VisualProgressState) {
  state = next;
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore storage failures
    }
  }
  for (const listener of listeners) listener();
}

export function computeOsiProgress(progress: VisualProgressState): OsiProgressSummary {
  const websiteIds = WEBSITE_OPERATIONS.map((operation) => operation.id);
  const websiteDoneCount = websiteIds.filter((id) =>
    progress.websiteOperations.includes(id),
  ).length;
  const layerItems: OsiChecklistItem[] = OSI_LAYERS.map((layer) => ({
    id: `layer-${layer.number}`,
    label: `Explore Layer ${layer.number} — ${layer.name}`,
    done: progress.layers.includes(layer.number),
  }));
  const checklist: OsiChecklistItem[] = [
    ...layerItems,
    {
      id: "encapsulation",
      label: "Follow the encapsulation animation",
      done: progress.encapsulationDone,
    },
    {
      id: "decapsulation",
      label: "Follow the decapsulation animation",
      done: progress.decapsulationDone,
    },
    {
      id: "website",
      label: "Explore the website communication flow",
      done: websiteDoneCount === websiteIds.length,
      hint: `${websiteDoneCount}/${websiteIds.length} operations viewed`,
    },
    {
      id: "attacks",
      label: "Explore attack mapping",
      done: progress.attacks.length > 0,
      hint:
        progress.attacks.length > 0
          ? `${progress.attacks.length} attack${progress.attacks.length === 1 ? "" : "s"} viewed`
          : undefined,
    },
    {
      id: "quiz",
      label: "Complete the knowledge check",
      done: progress.quizCompleted,
      hint:
        progress.quizCompleted && progress.quizScore !== null
          ? `Score ${progress.quizScore}/${progress.quizTotal}`
          : `${OSI_QUIZ.length} questions`,
    },
  ];
  const done = checklist.filter((item) => item.done).length;
  const total = checklist.length;
  return {
    checklist,
    done,
    total,
    percent: total ? Math.round((done / total) * 100) : 0,
    completed: done === total,
  };
}

export function useVisualProgress() {
  const snapshot = useSyncExternalStore(
    subscribe,
    () => state,
    () => state,
  );
  return {
    ...snapshot,
    progress: computeOsiProgress(snapshot),
    markLayerExplored: (layer: number) => {
      if (state.layers.includes(layer)) return;
      persist({ ...state, layers: [...state.layers, layer] });
    },
    markEncapsulationDone: () => {
      if (state.encapsulationDone) return;
      persist({ ...state, encapsulationDone: true });
    },
    markDecapsulationDone: () => {
      if (state.decapsulationDone) return;
      persist({ ...state, decapsulationDone: true });
    },
    markWebsiteOperation: (operationId: string) => {
      if (state.websiteOperations.includes(operationId)) return;
      persist({
        ...state,
        websiteOperations: [...state.websiteOperations, operationId],
      });
    },
    markAttackExplored: (attackId: string) => {
      if (state.attacks.includes(attackId)) return;
      persist({ ...state, attacks: [...state.attacks, attackId] });
    },
    recordQuiz: (score: number, total: number) =>
      persist({
        ...state,
        quizCompleted: true,
        quizScore: score,
        quizTotal: total,
      }),
    resetOsiProgress: () => persist({ ...EMPTY }),
  };
}
