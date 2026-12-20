# Challenge and Image Authoring Guide

Challenges are data-only YAML manifests under `challenges/services/<service>/`; `challenges/web/` and `challenges/active-directory/` are reserved category placeholders. Adding a challenge requires no backend code changes. Manifests are validated strictly at startup; invalid manifests are rejected and logged, and their challenge is not enabled.

## Challenge manifest schema

```yaml
id: ssh-basic-audit            # ^[a-z0-9][a-z0-9-]{1,63}$
name: SSH Basic Audit
version: 1.0.0                 # semver-like
category: network-security
difficulty: beginner           # beginner | intermediate | advanced
estimated_minutes: 30          # 1-600
description: >
  Multi-line description.
environment:
  provider: libvirt            # libvirt | docker  (unknown providers rejected)
  target_image: redrabbit-metasploitable2  # must exist in images/ registry
learning_goals:
  - One goal per list item
suggested_commands:            # optional, shown in Lab Workspace as copyable external commands
  - label: Watch the SSH banner
    command: "nc {host} {port_22}"
    description: "Templates: {target_ip}, {host}, {port_<target_port>}"
objectives:                    # 1-50, unique ids
  - id: identify-version       # ^[a-z0-9][a-z0-9-]{1,63}$
    title: Identify SSH version fingerprint
    description: Optional explanation shown in the workspace.
    xp: 50                     # 0-500 per objective
    validation:                # exactly one supported validator type
      type: service_fingerprint
      port: 22
      pattern: "SSH-2\\.0-OpenSSH_[0-9].*"
      read_bytes: 256          # 16-4096
      timeout_seconds: 3.0
hints:                         # optional; progressive, levels 1-10
  - level: 1
    text: Global hint for the challenge.
  - level: 1
    objective_id: identify-version
    text: Objective-specific hint (takes precedence over global hints for that objective).
reset:
  strategy: snapshot_restore   # only supported strategy
xp: 150                        # optional override; default = sum objective XP
```

Unknown fields anywhere are rejected (`extra="forbid"`). No shell/command hooks are allowed. Paths, resource limits, and regexes are validated.

### Validators

| Type | Fields | Behavior |
|---|---|---|
| `service_check` | `port` (1-65535), `protocol: tcp`, `timeout_seconds` | Backend TCP connect to target IP:port. Passes on connect; explanation distinguishes transport reachability from fingerprint/state verification. |
| `service_fingerprint` | `port`, `pattern` (regex ≤256 chars, no lookarounds/recursion, ≤10 groups), `read_bytes`, `timeout_seconds`, optional `probe` (≤512 chars, sent verbatim before reading; whitespace preserved) | Backend connects, optionally sends a fixed protocol probe (e.g. HTTP HEAD), reads response, regex search. Trusted evidence stores sanitized banner + `fingerprint_matched`. |
| `flag_check` | `flag_sha256` (64 hex) | SHA-256 of `answer.strip()` compared server-side. Expected hash never exposed. |
| `file_state` | `path` (absolute, normalized, under `/etc/`, `/var/`, `/tmp/`, `/home/`, `/opt/`, `/usr/share/`), `exists`, optional `contains`, optional `sha256` | Read-only target file inspection via Docker `get_archive` or libvirt QEMU guest agent; fails closed if unavailable. |
| `account_state` | `username` (safe pattern), `exists` | Read-only `/etc/passwd` inspection; fails closed if unavailable. |
| `instructor_review` | `rubric` (optional text) | Sets `pending_review`; admin approves/rejects via `/sessions/{id}/review`. |

For network objectives, use `service_check` for reachability and `service_fingerprint` for version/banner claims. They produce distinct validation methods in results.

For request-driven services (HTTP), supply a fixed probe with trailing CRLFs preserved:

```yaml
validation:
  type: service_fingerprint
  port: 80
  probe: "HEAD / HTTP/1.0\r\nHost: target\r\n\r\n"
  pattern: "Apache/2\\.2\\.8 \\(Ubuntu\\)"
  read_bytes: 1024
```

The probe is a static manifest string sent to the target service only; it is not a shell command and NUL bytes are rejected.

### Detailed service lessons

A challenge can include an ordered `lessons:` list rendered on the full service page (`/challenges/:id`). Each section has `id`, `title`, optional `summary`, and `blocks` using strict typed blocks:

- `text` — `content` (blank-line paragraphs; backticks render inline code)
- `command` — `label`, `command`, optional `description`, `expected_output`, `note`
- `callout` — `tone` (`info`/`warning`/`success`/`danger`), `title`, `content`
- `checklist` — `title`, `items`
- `steps` — `title`, `items` (`title`, `description`, optional `command`)
- `flow` — `title`, `nodes` (`label`, `detail`) for a numbered visual process flow
- `diagram` — `title`, `src` (`/diagrams/<name>.html` Archify artifact served from `frontend/public/diagrams/`), optional `caption`, `aspect` (CSS aspect ratio for the iframe, e.g. `"334 / 676"`), optional `max_width` (centered width cap in px, e.g. `420`)
- `table` — `title`, `headers`, `rows` (every row must match header count)

Raw HTML/script blocks and unknown block types are rejected. FTP (`ftp-anonymous-audit` plus `ftp-02-*` … `ftp-09-*`) and SSH (`ssh-basic-audit` plus `ssh-02-*` … `ssh-09-*`) are the reference templates: one detailed beginner Discovery & Banner challenge and eight focused command-and-answer progression challenges. Other services use 01 Discovery & Banner plus service-specific stages and protocol/security + exposure/hardening review cards (3–5 cards per service); service cards are grouped by the server-side service map with ids prefixed by the service name (e.g. `smtp-02-*`, `tomcat-05-*`).

### Suggested command placeholders

- `{target_ip}` — actual target IP.
- `{host}` — host IP/hostname shown to the learner.
- `{port_<N>}` — host-side forwarded port for target port `N` (e.g. `{port_22}`); renders as `<port_22>` if not forwarded.

Do not include attacker-machine provisioning or embedded terminal instructions; RedRabbit deliberately has no embedded terminal.

## Image manifest schema

Placed in `images/*.yaml`:

```yaml
id: redrabbit-metasploitable2
version: 2.0.0
name: Metasploitable2
architecture: x86_64
guest_os: linux
source:
  name: Official Metasploitable2 release
  provider: Rapid7
  format: vmdk            # vmdk | qcow2 | ova | vdi
  imported_as_is: true
resources:
  memory_mb: 1536         # 256-8192
  vcpus: 1                # 1-8
  disk_gb: 8              # 1-128
formats: [vmdk, qcow2]
hypervisors: [kvm, virtualbox]   # kvm | virtualbox | vmware | docker
network:
  role: target            # only target is accepted
reset:
  strategy: snapshot_restore
checksum:
  algorithm: sha256
  value: null             # optional 64-hex expected checksum for source disk
```

### Image workflow

1. Put the source archive/disk in `data/inbox/` or the repository root (or configure `REDRABBIT_IMAGE_SOURCE_ROOTS`).
2. Run `./scripts/import_image.sh <source> <image_id>` or use the Image Library / `POST /images/import` as admin.
3. Verify status `valid`, recorded SHA-256, qemu-img format, virtual size, and preserved source path.

## Adding a new challenge

1. Create `challenges/<category>/<service>/<id>.yaml` following the schema.
2. Ensure its `environment.target_image` matches an image manifest id and import that image.
3. Restart the backend (or restart startup sync) — the manifest is validated and synced into the `challenges`/`objectives`/`hints` tables.
4. Run backend tests or `validate_manifest_file(path)` to confirm strict validation.
5. Test the end-to-end flow: create session → start → external connection instructions → validation methods → reset → delete.

## Security rules for authors

- Never put secrets or hidden flags in hint text, descriptions, suggested commands, or validation fields returned to the frontend. For flags, store only `flag_sha256`.
- Do not reference arbitrary host paths; `file_state` is restricted to target paths and read-only access.
- Do not use manifests to request attacker machines, host mounts, arbitrary networks, or unrestricted resources — those concepts do not exist in the schema and unknown fields are rejected.
- Keep objective ports aligned with forwarded allowlist: only ports used by `service_check` / `service_fingerprint` are forwarded by the host-side forwarder.
