import { Link } from "react-router-dom";
import {
  BookOpen,
  ExternalLink,
  FileText,
  Network,
  Server,
  ShieldCheck,
  Terminal,
} from "lucide-react";

const SECTIONS = [
  {
    id: "overview",
    icon: ShieldCheck,
    title: "Platform Overview",
    content: [
      "RedRabbit is a local-first Red Team Learning & Practice Platform. It manages vulnerable target environments only; it never creates, launches, or manages an attacker machine.",
      "Use your own Kali or Linux machine for reconnaissance, exploitation, and tooling. RedRabbit provides an isolated target, connection instructions, challenges, validation, and a learning assistant.",
    ],
  },
  {
    id: "workspace",
    icon: Server,
    title: "Workspace and Lab Lifecycle",
    content: [
      "Start from Modules, choose a learning domain, then open a challenge and launch its lab. RedRabbit provisions the target VM on the configured provider and exposes only allowlisted service ports through the host-side forwarder.",
      "The Overview dashboard shows active statistics, Continue Learning, Active Lab Environment controls (Start, Stop, Restart), learning domains, recent activity, and recommended challenges.",
      "The Labs page lists every session. Use VM Manager for provider inventory and the Image Library for target image registration and validation.",
    ],
  },
  {
    id: "external-machine",
    icon: Terminal,
    title: "External Attack Machine",
    content: [
      "All commands are executed manually from your own external machine. RedRabbit has no embedded terminal and never executes learner commands.",
      "Open Lab Workspace to read the exact target IP, forwarded ports, and copyable commands generated from the real session.",
      "Direct routed access requires an explicitly configured route or VPN to the isolated lab subnet. Port forwarding uses only allowlisted target service ports.",
    ],
  },
  {
    id: "learning",
    icon: BookOpen,
    title: "Learning and Progress",
    content: [
      "Progress is derived from trusted validation results and stored in the local RedRabbit database. The Learning Progress page shows XP, level, challenge completion, and recent activity.",
      "The AI Mentor page uses the existing session-scoped tutor endpoints. Progressive hints always work from structured challenge hints; an external OpenAI-compatible endpoint can be configured in Settings.",
      "Command Playground searches real command templates from challenge manifests and lessons. Tool Academy is an operator reference linked to the same domains.",
    ],
  },
  {
    id: "reports",
    icon: FileText,
    title: "Reports and Evidence",
    content: [
      "The Reports page summarizes real backend progress, lab sessions, and recorded activity, and can export the current operator report as JSON.",
      "Evidence submitted inside a lab session is stored in the local database and linked to the session. Activity includes validation results, hints, evidence submissions, challenge completions, and lab start/stop events.",
    ],
  },
  {
    id: "api",
    icon: Network,
    title: "API and Architecture",
    content: [
      "The FastAPI backend exposes authenticated endpoints under /api/v1: challenges, sessions, progress, dashboard, hypervisors, VMs, images, network status, tutor, and settings.",
      "FastAPI interactive API documentation is available at /docs. System Architecture shows the data flow and network isolation model.",
    ],
  },
];

export default function Documentation() {
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="mb-1 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">
            <span>Assistance</span>
            <span className="opacity-50">/</span>
            <span>Documentation</span>
          </div>
          <h1 className="flex items-center gap-2 text-[28px] font-semibold leading-tight text-ink">
            <BookOpen size={22} className="text-red" />
            Documentation
          </h1>
          <p className="mt-1 max-w-[75ch] text-sm text-muted">
            Operational guide for the RedRabbit Red Team Learning Environment: workspace, labs,
            external attack workflow, learning progress, and API surfaces.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/architecture" className="btn btn-sm no-underline">
            System Architecture
            <ExternalLink size={11} />
          </Link>
          <a href="/docs" target="_blank" rel="noreferrer" className="btn btn-sm no-underline">
            API Docs
            <ExternalLink size={11} />
          </a>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[220px_1fr]">
        <aside className="panel h-fit p-3 lg:sticky lg:top-24">
          <div className="px-2 pb-1.5 text-[10.5px] font-semibold uppercase tracking-[0.12em] text-muted">
            On this page
          </div>
          <nav className="space-y-0.5">
            {SECTIONS.map((section) => (
              <a
                key={section.id}
                href={`#${section.id}`}
                className="flex items-center gap-2 rounded-md px-2 py-1.5 text-xs text-muted no-underline transition hover:bg-panel2 hover:text-ink"
              >
                <section.icon size={13} />
                {section.title}
              </a>
            ))}
          </nav>
        </aside>

        <div className="space-y-4">
          {SECTIONS.map((section) => (
            <section key={section.id} id={section.id} className="panel scroll-mt-24 p-5">
              <div className="mb-2 flex items-center gap-2">
                <span className="flex h-8 w-8 flex-none items-center justify-center rounded-lg border border-line bg-bg text-red">
                  <section.icon size={15} />
                </span>
                <h2 className="section-title">{section.title}</h2>
              </div>
              <div className="space-y-2 text-sm leading-relaxed text-muted">
                {section.content.map((paragraph) => (
                  <p key={paragraph}>{paragraph}</p>
                ))}
              </div>
              {section.id === "workspace" ? (
                <div className="mt-3 flex flex-wrap gap-2">
                  <Link to="/challenges" className="btn btn-sm no-underline">
                    Modules
                  </Link>
                  <Link to="/labs" className="btn btn-sm no-underline">
                    Labs
                  </Link>
                  <Link to="/vms" className="btn btn-sm no-underline">
                    VM Manager
                  </Link>
                  <Link to="/images" className="btn btn-sm no-underline">
                    Image Library
                  </Link>
                </div>
              ) : null}
              {section.id === "learning" ? (
                <div className="mt-3 flex flex-wrap gap-2">
                  <Link to="/learning-paths" className="btn btn-sm no-underline">
                    Learning Paths
                  </Link>
                  <Link to="/progress" className="btn btn-sm no-underline">
                    Learning Progress
                  </Link>
                  <Link to="/ai-mentor" className="btn btn-sm no-underline">
                    AI Mentor
                  </Link>
                </div>
              ) : null}
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}
