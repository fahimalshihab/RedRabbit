export const isDemoMode =
  import.meta.env.VITE_DEMO_MODE === "1" || import.meta.env.VITE_DEMO_MODE === "true";

export class DemoRequestError extends Error {
  status: number;
  detail?: unknown;

  constructor(status: number, message: string, detail?: unknown) {
    super(message);
    this.name = "DemoRequestError";
    this.status = status;
    this.detail = detail;
  }
}

type Json = Record<string, any>;

let dataPromise: Promise<Json> | null = null;
let state: {
  data: Json;
  sessions: Json[];
  evidence: Map<string, Json[]>;
  nextEvidenceId: number;
} | null = null;

const clone = <T,>(value: T): T =>
  value === undefined ? value : (JSON.parse(JSON.stringify(value)) as T);

const now = () => new Date().toISOString();

async function loadState() {
  if (state) return state;
  if (!dataPromise) {
    dataPromise = fetch("/demo-data.json").then(async (response) => {
      if (!response.ok) throw new Error(`Failed to load demo data (${response.status})`);
      return (await response.json()) as Json;
    });
  }
  const data = await dataPromise;
  state = {
    data,
    sessions: clone(data.sessions ?? []),
    evidence: new Map(),
    nextEvidenceId: 1,
  };
  return state;
}

function findChallenge(data: Json, challengeId: string) {
  return data.challengeDetails?.[challengeId] ?? null;
}

function roundedHostPorts(challenge: Json): Record<string, number> {
  const ports: number[] = challenge.service_ports ?? [];
  const mapping: Record<string, number> = {};
  ports.forEach((port: number, index: number) => {
    mapping[String(port)] = 22000 + index;
  });
  return mapping;
}

function buildInstructions(challenge: Json, targetIp: string, host: string) {
  const mapping = roundedHostPorts(challenge);
  const commands: Json[] = [];
  Object.entries(mapping).forEach(([targetPort, hostPort]) => {
    commands.push({
      label: `Probe forwarded service port ${targetPort}`,
      command: `nmap -sV -p ${hostPort} ${host}`,
      description: `Target TCP ${targetPort} is forwarded to ${host}:${hostPort}.`,
    });
    if (targetPort === "22") {
      commands.push({
        label: "SSH via forwarded port",
        command: `ssh msfadmin@${host} -p ${hostPort}`,
        description: "Agentless external SSH client instruction; run from your own machine.",
      });
    }
  });
  return {
    mode: "port_forward",
    host,
    target_ip: targetIp,
    ports: mapping,
    commands,
    notes: [
      "Static UI preview: start the installed local RedRabbit backend to run real target labs.",
      "Run all commands manually from your own external Kali/Linux machine. RedRabbit never executes learner commands.",
      "The target subnet is isolated from the physical LAN and has no outbound internet forwarding.",
    ],
    suggested_commands: [],
  };
}

function sessionObjectives(detail: Json) {
  return (detail.objectives ?? []).map((objective: Json) => ({
    ...objective,
    status: "pending",
    validation_method: "",
    explanation: "",
    trusted_evidence: {},
    updated_at: null,
  }));
}

function createSessionFromChallenge(s: NonNullable<typeof state>, challenge: Json) {
  const detail = findChallenge(s.data, challenge.id) ?? challenge;
  const ts = now();
  const host = s.data.host?.host_ip ?? "192.168.1.100";
  const targetIp = "192.168.170.20";
  const session = {
    id: `demo-${Date.now().toString(36)}`,
    user_id: s.data.user.id,
    challenge_id: challenge.id,
    challenge_name: challenge.name,
    status: "created",
    provider: challenge.provider,
    target_image: challenge.target_image,
    vm_name: "",
    vm_id: null,
    network_name: "",
    target_ip: null,
    connection_mode: "port_forward",
    host_address: host,
    forwarded_ports: {},
    connection_instructions: null,
    error_message: null,
    created_at: ts,
    started_at: null,
    stopped_at: null,
    updated_at: ts,
    objectives: sessionObjectives(detail),
    resources: [],
  };
  s.sessions.unshift(session);
  return session;
}

function startSession(s: NonNullable<typeof state>, session: Json) {
  const challenge = findChallenge(s.data, session.challenge_id) ?? {
    service_ports: [22],
  };
  const host = s.data.host?.host_ip ?? "192.168.1.100";
  const targetIp = "192.168.170.20";
  const instructions = buildInstructions(challenge, targetIp, host);
  session.status = "running";
  session.provider = session.provider || "libvirt";
  session.vm_name = session.vm_name || "redrabbit-demo";
  session.vm_id = session.vm_id || "redrabbit-demo";
  session.network_name = session.network_name || "redrabbit-net-demo";
  session.target_ip = targetIp;
  session.host_address = host;
  session.forwarded_ports = instructions.ports;
  session.connection_instructions = instructions;
  session.started_at = session.started_at || now();
  session.stopped_at = null;
  session.updated_at = now();
  return session;
}

function computeProgress(data: Json) {
  const passedByChallenge = new Map<string, Set<string>>();
  const setFor = (challengeId: string) => {
    if (!passedByChallenge.has(challengeId)) passedByChallenge.set(challengeId, new Set());
    return passedByChallenge.get(challengeId)!;
  };
  Object.entries(data.samplePassed ?? {}).forEach(([challengeId, ids]) => {
    (ids as string[]).forEach((id) => setFor(challengeId).add(id));
  });

  const ts = data.generatedAt;
  const challengeEntries: Json[] = [];
  let totalObjectives = 0;
  let completedObjectives = 0;
  let completedChallenges = 0;
  let totalXp = 0;

  for (const challenge of data.challenges ?? []) {
    const detail = findChallenge(data, challenge.id);
    const objectives = (detail?.objectives ?? []).filter((objective: Json) => !objective.internal);
    const passed = setFor(challenge.id);
    const done = objectives.filter((objective: Json) => passed.has(objective.id)).length;
    const xp = objectives
      .filter((objective: Json) => passed.has(objective.id))
      .reduce((sum: number, objective: Json) => sum + (objective.xp ?? 0), 0);
    const cleared = objectives.length > 0 && done === objectives.length;
    totalObjectives += objectives.length;
    completedObjectives += done;
    if (cleared) completedChallenges += 1;
    totalXp += xp;
    challengeEntries.push({
      challenge_id: challenge.id,
      name: challenge.name,
      category: challenge.category,
      difficulty: challenge.difficulty,
      objectives_completed: done,
      objectives_total: objectives.length,
      completed: cleared,
      xp_earned: xp,
      service_ports: challenge.service_ports ?? [],
      first_started_at: done > 0 ? ts : null,
      completed_at: cleared ? ts : null,
      updated_at: done > 0 ? ts : null,
    });
  }
  challengeEntries.sort((a, b) => {
    const aPort = a.service_ports.length ? Math.min(...a.service_ports) : 10 ** 9;
    const bPort = b.service_ports.length ? Math.min(...b.service_ports) : 10 ** 9;
    return aPort - bPort || String(a.name).localeCompare(String(b.name));
  });

  return {
    total_xp: totalXp,
    level: 1 + Math.floor(totalXp / 250),
    completed_challenges: completedChallenges,
    total_challenges: (data.challenges ?? []).length,
    objectives_completed: completedObjectives,
    objectives_total: totalObjectives,
    challenges: challengeEntries,
    recent_activity: clone(data.recentActivity ?? []),
  };
}

function buildDashboard(s: NonNullable<typeof state>) {
  const progress = computeProgress(s.data);
  const activeSessions = s.sessions
    .filter((session) => ["running", "starting", "created"].includes(session.status))
    .slice(0, 5);
  const running = s.sessions.find((session) => session.status === "running");
  const activeTarget = running
    ? {
        session_id: running.id,
        challenge_id: running.challenge_id,
        challenge_name: running.challenge_name,
        vm_name: running.vm_name,
        vm_id: running.vm_id,
        target_ip: running.target_ip,
        status: running.status,
        provider: running.provider,
        forwarded_ports: running.forwarded_ports,
      }
    : null;
  return {
    active_sessions: clone(activeSessions),
    challenge_counts: {
      total: progress.total_challenges,
      cleared: progress.completed_challenges,
    },
    completed_objectives: progress.objectives_completed,
    host: clone(s.data.host),
    hypervisors: clone(s.data.hypervisors),
    recent_activity: progress.recent_activity,
    active_target: activeTarget,
  };
}

function matchListIds(path: string, pattern: RegExp) {
  const match = path.match(pattern);
  return match ? decodeURIComponent(match[1]) : null;
}

function tutorResponse(body: Json) {
  const output = String(body?.terminal_output ?? "");
  const lines = output.split("\n").filter((line) => line.trim());
  const observations = output.trim()
    ? [`Submitted text contains ${lines.length} non-empty line(s).`]
    : [];
  return {
    summary:
      "This is the static UI preview. The real learning assistant analyses submitted terminal output in the local RedRabbit install.",
    observations,
    unknowns: [
      "No live target or validator is running in the preview, so results cannot be trusted here.",
    ],
    next_step: {
      objective: "Install RedRabbit locally",
      guidance:
        "Run the backend locally, start a target lab, then use the tutor and trusted validation against the real target.",
    },
    defensive_lesson:
      "Minimize exposed services, keep service versions patched, restrict access to trusted networks, and monitor authentication and service logs.",
    source: "demo",
  };
}

export async function demoRequest(path: string, method: string, body?: unknown): Promise<unknown> {
  const s = await loadState();
  const normalized = path.split("?")[0].replace(/\/+$/, "") || "/";
  const upper = method.toUpperCase();
  const payload = (body ?? {}) as Json;

  if (normalized === "/auth/local" || normalized === "/auth/login" || normalized === "/auth/register") {
    return {
      access_token: "demo-preview-token",
      token_type: "bearer",
      expires_at: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
      user: clone(s.data.user),
    };
  }
  if (normalized === "/auth/me") return clone(s.data.user);
  if (normalized === "/health") {
    return {
      status: "ok",
      app: "RedRabbit",
      version: "0.1.0 (demo preview)",
      database: "demo",
      time: now(),
    };
  }
  if (normalized === "/challenges" && upper === "GET") return clone(s.data.challenges);
  const challengeId = matchListIds(normalized, /^\/challenges\/([^/]+)$/);
  if (challengeId && upper === "GET") {
    const detail = findChallenge(s.data, challengeId);
    if (!detail) throw new DemoRequestError(404, "Challenge not found");
    return clone(detail);
  }
  if (normalized === "/dashboard") return buildDashboard(s);
  if (normalized === "/progress") return computeProgress(s.data);
  if (normalized === "/sessions" && upper === "GET") return clone(s.sessions);
  if (normalized === "/sessions" && upper === "POST") {
    const challenge = (s.data.challenges ?? []).find(
      (item: Json) => item.id === payload.challenge_id,
    );
    if (!challenge) throw new DemoRequestError(404, "Challenge not found");
    return clone(createSessionFromChallenge(s, challenge));
  }
  const sessionId = matchListIds(normalized, /^\/sessions\/([^/]+)$/);
  if (sessionId) {
    const session = s.sessions.find((item) => item.id === sessionId);
    if (!session) throw new DemoRequestError(404, "Session not found");
    if (upper === "GET") return clone(session);
    if (upper === "DELETE") {
      s.sessions = s.sessions.filter((item) => item.id !== sessionId);
      return null;
    }
  }
  const sessionActionMatch = normalized.match(
    /^\/sessions\/([^/]+)\/(start|stop|reset|objectives|validate|review|evidence)$/,
  );
  if (sessionActionMatch) {
    const sid = decodeURIComponent(sessionActionMatch[1]);
    const verb = sessionActionMatch[2];
    const session = s.sessions.find((item) => item.id === sid);
    if (!session) throw new DemoRequestError(404, "Session not found");
    if (verb === "start") return clone(startSession(s, session));
    if (verb === "stop") {
      session.status = "stopped";
      session.stopped_at = now();
      session.updated_at = now();
      return clone(session);
    }
    if (verb === "reset") {
      session.status = "running";
      session.error_message = null;
      session.updated_at = now();
      return clone(session);
    }
    if (verb === "objectives" && upper === "GET") return clone(session.objectives);
    if (verb === "validate") {
      return {
        objective_id: payload.objective_id ?? "",
        status: "failed",
        validation_method: "demo_preview",
        timestamp: now(),
        explanation:
          "Static UI preview: trusted validation runs against a live target in the installed local app.",
        trusted_evidence: {},
      };
    }
    if (verb === "review") {
      return {
        objective_id: payload.objective_id ?? "",
        status: "pending_review",
        validation_method: "instructor_review",
        timestamp: now(),
        explanation: "Static UI preview: instructor review runs in the installed local app.",
        trusted_evidence: {},
      };
    }
    if (verb === "evidence") {
      const list = s.evidence.get(session.id) ?? [];
      if (upper === "GET") return clone(list);
      const entry = {
        id: s.nextEvidenceId++,
        session_id: session.id,
        objective_id: payload.objective_id ?? null,
        kind: payload.kind ?? "terminal_output",
        content: String(payload.content ?? ""),
        size_bytes: String(payload.content ?? "").length,
        created_at: now(),
      };
      list.unshift(entry);
      s.evidence.set(session.id, list);
      return clone(entry);
    }
  }
  if (normalized === "/tutor/hint" && upper === "POST") {
    const total = Math.max(1, Number(findChallenge(s.data, "ssh-basic-audit")?.hints_count ?? 1));
    return {
      level: 1,
      text: "Static UI preview: unlock real progressive hints by running RedRabbit locally.",
      objective_id: payload.objective_id ?? null,
      unlocked_levels: [1],
      total_levels: total,
      remaining: Math.max(0, total - 1),
    };
  }
  if (normalized === "/tutor/explain" && upper === "POST") return tutorResponse(payload);
  if (normalized === "/settings/tutor") {
    if (upper === "PUT") {
      s.data.tutorSettings = {
        ...s.data.tutorSettings,
        provider: payload.provider ?? "",
        model: payload.model ?? "",
        api_endpoint: payload.api_endpoint ?? "",
        temperature: payload.temperature ?? 0.2,
        max_tokens: payload.max_tokens ?? 800,
        has_api_key: Boolean(payload.api_key),
      };
    }
    return clone(s.data.tutorSettings);
  }
  if (normalized === "/hypervisors") return clone(s.data.hypervisors);
  if (normalized === "/vms" && upper === "GET") return clone(s.data.vms);
  if (/^\/vms\//.test(normalized) && upper === "POST") {
    const id = normalized.split("/")[2] ?? "redrabbit-demo";
    return { id, state: "running", message: "Static demo preview — VM controls are disabled." };
  }
  if (normalized === "/images" && upper === "GET") return clone(s.data.images);
  if (normalized === "/images/inbox" && upper === "GET") return [];
  if ((normalized === "/images/import" || normalized === "/images/export") && upper === "POST") {
    return {
      status: "demo",
      message:
        "Image import/export is disabled in the static UI preview. Run RedRabbit locally for VM image management.",
      image: null,
      output_path: null,
      sha256: null,
    };
  }
  if (normalized === "/network/status") return clone(s.data.networkStatus);
  if (normalized === "/network/configuration") return clone(s.data.networkConfiguration);
  if (normalized === "/reconcile" && upper === "POST") {
    return {
      sessions_checked: s.sessions.length,
      status_updates: [],
      missing_targets: [],
      unexpected_running: [],
      orphan_targets: [],
    };
  }
  // Unknown endpoint: keep the demo UI stable rather than crashing pages.
  return upper === "GET" ? [] : {};
}
