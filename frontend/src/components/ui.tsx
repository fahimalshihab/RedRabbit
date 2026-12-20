import { useState, type ReactNode } from "react";
import { Check, Copy } from "lucide-react";

export function Pill({
  children,
  tone = "neutral",
  className = "",
}: {
  children: ReactNode;
  tone?: "neutral" | "red" | "ok" | "warn" | "live" | "blue";
  className?: string;
}) {
  const map = {
    neutral: "pill-neutral",
    red: "pill-red",
    ok: "pill-ok",
    warn: "pill-warn",
    live: "pill-live",
    blue: "pill-blue",
  };
  return <span className={`pill ${map[tone]} ${className}`}>{children}</span>;
}

export function difficultyTone(difficulty: string) {
  switch (difficulty.toLowerCase()) {
    case "beginner":
      return "ok" as const;
    case "intermediate":
      return "warn" as const;
    case "advanced":
      return "red" as const;
    default:
      return "neutral" as const;
  }
}

export function statusTone(status: string) {
  switch (status) {
    case "passed":
    case "running":
    case "valid":
    case "available":
    case "cleared":
    case "exported":
      return "ok" as const;
    case "failed":
    case "error":
    case "invalid":
    case "image_not_ready":
      return "red" as const;
    case "pending_review":
    case "starting":
    case "resetting":
    case "importing":
    case "in_progress":
    case "stopped":
      return "warn" as const;
    default:
      return "neutral" as const;
  }
}

export function StatusDot({ status }: { status: string }) {
  const color =
    status === "running" || status === "passed"
      ? "bg-ok"
      : status === "error" || status === "failed"
        ? "bg-red"
        : "bg-muted";
  return <span className={`inline-block h-2 w-2 rounded-full ${color}`} aria-hidden="true" />;
}

export function CopyBlock({
  label,
  command,
  description,
  shellHost,
}: {
  label?: string;
  command: string;
  description?: string;
  shellHost?: string | null;
}) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(command);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1200);
    } catch {
      // clipboard can be blocked; command remains selectable
    }
  };
  return (
    <div className="term">
      <div className="term-bar">
        <span className="truncate">{label || shellHost || "external terminal"}</span>
        <button
          onClick={copy}
          aria-label="Copy command"
          className="inline-flex items-center gap-1 rounded border border-[#2a3a5c] px-2 py-0.5 text-[11px] text-[#a9b8d4] transition hover:border-red hover:bg-[#15223a] hover:text-white active:scale-95"
        >
          {copied ? <Check size={11} /> : <Copy size={11} />}
          {copied ? "copied" : "copy"}
        </button>
      </div>
      <pre>$ {command}</pre>
      {description ? (
        <div className="border-t border-[#1c2740] px-3.5 py-1.5 text-[11.5px] text-[#8fa2c0]">
          {description}
        </div>
      ) : null}
    </div>
  );
}

export function ErrorBox({ message }: { message?: string | null }) {
  if (!message) return null;
  return (
    <div
      role="alert"
      className="rounded-lg border border-red/50 bg-reddim px-3 py-2 text-[13px] text-red"
    >
      {message}
    </div>
  );
}

export function LoadingBlock({ label = "Loading…" }: { label?: string }) {
  return <div className="p-6 text-sm text-muted">{label}</div>;
}

export function Skeleton({ className = "" }: { className?: string }) {
  return <div className={`skeleton rounded-md ${className}`} aria-hidden="true" />;
}

export function EmptyState({
  title,
  hint,
  action,
}: {
  title: string;
  hint?: string;
  action?: ReactNode;
}) {
  return (
    <div className="rounded-xl border border-dashed border-line bg-panel/60 p-8 text-center">
      <div className="text-sm font-semibold">{title}</div>
      {hint ? <div className="mx-auto mt-1 max-w-md text-xs text-muted">{hint}</div> : null}
      {action ? <div className="mt-4 flex justify-center">{action}</div> : null}
    </div>
  );
}

export function formatBytes(bytes: number): string {
  if (!bytes) return "0 B";
  const units = ["B", "KB", "MB", "GB", "TB"];
  let value = bytes;
  let index = 0;
  while (value >= 1024 && index < units.length - 1) {
    value /= 1024;
    index++;
  }
  return `${value.toFixed(index === 0 ? 0 : 1)} ${units[index]}`;
}

export function formatDate(value: string | null | undefined): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString();
}

export function objLabel(id: string): string {
  return id.includes(":") ? id.split(":").slice(1).join(":") : id;
}
