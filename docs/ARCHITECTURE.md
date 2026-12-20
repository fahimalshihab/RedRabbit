# RedRabbit Architecture

## Core boundary

RedRabbit is a **target-environment manager and learning platform**. It never creates, launches, registers, stops, or resets an attacker machine. The learner owns and operates their own external Kali/Linux machine and connects over the configured lab connectivity path.

```
Learner's external Kali/Linux machine
  │ external terminal + tools (not managed or observed by RedRabbit)
  ▼
Connectivity (Mode B allowlisted host TCP forwarder | Mode A approved direct route)
  ▼
RedRabbit backend (FastAPI, SQLite, services)
  ├── auth
  ├── lab_manager       session lifecycle, provisioning, cleanup
  ├── target_manager    real managed VM inventory
  ├── image_manager     safe import/export, qemu-img conversion, checksums
  ├── network_manager   isolated networks, subnet conflict detection, port forwarder
  ├── validation_engine trusted objective validators
  ├── learning_engine   progressive hints + optional AI tutor
  ├── progress_service  objective/challenge progress, XP, history
  └── reconciliation    startup DB <-> hypervisor state reconciliation
  ▼
Provider abstraction (HypervisorProvider ABC)
  ├── libvirt   KVM/QEMU via qemu:///system   (tested)
  ├── docker    isolated internal bridge      (implemented; daemon inaccessible on this host)
  ├── virtualbox VBoxManage                   (implemented; binary absent here)
  └── vmware    vmrun                         (implemented; binary absent here)
  ▼
Isolated per-session libvirt network (rrbr<session8>, no forward element)
  ▼
Metasploitable2 target VM (per-session thin QCOW2 overlay backed by base volume)
```

## Backend modules

| Module | Responsibility |
|---|---|
| `app/main.py` | FastAPI app, CORS, request-size limit, headers, lifespan (Alembic migrations, manifest sync, reconciliation), SPA serving of `frontend/dist`. |
| `app/config.py` | `REDRABBIT_*` settings via pydantic-settings; JWT secret persistence; allowed image source roots. |
| `app/database.py` | SQLAlchemy 2 engine/session, SQLite foreign_keys + WAL pragmas. |
| `app/models/entities.py` | `users`, `challenges`, `objectives`, `hints`, `sessions`, `resources`, `images`, `objective_progress`, `validation_results`, `evidence`, `hint_history`, `progress`, `app_settings`. |
| `app/api/routes/auth.py` | Register (learner), login, loopback-only local operator auto-login (admin), `/me`. |
| `app/api/routes/catalog.py` | Health, challenge catalog/detail, image inbox. |
| `app/api/routes/sessions.py` | Session CRUD, start/stop/reset, objectives, trusted validation, instructor review, evidence. |
| `app/api/routes/infrastructure.py` | Hypervisors, target VMs, VM start/stop/reset, images list/import/export, network status/config, manual reconcile. |
| `app/api/routes/learning.py` | Hints, tutor explanation, progress, tutor settings, dashboard aggregate. |
| `app/services/challenge_engine.py` | Loads and strictly validates YAML manifests; syncs challenges/objectives/hints; templates suggested commands. |
| `app/services/image_manager.py` | Safe ZIP/OVA extraction, `qemu-img info/convert`, SHA-256 recording, source preservation, export, inbox listing. |
| `app/services/network_manager.py` | Existing subnet discovery (host routes + all libvirt networks), conflict avoidance, per-session isolated network creation, allowlisted TCP forwarder (`port_forwarder`). |
| `app/services/lab_manager.py` | Full session lifecycle: network, VM create/start, DHCP lease IP discovery, forwarder, instructions, stop/reset/delete, best-effort cleanup on failed start. |
| `app/services/validation_engine.py` | `service_check`, `service_fingerprint` (with optional static protocol `probe`, e.g. HTTP HEAD), `flag_check`, `file_state`, `account_state`, `instructor_review`. Persists `ValidationResult` and upserts `ObjectiveProgress`; recomputes progress. |
| `app/services/learning_engine.py` | Progressive hint unlocking with history; structured explanation analyzer; optional OpenAI-compatible tutor with untrusted-output delimiting and JSON validation; safe fallback. |
| `app/services/progress_service.py` | Aggregates passed objectives across sessions (no double counting), XP/level, recent activity. |
| `app/services/settings_service.py` | Server-side tutor settings; API key encrypted with Fernet (`data/.fernet.key`), never returned. |
| `app/services/reconciliation.py` | Startup comparison of DB sessions vs live provider VMs; restarts forwarders for running sessions; reports missing/unexpected/orphan resources. Managed orphan cleanup is performed separately at startup/shutdown by the lab manager. |
| `app/services/session_view.py` | Builds public session responses with objective progress and owned resources. |

## Provider abstraction

`app/providers/base.py` defines the required `HypervisorProvider` ABC:

`detect`, `list_vms`, `create_vm`, `start_vm`, `stop_vm`, `reset_vm`, `delete_vm`, `get_vm_status`, `import_image`, `export_image`.

- Availability requires an actual capability/connectivity check (libvirt connect + KVM capability; Docker ping; `VBoxManage`/`vmrun` list). Executable presence alone is not sufficient.
- Every mutation on libvirt/VMware/VirtualBox verifies the resource is RedRabbit-managed (`redrabbit-` prefix and/or RedRabbit description) before acting. Unmanaged host VMs are never modified or shown as targets by default.
- libvirt specifics:
  - Base images are uploaded once into the configured storage pool as `redrabbit-base-<image_id>.qcow2` via libvirt volume upload.
  - Per-session disks are thin QCOW2 overlays with `<backingStore>` pointing at the base volume (no full copy).
  - Domain XML uses no host filesystem mounts, no shared folders, `e1000` NIC on an isolated network, IDE disk, serial/VNC bound to loopback.
  - A `clean` internal snapshot is created at provisioning; reset reverts it and falls back to rebuilding the overlay from the backing file.
  - IP is discovered via libvirt lease/ARP interface addresses.
  - Restricted guest file reads use QEMU guest agent `guest-file-open/read/close` with validated absolute allowlisted paths (read-only).

## Network isolation and forwarding

- Subnets are chosen from `192.168.<170-230>.0/24` after scanning host routes and all libvirt networks (active or inactive) to avoid conflicts.
- Networks are defined without `<forward>` (isolated): no physical LAN bridge and no internet forwarding.
- DHCP host reservation pins the target MAC to `<subnet>.20`; lease discovery confirms the actual IP.
- In `port_forward` mode, only ports derived from challenge validators (`service_check` / `service_fingerprint`) are forwarded. The forwarder is a threaded TCP proxy bound to explicit host ports in a configured range, with no shell access and automatic cleanup on stop/reset/delete/shutdown. Port conflicts are avoided by bind probing under a lock.
- In `direct` mode, instructions require an explicitly configured route/VPN; the platform does not claim the private IP is reachable by default. `both` does both.
- Optional `scripts/setup_firewall.sh` installs `inet redrabbit` nftables rules blocking target-initiated host access and forwarding from/to `rrbr*` bridges.

## Session lifecycle

1. `POST /sessions` creates a `created` session row (ownership = authenticated user).
2. `POST /sessions/{id}/start`:
   - validates challenge/image availability and provider capability;
   - creates/reuses isolated network and DHCP reservation;
   - creates (or reuses) VM + overlay + clean snapshot; records `resources`;
   - starts VM, waits for DHCP lease/actual IP;
   - starts allowlisted forwarders and stores connection instructions/notes;
   - status `running`; recomputes progress first-started timestamp.
   - on failure: stops forwarders, removes resources created during the attempt, sets status `error` with a clear message.
3. `stop` stops forwarders and VM; resources remain for restart.
4. `reset` stops forwarders, reverts snapshot/rebuilds overlay, restarts if previously running, re-discovers IP, refreshes forwards and instructions.
5. `delete` stops forwarders, deletes own VM/volume/network, removes resources/session.
6. On process startup, self-healing cleanup removes tracked session leftovers and untracked RedRabbit-managed orphan VMs/networks left by a crash (unmanaged resources untouched), marking affected sessions stopped. Reconciliation then synchronizes DB statuses with actual provider state and reports anything it cannot safely reconcile.
7. On graceful shutdown, all RedRabbit-owned target VMs, overlay disks, isolated networks, and forwarders are deleted, and affected sessions are marked `stopped` while session history and progress are retained.

## Data flow for validation

- `POST /sessions/{id}/validate` runs a backend-side trusted check against the live target (TCP connect, banner read, hash compare, restricted file/account read, or instructor-review pending).
- Results are stored in `validation_results` (method, timestamp, explanation, trusted evidence) and reflected in per-session `objective_progress`.
- `progress` is aggregated across sessions by passed objective ID, so replaying a session cannot double-count XP.
- Hidden secrets (flag hashes, expected fingerprint patterns) are stored only in manifests/server DB and never serialized to the frontend.

## Frontend architecture

- React 18 + TypeScript + Vite + Tailwind CSS v4 + TanStack Query v5 + React Router.
- Eight required pages: Dashboard, Challenge Catalog, Lab Workspace, VM Manager, Image Library, System Architecture, Learning Progress, Settings.
- Preserves the original prototype visual identity (dark navy palette, red accent, Barlow Condensed/Inter/IBM Plex Mono typography, card grid with ribbons and XP/flame counters, colorful pills, left sidebar, top bar, bottom lab console).
- All dashboard statistics come from backend APIs (real host CPU/memory/disk via psutil, real hypervisor detection, real sessions/progress).
- No embedded terminal; lab workspace only displays copyable external commands and an evidence submission textarea.
- Bottom lab console shows real client-side API/action events (no fake VM logs).
