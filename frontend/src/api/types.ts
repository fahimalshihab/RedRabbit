export type User = {
  id: number;
  username: string;
  display_name: string;
  role: string;
  created_at: string;
};

export type TokenResponse = {
  access_token: string;
  token_type: string;
  expires_at: string;
  user: User;
};

export type ChallengeSummary = {
  id: string;
  name: string;
  version: string;
  category: string;
  difficulty: string;
  estimated_minutes: number;
  description: string;
  provider: string;
  target_image: string;
  environment_type: string;
  learning_goals: string[];
  objective_count: number;
  xp: number;
  required_image: string;
  image_ready: boolean;
  availability: string;
  completion_status: string;
  objectives_completed: number;
  cleared: boolean;
  service_id: string;
  service_name: string;
  service_ports: number[];
};

export type ObjectiveDefinition = {
  id: string;
  key: string;
  title: string;
  description: string;
  order_index: number;
  xp: number;
  validation_type: string;
  internal?: boolean;
};

export type ChallengeDetail = ChallengeSummary & {
  suggested_commands: { label: string; command: string; description?: string }[];
  objectives: ObjectiveDefinition[];
  hints_count: number;
  reset_strategy: string;
  lessons: LessonSection[];
};

export type LessonFlowNode = {
  label: string;
  detail: string;
};

export type LessonStepItem = {
  title: string;
  description: string;
  command: string | null;
};

export type LessonBlock =
  | { type: "text"; content: string }
  | {
      type: "command";
      label: string;
      command: string;
      description: string;
      expected_output: string | null;
      note: string | null;
    }
  | { type: "callout"; tone: "info" | "warning" | "success" | "danger"; title: string; content: string }
  | { type: "checklist"; title: string; items: string[] }
  | { type: "steps"; title: string; items: LessonStepItem[] }
  | { type: "flow"; title: string; nodes: LessonFlowNode[] }
  | { type: "diagram"; title: string; src: string; caption: string; aspect: string; max_width?: number | null }
  | { type: "table"; title: string; headers: string[]; rows: string[][] };

export type LessonSection = {
  id: string;
  title: string;
  summary: string;
  blocks: LessonBlock[];
};

export type ObjectiveProgress = ObjectiveDefinition & {
  status: string;
  validation_method: string;
  explanation: string;
  trusted_evidence: Record<string, unknown>;
  updated_at: string | null;
};

export type ConnectionInstructions = {
  mode: string;
  host: string | null;
  target_ip: string | null;
  ports: Record<string, number>;
  commands: { label: string; command: string; description?: string }[];
  suggested_commands: { label: string; command: string; description?: string }[];
  notes: string[];
};

export type ResourceInfo = {
  id: number;
  provider: string;
  kind: string;
  external_id: string;
  owned: boolean;
  details: Record<string, unknown>;
  created_at: string | null;
};

export type LabSession = {
  id: string;
  user_id: number;
  challenge_id: string;
  challenge_name: string;
  status: string;
  provider: string;
  target_image: string;
  vm_name: string;
  vm_id: string | null;
  network_name: string;
  target_ip: string | null;
  connection_mode: string;
  host_address: string | null;
  forwarded_ports: Record<string, number>;
  connection_instructions: ConnectionInstructions | null;
  error_message: string | null;
  created_at: string;
  started_at: string | null;
  stopped_at: string | null;
  updated_at: string;
  objectives: ObjectiveProgress[];
  resources: ResourceInfo[];
};

export type ValidationResponse = {
  objective_id: string;
  status: string;
  validation_method: string;
  timestamp: string;
  explanation: string;
  trusted_evidence: Record<string, unknown>;
};

export type EvidenceOut = {
  id: number;
  session_id: string;
  objective_id: string | null;
  kind: string;
  content: string;
  size_bytes: number;
  created_at: string;
};

export type HintOut = {
  level: number;
  text: string;
  objective_id: string | null;
  unlocked_levels: number[];
  total_levels: number;
  remaining: number;
};

export type TutorResponse = {
  summary: string;
  observations: string[];
  unknowns: string[];
  next_step: { objective: string; guidance: string };
  defensive_lesson: string;
  source: string;
};

export type Hypervisor = {
  id: string;
  name: string;
  available: boolean;
  reason: string;
  version: string | null;
  details: Record<string, unknown>;
};

export type VM = {
  id: string;
  name: string;
  provider: string;
  state: string;
  memory_mb: number | null;
  vcpus: number | null;
  disk_paths: string[];
  network: string | null;
  ip_address: string | null;
  managed: boolean;
  session_id: string | null;
  details: Record<string, unknown>;
};

export type ImageInfo = {
  id: string;
  name: string;
  version: string;
  architecture: string;
  guest_os: string;
  format: string;
  path: string;
  source_name: string | null;
  source_provider: string | null;
  size_bytes: number;
  sha256: string;
  hypervisors: string[];
  formats: string[];
  resources: Record<string, unknown>;
  network_role: string;
  reset_strategy: string;
  validation_status: string;
  validation_message: string;
  updated_at: string;
};

export type ImageOperationResponse = {
  status: string;
  message: string;
  image: ImageInfo | null;
  output_path: string | null;
  sha256: string | null;
};

export type NetworkStatus = {
  managed_network: string;
  isolated_network_present: boolean;
  subnets: {
    cidr: string;
    source: string;
    network_name?: string;
    active?: boolean;
    forward_mode?: string;
  }[];
  conflicts: { network: string; cidr: string; overlaps: unknown[] }[];
  connectivity_mode: string;
  host_address: string;
  firewall_enforced: boolean;
  notes: string[];
};

export type NetworkConfiguration = {
  mode: string;
  host_address: string;
  lab_network_name: string;
  target_subnet: string | null;
  allowlisted_service_ports: number[];
  port_forward_range: { start: number; end: number };
  external_machine_requirements: string[];
};

export type ActivityItem = {
  type: string;
  timestamp: string;
  summary: string;
  session_id?: string | null;
  category?: string;
  status?: string;
};

export type ProgressData = {
  total_xp: number;
  level: number;
  completed_challenges: number;
  total_challenges: number;
  objectives_completed: number;
  objectives_total: number;
  challenges: {
    challenge_id: string;
    name: string;
    category: string;
    difficulty: string;
    objectives_completed: number;
    objectives_total: number;
    completed: boolean;
    xp_earned: number;
    first_started_at: string | null;
    completed_at: string | null;
    updated_at: string | null;
  }[];
  recent_activity: ActivityItem[];
};

export type DashboardData = {
  active_sessions: LabSession[];
  challenge_counts: { total: number; cleared: number };
  completed_objectives: number;
  host: {
    hostname: string;
    platform: string;
    os_name: string;
    os_id: string;
    os_version: string;
    kernel: string;
    architecture: string;
    cpu_count: number;
    cpu_percent: number;
    memory_total_mb: number;
    memory_used_mb: number;
    memory_percent: number;
    disk_total_gb: number;
    disk_free_gb: number;
    disk_percent: number;
    kvm_device: boolean;
    kvm_accessible: boolean;
    host_ip: string;
    supported_host_os: boolean;
    host_os_recommendation: string | null;
    uptime_seconds: number | null;
  };
  hypervisors: Hypervisor[];
  recent_activity: ActivityItem[];
  active_target: {
    session_id: string;
    challenge_id: string;
    challenge_name: string;
    vm_name: string;
    vm_id: string | null;
    target_ip: string | null;
    status: string;
    provider: string;
    forwarded_ports: Record<string, number>;
  } | null;
};

export type TutorSettings = {
  provider: string;
  model: string;
  api_endpoint: string;
  temperature: number;
  max_tokens: number;
  has_api_key: boolean;
};

export type InboxFile = {
  name: string;
  path: string;
  size_bytes: number;
};
