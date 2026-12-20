from __future__ import annotations

import re
from typing import Annotated, Any, Literal

from pydantic import (
    BaseModel,
    ConfigDict,
    Field,
    StringConstraints,
    field_validator,
    model_validator,
)

ID_PATTERN = r"^[a-z0-9][a-z0-9-]{1,63}$"
SAFE_REGEX_MAX = 256
ALLOWED_PROVIDERS = {"libvirt", "docker"}


class StrictModel(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)


class EnvironmentDefinition(StrictModel):
    provider: Literal["libvirt", "docker"]
    target_image: str = Field(pattern=ID_PATTERN)


class CommandSuggestion(StrictModel):
    label: str = Field(min_length=1, max_length=120)
    command: str = Field(min_length=1, max_length=1024)
    description: str = Field(default="", max_length=512)


class ServiceCheckValidation(StrictModel):
    type: Literal["service_check"]
    port: int = Field(ge=1, le=65535)
    protocol: Literal["tcp"] = "tcp"
    timeout_seconds: float = Field(default=3.0, ge=0.1, le=30.0)


class ServiceFingerprintValidation(StrictModel):
    type: Literal["service_fingerprint"]
    port: int = Field(ge=1, le=65535)
    pattern: str = Field(min_length=1, max_length=SAFE_REGEX_MAX)
    read_bytes: int = Field(default=512, ge=16, le=4096)
    timeout_seconds: float = Field(default=3.0, ge=0.1, le=30.0)
    probe: Annotated[str, StringConstraints(strip_whitespace=False)] | None = Field(
        default=None, max_length=512
    )

    @field_validator("pattern")
    @classmethod
    def validate_regex(cls, value: str) -> str:
        if any(token in value for token in ("(?R", "(?=", "(?!")):
            raise ValueError("Lookarounds and recursive patterns are not allowed")
        try:
            compiled = re.compile(value)
        except re.error as exc:
            raise ValueError(f"Invalid regular expression: {exc}") from exc
        if compiled.groups > 10:
            raise ValueError("Too many capture groups")
        return value

    @field_validator("probe")
    @classmethod
    def validate_probe(cls, value: str | None) -> str | None:
        if value is not None and "\x00" in value:
            raise ValueError("probe must not contain NUL bytes")
        return value


class FlagCheckValidation(StrictModel):
    type: Literal["flag_check"]
    flag_sha256: str = Field(pattern=r"^[a-f0-9]{64}$")


class FileStateValidation(StrictModel):
    type: Literal["file_state"]
    path: str = Field(min_length=1, max_length=512)
    exists: bool = True
    contains: str | None = Field(default=None, max_length=512)
    sha256: str | None = Field(default=None, pattern=r"^[a-f0-9]{64}$")

    @field_validator("path")
    @classmethod
    def validate_path(cls, value: str) -> str:
        if not value.startswith("/") or ".." in value.split("/") or "\x00" in value:
            raise ValueError("file_state path must be an absolute normalized target path")
        allowed_prefixes = ("/etc/", "/var/", "/tmp/", "/home/", "/opt/", "/usr/share/")
        if not value.startswith(allowed_prefixes):
            raise ValueError("file_state path is outside the allowed target paths")
        return value


class AccountStateValidation(StrictModel):
    type: Literal["account_state"]
    username: str = Field(min_length=1, max_length=64, pattern=r"^[a-z_][a-z0-9_-]{0,63}$")
    exists: bool = True


class InstructorReviewValidation(StrictModel):
    type: Literal["instructor_review"]
    rubric: str = Field(default="", max_length=1024)


ValidationDefinition = (
    ServiceCheckValidation
    | ServiceFingerprintValidation
    | FlagCheckValidation
    | FileStateValidation
    | AccountStateValidation
    | InstructorReviewValidation
)


class ObjectiveDefinition(StrictModel):
    id: str = Field(pattern=r"^[a-z0-9][a-z0-9-]{1,63}$")
    title: str = Field(min_length=1, max_length=255)
    description: str = Field(default="", max_length=2048)
    xp: int = Field(default=25, ge=0, le=500)
    internal: bool = False
    validation: ValidationDefinition = Field(discriminator="type")

    @field_validator("validation", mode="before")
    @classmethod
    def validate_validation(cls, value: Any) -> Any:
        if not isinstance(value, dict):
            raise ValueError("validation must be an object")
        kind = value.get("type")
        allowed = {
            "service_check",
            "service_fingerprint",
            "flag_check",
            "file_state",
            "account_state",
            "instructor_review",
        }
        if kind not in allowed:
            raise ValueError(f"Unsupported validator type: {kind!r}")
        return value


class HintDefinition(StrictModel):
    level: int = Field(ge=1, le=10)
    text: str = Field(min_length=1, max_length=2048)
    objective_id: str | None = Field(default=None, pattern=r"^[a-z0-9][a-z0-9-]{1,63}$")


class ResetDefinition(StrictModel):
    strategy: Literal["snapshot_restore"] = "snapshot_restore"


class LessonTextBlock(StrictModel):
    type: Literal["text"]
    content: str = Field(min_length=1, max_length=6000)


class LessonCommandBlock(StrictModel):
    type: Literal["command"]
    label: str = Field(min_length=1, max_length=160)
    command: str = Field(min_length=1, max_length=1024)
    description: str = Field(default="", max_length=1024)
    expected_output: str | None = Field(default=None, max_length=6000)
    note: str | None = Field(default=None, max_length=1024)


class LessonCalloutBlock(StrictModel):
    type: Literal["callout"]
    tone: Literal["info", "warning", "success", "danger"] = "info"
    title: str = Field(default="", max_length=160)
    content: str = Field(min_length=1, max_length=4000)


class LessonChecklistBlock(StrictModel):
    type: Literal["checklist"]
    title: str = Field(default="", max_length=160)
    items: list[str] = Field(min_length=1, max_length=30)


class LessonStepItem(StrictModel):
    title: str = Field(min_length=1, max_length=255)
    description: str = Field(default="", max_length=4000)
    command: str | None = Field(default=None, max_length=1024)


class LessonStepsBlock(StrictModel):
    type: Literal["steps"]
    title: str = Field(default="", max_length=160)
    items: list[LessonStepItem] = Field(min_length=1, max_length=30)


class LessonFlowNode(StrictModel):
    label: str = Field(min_length=1, max_length=160)
    detail: str = Field(default="", max_length=1024)


class LessonFlowBlock(StrictModel):
    type: Literal["flow"]
    title: str = Field(default="", max_length=160)
    nodes: list[LessonFlowNode] = Field(min_length=2, max_length=10)


class LessonDiagramBlock(StrictModel):
    type: Literal["diagram"]
    title: str = Field(default="", max_length=160)
    src: str = Field(pattern=r"^/diagrams/[a-z0-9][a-z0-9-]*\.html$")
    caption: str = Field(default="", max_length=1024)
    aspect: str = Field(default="3 / 2", pattern=r"^\d{1,5} / \d{1,5}$")
    max_width: int | None = Field(default=None, ge=240, le=1200)


class LessonTableBlock(StrictModel):
    type: Literal["table"]
    title: str = Field(default="", max_length=160)
    headers: list[str] = Field(min_length=1, max_length=10)
    rows: list[list[str]] = Field(min_length=1, max_length=100)

    @model_validator(mode="after")
    def validate_rows(self) -> "LessonTableBlock":
        width = len(self.headers)
        for row in self.rows:
            if len(row) != width:
                raise ValueError("Every table row must match the header column count")
        return self


LessonBlock = Annotated[
    LessonTextBlock
    | LessonCommandBlock
    | LessonCalloutBlock
    | LessonChecklistBlock
    | LessonStepsBlock
    | LessonFlowBlock
    | LessonDiagramBlock
    | LessonTableBlock,
    Field(discriminator="type"),
]


class LessonSection(StrictModel):
    id: str = Field(pattern=r"^[a-z0-9][a-z0-9-]{1,63}$")
    title: str = Field(min_length=1, max_length=255)
    summary: str = Field(default="", max_length=1024)
    blocks: list[LessonBlock] = Field(min_length=1, max_length=50)


class ChallengeManifest(StrictModel):
    id: str = Field(pattern=ID_PATTERN)
    name: str = Field(min_length=1, max_length=255)
    version: str = Field(pattern=r"^\d+\.\d+\.\d+$")
    category: str = Field(min_length=1, max_length=128)
    difficulty: Literal["beginner", "intermediate", "advanced"]
    estimated_minutes: int = Field(ge=1, le=600)
    description: str = Field(min_length=1, max_length=8192)
    environment: EnvironmentDefinition
    learning_goals: list[str] = Field(min_length=1, max_length=20)
    suggested_commands: list[CommandSuggestion] = Field(default_factory=list, max_length=20)
    objectives: list[ObjectiveDefinition] = Field(min_length=1, max_length=50)
    hints: list[HintDefinition] = Field(default_factory=list, max_length=50)
    lessons: list[LessonSection] = Field(default_factory=list, max_length=30)
    reset: ResetDefinition = Field(default_factory=ResetDefinition)
    xp: int | None = Field(default=None, ge=0, le=10000)

    @model_validator(mode="after")
    def validate_cross_references(self) -> "ChallengeManifest":
        objective_ids = [o.id for o in self.objectives]
        if len(objective_ids) != len(set(objective_ids)):
            raise ValueError("Objective ids must be unique within a challenge")
        obj_set = set(objective_ids)
        for hint in self.hints:
            if hint.objective_id is not None and hint.objective_id not in obj_set:
                raise ValueError(f"Hint references unknown objective: {hint.objective_id}")
        lesson_ids = [section.id for section in self.lessons]
        if len(lesson_ids) != len(set(lesson_ids)):
            raise ValueError("Lesson section ids must be unique within a challenge")
        return self

    @property
    def computed_xp(self) -> int:
        if self.xp is not None:
            return self.xp
        return sum(o.xp for o in self.objectives if not o.internal)


class ImageSourceDefinition(StrictModel):
    name: str = Field(min_length=1, max_length=255)
    provider: str = Field(min_length=1, max_length=255)
    format: Literal["vmdk", "qcow2", "ova", "vdi"]
    imported_as_is: bool = True


class ImageResourcesDefinition(StrictModel):
    memory_mb: int = Field(ge=256, le=8192)
    vcpus: int = Field(ge=1, le=8)
    disk_gb: int = Field(ge=1, le=128)


class ImageNetworkDefinition(StrictModel):
    role: Literal["target"] = "target"


class ImageChecksumDefinition(StrictModel):
    algorithm: Literal["sha256"] = "sha256"
    value: str | None = Field(default=None, pattern=r"^[a-f0-9]{64}$")


class ImageDownloadDefinition(StrictModel):
    url: str = Field(min_length=1, max_length=2048, pattern=r"^https?://")
    archive_sha256: str | None = Field(default=None, pattern=r"^[a-f0-9]{64}$")
    filename: str | None = Field(default=None, max_length=255)


class ImageManifest(StrictModel):
    id: str = Field(pattern=ID_PATTERN)
    version: str = Field(pattern=r"^\d+\.\d+\.\d+$")
    name: str = Field(min_length=1, max_length=255)
    architecture: Literal["x86_64"] = "x86_64"
    guest_os: Literal["linux"] = "linux"
    source: ImageSourceDefinition
    resources: ImageResourcesDefinition
    formats: list[Literal["vmdk", "qcow2", "ova", "vdi"]] = Field(min_length=1)
    hypervisors: list[Literal["kvm", "virtualbox", "vmware", "docker"]] = Field(min_length=1)
    network: ImageNetworkDefinition = Field(default_factory=ImageNetworkDefinition)
    reset: ResetDefinition = Field(default_factory=ResetDefinition)
    checksum: ImageChecksumDefinition = Field(default_factory=ImageChecksumDefinition)
    download: ImageDownloadDefinition | None = None
