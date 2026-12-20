#!/usr/bin/env python3
"""Export a static demo snapshot for the Vercel/no-backend UI preview.

Reads the shipped challenge and image manifests and writes
``frontend/demo-assets/demo-data.json`` with sanitized summary/detail data
(no flag hashes or validation secrets), a sample running session, and mock
platform state. Used only by the demo UI build (``npm run build:demo``).
"""
from __future__ import annotations

import json
import sys
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "backend"))

from app.schemas.manifest import ChallengeManifest, ImageManifest  # noqa: E402
from app.services.challenge_engine import (  # noqa: E402
    load_image_manifests,
    load_valid_challenge_manifests,
)

OUT = ROOT / "frontend" / "demo-assets" / "demo-data.json"

SERVICE_GROUPS: dict[str, tuple[str, str]] = {
    "ftp": ("ftp", "FTP"),
    "ssh": ("ssh", "SSH"),
    "telnet": ("telnet-clear-text-audit", "Telnet"),
    "smtp": ("smtp-service-audit", "SMTP"),
    "dns": ("dns-bind-service-audit", "DNS"),
    "web": ("web-service-audit", "HTTP"),
    "rpcbind": ("rpcbind-service-audit", "RPCbind"),
    "samba": ("samba-share-audit", "Samba"),
    "rexec": ("rexec-service-audit", "Rexec"),
    "rlogin": ("rlogin-service-audit", "Rlogin"),
    "rsh": ("rsh-service-audit", "Rsh"),
    "java": ("java-rmi-service-audit", "Java RMI"),
    "bindshell": ("bindshell-service-audit", "Bindshell"),
    "nfs": ("nfs-service-audit", "NFS"),
    "proftpd": ("proftpd-service-audit", "ProFTPD"),
    "mysql": ("mysql-service-audit", "MySQL"),
    "distcc": ("distcc-service-audit", "Distccd"),
    "postgresql": ("postgresql-service-audit", "PostgreSQL"),
    "vnc": ("vnc-service-audit", "VNC"),
    "x11": ("x11-service-audit", "X11"),
    "unrealircd": ("unrealircd-service-audit", "UnrealIRCd"),
    "ajp": ("ajp-connector-audit", "AJP"),
    "tomcat": ("tomcat-service-audit", "Tomcat"),
    "ruby": ("ruby-drb-service-audit", "Ruby DRb"),
}


def service_identity(challenge_id: str, name: str) -> tuple[str, str]:
    for prefix, identity in SERVICE_GROUPS.items():
        service_id, service_name = identity
        if challenge_id == service_id or challenge_id.startswith(f"{prefix}-"):
            return service_id, service_name
    return challenge_id, name


def objective_out(challenge_id: str, objective, order_index: int) -> dict:
    validation = objective.validation
    return {
        "id": f"{challenge_id}:{objective.id}",
        "key": objective.id,
        "title": objective.title,
        "description": objective.description,
        "order_index": order_index,
        "xp": objective.xp,
        "validation_type": validation.type,
        "internal": objective.internal,
    }


def service_ports(manifest: ChallengeManifest) -> list[int]:
    ports: set[int] = set()
    for objective in manifest.objectives:
        validation = objective.validation
        if validation.type in {"service_check", "service_fingerprint"} and isinstance(
            getattr(validation, "port", None), int
        ):
            ports.add(validation.port)
    return sorted(ports)


def build_challenge(manifest: ChallengeManifest) -> tuple[dict, dict]:
    service_id, service_name = service_identity(manifest.id, manifest.name)
    ports = service_ports(manifest)
    objectives = [
        objective_out(manifest.id, objective, index)
        for index, objective in enumerate(manifest.objectives)
    ]
    non_internal = [objective for objective in objectives if not objective["internal"]]
    summary = {
        "id": manifest.id,
        "name": manifest.name,
        "version": manifest.version,
        "category": manifest.category,
        "difficulty": manifest.difficulty,
        "estimated_minutes": manifest.estimated_minutes,
        "description": manifest.description,
        "provider": manifest.environment.provider,
        "target_image": manifest.environment.target_image,
        "environment_type": (
            "kvm-virtual-machine" if manifest.environment.provider == "libvirt" else "container"
        ),
        "learning_goals": list(manifest.learning_goals),
        "objective_count": len(non_internal),
        "xp": manifest.computed_xp,
        "required_image": manifest.environment.target_image,
        "image_ready": True,
        "availability": "available",
        "completion_status": "not_started",
        "objectives_completed": 0,
        "cleared": False,
        "service_id": service_id,
        "service_name": service_name,
        "service_ports": ports,
    }
    detail = {
        **summary,
        "suggested_commands": [command.model_dump() for command in manifest.suggested_commands],
        "objectives": objectives,
        "hints_count": len(manifest.hints),
        "reset_strategy": manifest.reset.strategy,
        "lessons": [section.model_dump() for section in manifest.lessons],
    }
    return summary, detail


def build_connection_instructions(manifest: ChallengeManifest, target_ip: str, host: str):
    ports = service_ports(manifest)
    mappings = {port: 22000 + index for index, port in enumerate(ports)}
    commands: list[dict[str, str]] = []
    for target_port, host_port in mappings.items():
        commands.append(
            {
                "label": f"Probe forwarded service port {target_port}",
                "command": f"nmap -sV -p {host_port} {host}",
                "description": f"Target TCP {target_port} is forwarded to {host}:{host_port}.",
            }
        )
        if target_port == 22:
            commands.append(
                {
                    "label": "SSH via forwarded port",
                    "command": f"ssh msfadmin@{host} -p {host_port}",
                    "description": "Agentless external SSH client instruction; run from your own machine.",
                }
            )
    notes = [
        "Static UI preview: start the installed local RedRabbit backend to run real target labs.",
        "Run all commands manually from your own external Kali/Linux machine. RedRabbit does not "
        "create or manage an attacker machine and never executes learner commands.",
        "The target subnet is isolated from the physical LAN and has no outbound internet forwarding.",
    ]
    return {
        "mode": "port_forward",
        "host": host,
        "target_ip": target_ip,
        "ports": {str(k): v for k, v in mappings.items()},
        "commands": commands,
        "notes": notes,
        "suggested_commands": [],
        "forwarded_ports": {str(k): v for k, v in mappings.items()},
    }


def main() -> None:
    manifests = load_valid_challenge_manifests()
    image_manifests = load_image_manifests()
    now = datetime.now(timezone.utc).replace(microsecond=0).isoformat()

    challenges: list[dict] = []
    details: dict[str, dict] = {}
    for challenge_id in sorted(manifests):
        manifest = manifests[challenge_id]
        summary, detail = build_challenge(manifest)
        challenges.append(summary)
        details[challenge_id] = detail

    # Sample progress: one fully cleared challenge and one partially completed challenge.
    sample_passed: dict[str, list[str]] = {}
    completed_challenge = "ftp-anonymous-audit" if "ftp-anonymous-audit" in details else None
    if completed_challenge:
        sample_passed[completed_challenge] = [
            objective["id"]
            for objective in details[completed_challenge]["objectives"]
            if not objective["internal"]
        ]
    partial_challenge = None
    for challenge in challenges:
        if challenge["id"] in {completed_challenge, "ssh-basic-audit"}:
            continue
        non_internal = [
            objective
            for objective in details[challenge["id"]]["objectives"]
            if not objective["internal"]
        ]
        if non_internal:
            partial_challenge = challenge["id"]
            sample_passed[partial_challenge] = [non_internal[0]["id"]]
            break

    for challenge in challenges:
        passed = set(sample_passed.get(challenge["id"], []))
        non_internal = [
            objective
            for objective in details[challenge["id"]]["objectives"]
            if not objective["internal"]
        ]
        total = len(non_internal)
        done = sum(1 for objective in non_internal if objective["id"] in passed)
        challenge["objectives_completed"] = done
        challenge["cleared"] = total > 0 and done == total
        challenge["completion_status"] = (
            "cleared" if challenge["cleared"] else ("in_progress" if done > 0 else "not_started")
        )
        details[challenge["id"]].update(
            {
                "objectives_completed": done,
                "cleared": challenge["cleared"],
                "completion_status": challenge["completion_status"],
            }
        )

    # Sample running session for the SSH challenge (no real VM).
    session_challenge_id = (
        "ssh-basic-audit" if "ssh-basic-audit" in manifests else challenges[0]["id"]
    )
    session_manifest = manifests[session_challenge_id]
    host_address = "192.168.1.100"
    target_ip = "192.168.170.20"
    instructions = build_connection_instructions(session_manifest, target_ip, host_address)
    forwarded_ports = instructions.pop("forwarded_ports")
    session_objectives = []
    for objective in details[session_challenge_id]["objectives"]:
        passed = objective["internal"] or objective["id"] in set(
            sample_passed.get(session_challenge_id, [])
        )
        session_objectives.append(
            {
                **objective,
                "status": "passed" if passed else "pending",
                "validation_method": "demo_sample" if passed else "",
                "explanation": (
                    "Sample progress in the static demo preview." if passed else ""
                ),
                "trusted_evidence": {},
                "updated_at": now if passed else None,
            }
        )
    demo_session = {
        "id": "demo-session-0001",
        "user_id": 1,
        "challenge_id": session_challenge_id,
        "challenge_name": session_manifest.name,
        "status": "running",
        "provider": session_manifest.environment.provider,
        "target_image": session_manifest.environment.target_image,
        "vm_name": "redrabbit-demo",
        "vm_id": "redrabbit-demo",
        "network_name": "redrabbit-net-demo",
        "target_ip": target_ip,
        "connection_mode": "port_forward",
        "host_address": host_address,
        "forwarded_ports": forwarded_ports,
        "connection_instructions": instructions,
        "error_message": None,
        "created_at": now,
        "started_at": now,
        "stopped_at": None,
        "updated_at": now,
        "objectives": session_objectives,
        "resources": [
            {
                "id": 1,
                "provider": session_manifest.environment.provider,
                "kind": "network",
                "external_id": "redrabbit-net-demo",
                "owned": True,
                "details": {"subnet": "192.168.170.0/24", "isolated": True},
                "created_at": now,
            },
            {
                "id": 2,
                "provider": session_manifest.environment.provider,
                "kind": "vm",
                "external_id": "redrabbit-demo",
                "owned": True,
                "details": {"memory_mb": 1536, "vcpus": 1, "snapshot": "clean"},
                "created_at": now,
            },
        ],
    }

    images = []
    for image_id, manifest in image_manifests.items():
        images.append(
            {
                "id": manifest.id,
                "name": manifest.name,
                "version": manifest.version,
                "architecture": manifest.architecture,
                "guest_os": manifest.guest_os,
                "format": "qcow2",
                "path": f"/data/images/{manifest.id}/{manifest.id}.qcow2",
                "source_name": manifest.source.name,
                "source_provider": manifest.source.provider,
                "size_bytes": 1288490188,
                "sha256": "",
                "hypervisors": list(manifest.hypervisors),
                "formats": list(manifest.formats),
                "resources": manifest.resources.model_dump(),
                "network_role": manifest.network.role,
                "reset_strategy": manifest.reset.strategy,
                "validation_status": "valid",
                "validation_message": (
                    "Demo preview — import the target image in the installed local app to create real labs."
                ),
                "updated_at": now,
            }
        )

    data = {
        "generatedAt": now,
        "user": {
            "id": 1,
            "username": "demo_operator",
            "display_name": "Demo Operator",
            "role": "admin",
            "created_at": now,
        },
        "challenges": challenges,
        "challengeDetails": details,
        "samplePassed": sample_passed,
        "sessions": [demo_session],
        "hypervisors": [
            {
                "id": "libvirt",
                "name": "KVM/QEMU (libvirt)",
                "available": True,
                "reason": "Demo data",
                "version": "10.0.0",
                "details": {"kvm": True, "storage_pool": "default"},
            },
            {
                "id": "docker",
                "name": "Docker",
                "available": False,
                "reason": "Demo preview — Docker provider is available in the installed local app",
                "version": None,
                "details": {},
            },
            {
                "id": "virtualbox",
                "name": "VirtualBox",
                "available": False,
                "reason": "Demo preview — not available",
                "version": None,
                "details": {},
            },
            {
                "id": "vmware",
                "name": "VMware",
                "available": False,
                "reason": "Demo preview — not available",
                "version": None,
                "details": {},
            },
        ],
        "vms": [
            {
                "id": "redrabbit-demo",
                "name": "redrabbit-demo",
                "provider": session_manifest.environment.provider,
                "state": "running",
                "memory_mb": 1536,
                "vcpus": 1,
                "disk_paths": ["/var/lib/libvirt/images/redrabbit-demo.qcow2"],
                "network": "redrabbit-net-demo",
                "ip_address": target_ip,
                "managed": True,
                "session_id": "demo-session-0001",
                "details": {"snapshot": "clean", "demo": True},
            }
        ],
        "images": images,
        "host": {
            "hostname": "redrabbit-demo",
            "platform": "Linux-6.1.0-x86_64",
            "os_name": "Debian GNU/Linux 12",
            "os_id": "debian",
            "os_version": "12",
            "kernel": "6.1.0",
            "architecture": "x86_64",
            "cpu_count": 8,
            "cpu_percent": 12.5,
            "memory_total_mb": 16384,
            "memory_used_mb": 4096,
            "memory_percent": 25.0,
            "disk_total_gb": 512.0,
            "disk_free_gb": 312.0,
            "disk_percent": 39.1,
            "kvm_device": True,
            "kvm_accessible": True,
            "host_ip": host_address,
            "supported_host_os": True,
            "host_os_recommendation": None,
            "uptime_seconds": 86400,
        },
        "networkStatus": {
            "managed_network": "redrabbit-lab",
            "isolated_network_present": True,
            "subnets": [
                {
                    "cidr": "192.168.170.0/24",
                    "source": "libvirt:redrabbit-net-demo",
                    "network_name": "redrabbit-net-demo",
                    "active": True,
                    "forward_mode": "isolated",
                }
            ],
            "conflicts": [],
            "connectivity_mode": "port_forward",
            "host_address": host_address,
            "firewall_enforced": False,
            "notes": [
                "Static UI preview using sample data.",
                "Target VM networks use libvirt isolated mode: no bridge to the physical LAN and no outbound internet forwarding.",
                "RedRabbit exposes only allowlisted target service ports through a host-side TCP forwarder.",
            ],
        },
        "networkConfiguration": {
            "mode": "port_forward",
            "host_address": host_address,
            "lab_network_name": "redrabbit-lab",
            "target_subnet": "192.168.170.0/24",
            "allowlisted_service_ports": [22],
            "port_forward_range": {"start": 22000, "end": 22999},
            "external_machine_requirements": [
                "A learner-owned Kali Linux or compatible Linux machine with standard security tools.",
                "Reachability to the RedRabbit host address on the forwarded port range.",
                "No attacker VM is created, launched, or managed by RedRabbit.",
            ],
        },
        "tutorSettings": {
            "provider": "",
            "model": "",
            "api_endpoint": "",
            "temperature": 0.2,
            "max_tokens": 800,
            "has_api_key": False,
        },
        "recentActivity": [
            {
                "type": "lab",
                "category": "Lab",
                "status": "started",
                "timestamp": now,
                "summary": f"Lab started: {session_manifest.name}",
                "session_id": "demo-session-0001",
            },
            {
                "type": "challenge",
                "category": "Challenge",
                "status": "completed",
                "timestamp": now,
                "summary": "Challenge cleared: FTP Anonymous Access",
                "session_id": None,
            },
        ],
        "samplePassedChallenges": {
            "completed": completed_challenge,
            "partial": partial_challenge,
        },
    }

    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(data, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print(
        f"Wrote demo snapshot: {len(challenges)} challenges, "
        f"{len(details)} details -> {OUT} ({OUT.stat().st_size // 1024} KiB)"
    )


if __name__ == "__main__":
    main()
