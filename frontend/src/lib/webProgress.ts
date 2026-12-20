import { useSyncExternalStore } from "react";

const STORAGE_KEY = "redrabbit_web_progress";

export type WebProgressState = {
  core: string[];
  labs: string[];
};

const EMPTY: WebProgressState = { core: [], labs: [] };

function readStorage(): WebProgressState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return EMPTY;
    const parsed = JSON.parse(raw) as Partial<WebProgressState>;
    return {
      core: Array.isArray(parsed.core) ? parsed.core.filter((x) => typeof x === "string") : [],
      labs: Array.isArray(parsed.labs) ? parsed.labs.filter((x) => typeof x === "string") : [],
    };
  } catch {
    return EMPTY;
  }
}

let state: WebProgressState = readStorage();
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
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

function persist(next: WebProgressState) {
  state = next;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore storage errors
  }
  for (const listener of listeners) listener();
}

function toggle(list: string[], id: string) {
  return list.includes(id) ? list.filter((item) => item !== id) : [...list, id];
}

export function useWebProgress() {
  const snapshot = useSyncExternalStore(subscribe, () => state, () => state);
  const coreSet = new Set(snapshot.core);
  const labSet = new Set(snapshot.labs);
  return {
    coreCompleted: snapshot.core,
    labsCompleted: snapshot.labs,
    isCoreDone: (id: string) => coreSet.has(id),
    isLabDone: (id: string) => labSet.has(id),
    toggleCore: (id: string) => persist({ ...snapshot, core: toggle(snapshot.core, id) }),
    toggleLab: (id: string) => persist({ ...snapshot, labs: toggle(snapshot.labs, id) }),
  };
}
