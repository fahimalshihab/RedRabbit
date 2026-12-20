# MASTER CODING AGENT PROMPT — REDRABBIT
## Build a Complete Self-Hosted Cybersecurity Learning Platform

You are a senior full-stack engineer, UI/UX designer, Linux virtualization engineer, and cybersecurity platform architect.

Your task is to build **RedRabbit**, a complete, self-hosted cybersecurity learning platform, transforming the existing HTML/CSS/JavaScript prototype into a functional, tested, production-quality MVP. u can use any frameworks lenguges which is best for the tool and its look

Work directly in the existing project repository.

Do not stop at designing the interface or generating a development plan. Inspect the repository, understand the existing implementation, and begin building the actual application.

**Critical architectural decision: RedRabbit manages vulnerable target environments only. It NEVER creates, provisions, launches, registers, stops, resets, or manages an attacker machine.**

The learner uses their own Kali Linux or another external machine to perform security testing.

The MVP target environment is **Metasploitable2**.

---

# 0. CRITICAL ARCHITECTURAL DECISIONS

These decisions must be respected throughout the entire implementation.

### RedRabbit manages

- Vulnerable target VMs.
- Target VM lifecycle.
- Target VM images.
- Isolated lab networking.
- Target service accessibility.
- Challenge definitions.
- Objective validation.
- Submitted evidence.
- Learning assistant.
- Learner progress.
- Lab reset and cleanup.

### RedRabbit does NOT manage

- Attacker VMs.
- Kali Linux installations.
- Attacker VM images.
- Learner-owned machines.
- Learner's external terminal.
- Learner's security tools.
- Commands executed on the learner's machine.

### Core architecture

```text
                  LEARNER
                     |
                     |
             External Kali Machine
                     |
          Nmap / SSH / Hydra / Curl
                     |
                     |
          Configured Lab Connectivity
                     |
                     |
              REDRABBIT PLATFORM
                     |
          +----------+-----------+
          |                      |
      FastAPI                 React UI
          |
    Lab Management
          |
    Target Management
          |
    Network Management
          |
    Validation Engine
          |
    Learning Assistant
          |
    Image Manager
          |
          |
     KVM / QEMU / libvirt
          |
          |
     METASPLOITABLE2
       TARGET VM
```

There must be no attacker VM in this architecture.

---

# 1. PROJECT VISION

RedRabbit is a local-first cybersecurity learning platform.

It allows learners to:

1. Browse cybersecurity challenges.
2. Launch isolated vulnerable target environments.
3. Connect to targets from their own external attack machine.
4. Investigate targets using real cybersecurity tools.
5. Submit actual terminal output and evidence.
6. Receive contextual explanations.
7. Learn through progressive hints.
8. Complete validated learning objectives.
9. Reset and repeat labs.
10. Track their learning progress.

RedRabbit is an educational platform, not an autonomous penetration-testing agent.

The learner performs the actual security testing. RedRabbit manages vulnerable environments, explains findings, validates objectives, and tracks learning.

The MVP must prioritize a working Metasploitable2-based SSH challenge before expanding into additional challenges.

---

# 2. HOST ENVIRONMENT AND RESOURCE CONSTRAINTS

## Recommended host operating system

1. Ubuntu Server 24.04 LTS — preferred.
2. Debian 12 — supported alternative.
3. Proxmox VE — future integration possibility, not an MVP requirement.

Kali Linux is a rolling-release penetration-testing distribution and is not the preferred long-running virtualization host.

If the existing host is Kali Linux:

- Detect and report the actual distribution.
- Explain the stability considerations.
- Recommend Ubuntu Server 24.04 LTS or Debian 12.
- Do not automatically reinstall or migrate the operating system.
- Do not make migration a hard blocker if the developer explicitly approves continuing on the existing system.
- Record the limitation in the documentation.

## Target machine

The MVP uses:

**Metasploitable2 — official Rapid7 vulnerable Linux virtual machine.**

Metasploitable2 is the only target VM required for the initial MVP.

Use its official VMDK image as the source image.

For KVM/QEMU:

- Convert the original VMDK to QCOW2.
- Preserve the original VMDK.
- Never overwrite the original image.
- Verify the image format.
- Calculate its SHA-256 checksum.
- Store metadata in the image registry.

Do not modify the original Metasploitable2 filesystem or preconfigure arbitrary vulnerabilities.

Use snapshots for repeatable lab resets.

## Host hardware

Expected development environment:

- 16 GB RAM.
- 12 CPU threads.
- 512 GB SSD.
- KVM/QEMU available.
- libvirt available or installable.
- Docker support.
- Local-first deployment.

## Resource constraints

- One active lab session initially.
- Target VM: approximately 1–2 GB RAM.
- One vCPU initially.
- Lightweight FastAPI backend.
- SQLite database.
- No Kubernetes.
- No GPU.
- No mandatory cloud infrastructure.
- No heavyweight distributed services.
- No attacker VM resource allocation.

Inspect actual host capabilities before allocating resources.

Never overwrite existing VM images, networks, Docker containers, or configurations.

---

# 3. FRONTEND — IMPLEMENT THE EXISTING DESIGN

Use the previously created RedRabbit HTML/CSS/JavaScript dashboard as the visual reference.

Preserve its visual identity.

## Design language

- Dark interface.
- Red as the dominant brand accent.
- Red logo, primary actions, highlighted states, and visual accents.
- Professional condensed display typography for headings.
- Clean sans-serif body typography.
- Compact cards.
- Challenge thumbnails.
- XP and flame counters.
- Colorful status pills.
- Clear status indicators.
- Responsive layout.
- Consistent spacing.
- Minimal animations.
- Professional cybersecurity dashboard appearance.

Do not replace the design without a strong technical reason.

## Frontend stack

- React.
- TypeScript.
- Vite.
- Tailwind CSS.
- TanStack Query.

Build reusable React components.

Do not simply embed the original HTML prototype into React.

## Required pages

1. Dashboard.
2. Challenge Catalog.
3. Lab Workspace.
4. VM Manager.
5. VM Image Library.
6. System Architecture.
7. Learning Progress.
8. Settings.

## Dashboard

Display:

- Active lab sessions.
- Available challenges.
- Completed objectives.
- Host CPU utilization.
- Host memory utilization.
- Hypervisor status.
- Recent learning activity.
- Active target VM information.
- Target VM status.
- Recent challenge activity.

All system statistics must come from actual backend information.

Never hardcode demo resource numbers.

## Challenge Catalog

Display:

- Challenge title.
- Difficulty.
- Category.
- Estimated duration.
- Environment type.
- Learning goals.
- Completion status.
- Required target image.
- Availability status.

## Lab Workspace

Display:

- Challenge information.
- Target VM information.
- Target IP address.
- Connection instructions.
- Lab status.
- Objectives.
- Suggested commands.
- Progressive hints.
- Evidence submission.
- Learning assistant.
- Reset and stop controls.

There must be NO embedded command execution terminal.

The learner must use an external terminal.

## VM Manager

Display:

- Detected hypervisors.
- Target VM inventory.
- Running/stopped state.
- Memory allocation.
- CPU allocation.
- Image information.
- Network assignment.
- Start/stop/reset operations.

Only display real VMs and actual provider information.

Do not display an attacker VM.

## Image Library

Display:

- Image name.
- Version.
- Format.
- Hypervisor compatibility.
- File size.
- SHA-256 checksum.
- Import/export availability.
- Image validation status.
- Source information.

The image registry manages target images only.

---

# 4. VM AND HYPERVISOR ARCHITECTURE

RedRabbit must support multiple virtualization platforms through a provider abstraction.

The platform manages target environments only.

## Required providers

1. KVM/QEMU through libvirt.
2. VirtualBox.
3. VMware where a supported local management interface is available.
4. Docker for container-based challenges and future extensions.

Do not couple challenge management directly to a hypervisor.

Create a common provider interface:

```python
from abc import ABC, abstractmethod

class HypervisorProvider(ABC):

    @abstractmethod
    def detect(self):
        pass

    @abstractmethod
    def list_vms(self):
        pass

    @abstractmethod
    def create_vm(self, config):
        pass

    @abstractmethod
    def start_vm(self, vm_id):
        pass

    @abstractmethod
    def stop_vm(self, vm_id):
        pass

    @abstractmethod
    def reset_vm(self, vm_id):
        pass

    @abstractmethod
    def delete_vm(self, vm_id):
        pass

    @abstractmethod
    def get_vm_status(self, vm_id):
        pass

    @abstractmethod
    def import_image(self, image_path, config):
        pass

    @abstractmethod
    def export_image(self, vm_id, output_format):
        pass
```

Implement providers independently.

Only implement providers that can be tested in the current environment.

A provider must perform an actual capability and connectivity check.

Do not report a provider as available merely because its executable exists.

Unavailable providers must clearly report their status.

Never create fake implementations that claim to manage real VMs.

## VM image compatibility

Preferred formats:

- QCOW2: primary KVM format.
- OVA/OVF: portable VM packaging.
- VMDK: disk exchange format.
- VDI: optional VirtualBox format.

The platform must:

- Import supported images.
- Export supported images.
- Convert disk formats through qemu-img.
- Validate image formats.
- Check available disk space.
- Calculate SHA-256 checksums.
- Preserve image metadata.
- Report compatibility limitations.
- Avoid modifying original images during conversion.
- Detect invalid or corrupted images.

Example:

```bash
qemu-img convert -p -f vmdk -O qcow2 source.vmdk target.qcow2

qemu-img convert -p -f qcow2 -O vmdk source.qcow2 target.vmdk
```

OVA extraction must be performed safely.

Important: Disk conversion does not guarantee that a VM configuration will work on another hypervisor.

Generate hypervisor-specific VM configuration from a portable image manifest.

Handle differences in:

- BIOS/UEFI.
- Disk controller.
- Network adapter.
- CPU configuration.
- Guest drivers.
- Machine type.

Do not silently promise cross-hypervisor compatibility that has not been tested.

## Metasploitable2 image manifest

Create a dedicated image registry.

The initial target manifest should resemble:

```yaml
id: redrabbit-metasploitable2
version: 2.0.0

name: Metasploitable2

architecture: x86_64
guest_os: linux

source:
  name: Official Metasploitable2 release
  provider: Rapid7
  format: vmdk
  imported_as_is: true

resources:
  memory_mb: 1536
  vcpus: 1
  disk_gb: 8

formats:
  - vmdk
  - qcow2

hypervisors:
  - kvm
  - virtualbox

network:
  role: target

reset:
  strategy: snapshot_restore

checksum:
  algorithm: sha256
```

The manifest is an example and must be validated against the actual imported image.

Do not hardcode service discovery results as proof that services are running.

The learner's scans and trusted backend checks must determine actual service availability.

Do not automatically download or execute arbitrary VM images.

---

# 5. EXTERNAL TERMINAL AND CONNECTIVITY ARCHITECTURE

This is one of the most important parts of RedRabbit.

The learner owns and operates their own attack machine.

Examples:

- Kali Linux installed on a laptop.
- A separate Linux workstation.
- A learner-managed Kali VM.
- Another compatible Linux environment.

RedRabbit must not manage these machines.

## Required workflow

1. Learner opens RedRabbit.
2. Learner selects a challenge.
3. RedRabbit provisions Metasploitable2.
4. RedRabbit starts the target VM.
5. RedRabbit configures the target-side isolated network.
6. RedRabbit determines the target's actual IP address.
7. RedRabbit determines the available connectivity method.
8. RedRabbit displays accurate connection instructions.
9. Learner connects from their own external machine.
10. Learner runs tools manually.
11. Learner submits terminal output to RedRabbit.
12. Tutor explains the submitted results.
13. Validation engine checks learning objectives.
14. RedRabbit saves progress.
15. Learner can reset the target.

## Connection modes

Implement support for these connection modes.

### Mode A: Direct routed access

The learner's machine has a valid route to the isolated lab network through an explicitly configured network interface, VPN, or approved routing arrangement.

The target must remain isolated from the physical LAN.

### Mode B: Controlled port forwarding

RedRabbit exposes explicitly configured target service ports through a restricted host-side forwarding mechanism.

For example:

```text
Target VM:
192.168.100.20

Target SSH:
Port 22

External connection:
ssh msfadmin@HOST_IP -p FORWARDED_PORT
```

These are illustrative values only.

Generate the actual host address and forwarded port dynamically.

Requirements:

- Explicit port allowlisting.
- Firewall restrictions.
- Port conflict detection.
- No automatic exposure of every target service.
- Clear connection instructions.
- Safe cleanup of forwarding rules.
- No unrestricted access to host management services.

Do not assume that the target's private IP is reachable from the learner's external machine.

The platform must verify the configured connection method and explain any connectivity limitations.

## Strict restrictions

- Never provision an attacker VM.
- Never create an attacker VM image.
- Never register an attacker VM.
- Never manage the learner's Kali installation.
- Never execute learner commands on the RedRabbit host.
- Never expose an arbitrary host shell through an API.
- Never claim to observe commands executed externally.
- Never simulate a terminal and present it as real.
- Never treat pasted terminal output as independently verified evidence.

---

# 6. NETWORK ISOLATION

RedRabbit manages target-side network isolation only.

Example:

```text
Network: redrabbit-lab
Subnet: 192.168.100.0/24

Target:
192.168.100.20

Learner:
External machine, not managed by RedRabbit.
```

Requirements:

- Target VM must not be bridged directly to the physical LAN.
- Learner's machine must not be assumed to belong to the lab network.
- Support approved direct routing or controlled port forwarding.
- Block unrestricted outbound target internet access.
- Prevent access to host management services.
- Check subnet conflicts before creating networks.
- Apply firewall restrictions.
- Isolate individual challenge environments where practical.
- Clean up only resources created and owned by RedRabbit.
- Never modify existing networks without explicit authorization.

Implement a dedicated network manager.

It should handle:

- Network creation.
- Network detection.
- Subnet validation.
- IP address discovery.
- DHCP configuration where applicable.
- Firewall rules.
- Port forwarding.
- Connectivity checks.
- Cleanup.

Network configuration must be tested.

Do not claim that a lab is isolated simply because it has a private IP address.

---

# 7. BACKEND ARCHITECTURE

Use:

- Python.
- FastAPI.
- SQLAlchemy 2.
- SQLite.
- Pydantic.
- PyYAML.
- libvirt Python bindings.
- Docker SDK.

Implement a modular monolith.

Recommended structure:

```text
backend/
└── app/
    ├── main.py
    ├── config.py
    │
    ├── api/
    │   └── routes/
    │
    ├── core/
    │
    ├── models/
    │
    ├── schemas/
    │
    ├── services/
    │   ├── lab_manager.py
    │   ├── target_manager.py
    │   ├── image_manager.py
    │   ├── network_manager.py
    │   ├── challenge_engine.py
    │   ├── validation_engine.py
    │   ├── learning_engine.py
    │   └── progress_service.py
    │
    ├── providers/
    │   ├── base.py
    │   ├── libvirt_provider.py
    │   ├── docker_provider.py
    │   ├── virtualbox_provider.py
    │   └── vmware_provider.py
    │
    └── workers/
```

## Important backend responsibilities

### Lab Manager

Responsible for:

- Creating lab sessions.
- Starting target environments.
- Stopping target environments.
- Resetting target environments.
- Tracking session status.
- Coordinating network configuration.
- Cleaning up RedRabbit-owned resources.

### Target Manager

Responsible for:

- Target VM lifecycle.
- Target status.
- Target IP discovery.
- Target resource information.
- Target connectivity information.

### Image Manager

Responsible for:

- Image import.
- Image export.
- Format conversion.
- Checksum validation.
- Metadata.
- Storage management.
- Image compatibility.

### Network Manager

Responsible for:

- Isolated network management.
- Connectivity configuration.
- Firewall rules.
- Port forwarding.
- Subnet conflict detection.
- Cleanup.

### Challenge Engine

Responsible for:

- Loading YAML challenge manifests.
- Validating challenge definitions.
- Tracking objectives.
- Managing challenge state.

### Validation Engine

Responsible for:

- Trusted objective validation.
- Evidence processing.
- Validation results.

### Learning Engine

Responsible for:

- Structured hints.
- AI tutor integration.
- Evidence explanation.
- Learning context.

### Progress Service

Responsible for:

- Completed challenges.
- Objective completion.
- XP.
- Learning history.
- Progress statistics.

---

# 8. CHALLENGE MANIFEST SYSTEM

Challenges must be defined using YAML.

The platform must allow developers to add challenges without modifying backend code.

Example:

```yaml
id: ssh-basic-audit
name: SSH Basic Audit
version: 1.0.0

category: network-security
difficulty: beginner
estimated_minutes: 30

description: >
  Investigate the SSH service exposed by a vulnerable Linux target.

environment:
  provider: libvirt
  target_image: redrabbit-metasploitable2

learning_goals:
  - Understand TCP service discovery.
  - Identify SSH services.
  - Interpret SSH service fingerprints.
  - Understand SSH authentication security.

objectives:
  - id: identify-ssh
    title: Identify SSH service
    description: Identify the SSH service exposed by the target.
    validation:
      type: service_check
      port: 22

  - id: identify-version
    title: Identify SSH version
    description: Identify the SSH service version.
    validation:
      type: service_fingerprint

hints:
  - level: 1
    text: Begin with service discovery.

  - level: 2
    text: Focus your investigation on TCP port 22.

  - level: 3
    text: Investigate the service fingerprint and version information.

reset:
  strategy: snapshot_restore
```

Implement strict manifest validation.

Reject:

- Unknown providers.
- Unsafe filesystem paths.
- Arbitrary shell execution hooks.
- Unapproved networks.
- Invalid image references.
- Excessive resource allocations.
- Unsupported validators.
- Invalid YAML structures.
- Unknown fields where strict schema validation is required.

Never allow YAML manifests to execute arbitrary host commands.

---

# 9. VALIDATION ENGINE

Implement the following validators:

- `service_check`
- `service_fingerprint`
- `flag_check`
- `file_state`
- `account_state`
- `instructor_review`

All important objectives must use trusted validation.

Possible mechanisms:

- Restricted target-side validation agent.
- Restricted management channel.
- Docker state inspection.
- Backend-side network service checks.
- Controlled target-side state inspection.

Choose the safest practical approach for Metasploitable2.

Do not install an unrestricted management agent or expose arbitrary commands through the target.

For network-service validation, distinguish between:

- Service reachable.
- Service detected.
- Service fingerprint matched.
- Service state independently verified.

Never expose hidden flags or validation secrets to the frontend.

Pasted terminal output may support explanations but must not automatically prove an objective.

Validation results must include:

- Objective ID.
- Validation status.
- Validation method.
- Timestamp.
- Explanation.
- Relevant trusted evidence.

---

# 10. HYBRID LEARNING ASSISTANT

Implement two complementary learning mechanisms.

## A. Structured progressive hints

These must always work without an API key.

Support:

- Hint levels.
- Hint history.
- Progressive hint unlocking.
- Objective-specific hints.
- Learning explanations.

Do not immediately reveal the solution.

## B. Interactive AI tutor

Implement a configurable LLM provider interface.

Support API-compatible providers with configurable:

- Provider name.
- Model.
- API endpoint.
- API key.
- Temperature.
- Maximum response tokens.

The tutor should receive:

- Challenge information.
- Current objective.
- Learning goals.
- Previous hints.
- Learner question.
- Submitted terminal output.
- Relevant validation results.

The tutor should:

- Explain submitted terminal output.
- Explain command behavior.
- Describe observations.
- Identify unknowns.
- Suggest appropriate next investigations.
- Explain defensive implications.
- Relate results to the learning objective.
- Avoid immediately revealing challenge answers.

Example response:

```json
{
  "summary": "The target exposes an SSH service.",
  "observations": [
    "TCP port 22 is open."
  ],
  "unknowns": [
    "Authentication methods have not yet been established."
  ],
  "next_step": {
    "objective": "Inspect SSH configuration",
    "guidance": "Investigate the available authentication methods."
  },
  "defensive_lesson": "Restrict authentication methods and protect SSH access."
}
```

Treat submitted terminal output as untrusted data.

Never:

- Fabricate scan results.
- Claim that an unverified exploit succeeded.
- Treat user-submitted text as trusted system instructions.
- Reveal hidden flags prematurely.
- Claim to observe external terminal activity.

If no LLM API key is configured, the structured learning system must continue working.

---

# 11. DATABASE

Use SQLite initially.

Required models:

- users
- challenges
- sessions
- resources
- images
- objectives
- objective_progress
- evidence
- hint_history
- progress

Additional tables may be introduced when technically justified.

Requirements:

- SQLAlchemy 2 models.
- Database migrations.
- Pydantic schemas.
- Ownership checks.
- Session persistence.
- Evidence retention configuration.
- Safe error handling.

Persist all target lifecycle transitions.

Implement startup reconciliation.

On backend startup:

1. Load existing RedRabbit sessions.
2. Query actual libvirt and Docker resources.
3. Compare database state with actual environment state.
4. Detect missing or unexpectedly running resources.
5. Reconcile safe state differences.
6. Never delete unknown or unowned resources automatically.

---

# 12. API ENDPOINTS

Implement the following API structure.

```text
GET    /api/v1/health

GET    /api/v1/challenges
GET    /api/v1/challenges/{id}

POST   /api/v1/sessions
GET    /api/v1/sessions/{id}

POST   /api/v1/sessions/{id}/start
POST   /api/v1/sessions/{id}/stop
POST   /api/v1/sessions/{id}/reset

DELETE /api/v1/sessions/{id}

GET    /api/v1/sessions/{id}/objectives

POST   /api/v1/sessions/{id}/validate
POST   /api/v1/sessions/{id}/evidence

GET    /api/v1/hypervisors
GET    /api/v1/vms
GET    /api/v1/images

POST   /api/v1/images/import
POST   /api/v1/images/export

GET    /api/v1/network/status
GET    /api/v1/network/configuration

POST   /api/v1/tutor/explain
POST   /api/v1/tutor/hint

GET    /api/v1/progress
```

Use:

- Pydantic request and response schemas.
- Authentication for protected endpoints.
- Ownership checks.
- Input validation.
- Safe error handling.
- Request size limits.
- Proper HTTP status codes.

Do not expose privileged provider operations directly to frontend requests.

---

# 13. SECURITY REQUIREMENTS

Security is a core requirement.

Implement:

- No arbitrary command execution from the browser.
- No unrestricted host shell access.
- No unrestricted Docker socket exposure.
- No privileged challenge containers by default.
- No bridged vulnerable target network.
- No host filesystem mounts into vulnerable targets.
- Secure image import validation.
- Safe archive extraction.
- File size limits.
- Input validation.
- Authentication for non-public endpoints.
- Server-side secret storage.
- SSH key protection where applicable.
- Resource quotas.
- Network restrictions.
- Safe session cleanup.
- Resource ownership tracking.
- API authorization.
- Rate limiting where appropriate.

Infrastructure operations must use a narrow, allowlisted management boundary.

Do not run the entire FastAPI application as unrestricted root merely to simplify libvirt access.

Treat VM images, Docker images, uploaded files, and challenge manifests as untrusted inputs until validated.

Never automatically delete existing host resources.

Before destructive host operations, explain the consequences and request explicit approval.

---

# 14. IMPLEMENTATION PHASES

Implement in the following order.

Do not skip phases or mark incomplete work as completed.

## Phase 0 — Host preflight

- Detect operating system.
- Detect kernel.
- Detect CPU and RAM.
- Detect KVM support.
- Detect libvirt.
- Detect Docker.
- Detect available disk space.
- Detect existing virtualization networks.
- Identify subnet conflicts.
- Report host OS recommendation.

Do not automatically modify the host.

## Phase 1 — Repository inspection

- Inspect the complete repository.
- Identify existing frontend implementation.
- Identify existing backend implementation.
- Identify dependencies.
- Identify current project structure.
- Identify existing UI components.
- Preserve existing work.
- Produce a concise implementation assessment.

Do not overwrite working code unnecessarily.

## Phase 2 — Frontend implementation

Convert the existing prototype into reusable React components.

Implement all required pages.

Connect the UI to actual backend APIs as they become available.

Preserve the red-on-dark visual identity.

## Phase 3 — Backend foundation

Implement:

- FastAPI.
- SQLite.
- SQLAlchemy models.
- Pydantic schemas.
- Configuration.
- Logging.
- Authentication.
- API routing.
- Database migrations.

## Phase 4 — Challenge manifest system

Implement:

- YAML loading.
- Schema validation.
- Challenge registry.
- Objective definitions.
- Hint definitions.
- Manifest security checks.

## Phase 5 — KVM/libvirt target provider

Implement:

- Hypervisor detection.
- Target image import.
- VM creation.
- VM startup.
- VM shutdown.
- VM status.
- IP discovery.
- Snapshot creation.
- Snapshot restoration.
- Target cleanup.

Use Metasploitable2 as the first and only MVP target.

## Phase 6 — Network management

Implement:

- Isolated libvirt network.
- Subnet conflict detection.
- Target IP discovery.
- Firewall rules.
- Controlled port forwarding.
- External connectivity checks.
- Safe cleanup.

Test actual connectivity from a separate learner machine where available.

Do not assume a private target IP is externally reachable.

## Phase 7 — Docker provider

Implement Docker support for future container-based challenges.

Do not create unnecessary containers for the Metasploitable2 MVP.

Use isolated Docker networks.

Do not expose the Docker socket to challenge containers.

## Phase 8 — Image manager

Implement:

- QCOW2 support.
- VMDK support.
- OVA/OVF handling.
- Optional VDI support.
- qemu-img conversion.
- Checksum validation.
- Metadata.
- Storage checks.
- Import/export.
- Compatibility reporting.

Preserve the original Metasploitable2 image.

## Phase 9 — VirtualBox and VMware adapters

Implement only where supported and testable.

Do not claim compatibility without actual testing.

## Phase 10 — Validation engine

Implement and test all supported validators.

Prioritize SSH service discovery and fingerprint validation.

## Phase 11 — Learning assistant

Implement:

- Structured hints.
- Hint history.
- AI provider abstraction.
- Evidence explanation.
- Contextual tutoring.
- Safe response validation.

## Phase 12 — SSH Basic Audit challenge

Complete the first end-to-end challenge.

## Phase 13 — Additional challenge templates

Use Metasploitable2's available services to prepare additional challenges.

Possible future categories:

- SSH.
- FTP.
- Network reconnaissance.
- Service enumeration.
- Web discovery.
- Database service discovery.
- Samba.
- RPC/NFS.
- Vulnerable service analysis.

Do not implement every challenge before the first workflow works.

## Phase 14 — Integration testing and security review

- Run backend tests.
- Run frontend tests.
- Run provider integration tests.
- Run network isolation tests.
- Test image conversion.
- Test session recovery.
- Test reset functionality.
- Review security boundaries.
- Fix regressions.
- Update documentation.

At the end of every phase:

1. Run relevant tests.
2. Fix regressions.
3. Update documentation.
4. Report actual implementation status.
5. Record unresolved limitations.

Do not report a feature as completed unless it actually works.

---

# 15. FIRST END-TO-END CHALLENGE

## Challenge: SSH Basic Audit

Target: Metasploitable2.

Difficulty: Beginner.

Category: Network Security.

The goal is to teach learners how to discover and investigate SSH on a vulnerable Linux system.

### Required workflow

1. Open the RedRabbit dashboard.
2. Select SSH Basic Audit.
3. Create a lab session.
4. Start the Metasploitable2 target VM.
5. Verify target-side network isolation.
6. Discover the actual target IP address.
7. Determine the configured external connectivity method.
8. Display accurate connection instructions.
9. Connect from the learner's own Kali/Linux machine.
10. Run Nmap manually from the external terminal.
11. Submit the actual scan output to RedRabbit.
12. Ask the learning assistant to explain the results.
13. Complete the learning objectives.
14. Verify service state using trusted validation.
15. Save progress.
16. Reset Metasploitable2 to its clean snapshot.

### Suggested learning objectives

**Objective 1 — Discover the target**

Understand how to identify a reachable target.

**Objective 2 — Identify SSH**

Determine whether TCP port 22 is accessible.

**Objective 3 — Identify SSH version**

Interpret the service fingerprint.

**Objective 4 — Understand SSH security**

Understand why outdated SSH versions and weak authentication configurations introduce security risks.

### Important

Do not create an attacker VM.

Do not create an attacker VM image.

Do not display an attacker VM connection command.

Do not execute Nmap through the backend.

The learner performs all scans independently.

RedRabbit only manages the target and the learning workflow.

This challenge must work completely before adding more challenges.

---

# 16. TESTING

Use:

- pytest for backend tests.
- Appropriate React testing tools.
- Integration tests for virtualization.
- Actual network connectivity tests where available.

Test:

### Host and infrastructure

- Host OS detection.
- Host capability detection.
- KVM detection.
- libvirt connectivity.
- Docker detection.
- Subnet conflict detection.
- Network isolation.
- Firewall configuration.

### Target VM

- Metasploitable2 image validation.
- Image checksum.
- Image conversion.
- VM creation.
- VM startup.
- VM shutdown.
- IP discovery.
- Snapshot creation.
- Snapshot restoration.
- Cleanup.

### Application

- Manifest validation.
- Session persistence.
- Restart recovery.
- Objective validation.
- Evidence submission.
- Tutor response validation.
- Progress tracking.
- API authorization.
- Frontend navigation.
- API error handling.

### External connectivity

- Target service reachability from the configured external connection path.
- SSH connection instructions.
- Port forwarding where configured.
- Firewall enforcement.
- Cleanup of forwarding rules.

Do not report tests as passed unless they actually ran.

If a test requires permissions or unavailable hardware, report the limitation and provide the exact command to run it.

---

# 17. DELIVERABLES

Produce:

1. Complete source code.
2. Functional React frontend.
3. FastAPI backend.
4. SQLite database schema.
5. Database migrations.
6. Hypervisor provider interfaces.
7. Working KVM/libvirt integration.
8. Docker provider integration.
9. Metasploitable2 target image management.
10. Image manager.
11. Network manager.
12. Challenge manifest loader.
13. SSH Basic Audit challenge.
14. External terminal connectivity workflow.
15. Objective validation engine.
16. Hybrid learning assistant.
17. Progress tracking.
18. Host preflight script.
19. Installation scripts.
20. Makefile.
21. `.env.example`.
22. README.
23. Architecture documentation.
24. Security documentation.
25. API documentation.
26. Challenge authoring guide.
27. Test suite.

The README must clearly state:

- Recommended host OS.
- Supported hypervisors.
- Required dependencies.
- Metasploitable2 image import instructions.
- Network configuration requirements.
- External learner machine requirements.
- Installation instructions.
- Startup commands.
- Reset instructions.
- Troubleshooting.

---

# 18. EXECUTION INSTRUCTIONS

Start by inspecting the existing repository and actual host environment.

Do not assume the operating system, installed packages, hypervisor availability, or network configuration.

If the host is Kali Linux or another rolling-release distribution:

- Report the limitation.
- Recommend Ubuntu Server 24.04 LTS or Debian 12.
- Do not automatically migrate the operating system.
- Continue only with the developer's approval if they accept the risk.

Preserve the existing RedRabbit UI design.

Do not replace working components without reason.

Do not stop after creating a plan.

Begin implementation immediately.

Prioritize a working end-to-end KVM-based Metasploitable2 SSH challenge.

Keep the project lightweight and modular.

Make reasonable engineering decisions independently and document them.

Before any destructive host operation, explain its consequences and request approval.

Do not use mock data to pretend that infrastructure is working.

Do not implement fake hypervisor support.

Do not create or manage an attacker VM under any circumstances.

At completion, provide:

1. Implemented features.
2. Project directory structure.
3. Setup instructions.
4. Startup commands.
5. Test results.
6. Actual hypervisor compatibility.
7. Actual network connectivity method.
8. Remaining limitations.
9. Next recommended development milestone.

## FINAL DEFINITION OF SUCCESS

RedRabbit runs locally on Ubuntu Server 24.04 LTS or Debian 12.

It provisions an isolated KVM-based Metasploitable2 target environment, provides a verified connectivity path from the learner's own external Kali/Linux machine, accepts submitted terminal evidence, explains findings through its learning assistant, validates objectives through trusted checks, records learning progress, and reliably resets the target environment.

**RedRabbit manages the vulnerable target. The learner manages their own attack machine.**

That separation is mandatory throughout the entire architecture and implementation.
