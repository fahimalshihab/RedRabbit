# RedRabbit API Reference

Base path: `/api/v1`. Interactive docs: `/docs`.

All endpoints except `GET /health` require `Authorization: Bearer <token>` obtained from auth endpoints. JSON request/response bodies, `application/json`, max body 1 MiB (configurable).

## Authentication

| Method | Path | Description |
|---|---|---|
| POST | `/auth/register` | `{username, password, display_name?}` → token; role `learner`. |
| POST | `/auth/login` | `{username, password}` → token. |
| POST | `/auth/local` | Loopback only (`127.0.0.1`/`::1`), requires `REDRABBIT_ALLOW_LOCAL_AUTH=true`; creates/reuses `local_operator` (admin) and returns token. |
| GET | `/auth/me` | Current user. |

Rate limited: 20–30 requests/minute per client for auth and tutor endpoints.

## Catalog and health

| Method | Path | Description |
|---|---|---|
| GET | `/health` | Public health: `{status, app, version, database, time}`. |
| GET | `/challenges` | Challenge summaries with availability (`available` / `image_not_ready`), completion status, objectives completed, XP. |
| GET | `/challenges/{id}` | Challenge detail: learning goals, suggested commands (templates), sanitized objectives (`id`, `key`, `title`, `description`, `xp`, `validation_type`), hints count, reset strategy, `service_ports`, and `lessons` (structured lesson sections/blocks for full service pages). |
| GET | `/images/inbox` | Files in allowed image import roots. |

Objective IDs have the form `<challenge_id>:<objective_key>`, e.g. `ssh-basic-audit:identify-version`.

## Sessions and labs

| Method | Path | Description |
|---|---|---|
| GET | `/sessions` | Current user's sessions (latest 50). |
| POST | `/sessions` | `{challenge_id}` → create `created` session (201). |
| GET | `/sessions/{id}` | Session detail: status, provider, VM, network, target IP, forwarded ports, connection instructions (mode, host, commands, suggested commands, notes), objectives with progress/evidence, owned resources. |
| POST | `/sessions/{id}/start` | Provision/start target (network, VM, snapshot, IP discovery, allowlisted forwarding). 409 on unavailable provider/image/state; session persists with `error` + message on failure. |
| POST | `/sessions/{id}/stop` | Stop forwarders and target VM; resources retained. |
| POST | `/sessions/{id}/reset` | Revert to clean snapshot (or rebuild overlay), restart if previously running, refresh forwards/instructions. |
| DELETE | `/sessions/{id}` | Delete RedRabbit-owned VM/volume/network/session → 204. |
| GET | `/sessions/{id}/objectives` | Objective progress list. |
| POST | `/sessions/{id}/validate` | `{objective_id, answer?}` → validation result. |
| POST | `/sessions/{id}/review` | Admin only: `{objective_id, approved, note}` → instructor review result. |
| POST | `/sessions/{id}/evidence` | `{content, kind?, objective_id?}` → stored untrusted evidence (201; 413 over limit). |
| GET | `/sessions/{id}/evidence` | Stored evidence (latest 50). |

### Validation response

```json
{
  "objective_id": "ssh-basic-audit:identify-version",
  "status": "passed | failed | pending_review",
  "validation_method": "backend_tcp_connect | backend_banner_fingerprint | flag_hash_check | trusted_target_file_read | trusted_target_account_read | instructor_review",
  "timestamp": "ISO-8601",
  "explanation": "Service fingerprint matched on TCP port 22: SSH-2.0-OpenSSH_4.7p1 Debian-8ubuntu1",
  "trusted_evidence": { "target_ip": "...", "port": 22, "banner": "...", "fingerprint_matched": true }
}
```

Hidden flags/hashes and expected fingerprint regexes never appear in responses. `passed` progress is sticky for the session; subsequent failed results are still recorded in `validation_results`.

## Infrastructure

| Method | Path | Description |
|---|---|---|
| GET | `/hypervisors` | Provider detection: `{id, name, available, reason, version, details}`. |
| GET | `/vms` | Managed target VM inventory (admin may pass `?include_unmanaged=true`). |
| POST | `/vms/{vm_id}/start` | Start target via its owning session (ownership enforced). |
| POST | `/vms/{vm_id}/stop` | Stop target via its owning session. |
| POST | `/vms/{vm_id}/reset` | Reset target via its owning session (starts only if it was running). |
| GET | `/images` | Synced image registry with validation status, SHA-256, size, hypervisors, formats, resources. |
| POST | `/images/import` | Admin: `{source_path, image_id?, name?, wait=true}`. Source restricted to allowed roots; validated extraction + qcow2 conversion. `wait=false` runs in background (`importing` status). |
| POST | `/images/export` | Admin: `{image_id, output_format: qcow2|vmdk|vdi|raw, output_name?}` → export path, SHA-256, compatibility note. |
| GET | `/network/status` | Detected subnets, conflicts, connectivity mode, host address, firewall enforcement marker, notes. |
| GET | `/network/configuration` | Mode, host address, forwarded port range, external machine requirements. |
| POST | `/reconcile` | Admin: run startup reconciliation manually and return report. |

## Learning assistant, progress, settings, dashboard

| Method | Path | Description |
|---|---|---|
| POST | `/tutor/hint` | `{session_id, objective_id?}` → next progressive hint `{level, text, objective_id, unlocked_levels, total_levels, remaining}`; 404 when exhausted. |
| POST | `/tutor/explain` | `{session_id, objective_id?, question?, terminal_output?}` → `{summary, observations, unknowns, next_step{objective,guidance}, defensive_lesson, source: structured|llm|structured-fallback}`. Uses latest stored evidence when `terminal_output` is empty. |
| GET | `/progress` | `{total_xp, level, completed_challenges, total_challenges, objectives_completed, objectives_total, challenges[], recent_activity[]}`. |
| GET | `/settings/tutor` | `{provider, model, api_endpoint, temperature, max_tokens, has_api_key}`. |
| PUT | `/settings/tutor` | Admin: update tutor settings; `api_key` stored encrypted, empty string clears; never returned. |
| GET | `/dashboard` | Active sessions, challenge counts, completed objectives, real host metrics (CPU/memory/disk/KVM/OS), hypervisors, recent activity, active target. |

## Error handling

- `401` missing/invalid/expired token.
- `403` wrong owner, learner attempting admin action, non-loopback local auth.
- `404` unknown resource/session/objective hint exhausted.
- `409` invalid session state/provider unavailable/image not ready.
- `413` request/evidence too large.
- `422` schema validation failure (detail array).
- `502` provider operation failure.
- `429` rate limit exceeded.
