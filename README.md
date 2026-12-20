# RedRabbit

**A local-first, self-hosted cybersecurity learning platform for isolated vulnerable target labs.**

RedRabbit manages vulnerable target environments only. The learner connects from their own external
Kali/Linux machine using their own tools and terminal — RedRabbit never creates or manages an
attacker machine and never executes learner commands.

[![CI](https://github.com/fahimalshihab/RedRabbit/actions/workflows/ci.yml/badge.svg)](https://github.com/fahimalshihab/RedRabbit/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Python 3.12+](https://img.shields.io/badge/Python-3.12%2B-3776AB?logo=python&logoColor=white)](backend/requirements.txt)
[![Node 20+](https://img.shields.io/badge/Node-20%2B-339933?logo=nodedotjs&logoColor=white)](frontend/package.json)
[![Live UI Preview](https://img.shields.io/badge/Live%20UI%20Preview-Vercel-black?logo=vercel)](https://red-rabbit-taupe.vercel.app/)

**Links:** [Live UI preview](https://red-rabbit-taupe.vercel.app/) · [Demo video](docs/demo.mp4) · [Documentation](docs/) · [Security model](docs/SECURITY.md) · [Contributing](CONTRIBUTING.md)

> The Vercel deployment is a **static UI preview** with sample data and a mock backend. Download and
> install RedRabbit locally for real target VMs, labs, trusted validation, hints, and progress
> tracking.

---

## Demo

[![RedRabbit demo walkthrough](docs/demo.gif)](docs/demo.mp4)

The demo plays inline (~35 s). [Watch the full MP4](docs/demo.mp4) — Dashboard, CTF hub,
Cryptography tools, Reverse Engineering, Forensics, and Modules. No target VM is started in this
recording.

---

## Contents

- [Overview](#overview)
- [Features](#features)
- [Tech stack](#tech-stack)
- [Quick start](#quick-start)
- [Configuration](#configuration)
- [Target image (Metasploitable2)](#target-image-metasploitable2)
- [Using RedRabbit](#using-redrabbit)
- [Included content](#included-content)
  - [Service challenges](#service-challenges-services-module)
  - [Web Security Academy catalog](#web-security-academy-catalog-modules--web)
  - [CTF Hub](#ctf-hub)
  - [Red-team curriculum tracks](#red-team-curriculum-tracks-modules)
  - [Workspace pages and tools](#workspace-pages-and-tools)
- [Project structure](#project-structure)
- [Network isolation and security](#network-isolation-and-security)
- [API and documentation](#api-and-documentation)
- [Testing](#testing)
- [Troubleshooting](#troubleshooting)
- [Known limitations](#known-limitations)
- [UI preview on Vercel](#ui-preview-on-vercel)
- [Credits and attribution](#credits-and-attribution)
- [Contributing](#contributing)
- [License](#license)

---

## Overview

```text
Learner on external Kali/Linux
        │  own tools: nmap / ssh / nc / hydra
        ▼
Configured lab connectivity (allowlisted host-side port forwarding or approved routing)
        ▼
RedRabbit (FastAPI + React + SQLite)
        ▼
KVM / libvirt (Docker / VirtualBox / VMware adapters)
        ▼
Isolated Metasploitable2 target VM
```

**Core principle: there is no attacker VM.** RedRabbit provisions and manages isolated target
environments; the learner operates their own external machine.

---

## Features

- **Isolated target labs** — per-session libvirt isolated networks with no LAN bridge or outbound
  internet forwarding, static DHCP target reservations, and allowlisted host-side port forwarding.
- **Provider abstraction** — KVM/QEMU via libvirt (tested end-to-end), Docker (tested end-to-end),
  and capability-checked VirtualBox/VMware adapters.
- **Trusted validation** — `service_check`, `service_fingerprint`, `flag_check` (SHA-256 only),
  restricted `file_state`/`account_state`, and `instructor_review`; hidden flags/hashes never reach
  the browser.
- **External learner workflow** — no embedded terminal; connection instructions and copyable
  commands for the learner's own machine; evidence submission is treated as untrusted text.
- **Hybrid learning assistant** — structured progressive hints always available; optional
  OpenAI-compatible tutor with encrypted server-side API key storage.
- **Learning modules** — 104 service challenges covering 26 Metasploitable2 ports, a Web Security
  Academy study catalog, and a CTF hub with Cryptography, Reverse Engineering, and Forensics.
- **Image management** — safe ZIP/OVA extraction (path traversal, symlink, size and entry limits),
  checksum verification, `qemu-img` conversion and export, preserved source images.
- **Strict manifests** — Pydantic schemas reject unknown fields, unsafe paths, invalid regex
  features, unsupported validators, and resource over-allocation.
- **Static UI demo build** — no-backend preview mode for Vercel-style hosting.

---

## Tech stack

| Layer | Technology |
|---|---|
| Backend | Python 3.12+, FastAPI, SQLAlchemy 2, Alembic, Pydantic v2, SQLite |
| Virtualization | libvirt/KVM, Docker SDK, VirtualBox/VMware CLI adapters |
| Frontend | React 18, TypeScript, Vite, Tailwind CSS, TanStack Query |
| Auth | Bearer JWT (HS256), bcrypt password hashing |
| Testing | pytest, Vitest, GitHub Actions CI |
| Optional | OpenAI-compatible tutor endpoint, nftables host firewall |

---

## Quick start

**Prerequisites**

- Linux host — Ubuntu Server 24.04 LTS or Debian 12 recommended (Kali works; see limitations)
- Python 3.12+ and Node.js 20+/npm
- libvirt/QEMU (`libvirt-dev`, `qemu-system-x86_64`, `qemu-img`) with `/dev/kvm` accessible; user in
  the `libvirt` and `kvm` groups
- Optional: Docker, nftables, `VBoxManage`, `vmrun`
- Internet access on first setup (CTF asset sync + target image download)

```bash
git clone https://github.com/fahimalshihab/RedRabbit.git
cd RedRabbit

make preflight        # read-only host capability check (optional)
make install          # dependencies, .env, migrations, CTF asset sync, UI build
make fetch-image      # download Metasploitable2 (SHA-256 verified from manifest)
make import-image     # extract VMDK and convert to QCOW2
./redrabbit           # start backend + built UI
```

Open `http://localhost:8000`. On loopback the UI automatically signs in as the local operator
(admin). API docs: `http://localhost:8000/docs`.

Other useful commands:

```bash
./redrabbit --status | --stop | --restart | --foreground
make backend          # FastAPI on 0.0.0.0:8000
make frontend         # Vite dev server on 127.0.0.1:5174
make test             # backend + frontend tests
make build            # TypeScript + Vite production build
```

> `make install` runs `scripts/sync_ctf_assets.sh` automatically. Set
> `REDRABBIT_SKIP_CTF_ASSETS=1` to skip the sync (CTF catalog pages show a load error until assets
> exist). If GitHub API rate limits are a concern for the RE/Forensics sync, set `GITHUB_TOKEN`.

---

## Configuration

Settings use the `REDRABBIT_` prefix (`.env` is loaded automatically). Copy `.env.example` to `.env`
to customize.

| Variable | Default | Notes |
|---|---|---|
| `DATA_DIR` | `./data` | SQLite DB, imported images, exports (gitignored) |
| `DATABASE_URL` | SQLite in `DATA_DIR` | Override database connection |
| `LIBVIRT_URI` | `qemu:///system` | System libvirt connection |
| `LIBVIRT_STORAGE_POOL` | `default` | Pool for `redrabbit-*` base and overlay volumes |
| `CONNECTIVITY_MODE` | `port_forward` | `port_forward`, `direct`, or `both` |
| `PUBLIC_HOST` | auto-detected | Host IP/hostname shown to the learner |
| `PORT_FORWARD_BIND` | `0.0.0.0` | Bind address of the host-side TCP forwarder |
| `PORT_FORWARD_RANGE_START/END` | `22000`/`22999` | Allowlisted host port range |
| `ALLOW_LOCAL_AUTH` | `true` | Loopback-only operator auto-login; set `false` on shared hosts |
| `CORS_ORIGINS` | localhost Vite origins | Comma-separated allowed origins |
| `MAX_EVIDENCE_BYTES` | `65536` | Evidence submission size limit |
| `MAX_IMPORT_SIZE_BYTES` | 8 GiB | Image import size limit (compressed and extracted) |
| `TUTOR_API_ENDPOINT/MODEL/API_KEY` | empty | Optional OpenAI-compatible tutor (Settings UI supported) |
| `AUTO_RECONCILE` | `true` | Startup cleanup + state reconciliation |

---

## Target image (Metasploitable2)

**Target VM images are not stored in the repository.** Large archives, imported disks, `.env`,
`node_modules`, built bundles, and generated CTF assets are excluded via `.gitignore`.

```bash
make fetch-image      # SourceForge URL + archive SHA-256 from images/redrabbit-metasploitable2.yaml
make import-image     # verify inner VMDK checksum, extract, convert to QCOW2, record metadata
```

- `download.archive_sha256` verifies the downloaded ZIP (~865 MB).
- `checksum.value` verifies the inner `Metasploitable.vmdk` during import.
- Override the URL with `SOURCE_URL=...` / `REDRABBIT_IMAGE_URL`; pass a local archive to
  `./scripts/import_image.sh <archive> [image-id]`.

Import safety and behavior:

1. Sources are restricted to allowed import roots (`data/inbox/` and the repository root by default).
2. ZIP/OVA extraction rejects absolute paths, `..`, symlinks/hard links, excessive entries, and
   oversized uncompressed content.
3. Source format is checked with `qemu-img info` against the image manifest.
4. The original source VMDK is preserved under `data/images/<id>/source/`.
5. `qemu-img convert` writes the QCOW2 image after checking free disk space.
6. Source/converted SHA-256, virtual size, and validation status are recorded in the database.

Admins can also import/export from the **Image Library** page or `POST /api/v1/images/import|export`.

---

## Using RedRabbit

1. Open **Overview** and **Modules** (or the **CTF** hub).
2. Select a challenge and launch a lab session — RedRabbit creates an isolated per-session network,
   a target VM (from a clean snapshot), and allowlisted forwarded port(s).
3. **Lab Workspace** displays the target IP, host address, forwarded ports, and copyable external
   commands. There is **no embedded terminal**.
4. From your own machine, run the commands (for example `nmap -sV -p 22000 <REDRABBIT_HOST_IP>` or
   `nc <REDRABBIT_HOST_IP> 22000`).
5. Paste real output as **Evidence** and run **trusted validation** for objectives.
6. Use **progressive hints** and the optional **learning assistant**.
7. **Stop**, **Reset to clean snapshot**, or **Delete session** — each cleans up only RedRabbit-owned
   resources.

**Reset and cleanup**

- **Reset to clean snapshot** stops the VM if running, reverts the `clean` snapshot, restarts it if
  it was running, refreshes port forwards, and rediscovers the target IP. If snapshot revert fails,
  the overlay disk is rebuilt from the preserved base volume.
- **Delete session** removes the VM, overlay disk, isolated network, and forwarders.
- Full local reset: stop the backend, remove `data/redrabbit.db`, then re-run `make migrate` and
  `make import-image`. Host VMs, networks, and the original archive are untouched.
- On graceful shutdown RedRabbit removes its tracked target VMs, networks, and forwarders; on startup
  it cleans tracked leftovers and untracked `redrabbit-*` managed orphans (unmanaged resources are
  never touched).

---

## Included content

### Service challenges (Services module)

**104 challenge manifests** across **26 exposed Metasploitable2 ports**, ordered by port: 24 base
service cards, a 9-card **FTP 01–09** progression (TCP 21) and a 9-card **SSH 01–09** progression
(TCP 22), plus service-specific command stages, protocol/security, and exposure/hardening review
cards.

Ports covered: `21, 22, 23, 25, 53, 80, 111, 139, 445, 512, 513, 514, 1099, 1524, 2049, 2121, 3306,
3632, 5432, 5900, 6000, 6667, 6697, 8009, 8180, 8787`.

- **FTP 01 · Discovery & Banner** — beginner lesson (protocol overview, service discovery, banner
  fingerprinting). **FTP 02–09** — anonymous access, default credentials, enumeration, credential
  attacks, cleartext capture, data-channel modes, upload/bounce checks, vsftpd 2.3.4 backdoor.
- **SSH 01 · Discovery & Banner** — beginner lesson. **SSH 02–09** — host keys, authentication
  methods, default credentials, credential attacks, authenticated enumeration, `sshd_config` audit,
  local port forwarding, sudo privilege escalation.

<details>
<summary>Service challenge matrix (26 ports, 104 challenges)</summary>

| Port(s) | Service | Challenges / validation focus |
|---|---|---|
| 21 | vsFTPd | FTP 01–09: discovery & banner, anonymous access, default credentials, enumeration, credential attacks, cleartext capture, data-channel modes, upload/bounce checks, vsftpd 2.3.4 backdoor — service checks + banner/answer validations |
| 22 | OpenSSH | SSH 01–09: discovery & banner, host keys, auth methods, default credentials, credential attacks, authenticated enumeration, `sshd_config` audit, local port forwarding, sudo privilege escalation |
| 23 | Telnet | Service check, risk review |
| 25 | Postfix SMTP | Service check, Postfix banner fingerprint, risk review |
| 53 | BIND DNS | Service check, risk review |
| 80 | Apache HTTP | Service check, HTTP HEAD probe + Apache 2.2.8 fingerprint, risk review |
| 111 | rpcbind | Service check, risk review |
| 139, 445 | Samba/SMB | Service checks on both ports, risk review |
| 512 | rexec | Service check, rexec prompt fingerprint, risk review |
| 513 | rlogin | Service check, risk review |
| 514 | rsh | Service check, risk review |
| 1099 | Java RMI | Service check, risk review |
| 1524 | bindshell | Service check, root-shell prompt fingerprint, risk review |
| 2049 | NFS | Service check, risk review |
| 2121 | ProFTPD | Service check, risk review |
| 3306 | MySQL | Service check, `5.0.51a` fingerprint, risk review |
| 3632 | distccd | Service check, risk review |
| 5432 | PostgreSQL | Service check, risk review |
| 5900 | VNC | Service check, `RFB 003.003` fingerprint, risk review |
| 6000 | X11 | Service check, risk review |
| 6667, 6697 | UnrealIRCd | Service checks on both ports, IRC banner fingerprint, risk review |
| 8009 | AJP13 | Service check, risk review |
| 8180 | Apache Tomcat | Service check, HTTP HEAD probe + `Apache-Coyote/1.1`, risk review |
| 8787 | Ruby DRb | Service check, risk review |

</details>

### Web Security Academy catalog (Modules → Web)

An independent, ordered study organizer for PortSwigger Web Security Academy content: **32 core
theory lessons**, **279 labs**, vendored write-ups/briefs, and a **BSCP exam study path**. Core
lessons and write-ups are stored locally under `frontend/public/writeups/portswigger/`; opening a lab
loads its content in-tool and only **Open Lab** links out to PortSwigger.

### CTF Hub

Seven standalone CTF categories live under `/ctf` (Web, Pwn, Reverse Engineering, Cryptography,
Forensics, Network, Misc). Implemented categories:

| Module | Content | Sync |
|---|---|---|
| **Cryptography** | CryptoHack directory (322 public challenges, 14 categories, 66 stages), CTF Archive from `cryptohack/ctf_archive` (75 challenges, 26 CTFs, 138 player files), community Crypto Write-ups (3 repos, 133 entries), and a **Crypto Tools** directory (9 categories, 68 tools) | `scripts/sync_cryptohack.py`, `scripts/sync_ctf_archive.py`, `scripts/sync_crypto_writeups.py` |
| **Reverse Engineering** | 12 write-up/archive repos (**422 entries**, 782 attachments), **RE Tools** (14 categories, 135 tools), challenge databases, and GitHub topic resources | `scripts/sync_reverse_engineering.py` |
| **Forensics** | 8 write-up/challenge repos (**118 entries**, 64 files), **Forensics Tools** (9 categories, 93 tools), online platforms, datasets, resource collections, learning roadmap, priority collection | `scripts/sync_forensics.py` |

Generated catalogs and third-party write-up assets are **not stored in git** (`frontend/public/ctf/`,
`frontend/public/writeups/`). Create them with:

```bash
make sync-assets
# selective:
./scripts/sync_ctf_assets.sh cryptohack ctf-archive crypto-writeups reverse-engineering forensics web-catalog
```

`make install` runs this automatically. Set `GITHUB_TOKEN` for higher GitHub API limits. To refresh
the Web catalog only: `./scripts/sync_web_catalog.py` (or `--skip-core`).

### Red-team curriculum tracks (Modules)

The Modules section also includes red-team curriculum tracks. Each track page lists its planned
topics and a study outline; **dedicated lessons and lab environments for these tracks are not
configured yet** (the Web and Services tracks above are the fully implemented learning content):

| Track | Topics outlined |
|---|---|
| **Reconnaissance** | Passive and active reconnaissance, DNS/subdomain enumeration, domain and infrastructure mapping |
| **Linux Penetration Testing** | Linux enumeration, SSH security, file permissions and SUID/SGID, cron/service exploitation, Linux privilege escalation |
| **Windows Penetration Testing** | Windows enumeration, PowerShell security, Windows services and permissions, credential discovery, Windows privilege escalation |
| **Active Directory Pentesting** | AD enumeration, LDAP and Kerberos, BloodHound, Kerberoasting, delegation attacks, domain privilege escalation |
| **API Security Testing** | REST and GraphQL, BOLA/IDOR, JWT attacks, authentication/authorization testing, API fuzzing |
| **Exploitation & Initial Access** | Vulnerability validation, exploit fundamentals, Metasploit Framework, payload concepts, reverse and bind shells, session management |
| **Post-Exploitation** | Shell stabilization, system enumeration, credential discovery, privilege escalation, persistence concepts, evidence collection |
| **Pivoting & Lateral Movement** | SSH tunneling, port forwarding, Proxychains, SOCKS proxies, internal network movement |
| **Wireless Security** | Wi-Fi fundamentals, WPA/WPA2/WPA3 security, wireless reconnaissance, traffic analysis, wireless security auditing |
| **Password & Authentication Attacks** | Password attacks, hash identification, hash cracking, password spraying, authentication weaknesses |
| **Binary Exploitation & Reverse Engineering** | Assembly fundamentals, ELF analysis, GDB debugging, buffer overflows, static and dynamic analysis |
| **Cloud & Container Security** | AWS/Azure fundamentals, IAM misconfigurations, Docker security, container enumeration, Kubernetes security |
| **Mobile Application Pentesting** | Android fundamentals, APK analysis, static and dynamic testing, mobile API security, insecure storage |
| **Source Code Security Review** | Code auditing, authentication flaws, injection vulnerabilities, secrets discovery, dependency vulnerabilities |
| **Professional Red Team Operations** | Engagement planning, rules of engagement, attack simulation, detection validation, evidence and reporting |

### Workspace pages and tools

| Page / route | Purpose |
|---|---|
| **Overview** (`/`) | Dashboard with real backend stats: available modules, completed challenges, lab time, XP, continue-learning, active lab controls, recent activity, recommended challenges |
| **Learning Paths** (`/learning-paths`) | Guided red-team roadmap across the existing learning domains |
| **Core Concepts** (`/visual-learning`) | Interactive visual lessons for networking/security fundamentals, starting with the OSI model |
| **Labs** (`/labs`) | Isolated target lab sessions; attack from your own external machine |
| **Modules** (`/challenges`) | Service challenges, Web Academy catalog, and red-team curriculum tracks |
| **CTF Hub** (`/ctf`) | Standalone CTF categories (Cryptography, Reverse Engineering, Forensics implemented; others planned) |
| **Command Playground** (`/command-playground`) | Searchable command templates from real challenge manifests and lessons (copy only — never executed) |
| **Tool Academy** (`/tool-academy`) | Operator reference for tools used across the learning domains, linked to command templates |
| **Attack Paths** (`/attack-paths`) | BSCP exam study route |
| **Reports** (`/reports`) | Progress summary built from backend progress, lab sessions, and activity; JSON export |
| **AI Mentor** (`/ai-mentor`) | Local learning assistant for active lab objectives; structured hints work without an external AI endpoint |
| **Documentation** (`/documentation`) | Operational guide for workspace, labs, external attack workflow, progress, and API surfaces |
| **VM Manager** (`/vms`), **Image Library** (`/images`), **System Architecture** (`/architecture`), **Learning Progress** (`/progress`), **Settings** (`/settings`) | System/provider inventory, target image management, host/network architecture, progress history, and tutor/profile settings |

---

## Project structure

```text
RedRabbit/
├── backend/
│   ├── app/
│   │   ├── main.py                 FastAPI app, lifespan, SPA serving
│   │   ├── config.py               REDRABBIT_* settings
│   │   ├── api/routes/             auth, catalog, sessions, infrastructure, learning
│   │   ├── core/                   JWT/password security, rate limiting
│   │   ├── models/, schemas/       SQLAlchemy models, Pydantic API + strict manifest schemas
│   │   ├── providers/              HypervisorProvider ABC + libvirt/docker/virtualbox/vmware
│   │   └── services/               lab, target, image, network, validation, learning, progress, reconciliation
│   ├── alembic/                    Database migrations
│   ├── tests/                      pytest suite (50 tests + 3 skipped integration)
│   └── requirements.txt            backend + requirements-sync.txt for asset sync
├── frontend/
│   ├── src/
│   │   ├── pages/                  Dashboard, Modules, LabWorkspace, VMManager, ImageLibrary, CTF modules...
│   │   ├── components/             Layout, UI primitives, CTF cards, visual lessons
│   │   ├── data/                   Curated catalogs: CTF categories, tools, OSI lesson, web catalog types
│   │   ├── demo/                   In-browser mock API for the static UI preview
│   │   └── api/                    Typed fetch client + types
│   ├── demo-assets/                Committed snapshot for the Vercel demo build
│   ├── public/                     Static assets (diagrams; generated ctf/writeups are gitignored)
│   ├── vercel.json                 Vercel demo build config
│   └── package.json
├── challenges/                     YAML service challenge manifests (104)
├── images/redrabbit-metasploitable2.yaml
├── scripts/                        install, preflight, fetch/import image, firewall, catalog sync
├── docs/                           API, architecture, security, challenge authoring, preflight report
├── data/                           Runtime data: DB, images, exports (gitignored)
├── Makefile, .env.example, LICENSE, CONTRIBUTING.md, CODE_OF_CONDUCT.md
└── .github/                        CI workflow, issue and PR templates
```

---

## Network isolation and security

- **Isolated networks** — each session gets a libvirt network `redrabbit-net-<session8>` on the first
  free `192.168.<170-230>.0/24` subnet, defined **without `<forward>`** (no LAN bridge, no outbound
  internet forwarding). Host routes and inactive libvirt networks are checked for conflicts.
- **Allowlisted forwarding only** — mode `port_forward` exposes only target ports derived from
  challenge validators on host ports in `22000–22999`; no arbitrary port exposure is possible from
  manifests. Mode `direct` requires an operator-configured route/VPN to the isolated subnet.
- **Optional host firewall** — `sudo ./scripts/setup_firewall.sh` installs a dedicated `inet
  redrabbit` nftables table that drops target-initiated (`rrbr*`) host-service traffic and forwarding
  while allowing DHCP and established replies. Rules are in-memory and do not auto-start at boot;
  `--remove` deletes only the RedRabbit table.
- **Authorization** — bearer JWT, bcrypt passwords, `learner` role by default, loopback-only local
  admin login with proxy-header refusal, admin-only image import/export and tutor settings.
- **Untrusted inputs** — strict manifest schemas, safe archive extraction, request/evidence size
  limits, rate limiting, sanitized response schemas, and `bleach`-sanitized Web lesson HTML.
- **No command execution** — no arbitrary shell API; provider commands use fixed argument lists;
  Docker containers run without privileged mode, with `cap_drop=ALL`, `no-new-privileges`, no volumes,
  no published ports, and an internal bridge network.

See [`docs/SECURITY.md`](docs/SECURITY.md) for trust boundaries, controls, and residual limitations.

**External learner machine:** under your control (Kali/Linux), with your own tools, reaching the
RedRabbit host on the forwarded port range (or an approved route). Only test systems you own or are
authorized to test.

---

## API and documentation

| Document | Contents |
|---|---|
| [`docs/API.md`](docs/API.md) | Endpoint reference, auth, validation result shape |
| [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) | Services, data model, provider abstraction, lifecycle/reconciliation |
| [`docs/SECURITY.md`](docs/SECURITY.md) | Trust boundaries, security controls, residual limitations |
| [`docs/CHALLENGE_AUTHORING.md`](docs/CHALLENGE_AUTHORING.md) | YAML challenge and image manifest authoring |
| [`docs/preflight-report.txt`](docs/preflight-report.txt) | Captured host preflight output |

Swagger UI is available at `http://<host>:8000/docs`.

---

## Testing

```bash
make test-backend      # pytest: 50 passed, 3 skipped (integration opt-in)
make test-frontend     # Vitest: 12 passed
make typecheck         # TypeScript
make build             # production UI build
```

Real libvirt integration tests (create/delete temporary RedRabbit VMs and networks):

```bash
cd backend && REDRABBIT_RUN_INTEGRATION=1 PYTHONPATH=. python3 -m pytest -q tests/test_libvirt_integration.py
```

Backend tests cover manifest validation, safe archive extraction, auth/ownership, evidence limits,
progressive hints, structured tutor fallback and prompt-injection resistance, encrypted tutor
settings, all validators, progress aggregation and persistence across session deletion, lab
lifecycle with a fake provider, provider interface conformance, Docker reset behavior,
startup/shutdown cleanup and reconciliation, VM API operations, and `qemu-img` export.

Frontend tests cover API error handling and bearer auth, UI helpers, local auto-login, dashboard
rendering, sidebar navigation, and the login fallback.

---

## Troubleshooting

| Symptom | Check / fix |
|---|---|
| Provider unavailable: libvirt | `virsh -c qemu:///system list --all`; ensure libvirtd is running and user is in `libvirt`/`kvm` groups |
| Provider unavailable: docker | `docker info`; add user to the `docker` group (re-login/`newgrp` required) |
| `Required target image is not imported` | Run `make fetch-image && make import-image`; check Image Library status |
| Start fails: no free subnet | Existing networks overlap `192.168.170.0/24–230.0/24`; adjust `REDRABBIT_NETWORK_CANDIDATE_START/END` |
| Forwarded port unreachable externally | Confirm `REDRABBIT_PUBLIC_HOST`, firewall allows the range, and target the host IP; check `GET /api/v1/network/status` |
| Storage pool error | Set `REDRABBIT_LIBVIRT_STORAGE_POOL` to an active pool |
| Target IP not confirmed | Metasploitable2 may take 30–90 s for DHCP; tune `REDRABBIT_TARGET_IP_TIMEOUT_SECONDS` |
| SSH validation fails after boot | Verify from host with `nc <target-ip> 22`; check VM console via libvirt |
| AI tutor unavailable | Structured hints always work; configure an OpenAI-compatible endpoint in Settings |
| Port 5174 busy | Use `--port` or serve the built UI with `make backend` |
| CTF pages fail to load catalogs | Run `make sync-assets`, then `make build` |

---

## Known limitations

- **Host OS:** Ubuntu Server 24.04 LTS / Debian 12 are recommended long-running hosts. The current
  development host is Kali rolling; it is supported but may change kernels/packages underneath
  libvirt/KVM.
- **Firewall persistence:** nftables rules are not persisted across reboot; re-run
  `sudo ./scripts/setup_firewall.sh` after reboot.
- **VirtualBox / VMware:** adapters perform real capability checks and fail closed when binaries are
  absent; they were not integration-tested on the development host.
- **Metasploitable2 `file_state` / `account_state`:** libvirt uses a restricted QEMU guest-agent
  read channel; Metasploitable2 lacks the guest agent, so those validators report unavailable rather
  than faking a result. Docker uses read-only `get_archive`.
- **AI tutor:** optional; structured hints and explanations are the tested default. Live calls depend
  on a user-configured endpoint.
- **Cross-hypervisor portability:** disk conversion does not guarantee boot across hypervisors.
- **Resources:** one active lab session at a time is the recommended profile (per-VM limits are
  1536 MB / 1 vCPU).

---

## UI preview on Vercel

Vercel cannot run the FastAPI backend, SQLite state, or KVM/Docker targets. For a public showcase it
hosts a static demo build with a mock API and sample data:

- `frontend/vercel.json`: `installCommand: npm ci --include=dev`, `buildCommand: npm run build:demo`,
  SPA rewrites.
- `frontend/demo-assets/` (committed): sanitized demo data, CTF catalog JSON, artwork, and core Web
  lessons. `npm run build:demo` copies it into the build and sets `VITE_DEMO_MODE=1`.
- No Vercel environment variables are required. Import the repository with **Root Directory =
  `frontend`**, or deploy from the CLI:

```bash
cd frontend
npm run dev:demo          # local mock preview (no backend)
npx vercel login && npx vercel --prod
```

Refresh the demo snapshot after changing manifests or CTF content:

```bash
make sync-assets && make demo-assets
```

The preview banner marks it as sample data; labs, VM controls, validation, and challenge downloads
require the local installation.

---

## Credits and attribution

- **PortSwigger Web Security Academy** — topic/lab metadata and selected core lessons are credited to
  [PortSwigger](https://portswigger.net/web-security/all-labs). Vendored write-ups credit
  [ricardojoserf/Portswigger-Labs](https://github.com/ricardojoserf/Portswigger-Labs); the BSCP study
  path credits
  [botesjuan/Burp-Suite-Certified-Practitioner-Exam-Study](https://github.com/botesjuan/Burp-Suite-Certified-Practitioner-Exam-Study).
  RedRabbit is not affiliated with or endorsed by PortSwigger.
- **CryptoHack / CTF Archive** — public challenge metadata, descriptions, artwork, and player files
  are sourced from [CryptoHack](https://cryptohack.org/challenges/) and
  [cryptohack/ctf_archive](https://github.com/cryptohack/ctf_archive); flags and solutions are not
  included. RedRabbit is not affiliated with CryptoHack.
- **Community write-ups** — synced on demand from public GitHub repositories with attribution to
  their authors (each repository remains subject to its own license). Third-party content is not
  redistributed in this repository.
- **Icons** — brand/service marks and category icons are vendored from Iconify collections
  (`devicon`, `logos`, `simple-icons`, `mdi`, `tabler`, `cbi`) under their respective licenses; other
  icons use Lucide. All trademarks belong to their respective owners.

---

## Contributing

Contributions are welcome. See [`CONTRIBUTING.md`](CONTRIBUTING.md) for development setup, testing,
and content guidelines, and [`CODE_OF_CONDUCT.md`](CODE_OF_CONDUCT.md) for community expectations.
CI runs backend pytest plus frontend typecheck/tests/build on every push and pull request.
Security issues: see [`docs/SECURITY.md`](docs/SECURITY.md).

---

## License

RedRabbit is released under the [MIT License](LICENSE). Third-party CTF/write-up content is fetched
from its original public sources by sync scripts and remains subject to each source's license and
attribution.
