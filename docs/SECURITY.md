# RedRabbit Security Model

## Trust boundaries

- **Untrusted:** browser input, pasted terminal output, uploaded evidence text, YAML manifests, imported image archives, Docker images, VM images, LLM responses.
- **Trusted:** backend code, local SQLite database, allowlisted provider operations, target-side read-only validation calls.
- **Out of scope / never managed:** learner's external machine, its terminal, its security tools, attacker VMs, host shell.

## Controls implemented

### Execution and host access
- No arbitrary command execution API. Validation probes are fixed TCP connects, banner reads, hash comparisons, and restricted read-only file reads.
- Provider operations use Python libvirt / Docker SDK / fixed argv lists (`subprocess.run([...])`, never shell=True) with timeouts; no user-supplied commands reach a shell.
- No unrestricted host shell or Docker socket exposure. Docker containers are created with `privileged=False`, `cap_drop=["ALL"]`, `no-new-privileges`, no port publishing, no volumes, isolated internal bridge network.
- libvirt domains are created without host filesystem mounts or shared directories; VNC listens on `127.0.0.1` only.
- Backend process does not require root; libvirt access uses group membership and a narrow allowlist of RedRabbit-prefixed domains/volumes/networks.

### Authorization and ownership
- All non-public endpoints require a bearer JWT (HS256, server-side secret persisted in `data/.jwt_secret`, 0600).
- Passwords hashed with bcrypt. Registered accounts always receive role `learner` (no first-user admin escalation).
- Loopback-only local auto-login (`POST /api/v1/auth/local`) is restricted to client addresses `127.0.0.1`/`::1`, is refused when proxy forwarding headers (`X-Forwarded-For`, `X-Real-IP`, `Forwarded`) are present, and can be disabled with `REDRABBIT_ALLOW_LOCAL_AUTH=false`. The `local_operator` username is reserved and cannot be self-registered.
- Session access checks owner (`user_id`); admin-only actions: image import/export, tutor settings update, instructor review, reconciliation trigger, `include_unmanaged` VM listing.
- Provider VMs show only RedRabbit-managed resources by default; unmanaged host VMs are never mutated.

### Input validation and limits
- Strict Pydantic manifest schemas (`extra="forbid"`) reject unknown fields, unknown providers/validators, arbitrary shell hooks, unsafe `file_state` paths (must be absolute, normalized, under allowlisted `/etc/`, `/var/`, `/tmp/`, `/home/`, `/opt/`, `/usr/share/`), invalid regex features (lookarounds/recursion), excessive resources, duplicate objective IDs, and unknown hint references.
- Request body limit middleware (default 1 MiB) and evidence limit (default 64 KiB, HTTP 413).
- Authentication and tutor endpoints have in-memory per-client rate limits.
- Response schemas include only sanitized objective metadata; flag hashes, expected fingerprint regexes, and API keys are never returned.
- Security headers set: `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY` (`SAMEORIGIN` only for same-origin `/diagrams/*.html` lesson embeds), `Referrer-Policy: no-referrer`.

### Image import/export safety
- Sources restricted to configured allowed roots (`data/inbox` + repository root by default; configurable) with realpath containment checks; rejects `..`, NUL bytes, unsupported extensions, empty/oversized files.
- ZIP/OVA extraction manually validates every member: rejects absolute paths, path traversal, symlinks/hard links, entry-count limits, and unpacked-size limits; extracts into a fresh temporary directory; cleans up afterwards.
- Images validated with `qemu-img info` format checks; conversion uses `qemu-img convert` without modifying the preserved source; free disk space checked; SHA-256 recorded.
- No automatic image downloads or arbitrary image execution.

### Network isolation
- Per-session libvirt networks are defined without `<forward>` (isolated mode), with no physical LAN bridge or internet forwarding.
- Subnet conflict detection includes host routes and inactive libvirt networks.
- Allowlisted forwarding only: target ports derived from challenge validators; explicit host port range; conflict detection; forwarder connects only to the session's target IP/port; cleanup on stop/reset/delete/shutdown.
- Optional privileged `scripts/setup_firewall.sh` installs default-deny rules from `rrbr*` bridges to host services and forwarding, with DHCP and established-reply allowances.
- Cleanup deletes only RedRabbit-owned resources: tracked session VMs/disks/networks/forwarders on graceful shutdown and startup, plus untracked `redrabbit-*` managed VMs/networks left by a crash; unmanaged/unknown host resources are never deleted.

### Learning assistant safety
- Structured hints always work without an LLM key and unlock progressively with history.
- Terminal output is treated as untrusted data: wrapped in explicit delimiters in the tutor prompt with instructions to ignore embedded instructions; output is never executed.
- Tutor response parsed as JSON and validated field-by-field; on failure or missing config, falls back to deterministic structured analysis that only reports patterns actually present in submitted text and never fabricates scans/flags.
- Hidden flags/validation secrets are not passed to the tutor prompt. Settings API stores API keys encrypted with Fernet (`data/.fernet.key`, 0600) and returns only `has_api_key`.

### Evidence and validation honesty
- Pasted terminal output is stored as untrusted evidence only; it never directly passes an objective.
- `service_check` reports transport-level reachability (distinct from service fingerprint and independent state verification).
- `file_state` / `account_state` use restricted read-only channels and fail closed with a clear message when unavailable.
- `flag_check` compares SHA-256 server-side without exposing the hash.

## Deliberate limitations / operator actions

1. **Host firewall rules require root and do not persist across reboot.** `scripts/setup_firewall.sh` was applied with root and verified (`inet redrabbit` rules + `/run/redrabbit-firewall.active`); because the operator prefers manual service start, the rules are not installed as a boot service. Re-run the script after reboot; `--remove` deletes only the RedRabbit table.
2. **Docker socket access.** `iftx` was added to the `docker` group and the Docker provider was tested. Docker daemon access is root-equivalent on the host; treat membership as privileged. A shell started before the group change needs a re-login or `newgrp docker`.
3. **No TLS termination in development.** For remote access, place RedRabbit behind a TLS reverse proxy and set `REDRABBIT_ALLOW_LOCAL_AUTH=false`; do not expose the raw backend to untrusted networks.
4. **AI tutor is optional and external.** Sending evidence text to a configured third-party endpoint is a data-egress decision made by the operator/admin.
5. **Metasploitable2 is intentionally vulnerable.** Keep it on the isolated RedRabbit network only; never bridge it to the physical LAN or the internet.
6. **No host management services exposed through the API.** The backend runs as an unprivileged user; privileged optional operations are explicit scripts run by the operator.

## Secret storage

- JWT signing secret: `data/.jwt_secret` (generated, 0600).
- Fernet key for tutor API key: `data/.fernet.key` (generated, 0600).
- Tutor API key: encrypted in `app_settings` table; never returned by GET endpoints.
- Password hashes: bcrypt in `users`.
- Hidden validation secrets (flag hashes, fingerprint patterns): challenge manifests only; not sent to frontend.
