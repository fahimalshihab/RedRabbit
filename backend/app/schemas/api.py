from __future__ import annotations

from datetime import datetime
from typing import Any

from pydantic import BaseModel, ConfigDict, Field, field_validator


class ORMModel(BaseModel):
    model_config = ConfigDict(from_attributes=True)


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    expires_at: datetime
    user: "UserOut"


class RegisterRequest(BaseModel):
    username: str = Field(min_length=3, max_length=64, pattern=r"^[A-Za-z0-9_.-]+$")
    password: str = Field(min_length=8, max_length=256)
    display_name: str = Field(default="", max_length=128)


class LoginRequest(BaseModel):
    username: str = Field(min_length=1, max_length=64)
    password: str = Field(min_length=1, max_length=256)


class LocalAuthRequest(BaseModel):
    display_name: str = Field(default="Local Operator", max_length=128)


class UserOut(ORMModel):
    id: int
    username: str
    display_name: str
    role: str
    created_at: datetime


class HealthResponse(BaseModel):
    status: str
    app: str
    version: str
    database: str
    time: datetime


class ObjectiveOut(BaseModel):
    id: str
    key: str
    title: str
    description: str
    order_index: int
    xp: int
    validation_type: str
    internal: bool = False


class ChallengeSummary(BaseModel):
    id: str
    name: str
    version: str
    category: str
    difficulty: str
    estimated_minutes: int
    description: str
    provider: str
    target_image: str
    environment_type: str
    learning_goals: list[str]
    objective_count: int
    xp: int
    required_image: str
    image_ready: bool
    availability: str
    completion_status: str
    objectives_completed: int
    cleared: bool
    service_id: str = ""
    service_name: str = ""
    service_ports: list[int] = Field(default_factory=list)


class ChallengeDetail(ChallengeSummary):
    suggested_commands: list[dict[str, Any]]
    objectives: list[ObjectiveOut]
    hints_count: int
    reset_strategy: str
    lessons: list[dict[str, Any]] = Field(default_factory=list)


class SessionCreateRequest(BaseModel):
    challenge_id: str = Field(min_length=1, max_length=128)


class ConnectionInstructions(BaseModel):
    mode: str
    host: str | None = None
    target_ip: str | None = None
    ports: dict[str, int] = Field(default_factory=dict)
    commands: list[dict[str, str]] = Field(default_factory=list)
    suggested_commands: list[dict[str, str]] = Field(default_factory=list)
    notes: list[str] = Field(default_factory=list)


class ObjectiveProgressOut(BaseModel):
    id: str
    key: str
    title: str
    description: str
    xp: int
    validation_type: str
    internal: bool = False
    status: str
    validation_method: str
    explanation: str
    trusted_evidence: dict[str, Any] = Field(default_factory=dict)
    updated_at: datetime | None = None


class SessionOut(BaseModel):
    id: str
    user_id: int
    challenge_id: str
    challenge_name: str
    status: str
    provider: str
    target_image: str
    vm_name: str
    vm_id: str | None
    network_name: str
    target_ip: str | None
    connection_mode: str
    host_address: str | None
    forwarded_ports: dict[str, int] = Field(default_factory=dict)
    connection_instructions: ConnectionInstructions | None = None
    error_message: str | None
    created_at: datetime
    started_at: datetime | None
    stopped_at: datetime | None
    updated_at: datetime
    objectives: list[ObjectiveProgressOut] = Field(default_factory=list)
    resources: list[dict[str, Any]] = Field(default_factory=list)


class SessionEventOut(ORMModel):
    id: int
    kind: str
    external_id: str
    details: dict[str, Any]
    created_at: datetime


class ValidateRequest(BaseModel):
    objective_id: str = Field(min_length=1, max_length=255)
    answer: str | None = Field(default=None, max_length=4096)


class ValidationResponse(BaseModel):
    objective_id: str
    status: str
    validation_method: str
    timestamp: datetime
    explanation: str
    trusted_evidence: dict[str, Any] = Field(default_factory=dict)


class InstructorReviewRequest(BaseModel):
    objective_id: str
    approved: bool
    note: str = Field(default="", max_length=2048)


class EvidenceCreateRequest(BaseModel):
    content: str = Field(min_length=1)
    kind: str = Field(default="terminal_output", max_length=64)
    objective_id: str | None = Field(default=None, max_length=255)

    @field_validator("kind")
    @classmethod
    def validate_kind(cls, value: str) -> str:
        allowed = {"terminal_output", "command_output", "notes", "file_content", "screenshot_text"}
        if value not in allowed:
            raise ValueError(f"kind must be one of {sorted(allowed)}")
        return value


class EvidenceOut(ORMModel):
    id: int
    session_id: str
    objective_id: str | None
    kind: str
    content: str
    size_bytes: int
    created_at: datetime


class HintRequest(BaseModel):
    session_id: str
    objective_id: str | None = None


class HintOut(BaseModel):
    level: int
    text: str
    objective_id: str | None = None
    unlocked_levels: list[int]
    total_levels: int
    remaining: int


class ExplainRequest(BaseModel):
    session_id: str
    objective_id: str | None = None
    question: str = Field(default="", max_length=4096)
    terminal_output: str = Field(default="", max_length=65536)


class TutorNextStep(BaseModel):
    objective: str = ""
    guidance: str = ""


class TutorResponse(BaseModel):
    summary: str
    observations: list[str] = Field(default_factory=list)
    unknowns: list[str] = Field(default_factory=list)
    next_step: TutorNextStep = Field(default_factory=TutorNextStep)
    defensive_lesson: str = ""
    source: str = "structured"


class HypervisorOut(BaseModel):
    id: str
    name: str
    available: bool
    reason: str = ""
    version: str | None = None
    details: dict[str, Any] = Field(default_factory=dict)


class VMOut(BaseModel):
    id: str
    name: str
    provider: str
    state: str
    memory_mb: int | None = None
    vcpus: int | None = None
    disk_paths: list[str] = Field(default_factory=list)
    network: str | None = None
    ip_address: str | None = None
    managed: bool = False
    session_id: str | None = None
    details: dict[str, Any] = Field(default_factory=dict)


class VMOperationResponse(BaseModel):
    id: str
    state: str
    message: str


class ImageOut(ORMModel):
    id: str
    name: str
    version: str
    architecture: str
    guest_os: str
    format: str
    path: str
    source_name: str | None
    source_provider: str | None
    size_bytes: int
    sha256: str
    hypervisors: list[str]
    formats: list[str]
    resources: dict[str, Any]
    network_role: str
    reset_strategy: str
    validation_status: str
    validation_message: str
    updated_at: datetime


class ImageImportRequest(BaseModel):
    source_path: str = Field(min_length=1, max_length=1024)
    image_id: str | None = Field(default=None, max_length=128)
    name: str | None = Field(default=None, max_length=255)
    wait: bool = True


class ImageExportRequest(BaseModel):
    image_id: str = Field(min_length=1, max_length=128)
    output_format: str = Field(pattern=r"^(qcow2|vmdk|vdi|raw)$")
    output_name: str | None = Field(default=None, max_length=128)


class ImageOperationResponse(BaseModel):
    status: str
    message: str
    image: ImageOut | None = None
    output_path: str | None = None
    sha256: str | None = None


class NetworkStatusOut(BaseModel):
    managed_network: str
    isolated_network_present: bool
    subnets: list[dict[str, Any]]
    conflicts: list[dict[str, Any]]
    connectivity_mode: str
    host_address: str
    firewall_enforced: bool
    notes: list[str] = Field(default_factory=list)


class NetworkConfigurationOut(BaseModel):
    mode: str
    host_address: str
    lab_network_name: str
    target_subnet: str | None
    allowlisted_service_ports: list[int]
    port_forward_range: dict[str, int]
    external_machine_requirements: list[str]


class ProgressOut(BaseModel):
    total_xp: int
    level: int
    completed_challenges: int
    total_challenges: int
    objectives_completed: int
    objectives_total: int
    challenges: list[dict[str, Any]]
    recent_activity: list[dict[str, Any]]


class DashboardOut(BaseModel):
    active_sessions: list[dict[str, Any]]
    challenge_counts: dict[str, int]
    completed_objectives: int
    host: dict[str, Any]
    hypervisors: list[HypervisorOut]
    recent_activity: list[dict[str, Any]]
    active_target: dict[str, Any] | None


class TutorSettingsOut(BaseModel):
    provider: str
    model: str
    api_endpoint: str
    temperature: float
    max_tokens: int
    has_api_key: bool


class TutorSettingsUpdate(BaseModel):
    provider: str = Field(default="", max_length=128)
    model: str = Field(default="", max_length=128)
    api_endpoint: str = Field(default="", max_length=512)
    api_key: str | None = Field(default=None, max_length=1024)
    temperature: float = Field(default=0.2, ge=0.0, le=2.0)
    max_tokens: int = Field(default=800, ge=64, le=4096)


TokenResponse.model_rebuild()
