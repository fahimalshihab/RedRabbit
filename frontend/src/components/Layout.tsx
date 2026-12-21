import { useEffect, useMemo, useRef, useState } from "react";
import { Link, Outlet, useLocation } from "react-router-dom";
import { isDemoMode } from "../demo/demoClient";
import { useQuery } from "@tanstack/react-query";
import type { LucideIcon } from "lucide-react";
import {
  Bell,
  BookOpen,
  Bot,
  Boxes,
  ChevronDown,
  ChevronRight,
  FileText,
  Flag,
  FlaskConical,
  GitBranch,
  Image as ImageIcon,
  LayoutDashboard,
  LogOut,
  Menu,
  Monitor,
  MonitorPlay,
  Moon,
  Network,
  PanelLeftClose,
  PanelLeftOpen,
  Route,
  Settings,
  SquareTerminal,
  Sun,
  TrendingUp,
  Wrench,
  X,
  Zap,
} from "lucide-react";
import { apiGet, clearAuth } from "../api/client";
import type { DashboardData, ProgressData, User as UserProfile } from "../api/types";
import { subscribeConsole, type ConsoleEntry } from "../lib/console";
import { Pill } from "./ui";
import ActiveLabIndicator from "./ActiveLabIndicator";

function RabbitLogo() {
  return (
    <span className="glow-red flex h-9 w-9 flex-none items-center justify-center rounded-[10px] border border-red/60 bg-[radial-gradient(circle_at_30%_20%,#34201f,#0d1117_78%)] text-red">
      <svg width="19" height="19" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path
          d="M8.3 2.1C6.7 2.3 5.9 4.4 6.5 7.3L8.1 12.4H7.2C4.1 12.6 2 15.4 2 18.2 2 20.7 4 22.4 7 22.4H17C20 22.4 22 20.7 22 18.2 22 15.4 19.9 12.6 16.8 12.4H15.9L17.5 7.3C18.1 4.4 17.3 2.3 15.7 2.1 14.1 1.9 12.9 3.9 12.7 6.6L12.4 10.3H11.6L11.3 6.6C11.1 3.9 9.9 1.9 8.3 2.1Z"
          fill="currentColor"
        />
        <circle cx="9.4" cy="17.6" r="1.15" fill="currentColor" />
        <circle cx="14.6" cy="17.6" r="1.15" fill="currentColor" />
      </svg>
    </span>
  );
}

type NavItem = {
  to: string;
  label: string;
  icon: LucideIcon;
  end?: boolean;
};

const NAV_SECTIONS: { title: string; items: NavItem[] }[] = [
  {
    title: "Workspace",
    items: [
      { to: "/", label: "Overview", icon: LayoutDashboard, end: true },
      { to: "/learning-paths", label: "Learning Paths", icon: Route },
      { to: "/visual-learning", label: "Core Concepts", icon: MonitorPlay },
      { to: "/challenges", label: "Modules", icon: Boxes },
      { to: "/labs", label: "Labs", icon: FlaskConical },
      { to: "/ctf", label: "CTF", icon: Flag },
    ],
  },
  {
    title: "Operations",
    items: [
      { to: "/command-playground", label: "Command Playground", icon: SquareTerminal },
      { to: "/tool-academy", label: "Tool Academy", icon: Wrench },
      { to: "/attack-paths", label: "Attack Paths", icon: GitBranch },
      { to: "/reports", label: "Reports", icon: FileText },
    ],
  },
  {
    title: "Assistance",
    items: [
      { to: "/ai-mentor", label: "AI Mentor", icon: Bot },
      { to: "/documentation", label: "Documentation", icon: BookOpen },
    ],
  },
  {
    title: "System",
    items: [
      { to: "/vms", label: "VM Manager", icon: Monitor },
      { to: "/images", label: "Image Library", icon: ImageIcon },
      { to: "/architecture", label: "System Architecture", icon: Network },
      { to: "/progress", label: "Learning Progress", icon: TrendingUp },
      { to: "/settings", label: "Settings", icon: Settings },
    ],
  },
];

const CRUMBS: Record<string, { section: string; label: string }> = {
  "/": { section: "Workspace", label: "Overview" },
  "/learning-paths": { section: "Workspace", label: "Learning Paths" },
  "/visual-learning": { section: "Workspace", label: "Core Concepts" },
  "/visual-learning/osi-model": { section: "Workspace", label: "OSI Model · Core Concepts" },
  "/labs": { section: "Workspace", label: "Labs" },
  "/ctf": { section: "Workspace", label: "CTF" },
  "/ctf/cryptohack": { section: "Workspace", label: "CTF · CryptoHack" },
  "/ctf/categories/cryptography": { section: "Workspace", label: "CTF · Cryptography" },
  "/ctf/categories/cryptography/cryptohack": { section: "Workspace", label: "CTF · CryptoHack" },
  "/ctf/categories/cryptography/ctf-archive": { section: "Workspace", label: "CTF · CTF Archive" },
  "/ctf/categories/cryptography/writeups": { section: "Workspace", label: "CTF · Crypto Write-ups" },
  "/ctf/categories/cryptography/tools": { section: "Workspace", label: "CTF · Crypto Tools" },
  "/ctf/categories/reverse-engineering": { section: "Workspace", label: "CTF · Reverse Engineering" },
  "/ctf/categories/reverse-engineering/writeups": { section: "Workspace", label: "CTF · RE Write-ups" },
  "/ctf/categories/reverse-engineering/tools": { section: "Workspace", label: "CTF · RE Tools" },
  "/ctf/categories/forensics": { section: "Workspace", label: "CTF · Forensics" },
  "/ctf/categories/forensics/writeups": { section: "Workspace", label: "CTF · Forensics Write-ups" },
  "/ctf/categories/forensics/tools": { section: "Workspace", label: "CTF · Forensics Tools" },
  "/challenges": { section: "Workspace", label: "Modules" },
  "/command-playground": { section: "Operations", label: "Command Playground" },
  "/tool-academy": { section: "Operations", label: "Tool Academy" },
  "/attack-paths": { section: "Operations", label: "Attack Paths" },
  "/reports": { section: "Operations", label: "Reports" },
  "/ai-mentor": { section: "Assistance", label: "AI Mentor" },
  "/documentation": { section: "Assistance", label: "Documentation" },
  "/vms": { section: "System", label: "VM Manager" },
  "/images": { section: "System", label: "Image Library" },
  "/architecture": { section: "System", label: "System Architecture" },
  "/progress": { section: "System", label: "Learning Progress" },
  "/settings": { section: "System", label: "Settings" },
};

function breadcrumbFor(pathname: string): { section: string; label: string } {
  if (CRUMBS[pathname]) return CRUMBS[pathname];
  if (pathname.startsWith("/ctf/categories/cryptography/cryptohack/category/"))
    return { section: "Workspace", label: "CryptoHack Category" };
  if (pathname.startsWith("/ctf/categories/cryptography/cryptohack/challenge/"))
    return { section: "Workspace", label: "CryptoHack Challenge" };
  if (pathname.startsWith("/ctf/categories/cryptography/ctf-archive/challenge/"))
    return { section: "Workspace", label: "CTF Archive Challenge" };
  if (pathname.startsWith("/ctf/categories/cryptography/writeups/entry/"))
    return { section: "Workspace", label: "Crypto Write-up" };
  if (pathname.startsWith("/ctf/categories/reverse-engineering/writeups/entry/"))
    return { section: "Workspace", label: "Reverse Engineering Write-up" };
  if (pathname.startsWith("/ctf/categories/forensics/writeups/entry/"))
    return { section: "Workspace", label: "Forensics Write-up" };
  if (pathname.startsWith("/ctf/categories/cryptography/category/"))
    return { section: "Workspace", label: "CryptoHack Category" };
  if (pathname.startsWith("/ctf/categories/cryptography/challenge/"))
    return { section: "Workspace", label: "CryptoHack Challenge" };
  if (pathname.startsWith("/ctf/cryptohack/category/"))
    return { section: "Workspace", label: "CryptoHack Category" };
  if (pathname.startsWith("/ctf/cryptohack/"))
    return { section: "Workspace", label: "CryptoHack Challenge" };
  if (pathname.startsWith("/ctf/categories/"))
    return { section: "Workspace", label: "CTF Category" };
  if (pathname.startsWith("/lab/")) return { section: "Workspace", label: "Lab Workspace" };
  if (pathname.startsWith("/challenges/categories/active-directory/labs/"))
    return { section: "Workspace", label: "Active Directory Lab" };
  if (pathname.startsWith("/challenges/categories/web/bscp"))
    return { section: "Operations", label: "Attack Paths" };
  if (pathname.startsWith("/challenges/categories/web/topics/") && pathname.includes("/labs/"))
    return { section: "Workspace", label: "Web Lab" };
  if (pathname.startsWith("/challenges/categories/web/topics/"))
    return { section: "Workspace", label: "Web Topic" };
  if (pathname.startsWith("/challenges/categories/web/learn/"))
    return { section: "Workspace", label: "Core Learning" };
  if (pathname.startsWith("/challenges/categories/web"))
    return { section: "Workspace", label: "Web Security" };
  if (pathname.startsWith("/challenges/categories/"))
    return { section: "Workspace", label: "Learning Domain" };
  if (pathname.startsWith("/challenges/"))
    return { section: "Workspace", label: "Challenge" };
  if (pathname.startsWith("/services/"))
    return { section: "Workspace", label: "Service Module" };
  return { section: "Workspace", label: "Overview" };
}

function isNavActive(pathname: string, item: NavItem) {
  if (item.end) return pathname === item.to;
  if (item.to === "/labs") return pathname === "/labs" || pathname.startsWith("/lab/");
  return pathname === item.to || pathname.startsWith(`${item.to}/`);
}

function useTheme() {
  const [theme, setTheme] = useState<"dark" | "light">(() => {
    try {
      return localStorage.getItem("redrabbit_theme") === "light" ? "light" : "dark";
    } catch {
      return "dark";
    }
  });
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem("redrabbit_theme", theme);
    } catch {
      // ignore
    }
  }, [theme]);
  return { theme, setTheme };
}

function useClickOutside(ref: React.RefObject<HTMLElement | null>, onOutside: () => void) {
  useEffect(() => {
    const handler = (event: MouseEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node)) onOutside();
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [ref, onOutside]);
}

function initialsFor(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "OP";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function shortTime(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return `${date.toLocaleDateString(undefined, { month: "short", day: "numeric" })} ${date.toLocaleTimeString(
    undefined,
    { hour: "2-digit", minute: "2-digit" },
  )}`;
}

function SidebarNav({
  pathname,
  collapsed,
  onNavigate,
}: {
  pathname: string;
  collapsed: boolean;
  onNavigate?: () => void;
}) {
  return (
    <nav className="space-y-3 px-3 pb-3">
      {NAV_SECTIONS.map((section, sectionIndex) => (
        <div
          key={section.title}
          className={
            sectionIndex > 0
              ? `${collapsed ? "border-t border-line/60 pt-2.5" : ""}`
              : undefined
          }
        >
          {!collapsed ? (
            <div className="mb-1.5 flex items-center gap-2 px-2">
              <span className="text-[9.5px] font-semibold uppercase tracking-[0.16em] text-muted/85">
                {section.title}
              </span>
              <span className="h-px flex-1 bg-line/60" />
            </div>
          ) : null}
          <div className="space-y-0.5">
            {section.items.map((item) => {
              const active = isNavActive(pathname, item);
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={onNavigate}
                  aria-current={active ? "page" : undefined}
                  aria-label={collapsed ? item.label : undefined}
                  title={collapsed ? item.label : undefined}
                  className={`navitem group ${collapsed ? "justify-center px-0" : ""}`}
                >
                  <span
                    className={`flex h-7 w-7 flex-none items-center justify-center rounded-md transition ${
                      active
                        ? "bg-red/15 text-red"
                        : "text-muted group-hover:bg-panel2 group-hover:text-ink-soft"
                    }`}
                  >
                    <item.icon size={16} strokeWidth={1.8} />
                  </span>
                  {!collapsed ? <span className="truncate">{item.label}</span> : null}
                  {!collapsed && active ? (
                    <span className="ml-auto h-1.5 w-1.5 flex-none rounded-full bg-red shadow-[0_0_8px_rgba(224,82,69,0.75)]" />
                  ) : null}
                </Link>
              );
            })}
          </div>
        </div>
      ))}
    </nav>
  );
}

function ProfileCard({
  user,
  progress,
  collapsed,
  onNavigate,
}: {
  user?: UserProfile;
  progress?: ProgressData;
  collapsed: boolean;
  onNavigate?: () => void;
}) {
  const displayName = user?.display_name || user?.username || "Operator";
  const role = user?.role ? user.role.replace("_", " ") : "operator";
  const xpInLevel = (progress?.total_xp ?? 0) % 250;
  const xpPercent = Math.min(100, Math.round((xpInLevel / 250) * 100));
  return (
    <Link
      to="/settings"
      onClick={onNavigate}
      title={collapsed ? displayName : undefined}
      className={`group flex items-center gap-2.5 rounded-xl border border-line bg-panel p-2.5 text-ink no-underline transition hover:border-red/40 hover:bg-panel2 ${
        collapsed ? "justify-center" : ""
      }`}
    >
      <span className="cond flex h-9 w-9 flex-none items-center justify-center rounded-lg border border-red/35 bg-red/10 text-sm font-bold text-red shadow-[0_0_14px_rgba(224,82,69,0.12)]">
        {initialsFor(displayName)}
      </span>
      {!collapsed ? (
        <span className="min-w-0 flex-1">
          <span className="flex items-center justify-between gap-2">
            <span className="truncate text-[12.5px] font-semibold text-ink">{displayName}</span>
            <ChevronRight
              size={12}
              className="flex-none text-muted transition group-hover:translate-x-0.5 group-hover:text-red"
            />
          </span>
          <span className="mt-0.5 flex items-center justify-between gap-2 text-[9.5px] uppercase tracking-wide text-muted">
            <span className="truncate">{role}</span>
            <span className="mono flex-none normal-case tracking-normal">
              Lv {progress?.level ?? 1} · {progress?.total_xp ?? 0} XP
            </span>
          </span>
          <span className="mt-1.5 block h-1 overflow-hidden rounded-full bg-line">
            <span
              className="block h-full rounded-full bg-red/80"
              style={{ width: `${xpPercent}%` }}
            />
          </span>
        </span>
      ) : null}
    </Link>
  );
}

function Brand({ collapsed }: { collapsed: boolean }) {
  return (
    <Link to="/" className="flex min-w-0 items-center gap-2.5 no-underline">
      <RabbitLogo />
      {!collapsed ? (
        <span className="min-w-0 leading-tight">
          <span className="cond block truncate text-[21px] font-bold tracking-[0.015em] text-ink">
            REDRABBIT
          </span>
          <span className="block truncate text-[7.5px] font-semibold uppercase tracking-[0.06em] text-muted">
            Red Team Learning Environment
          </span>
        </span>
      ) : null}
    </Link>
  );
}

function NotificationsMenu({ items }: { items: DashboardData["recent_activity"] }) {
  const [open, setOpen] = useState(false);
  const boxRef = useRef<HTMLDivElement | null>(null);
  useClickOutside(boxRef, () => setOpen(false));

  return (
    <div ref={boxRef} className="relative">
      <button
        type="button"
        className="relative flex h-9 w-9 items-center justify-center rounded-lg border border-line bg-bg text-muted transition hover:border-red/50 hover:text-ink"
        aria-label={`Notifications${items.length ? ` (${items.length})` : ""}`}
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        <Bell size={16} />
        {items.length > 0 ? (
          <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-red" />
        ) : null}
      </button>
      {open ? (
        <div className="absolute right-0 top-11 z-50 w-[min(92vw,360px)] rounded-xl border border-line bg-panel p-3 shadow-[0_18px_50px_rgba(0,0,0,0.45)]">
          <div className="mb-2 flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wide text-muted">
              Notifications
            </span>
            <button
              type="button"
              className="text-[11px] text-muted hover:text-ink"
              onClick={() => setOpen(false)}
            >
              Close
            </button>
          </div>
          {items.length === 0 ? (
            <div className="rounded-lg border border-dashed border-line bg-bg px-3 py-5 text-center text-xs text-muted">
              No recent activity yet. Complete an objective or start a lab to see updates here.
            </div>
          ) : (
            <ul className="space-y-2">
              {items.slice(0, 6).map((item, index) => {
                const content = (
                  <>
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-[12px] font-medium leading-snug text-ink">
                        {item.summary}
                      </span>
                      <span className="flex-none text-[10px] text-muted">
                        {shortTime(item.timestamp)}
                      </span>
                    </div>
                    <div className="mt-1 flex items-center gap-1.5">
                      <Pill tone="neutral">{item.category ?? item.type}</Pill>
                      {item.status ? <Pill tone="blue">{item.status}</Pill> : null}
                    </div>
                  </>
                );
                const className =
                  "block rounded-lg border border-line bg-bg p-2.5 no-underline transition hover:border-red/40";
                return (
                  <li key={`${item.timestamp}-${index}`}>
                    {item.session_id ? (
                      <Link
                        to={`/lab/${item.session_id}`}
                        onClick={() => setOpen(false)}
                        className={className}
                      >
                        {content}
                      </Link>
                    ) : (
                      <Link to="/progress" onClick={() => setOpen(false)} className={className}>
                        {content}
                      </Link>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
          <Link
            to="/progress"
            onClick={() => setOpen(false)}
            className="mt-2 block text-center text-[11px] text-red no-underline hover:underline"
          >
            View learning progress
          </Link>
        </div>
      ) : null}
    </div>
  );
}

function UserMenu({
  user,
  progress,
}: {
  user?: UserProfile;
  progress?: ProgressData;
}) {
  const [open, setOpen] = useState(false);
  const boxRef = useRef<HTMLDivElement | null>(null);
  useClickOutside(boxRef, () => setOpen(false));
  const displayName = user?.display_name || user?.username || "Operator";

  return (
    <div ref={boxRef} className="relative">
      <button
        type="button"
        className="flex h-9 items-center gap-2 rounded-lg border border-line bg-bg px-1.5 pr-2 text-left transition hover:border-red/50"
        aria-label="User menu"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        <span className="cond flex h-6 w-6 items-center justify-center rounded-md bg-red/15 text-[11px] font-bold text-red">
          {initialsFor(displayName)}
        </span>
        <span className="hidden leading-tight sm:block">
          <span className="block max-w-[130px] truncate text-[11.5px] font-semibold text-ink">
            {displayName}
          </span>
          <span className="block text-[9.5px] uppercase tracking-wide text-muted">
            {user?.role ?? "operator"}
          </span>
        </span>
        <ChevronDown size={13} className="flex-none text-muted" />
      </button>
      {open ? (
        <div className="absolute right-0 top-11 z-50 w-64 rounded-xl border border-line bg-panel p-2 shadow-[0_18px_50px_rgba(0,0,0,0.45)]">
          <div className="border-b border-line px-2 pb-2.5 pt-1">
            <div className="flex items-center gap-2">
              <span className="cond flex h-8 w-8 items-center justify-center rounded-lg border border-red/35 bg-red/10 text-xs font-bold text-red">
                {initialsFor(displayName)}
              </span>
              <div className="min-w-0">
                <div className="truncate text-[12.5px] font-semibold text-ink">{displayName}</div>
                <div className="truncate text-[10.5px] text-muted">
                  @{user?.username ?? "operator"} · Level {progress?.level ?? 1}
                </div>
              </div>
            </div>
            <div className="mt-2 flex items-center justify-between text-[10.5px] text-muted">
              <span>{progress?.total_xp ?? 0} XP earned</span>
              <span className="flex items-center gap-1 text-amber">
                <Zap size={10} />
                {progress?.completed_challenges ?? 0} cleared
              </span>
            </div>
          </div>
          <div className="py-1">
            <Link
              to="/progress"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2 rounded-md px-2 py-1.5 text-xs text-ink no-underline hover:bg-panel2"
            >
              <TrendingUp size={13} className="text-muted" />
              Learning Progress
            </Link>
            <Link
              to="/settings"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2 rounded-md px-2 py-1.5 text-xs text-ink no-underline hover:bg-panel2"
            >
              <Settings size={13} className="text-muted" />
              Settings
            </Link>
            <Link
              to="/documentation"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2 rounded-md px-2 py-1.5 text-xs text-ink no-underline hover:bg-panel2"
            >
              <BookOpen size={13} className="text-muted" />
              Documentation
            </Link>
          </div>
          <div className="border-t border-line pt-1">
            <button
              type="button"
              className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-xs text-red hover:bg-reddim"
              onClick={() => {
                clearAuth();
                window.location.reload();
              }}
            >
              <LogOut size={13} />
              Sign out
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

export default function Layout() {
  const location = useLocation();
  const { theme, setTheme } = useTheme();
  const [lines, setLines] = useState<ConsoleEntry[]>([]);
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return localStorage.getItem("redrabbit_sidebar_collapsed") === "1";
    } catch {
      return false;
    }
  });
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
    setMobileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    try {
      localStorage.setItem("redrabbit_sidebar_collapsed", collapsed ? "1" : "0");
    } catch {
      // ignore
    }
  }, [collapsed]);

  useEffect(() => {
    return subscribeConsole((entry) => {
      setLines((current) => [entry, ...current].slice(0, 7));
    });
  }, []);

  const meQuery = useQuery({
    queryKey: ["me"],
    queryFn: () => apiGet<UserProfile>("/auth/me"),
    staleTime: 60000,
  });
  const progressQuery = useQuery({
    queryKey: ["progress"],
    queryFn: () => apiGet<ProgressData>("/progress"),
    refetchInterval: 30000,
  });
  const dashboardQuery = useQuery({
    queryKey: ["dashboard"],
    queryFn: () => apiGet<DashboardData>("/dashboard"),
    refetchInterval: 15000,
  });

  const me = meQuery.data;
  const progress = progressQuery.data;
  const activity = dashboardQuery.data?.recent_activity ?? [];
  const crumb = useMemo(() => breadcrumbFor(location.pathname), [location.pathname]);
  const sidebarWidth = collapsed ? 76 : 272;

  const sidebarContent = (isCollapsed: boolean, onNavigate?: () => void) => (
    <>
      <div
        className={`flex h-16 flex-none items-center gap-2 border-b border-line px-4 ${
          isCollapsed ? "justify-center" : "justify-between"
        }`}
      >
        <Brand collapsed={isCollapsed} />
        {!isCollapsed ? (
          <button
            type="button"
            className="flex h-8 w-8 flex-none items-center justify-center rounded-lg border border-line/80 bg-bg/40 text-muted transition hover:border-red/40 hover:bg-panel hover:text-ink"
            aria-label="Collapse sidebar"
            title="Collapse sidebar"
            onClick={() => setCollapsed(true)}
          >
            <PanelLeftClose size={15} />
          </button>
        ) : null}
      </div>
      {isCollapsed ? (
        <button
          type="button"
          className="mx-auto mt-3 flex h-8 w-8 items-center justify-center rounded-lg border border-line/80 bg-bg/40 text-muted transition hover:border-red/40 hover:bg-panel hover:text-ink"
          aria-label="Expand sidebar"
          title="Expand sidebar"
          onClick={() => setCollapsed(false)}
        >
          <PanelLeftOpen size={15} />
        </button>
      ) : null}
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain pb-2 pt-3">
        <SidebarNav
          pathname={location.pathname}
          collapsed={isCollapsed}
          onNavigate={onNavigate}
        />
      </div>
      <div className="flex-none border-t border-line p-3">
        <ProfileCard
          user={me}
          progress={progress}
          collapsed={isCollapsed}
          onNavigate={onNavigate}
        />
      </div>
    </>
  );

  return (
    <div className="flex min-h-screen bg-bg text-ink">
      <aside
        className="app-sidebar sticky top-0 hidden h-screen flex-none flex-col border-r border-line transition-[width] duration-200 lg:flex"
        style={{ width: sidebarWidth }}
      >
        {sidebarContent(collapsed)}
      </aside>

      {mobileOpen ? (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="absolute inset-0 bg-black/60"
            aria-hidden="true"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="app-sidebar relative z-10 flex h-full w-[280px] flex-col border-r border-line shadow-2xl">
            <div className="flex h-16 flex-none items-center justify-between gap-2 border-b border-line px-4">
              <Brand collapsed={false} />
              <button
                type="button"
                className="flex h-8 w-8 items-center justify-center rounded-lg text-muted hover:bg-panel hover:text-ink"
                aria-label="Close navigation"
                onClick={() => setMobileOpen(false)}
              >
                <X size={17} />
              </button>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto pb-2 pt-3">
              <SidebarNav
                pathname={location.pathname}
                collapsed={false}
                onNavigate={() => setMobileOpen(false)}
              />
            </div>
            <div className="flex-none border-t border-line p-3">
              <ProfileCard
                user={me}
                progress={progress}
                collapsed={false}
                onNavigate={() => setMobileOpen(false)}
              />
            </div>
          </aside>
        </div>
      ) : null}

      <div className="flex min-h-screen min-w-0 flex-1 flex-col">
        <header className="brand-shadow sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-line bg-bg2 px-4 sm:px-6">
          <button
            type="button"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-line bg-bg text-muted lg:hidden"
            aria-label="Open navigation"
            onClick={() => setMobileOpen(true)}
          >
            <Menu size={17} />
          </button>
          <div className="flex min-w-0 items-center gap-1.5 rounded-lg border border-line/70 bg-bg/50 px-2.5 py-1.5 text-[11.5px]">
            <span className="hidden text-muted sm:inline">{crumb.section}</span>
            <ChevronRight size={11} className="hidden flex-none text-muted/50 sm:block" />
            <span className="truncate font-medium text-ink">{crumb.label}</span>
          </div>
          <div className="flex-1" />
          <ActiveLabIndicator />
          <div className="hidden h-5 w-px bg-line sm:block" />
          <button
            type="button"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-line bg-bg text-muted transition hover:border-red/50 hover:text-ink"
            id="theme"
            title="Toggle theme"
            aria-label="Toggle theme"
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
          >
            {theme === "dark" ? <Moon size={15} /> : <Sun size={15} />}
          </button>
          <NotificationsMenu items={activity} />
          <UserMenu user={me} progress={progress} />
        </header>

        <main className="min-w-0 flex-1 px-4 pb-8 pt-6 sm:px-6 lg:px-8">
          {isDemoMode ? (
            <div className="mb-4 rounded-lg border border-amber/30 bg-amberdim/25 px-4 py-2.5 text-[11.5px] leading-relaxed text-muted">
              <span className="font-semibold text-amber">UI demo preview:</span> this hosted build
              uses sample data and a mock backend. Download and install RedRabbit locally for target
              VMs, labs, trusted validation, and progress tracking.
            </div>
          ) : null}
          <Outlet />
        </main>

        <footer className="border-t border-line bg-bg px-5 pb-3 pt-2.5">
          <div className="mono mb-1.5 flex items-center gap-2 text-[10.5px] text-muted">
            <span className="h-[6px] w-[6px] rounded-full bg-ok" />
            LAB CONSOLE
          </div>
          <div className="mono space-y-0.5 text-[11.5px]">
            {lines.length === 0 ? (
              <div className="text-muted/70">[ready] waiting for API actions…</div>
            ) : (
              lines.map((line) => (
                <div key={line.id} className="break-words text-ink-soft">
                  <span
                    className={
                      line.tone === "err"
                        ? "text-red"
                        : line.tone === "ok"
                          ? "text-ok"
                          : line.tone === "warn"
                            ? "text-amber"
                            : "text-muted"
                    }
                  >
                    [{new Date(line.at).toLocaleTimeString()}]
                  </span>{" "}
                  {line.message}
                </div>
              ))
            )}
          </div>
        </footer>
      </div>
    </div>
  );
}
