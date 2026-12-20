# RedRabbit

RedRabbit is a local-first, self-hosted cybersecurity learning platform that manages **isolated vulnerable target environments only**. The learner connects from and operates their own external Kali/Linux machine.

```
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

**There is no attacker VM.** RedRabbit never creates, provisions, launches, registers, stops, or manages an attacker machine, and never executes learner commands.

---

## Demo

[![RedRabbit demo walkthrough](docs/demo.gif)](docs/demo.mp4)

The demo above plays inline (~35 s). [Watch the full MP4 video](docs/demo.mp4) — Dashboard, CTF hub,
Cryptography tools, Reverse Engineering, Forensics, and Modules. No target VM is started in this
recording; the demo runs against an isolated local backend with the shipped manifests and
sync-generated assets.

---

## Status (verified on this host)

- **Host:** Kali GNU/Linux Rolling, kernel `7.0.12+kali-amd64`, 16 CPU threads, 14 GiB RAM, ~91 GiB free disk, `/dev/kvm` accessible.
- **Host-OS recommendation:** Ubuntu Server 24.04 LTS or Debian 12 is recommended for a long-running virtualization host. Kali is a rolling release and may change kernels/packages underneath libvirt/KVM. Per the project plan, RedRabbit **does not migrate the OS**; implementation continued on this host at the developer's direction. This limitation is recorded here and in `docs/preflight-report.txt`.
- **Hypervisors:**
  - **KVM/QEMU via libvirt (`qemu:///system`)** — implemented and **tested end-to-end** with a real Metasploitable2 VM (including with the nftables rules active).
  - **Docker** — real provider implementation using the Docker SDK, using isolated internal bridge networks and no Docker socket mounts. `iftx` was added to the `docker` group; the provider was tested end to end (detect, isolated network, create, start, status, read-only file inspection, stop, reset, delete, network cleanup) with a temporary `caddy:2-alpine` container that was removed afterwards. A shell/backend started before the group change needs a re-login or `newgrp docker`.
  - **VirtualBox** — adapter implemented using `VBoxManage` with real capability checks. `VBoxManage` is not installed on this host, so it reports unavailable and is **not integration-tested**.
  - **VMware** — adapter implemented using `vmrun` with real capability checks. `vmrun` is not installed on this host, so it reports unavailable and is **not integration-tested**.
- **Target image:** Metasploitable2 VMDK imported from `metasploitable-linux-2.0.0.zip`, converted to QCOW2, original source preserved, SHA-256 recorded. The validated QCOW2 is already present at `data/images/redrabbit-metasploitable2/redrabbit-metasploitable2.qcow2` on this host.
- **Connectivity:** `port_forward` mode tested: target `192.168.170.20:22` was exposed on host `192.168.31.130:22000`; `SSH-2.0-OpenSSH_4.7p1 Debian-8ubuntu1` was retrieved through the forwarded port. Target IP was confirmed from the libvirt DHCP lease.
- **Challenges:** 104 challenge manifests covering all 26 meaningful exposed TCP ports of Metasploitable2: 24 base service cards plus the 9-card FTP 01–09 progression on TCP 21, the 9-card SSH 01–09 progression on TCP 22, and 64 additional service-specific cards (20 targeted command stages plus protocol/security and exposure/hardening review cards; rich services reach 5 cards, medium 4, simple 3) (21, 22, 23, 25, 53, 80, 111, 139, 445, 512, 513, 514, 1099, 1524, 2049, 2121, 3306, 3632, 5432, 5900, 6000, 6667, 6697, 8009, 8180, 8787), sorted by lowest port ascending. All 37 live service checks/fingerprints passed against a running target. Real banners were captured (`SSH-2.0-OpenSSH_4.7p1`, `vsFTPd 2.3.4`, `Apache/2.2.8 (Ubuntu)`, `Apache-Coyote/1.1`, MySQL `5.0.51a`, Postfix, `RFB 003.003`, `root@metasploitable` bindshell, UnrealIRCd, rexec prompt). **FTP is split into 9 progressive challenges** (24 base service cards + 8 additional FTP cards): FTP 01 · Discovery & Banner has a focused 4-section/15-block beginner lesson (introduction to FTP and glossary, FTP protocol operation with diagram, service discovery, banner fingerprinting); FTP 02–09 are focused command-and-answer challenges covering anonymous access, default credentials, enumeration, credential attacks, cleartext capture, data-channel modes, upload/bounce checks, and the vsftpd 2.3.4 backdoor. **SSH is also split into 9 progressive challenges** (SSH 01–09 on TCP 22): SSH 01 · Discovery & Banner has a 4-section beginner lesson (introduction, protocol operation, service discovery, banner fingerprinting); SSH 02–09 are focused command-and-answer challenges covering host keys, authentication methods, default credentials, credential attacks, authenticated enumeration, sshd_config audit, local port forwarding, and sudo privilege escalation (14 lesson sections total).
- **Tests:** 47 backend unit/API tests passed (3 integration tests skipped by default); all 3 real-libvirt integration tests passed with `REDRABBIT_RUN_INTEGRATION=1` (firewall active); 12 frontend tests passed (Vitest) and production build succeeded. Full HTTP end-to-end verification passed (session create → start → validate → evidence → hints/tutor → progress → instructor review → stop/start/reset → delete).
- **Firewall:** the libvirt target network is isolated (no forward/NAT element, no bridge to the physical LAN). `scripts/setup_firewall.sh` was applied with root: nftables table `inet redrabbit` blocks target-initiated (`rrbr*`) host-service access and forwarding in/out of `rrbr*` while allowing DHCP and established replies. The marker `/run/redrabbit-firewall.active` exists and the Network API reports `firewall_enforced: true`. Rules are in-memory and **do not auto-start at boot**; re-run `sudo ./scripts/setup_firewall.sh` after reboot to restore them.

---

## Project structure

```
RedRabbit/
├── backend/
│   ├── app/
│   │   ├── main.py                 FastAPI app, lifespan, SPA serving
│   │   ├── config.py               REDRABBIT_* settings
│   │   ├── database.py             SQLAlchemy engine/session
│   │   ├── auth.py                 Bearer-token auth dependencies
│   │   ├── api/routes/             auth, catalog, sessions, infrastructure, learning
│   │   ├── core/                   password/JWT security, rate limiting
│   │   ├── models/                 SQLAlchemy 2 models
│   │   ├── schemas/                Pydantic API + strict manifest schemas
│   │   ├── providers/              HypervisorProvider ABC + libvirt/docker/virtualbox/vmware
│   │   ├── services/               lab, target, image, network, validation, learning, progress, reconciliation
│   │   └── workers/
│   ├── alembic/                    Database migrations
│   ├── tests/                      pytest suite (47 tests + 3 skipped integration)
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── pages/                  Dashboard, Challenges, LabWorkspace, VMManager,
│   │   │                           ImageLibrary, Architecture, ProgressPage, Settings
│   │   ├── components/             Layout, UI primitives
│   │   ├── api/                    typed fetch client + types
│   │   └── lib/                    bottom console event bus
│   ├── dist/                       built production bundle (served by backend)
│   └── package.json
├── challenges/
│   ├── web/                         Web category data lives in frontend/src/data/webCatalog.ts (32 topics, 279 PortSwigger labs + BSCP path)
│   ├── services/                    services category (all 24 services: ftp/, ssh/, http/, tomcat/, ajp/, ...)
│   └── active-directory/            placeholder category for future AD labs
├── images/redrabbit-metasploitable2.yaml
├── scripts/
│   ├── preflight.sh                read-only host preflight
│   ├── install.sh                  dependency install + migration + build
│   ├── import_image.sh             validated Metasploitable2 import
│   └── setup_firewall.sh           privileged optional nftables rules
├── docs/
│   ├── ARCHITECTURE.md
│   ├── SECURITY.md
│   ├── API.md
│   ├── CHALLENGE_AUTHORING.md
│   └── preflight-report.txt
├── data/                           runtime data (DB, images, exports) — gitignored
├── Makefile
├── .env.example
└── RedRabbit.html                  original design prototype (preserved)
```

---

## Required host dependencies

- Ubuntu Server 24.04 LTS or Debian 12 (recommended), or Kali (non-recommended; see above).
- KVM enabled in firmware + `/dev/kvm` accessible.
- `libvirt` / `virsh`, `qemu-system-x86_64`, `qemu-img`.
- Python 3.12+ with: `fastapi`, `uvicorn`, `sqlalchemy`, `alembic`, `pydantic`, `pydantic-settings`, `pyyaml`, `httpx`, `python-dotenv`, `pyjwt`, `bcrypt`, `cryptography`, `psutil`, `libvirt-python`, `docker` (SDK), `pytest`.
- Node.js 20+ / npm (frontend build/dev).
- Optional: `nftables` (privileged firewall rules), `VBoxManage`, `vmrun`.

The user running the backend must be in the `libvirt` group (and `kvm` for direct `/dev/kvm` access).

---

## Installation

```bash
# 1. Host preflight (read-only)
make preflight                      # or: bash scripts/preflight.sh

# 2. Configure
cp .env.example .env                # review REDRABBIT_PUBLIC_HOST / connectivity mode

# 3. Install, migrate, build
make install                        # or: bash scripts/install.sh
```

Key environment variables (all prefixed `REDRABBIT_`):

| Variable | Default | Notes |
|---|---|---|
| `DATA_DIR` | `./data` | SQLite DB, imported images, exports |
| `LIBVIRT_URI` | `qemu:///system` | System libvirt connection |
| `LIBVIRT_STORAGE_POOL` | `default` | Pool for RedRabbit base/overlay volumes (only `redrabbit-*` volumes are managed) |
| `CONNECTIVITY_MODE` | `port_forward` | `port_forward`, `direct`, or `both` |
| `PUBLIC_HOST` | auto-detected | Host IP/hostname shown to the learner |
| `PORT_FORWARD_RANGE_START/END` | `22000`/`22999` | Explicit second range bound to the host-side forwarder |
| `ALLOW_LOCAL_AUTH` | `true` | Loopback-only auto-login for the local operator UI; set `false` on shared hosts |
| `TUTOR_API_ENDPOINT/MODEL/API_KEY` | empty | Optional OpenAI-compatible tutor; structured hints work without it |

---

## Metasploitable2 image import

**Target VM images are not stored in the repository.** Large archives/disks, imported images, `.env`, `node_modules`, and built frontend bundles are excluded via `.gitignore` and are created locally during installation.

Download the official Metasploitable2 archive with checksum verification, then import it. No URL needs to be supplied — the default SourceForge download URL, filename, and archive SHA-256 are defined in `images/redrabbit-metasploitable2.yaml` (`download:` block):

```bash
# Download to data/inbox/ and verify the archive SHA-256 from images/redrabbit-metasploitable2.yaml
make fetch-image

# Extract and convert to QCOW2 (uses the archive in data/inbox/)
make import-image
# or explicitly:
./scripts/import_image.sh /path/to/metasploitable-linux-2.0.0.zip redrabbit-metasploitable2
```

Two checksums are used: `download.archive_sha256` verifies the downloaded ZIP archive, and `checksum.value` verifies the inner `Metasploitable.vmdk` during import. You can override the URL with `SOURCE_URL=...` / `REDRABBIT_IMAGE_URL` or point `import_image.sh` at a manually downloaded archive. Set `REDRABBIT_IMAGE_ARCHIVE_SHA256` only when overriding the manifest.

What the import does:

1. Resolves the source only inside configured allowed roots (`data/inbox` and the repository root by default).
2. Safely extracts ZIP/OVA members: rejects absolute paths, `..`, symbolic links, too many entries, and archives whose uncompressed size exceeds `REDRABBIT_MAX_IMPORT_SIZE_BYTES`.
3. Verifies the source disk format with `qemu-img info` against the image manifest (`vmdk`).
4. Preserves the extracted source VMDK under `data/images/<id>/source/`; the original archive is never modified.
5. Converts with `qemu-img convert -f vmdk -O qcow2` to `data/images/<id>/<id>.qcow2`, checks free disk space first.
6. Records SHA-256 for source and converted images, virtual size, and validation status in the `images` table.

An admin can also trigger the same path through `POST /api/v1/images/import` (source restricted to allowed import roots) from the Image Library page.

---

## Startup

### Production-style single process (backend serves the built UI)

```bash
make backend
# equivalent: cd backend && PYTHONPATH=. uvicorn app.main:app --host 0.0.0.0 --port 8000
```

Open `http://<host>:8000`. The built React UI is served from `frontend/dist`; API docs at `/docs`.

### Development

```bash
make backend          # terminal 1: API on :8000
make frontend         # terminal 2: Vite on 127.0.0.1:5174 (proxies /api to :8000)
```

On loopback, the UI automatically obtains a local operator bearer token from `POST /api/v1/auth/local` (admin role, local single-user install). If local auth is disabled, the UI shows register/login forms; registered accounts are learners. Instructor review endpoints require the local admin.

On backend startup RedRabbit runs Alembic migrations, syncs challenge/image manifests, and first runs self-healing cleanup: every tracked session's leftover RedRabbit-owned target VMs, overlay disks, isolated networks, and forwarders are deleted, and any untracked `redrabbit-*` managed VM/network orphans from a crash are also removed (unmanaged host resources are never touched). Affected sessions are marked stopped while history/progress is kept. Startup reconciliation then synchronizes remaining DB session state against live provider inventory and reports anything it cannot safely reconcile. On graceful backend shutdown, the same RedRabbit-owned target VMs, overlay disks, isolated networks, and forwarders are deleted and sessions are marked stopped.

---

## Included challenges

Each service has its own card, ordered by lowest port ascending:

| Port(s) | Challenge | Service | Objectives |
|---|---|---|---|
| 21 | FTP 01 · Discovery & Banner | vsFTPd | service check, banner version answer |
| 21 | FTP 02 · Anonymous Access | vsFTPd | service check, anonymous-login reply code answer |
| 21 | FTP 03 · Default Credentials | vsFTPd | service check, default credential pair answer |
| 21 | FTP 04 · Enumeration | vsFTPd | service check, FEAT capability answer |
| 21 | FTP 05 · Credential Attacks | vsFTPd | service check, discovered password answer |
| 21 | FTP 06 · Cleartext Capture | vsFTPd | service check, captured cleartext password answer |
| 21 | FTP 07 · Data Channel Modes | vsFTPd | service check, PASV reply code answer |
| 21 | FTP 08 · Upload & Bounce Checks | vsFTPd | service check, bounce refusal code + upload error code answers |
| 21 | FTP 09 · vsftpd Backdoor | vsFTPd | service checks (21, 6200), root-shell proof answer |
| 22 | SSH 01 · Discovery & Banner | OpenSSH | service check, banner version answer |
| 22 | SSH 02 · Host Keys & Fingerprinting | OpenSSH | service check, host key algorithm answer |
| 22 | SSH 03 · Authentication Methods | OpenSSH | service check, accepted auth methods answer |
| 22 | SSH 04 · Default Credentials | OpenSSH | service check, default credential pair answer |
| 22 | SSH 05 · Credential Attacks | OpenSSH | service check, discovered password answer |
| 22 | SSH 06 · Authenticated Enumeration | OpenSSH | service check, hostname answer |
| 22 | SSH 07 · Configuration Audit | OpenSSH | service check, sshd_config directive answer |
| 22 | SSH 08 · Local Port Forwarding | OpenSSH | service check, tunneled service version answer |
| 22 | SSH 09 · Sudo Privilege Escalation | OpenSSH | service check, root proof answer |
| 23 | Telnet | Telnet | service check, risk review |
| 25 | SMTP | Postfix | service check, fingerprint Postfix banner, risk review |
| 53 | DNS | BIND | service check, risk review |
| 80 | HTTP | Apache | service check, HTTP HEAD probe + Apache 2.2.8 header, risk review |
| 111 | RPCbind | rpcbind | service check, risk review |
| 139, 445 | Samba | Samba/SMB | service checks (both ports), risk review |
| 512 | Rexec | rexec | service check, fingerprint rexec prompt, risk review |
| 513 | Rlogin | rlogin | service check, risk review |
| 514 | Rsh | rsh | service check, risk review |
| 1099 | Java RMI | Java RMI | service check, risk review |
| 1524 | Bindshell | bindshell | service check, fingerprint root shell prompt, risk review |
| 2049 | NFS | NFS | service check, risk review |
| 2121 | ProFTPD | ProFTPD | service check, risk review |
| 3306 | MySQL | MySQL | service check, fingerprint `5.0.51a`, risk review |
| 3632 | Distccd | distccd | service check, risk review |
| 5432 | PostgreSQL | PostgreSQL | service check, risk review |
| 5900 | VNC | VNC | service check, fingerprint `RFB 003.003`, risk review |
| 6000 | X11 | X11 | service check, risk review |
| 6667, 6697 | UnrealIRCd | UnrealIRCd | service checks (both ports), fingerprint IRC banner, risk review |
| 8009 | AJP | AJP13 | service check, risk review |
| 8180 | Tomcat | Apache Tomcat | service check, HTTP HEAD probe + `Apache-Coyote/1.1`, risk review |
| 8787 | Ruby DRb | Ruby DRb | service check, risk review |

The Web category is a study catalog sourced from PortSwigger Web Security Academy: 32 in-tool core theory lessons (Server-side, Client-side, Advanced), 279 labs, 199 vendored writeups + 80 lab briefs, and the BSCP exam path. All 104 service challenge manifests live under `challenges/services/<service>/` and are strictly validated at startup (24 base service cards plus 8 additional FTP cards, 8 additional SSH cards, and 64 additional service-specific cards; every service is grouped under its own service page). Only ports used by their validators are allowlisted on the host-side forwarder. Multi-service baseline challenges were removed.

The Modules section (formerly Challenges) also includes curriculum tracks for Reconnaissance, Linux Penetration Testing, Windows Penetration Testing, Active Directory Pentesting, API Security Testing, Exploitation & Initial Access, Post-Exploitation, Pivoting & Lateral Movement, Wireless Security, Password & Authentication Attacks, Binary Exploitation & Reverse Engineering, Cloud & Container Security, Mobile Application Pentesting, Source Code Security Review, and Professional Red Team Operations. Each track lists its topics in the category page; lessons and lab environments for these tracks are not configured yet.

## Dashboard and workspace routes

The redesigned Overview dashboard (`/`) uses real backend statistics: modules available, completed challenges, total lab time from stored lab sessions, XP, Continue Learning from progress, Active Lab Environment controls (start/stop/restart through the existing session/VM orchestration endpoints), learning-domain cards, quick access, recent activity, and recommended challenges. Recent activity now includes lab start/stop and challenge-completion events from the existing database models. The Web catalog summary is served from a lightweight `writeups/portswigger/meta.json` so the dashboard does not load the full curriculum.

Workspace navigation includes `/learning-paths`, `/visual-learning` (Core Concepts, starting with the interactive OSI Model lesson), `/labs`, `/ctf` (CTF hub), `/challenges` (Modules), `/command-playground`, `/tool-academy`, `/attack-paths` (BSCP study path), `/reports`, `/ai-mentor`, `/documentation`, plus the existing system pages (`/vms`, `/images`, `/architecture`, `/progress`, `/settings`). Nonessential pages are lazy-loaded and the sidebar supports collapsed and mobile drawer modes.

The CTF hub at `/ctf` has seven standalone CTF categories (`/ctf/categories/web`, `/ctf/categories/pwn`, `/ctf/categories/reverse-engineering`, `/ctf/categories/cryptography`, `/ctf/categories/forensics`, `/ctf/categories/network`, `/ctf/categories/misc`), separate from the learning Modules and Labs. Categories without CTF challenge records show an honest empty state. The Cryptography module includes four directory cards. The **CryptoHack** directory at `/ctf/categories/cryptography/cryptohack` (old `/ctf/cryptohack` paths redirect to these module paths) is populated by `scripts/sync_cryptohack.py` into `frontend/public/ctf/cryptohack.json` (currently 322 publicly listed challenges across 14 categories and 66 stages). The CryptoHack directory page lists category artwork cards only, leading to `/ctf/categories/cryptography/cryptohack/category/<category-id>` where each category's challenge cards live; challenge pages at `/ctf/categories/cryptography/cryptohack/challenge/<challenge-id>` contain the public description, metadata, prev/next navigation, and locally stored public challenge files (346 unique files in `frontend/public/ctf/cryptohack/files/`). The **CTF Archive** directory at `/ctf/categories/cryptography/ctf-archive` is populated from the public `https://github.com/cryptohack/ctf_archive.git` repository by `scripts/sync_ctf_archive.py` into `frontend/public/ctf/ctf-archive.json` (currently 75 challenges across 26 CTFs and 6 years, 47 dynamic and 28 static, with 138 public player release files under `frontend/public/ctf/ctf-archive/files/`); challenge pages live at `/ctf/categories/cryptography/ctf-archive/challenge/<challenge-id>`. To refresh it, run `./scripts/sync_ctf_archive.py` (or pass `--source /path/to/ctf_archive` to use a local checkout). The **Crypto Write-ups** directory at `/ctf/categories/cryptography/writeups` is populated by `scripts/sync_crypto_writeups.py` from three public GitHub repositories — `pcw109550/write-up`, `sonickun/ctf-crypto-writeups`, and `ValarDragon/CTF-Crypto` — into `frontend/public/ctf/crypto-writeups.json` (currently 133 entries across 3 repositories: 83 + 45 write-ups and 5 toolkit topic entries, with 493 public files under `frontend/public/ctf/crypto-writeups/files/`); entry pages at `/ctf/categories/cryptography/writeups/entry/<entry-id>` render the markdown write-up locally with prev/next navigation and file downloads. Refresh it with `./scripts/sync_crypto_writeups.py` (optional `--pcw-source`, `--sonickun-source`, `--valar-source` local checkouts; otherwise the repos are shallow-cloned). The **Crypto Tools** directory at `/ctf/categories/cryptography/tools` is a curated static catalog in `frontend/src/data/cryptoTools.ts` with 9 categories and 68 unique tools: online cryptography tools, automated cryptanalysis, RSA cryptanalysis, XOR & classical ciphers, AES & symmetric cryptography, hash & password cryptanalysis, ECC & elliptic curves, mathematical & symbolic solving, and PRNG & randomness analysis (searchable external-link cards). CryptoHack logo and category artwork are stored locally under `frontend/public/ctf/cryptohack/` with attribution. Only public data is synced; CryptoHack flags/solutions are not included, the write-up directory reproduces content as published by its authors (which may include published solutions/flags), and the explicit "Open on CryptoHack to submit flag" button on challenge pages is the only external flow for submitting flags.

The Reverse Engineering CTF category at `/ctf/categories/reverse-engineering` is populated by `scripts/sync_reverse_engineering.py` into `frontend/public/ctf/reverse-engineering.json` (no repository clones: it reads GitHub tree data and raw files, so multi-GB repos are safe). It has four sections: **CTF Archives & Write-ups** at `/ctf/categories/reverse-engineering/writeups` (12 public GitHub write-up/archive repositories — Kasimir123/CTFWriteUps, DeffreusTheda/CTF (Reverse Engineering section), Against-All-Odds-07/reverse-engineering-writeups, konatabrk/ctf-writeups, bytebandits/writeups, FrigidSec/CTFWriteups, naivenom/reversing-list, senorGPT/CTF_crackmes.one, MoriartyPuth-Labs/Crackmes-WriteUp, 0xMalCore/reverse-engineering-writeups, ShadowStrike-Labs/reverse-engineering, SecurityInnovation/ctf-writeups — currently 422 entries with 782 small text/code attachments under `frontend/public/ctf/reverse-engineering/files/`, mixed-category repos filtered to reverse-engineering entries, rendered markdown entries at `/ctf/categories/reverse-engineering/writeups/entry/<entry-id>`); **Reverse Engineering Tools** at `/ctf/categories/reverse-engineering/tools` (a curated static catalog in `frontend/src/data/reverseEngineeringTools.ts` with 14 categories and 135 unique tools: disassemblers and decompilers, debuggers and dynamic analysis, binary analysis and inspection, symbolic execution, dynamic instrumentation and API tracing, binary emulation and architecture tools, ELF/Linux reversing, Windows PE and .NET reversing, Android/mobile reversing, Python/JavaScript reversing, obfuscation and deobfuscation, binary diffing, malware analysis utilities, and resource directories — searchable external-link cards); **Reverse Engineering Challenge Databases** (crackmes.one, challenges.re, Z0FCourse_ReverseEngineering, radare2-extras, angr-doc, mytechnotalent/Reverse-Engineering as external resource cards); and **Additional Reversing Resources** (the six GitHub topic pages: reverse-engineering, ctf-reversing, crackme, binary-analysis, reverse-engineering-challenges, ctf-writeups). Refresh with `./scripts/sync_reverse_engineering.py` (optional `--trees-cache <dir>` of `Owner__Repo.json` tree dumps; set `GITHUB_TOKEN` to avoid unauthenticated API limits).

The Forensics CTF category at `/ctf/categories/forensics` is populated by `scripts/sync_forensics.py` into `frontend/public/ctf/forensics.json` (GitHub tree API + raw files, no repository clones). It includes **Forensics Write-ups & Challenge Repositories** at `/ctf/categories/forensics/writeups` (8 public GitHub repositories: Cryptonite-MIT/dfir-gita, youssef-fadl/CTF-Forensics-Challenges, phempshall/ctf-dfir-steganography, amira-laichaoui/ctf-forensics-writeups, isaac-do/ctf-writeups, WatchlistCTF/Watchlist-CTF, t4mpr/ctf-writeups, 0xETX/CTF-Writeups — currently 118 entries with 64 local files under `frontend/public/ctf/forensics/files/`, rendered markdown entries at `/ctf/categories/forensics/writeups/entry/<entry-id>`); **Digital Forensics Tools** at `/ctf/categories/forensics/tools` (curated static catalog in `frontend/src/data/forensicsTools.ts`, 9 categories and 93 unique tools covering disk/filesystem, memory, network/PCAP, Windows, Linux, steganography, file format/metadata, mobile, and timeline/log analysis, plus the Kali APT/Python toolkit command reference); **Online Forensic Challenge Platforms** (10), **Digital Forensic Datasets & Evidence Images** (9), **Comprehensive Forensic Resource Collections** (10), a six-step **CTF Forensics Learning Roadmap**, and the **Priority Collection** of 15 first picks. Refresh with `./scripts/sync_forensics.py` (optional `--trees-cache <dir>` of `Owner__Repo.json` tree dumps; set `GITHUB_TOKEN` to avoid unauthenticated API limits).

**Service and catalog logos:** brand and service marks are vendored in `frontend/src/assets/logos/` from Iconify collections (`devicon`, `logos`, `simple-icons`, `mdi`, `cbi`) for service identification; generic service icons use Lucide. Category and Web-topic icons are vendored in `frontend/src/assets/logos/categories/` and `frontend/src/assets/logos/web/` from Iconify collections (`mdi` under Apache-2.0, `tabler` under MIT, and `logos` under CC0-1.0). All trademarks belong to their respective owners.

## Lab workflow (SSH)

1. Open **Overview** and **Modules**.
2. Select **SSH** and click **Attack** (creates a session and starts one Metasploitable2 VM on an isolated per-session libvirt network).
3. **Lab Workspace** shows the actual target IP, VM, forwarded allowlisted port(s), and copyable **external** commands. There is **no embedded terminal**.
4. From your own Kali machine, run e.g.:
   ```bash
   nmap -sV -p 22000 <REDRABBIT_HOST_IP>
   nc <REDRABBIT_HOST_IP> 22000
   ```
5. Paste real terminal output into **Evidence submission**.
6. Run **Run trusted validation** on objectives:
   - `service_check` — backend TCP probe against the target IP.
   - `service_fingerprint` — backend reads the service banner and matches an expected regex.
   - `flag_check` — SHA-256 comparison only; hidden hashes never reach the browser.
   - `file_state` / `account_state` — restricted read-only file inspection (Docker `get_archive` or libvirt QEMU guest agent; Metasploitable2 has no guest agent, so these validators report unavailable rather than pretending).
   - `instructor_review` — records `pending_review`; local admin can approve/reject with a note.
7. Use **Progressive hints** (always available, no API key) and the **Learning assistant** (structured fallback without API key; optional OpenAI-compatible tutor configured in Settings; API key encrypted server-side and never returned).
8. **Stop**, **Reset to clean snapshot**, or **Delete session** (deletes only RedRabbit-owned VM, overlay disk, network, and forwarding rules).

### Reset instructions

- In Lab Workspace or VM Manager: **Reset to clean snapshot** — stops the VM if running, reverts the internal `clean` snapshot created at provisioning time, restarts if it was running, and re-discovers the target IP. If snapshot revert is unavailable the provider rebuilds the QCOW2 overlay from the preserved base volume.
- **Delete session** removes the VM, its overlay volume, and the isolated network.
- To fully reset local platform state: stop the backend, remove `data/redrabbit.db` and re-run `make migrate` and `make import-image`. This does **not** touch existing host VMs/networks or the original Metasploitable2 archive.
- To reset the imported image only: re-run `make import-image` (source preserved; converted QCOW2 replaced).

---

## Network configuration requirements

- Each session gets its own libvirt network `redrabbit-net-<session8>` on the first free `192.168.<170-230>.0/24` subnet that does not overlap host routes or existing libvirt networks (including inactive ones). Existing subnets such as `192.168.100.0/24` and `192.168.210.0/24` are detected and skipped.
- The network is defined **without a `<forward>` element** (libvirt isolated mode): no bridge to the physical LAN and no outbound internet forwarding.
- A static DHCP host reservation assigns the target IP (`<subnet>.20`); the actual IP is confirmed from the libvirt DHCP lease when available.
- **Port forwarding (Mode B, default):** RedRabbit starts an in-process, allowlisted TCP forwarder bound to explicit host ports in `22000-22999` (only ports derived from challenge objective validators such as TCP 22). Forwarders bind to `REDRABBIT_PORT_FORWARD_BIND` (default `0.0.0.0`) and are cleaned up on stop/delete/shutdown. No arbitrary port exposure is possible from manifests.
- **Direct routing (Mode A, `CONNECTIVITY_MODE=direct`):** shown instructions require the learner to configure an approved interface/VPN/route to the isolated subnet. RedRabbit never assumes a private target IP is reachable from the learner machine.
- **Firewall:** `sudo ./scripts/setup_firewall.sh` installs a dedicated `inet redrabbit` nftables table that allows established replies and DHCP from `rrbr*` bridges, drops target-initiated host access, and drops forwarding into/out of `rrbr*`. It is optional, opt-in, root-only, and was not run during this implementation. Without it, target-originated access to host services is not host-firewall-enforced (the libvirt network itself still has no external forward).

---

## External learner machine requirements

- Under the learner's control: Kali Linux, another Linux workstation, or a learner-managed Kali VM. RedRabbit does not create or manage it.
- Must be able to reach the RedRabbit host IP on the forwarded port range (Mode B), or have an explicitly configured route/VPN to the isolated lab subnet (Mode A).
- Security tools installed locally (nmap, netcat, ssh, etc.). RedRabbit never executes or observes commands on the learner's machine.
- Only scan targets you own or are authorized to test.

---

## API and documentation

- Swagger UI: `http://<host>:8000/docs`
- `docs/API.md` — endpoint reference, auth, validation result shape.
- `docs/ARCHITECTURE.md` — services, data model, provider abstraction, lifecycle/reconciliation.
- `docs/SECURITY.md` — trust boundaries, security controls, residual limitations.
- `docs/CHALLENGE_AUTHORING.md` — YAML challenge and image manifest authoring.
- `docs/preflight-report.txt` — captured host preflight output.

---

## Tests

```bash
make test-backend      # cd backend && PYTHONPATH=. python3 -m pytest -q   (47 passed, 3 skipped)
make test-frontend     # cd frontend && npm test                          (12 passed)
make build             # TypeScript + Vite production build

# Real KVM/libvirt integration tests (create and delete temporary RedRabbit VMs/networks)
cd backend && REDRABBIT_RUN_INTEGRATION=1 PYTHONPATH=. python3 -m pytest -q tests/test_libvirt_integration.py
```

Backend tests cover strict manifest validation, safe archive extraction, auth/authorization/ownership, evidence limits, progressive hints, structured tutor fallback and prompt-injection resistance, encrypted tutor settings, all validators (service check, fingerprint, flag hash, file/account state, instructor review), progress aggregation without double counting, full lab lifecycle against a fake provider, startup/shutdown cleanup and reconciliation (tracked leftovers, crashed managed orphans, unmanaged resources left untouched), VM API operations, and real `qemu-img` export.

Frontend tests cover API error handling and bearer auth, UI helpers, local auto-login, dashboard rendering from real API responses, sidebar navigation, and the login fallback form.

Manual/real integration verification performed on this host (not run as part of automated pytest to avoid creating library VMs in CI):

- Import real Metasploitable2 (VMDK → QCOW2) — passed.
- Create isolated libvirt network and boot VM under KVM — passed (`192.168.170.20`, DHCP lease confirmed).
- Snapshot create/revert reset — passed.
- Allowlisted port forward 22 → host 22000; SSH banner retrieved through host IP — passed.
- Backend health/validation/evidence/hints/tutor/progress/dashboard/review stop/start/reset/delete through HTTP — passed.
- Cleanup verified: no RedRabbit VMs or networks remain after session deletion; only the cached base volume `redrabbit-base-redrabbit-metasploitable2.qcow2` remains in the default pool.

---

## Troubleshooting

| Symptom | Check / fix |
|---|---|
| Provider unavailable: libvirt | `virsh -c qemu:///system list --all`; ensure user is in `libvirt` group and libvirtd is running. |
| Provider unavailable: docker | `docker info`; add user to `docker` group or configure access. Docker is not required for the Metasploitable2 MVP. |
| `Required target image is not imported` | Run `make import-image`; check Image Library validation status/message. |
| Start fails: no free subnet | Existing networks overlap `192.168.170.0/24`–`192.168.230.0/24`; adjust `REDRABBIT_NETWORK_CANDIDATE_START/END` or free an unused RedRabbit network. |
| Forwarded port unreachable from external machine | Confirm `REDRABBIT_PUBLIC_HOST`, host firewall allows the chosen port range, and you are targeting the host IP (not the private `192.168.x.20`). Check `GET /api/v1/network/status`. |
| `libvirt storage pool default not available` | Set `REDRABBIT_LIBVIRT_STORAGE_POOL` to an active pool; RedRabbit only creates/deletes `redrabbit-*` volumes. |
| Target IP not confirmed | Metasploitable2 can take 30–90 s to acquire DHCP; `REDRABBIT_TARGET_IP_TIMEOUT_SECONDS` controls the wait. Validation will report unreachable until services boot. |
| Target boots but SSH validation fails | Wait for boot; verify from host with `nc <target-ip> 22`, check VM graphics/console via libvirt if needed. |
| AI tutor unavailable | Structured hints/explanations always work. Configure an OpenAI-compatible endpoint/model/key in Settings; check server logs for tutor call errors (falls back to structured). |
| `npm` dev server port busy | Vite is configured for `127.0.0.1:5174`; use `--port` or `make backend` to serve the built UI on `:8000`. |
| Kali host instability | Recommended hosts are Ubuntu Server 24.04 LTS or Debian 12; record and accept the rolling-release risk or migrate later. |

---

## Deliverables map

| Deliverable | Location |
|---|---|
| React/TS/Tailwind/TanStack Query UI | `frontend/` |
| FastAPI backend + modular services | `backend/app/` |
| SQLite schema + Alembic migrations | `backend/app/models/`, `backend/alembic/` |
| Provider interfaces + real adapters | `backend/app/providers/` |
| KVM/libvirt integration (tested) | `backend/app/providers/libvirt_provider.py` |
| Docker provider (implemented; tested with temporary container) | `backend/app/providers/docker_provider.py` |
| VirtualBox/VMware adapters (not installed here) | `backend/app/providers/virtualbox_provider.py`, `vmware_provider.py` |
| Image manager + safe import/export | `backend/app/services/image_manager.py` |
| Network manager + allowlisted forwarder | `backend/app/services/network_manager.py` |
| Challenge manifest loader/validator | `backend/app/services/challenge_engine.py`, `schemas/manifest.py` |
| SSH challenge | `challenges/services/ssh/ssh-basic-audit.yaml` |
| Metasploitable2 image manifest | `images/redrabbit-metasploitable2.yaml` |
| Validation engine (all validators) | `backend/app/services/validation_engine.py` |
| Hybrid learning assistant | `backend/app/services/learning_engine.py`, `settings_service.py` |
| Progress service | `backend/app/services/progress_service.py` |
| Host preflight script + report | `scripts/preflight.sh`, `docs/preflight-report.txt` |
| Install script / Makefile / .env.example | `scripts/install.sh`, `Makefile`, `.env.example` |
| Documentation | `README.md`, `docs/*.md` |
| Test suites | `backend/tests/`, `frontend/src/**/*.test.*` |

---

## Remaining limitations

1. **Host OS:** Kali rolling host (recommended: Ubuntu Server 24.04 LTS / Debian 12). Not migrated.
2. **Host firewall persistence:** nftables rules were applied and verified, but they are not auto-persisted across reboots (manual on-demand start preference). Re-run `sudo ./scripts/setup_firewall.sh` after reboot; `sudo ./scripts/setup_firewall.sh --remove` removes only the RedRabbit table.
3. **Docker provider:** tested end to end on this host after adding `iftx` to the `docker` group. A backend process started from an old login session must be restarted/re-logged to inherit the group.
4. **VirtualBox / VMware:** adapters perform real capability checks and fail closed when binaries are absent; not tested on this host.
5. **Metasploitable2 service validation:** `file_state` / `account_state` for libvirt use a restricted read-only QEMU guest agent channel; Metasploitable2 lacks the guest agent, so those validators safely report unavailable. Docker uses read-only `get_archive`.
6. **AI tutor:** no LLM endpoint/key configured by default; structured fallback is the tested path. Live provider calls depend on a user-configured OpenAI-compatible endpoint.
7. **Cross-hypervisor image portability:** disk conversion does not guarantee boot across hypervisors; VM hardware config generation per hypervisor is intentionally limited and documented as such.
8. **One active lab session at a time** is the recommended resource profile; multiple sessions are technically isolated per-session but resource limits are not enforced beyond per-VM allocation (1536 MB / 1 vCPU).


## Web Security Academy credits

The Web category is an independent, ordered study organizer for PortSwigger Web Security Academy content. Lab titles, difficulty levels, ordering data, descriptions, and links are sourced from [PortSwigger Web Security Academy](https://portswigger.net/web-security/all-labs). Burp Suite and PortSwigger are trademarks of PortSwigger Ltd. RedRabbit is not affiliated with or endorsed by PortSwigger.

Writeup links credit [ricardojoserf/Portswigger-Labs](https://github.com/ricardojoserf/Portswigger-Labs). The BSCP study path credits [botesjuan/Burp-Suite-Certified-Practitioner-Exam-Study](https://github.com/botesjuan/Burp-Suite-Certified-Practitioner-Exam-Study).


## Web writeups

Web core theory lessons and lab writeups are vendored inside the tool under `frontend/public/writeups/portswigger/` (32 converted core topic pages plus images, 199 converted writeups plus images, and 80 generated lab briefs). Opening a Web lab in RedRabbit loads its lesson/writeup locally; only **Open Lab** links out to the hosted PortSwigger lab.

PortSwigger Web Security Academy content is credited to PortSwigger Ltd. Vendored writeups credit [ricardojoserf/Portswigger-Labs](https://github.com/ricardojoserf/Portswigger-Labs); the BSCP study path credits [botesjuan/Burp-Suite-Certified-Practitioner-Exam-Study](https://github.com/botesjuan/Burp-Suite-Certified-Practitioner-Exam-Study). RedRabbit is not affiliated with or endorsed by PortSwigger.


## Generated CTF assets (not stored in git)

The generated CTF catalogs and vendored third-party content are **excluded from git** (`frontend/public/ctf/` and `frontend/public/writeups/`) and created locally from public sources:

```bash
make sync-assets
# or selective:
./scripts/sync_ctf_assets.sh cryptohack ctf-archive crypto-writeups reverse-engineering forensics web-catalog
```

`scripts/install.sh` installs the sync dependencies (`backend/requirements-sync.txt`: beautifulsoup4, Markdown, bleach) and runs the sync automatically; set `REDRABBIT_SKIP_CTF_ASSETS=1` to skip it. GitHub-based sync scripts (Reverse Engineering, Forensics) use the GitHub tree API — set `GITHUB_TOKEN` to avoid unauthenticated rate limits. After re-syncing assets on an existing install, rebuild the UI (`make build`) so `frontend/dist` picks them up.

## Contributing

See `CONTRIBUTING.md` for development setup, checks, and content guidelines, and `CODE_OF_CONDUCT.md` for community expectations. CI runs backend pytest plus frontend typecheck/tests/build on pushes and pull requests.

## Optional: Deploy the UI preview on Vercel

Vercel can host a **static UI preview** only; it cannot host the FastAPI backend, SQLite state, or
KVM/Docker target environments. The repository includes a no-backend demo build for this purpose:

- `frontend/vercel.json` sets `installCommand: npm ci --include=dev` and
  `buildCommand: npm run build:demo`, with SPA rewrites for client-side routes.
- `npm run build:demo` copies the committed demo snapshot (`frontend/demo-assets/`: CTF catalog JSON,
  category artwork, core web lessons, and a sanitized `demo-data.json`) and builds with
  `VITE_DEMO_MODE=1`. The UI then runs against an in-browser mock API, shows a **UI demo preview**
  banner, and keeps labs/VM actions/validation disabled or sample-only.
- No environment variables are needed on Vercel. Import the repository and set **Root Directory**
  to `frontend`.

```bash
# Local demo preview (no backend needed)
cd frontend
npm run dev:demo          # or: npm run build:demo && npx vite preview

# Deploy from CLI (requires a Vercel account)
npx vercel login
npx vercel --prod
```

Refresh the committed demo snapshot after changing manifests or CTF content:

```bash
make sync-assets
make demo-assets          # rebuilds frontend/demo-assets (catches up catalogs + demo-data.json)
```

Full functionality (real target VMs, validation, progress, tutor, image management) requires the
local installation described above. A Vercel UI can alternatively be pointed at a self-hosted
backend via `VITE_API_BASE_URL` if you build without demo mode and enable `REDRABBIT_CORS_ORIGINS`
on the backend, but the demo build is the recommended public preview.

## License

RedRabbit is released under the [MIT License](LICENSE). Third-party CTF/write-up content is not redistributed in this repository; it is fetched from its original public sources by the sync scripts and remains subject to each source's own license and attribution (see the credits sections above).

## Web catalog maintenance

The Web catalog is served from `frontend/public/writeups/portswigger/catalog.json` and loaded lazily by the `WebCatalog` route chunk. Search/filter, level filters, core-completion and lab-completion tracking (browser `localStorage`), and previous/next lab navigation are built into the Web pages.

To refresh topics, labs, core theory pages, and vendored writeups:

```bash
./scripts/sync_web_catalog.py              # clone writeup repo and refresh everything
./scripts/sync_web_catalog.py --skip-core  # refresh labs/catalog only
```
