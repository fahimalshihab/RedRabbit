import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import App from "./App";

const now = new Date().toISOString();

const challengeSummary = {
  id: "ssh-basic-audit",
  name: "SSH Basic Audit",
  version: "1.0.0",
  category: "network-security",
  difficulty: "beginner",
  estimated_minutes: 30,
  description: "Investigate SSH on a vulnerable target.",
  provider: "libvirt",
  target_image: "redrabbit-metasploitable2",
  environment_type: "kvm-virtual-machine",
  learning_goals: ["Discover services"],
  objective_count: 4,
  xp: 150,
  required_image: "redrabbit-metasploitable2",
  image_ready: true,
  availability: "available",
  completion_status: "not_started",
  objectives_completed: 0,
  cleared: false,
};

const progressData = {
  total_xp: 25,
  level: 1,
  completed_challenges: 0,
  total_challenges: 1,
  objectives_completed: 1,
  objectives_total: 4,
  challenges: [
    {
      challenge_id: "ssh-basic-audit",
      name: "SSH Basic Audit",
      category: "network-security",
      difficulty: "beginner",
      objectives_completed: 1,
      objectives_total: 4,
      completed: false,
      xp_earned: 25,
      first_started_at: now,
      completed_at: null,
      updated_at: now,
    },
  ],
  recent_activity: [],
};

const dashboardData = {
  active_sessions: [],
  challenge_counts: { total: 1, cleared: 0 },
  completed_objectives: 1,
  host: {
    hostname: "labhost",
    platform: "Linux",
    os_name: "Debian GNU/Linux 12",
    os_id: "debian",
    os_version: "12",
    kernel: "6.1",
    architecture: "x86_64",
    cpu_count: 8,
    cpu_percent: 12.5,
    memory_total_mb: 16384,
    memory_used_mb: 4096,
    memory_percent: 25,
    disk_total_gb: 500,
    disk_free_gb: 300,
    disk_percent: 40,
    kvm_device: true,
    kvm_accessible: true,
    host_ip: "192.168.1.50",
    supported_host_os: true,
    host_os_recommendation: null,
    uptime_seconds: 100,
  },
  hypervisors: [
    { id: "libvirt", name: "KVM/QEMU (libvirt)", available: true, reason: "connected", version: "12.0", details: {} },
  ],
  recent_activity: [],
  active_target: null,
};

function mockFetch(url: string) {
  if (url.endsWith("/auth/local")) {
    return Promise.resolve(
      new Response(
        JSON.stringify({
          access_token: "token",
          token_type: "bearer",
          expires_at: now,
          user: { id: 1, username: "local_operator", display_name: "Local Operator", role: "admin", created_at: now },
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      ),
    );
  }
  const map: Record<string, unknown> = {
    "/challenges": [challengeSummary],
    "/sessions": [],
    "/progress": progressData,
    "/dashboard": dashboardData,
    "/hypervisors": dashboardData.hypervisors,
    "/vms": [],
    "/auth/me": { id: 1, username: "local_operator", display_name: "Local Operator", role: "admin", created_at: now },
  };
  const key = Object.keys(map).find((path) => url.endsWith(path));
  return Promise.resolve(
    new Response(JSON.stringify(key ? map[key] : { detail: "Not found" }), {
      status: key ? 200 : 404,
      headers: { "Content-Type": "application/json" },
    }),
  );
}

describe("RedRabbit app", () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.history.pushState({}, "", "/");
    vi.stubGlobal("fetch", vi.fn(mockFetch));
  });

  it("authenticates locally, renders the dashboard, and navigates via the sidebar", async () => {
    const user = userEvent.setup();
    render(<App />);
    await waitFor(() => expect(screen.getByRole("heading", { name: "Dashboard" })).toBeInTheDocument());
    expect(screen.getByText(/Debian GNU\/Linux 12/)).toBeInTheDocument();
    expect(screen.getByText("KVM/QEMU (libvirt)")).toBeInTheDocument();

    const vmLinks = screen.getAllByRole("link", { name: /VM Manager/i });
    await user.click(vmLinks[0]);
    await waitFor(() => expect(screen.getByRole("heading", { name: "VM Manager" })).toBeInTheDocument());
    expect(screen.getByText(/No RedRabbit target VMs found/i)).toBeInTheDocument();
  });

  it("shows the login form when loopback auto-login is unavailable", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("denied", { status: 403 })));
    render(<App />);
    await waitFor(() => expect(screen.getByRole("button", { name: "Create account" })).toBeInTheDocument());
    expect(screen.getByText(/Sign in to the local platform/i)).toBeInTheDocument();
  });
});
