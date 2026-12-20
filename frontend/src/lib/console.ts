export type ConsoleTone = "info" | "ok" | "err" | "warn";

export type ConsoleEntry = {
  id: number;
  message: string;
  tone: ConsoleTone;
  at: number;
};

let nextId = 1;

export function logConsole(message: string, tone: ConsoleTone = "info") {
  if (typeof window === "undefined") return;
  const entry: ConsoleEntry = { id: nextId++, message, tone, at: Date.now() };
  window.dispatchEvent(new CustomEvent<ConsoleEntry>("redrabbit:console", { detail: entry }));
}

export function subscribeConsole(handler: (entry: ConsoleEntry) => void) {
  if (typeof window === "undefined") return () => undefined;
  const listener = (event: Event) => handler((event as CustomEvent<ConsoleEntry>).detail);
  window.addEventListener("redrabbit:console", listener);
  return () => window.removeEventListener("redrabbit:console", listener);
}
