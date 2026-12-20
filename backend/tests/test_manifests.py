from __future__ import annotations

from pathlib import Path

import pytest
import yaml
from pydantic import ValidationError

from app.schemas.manifest import ChallengeManifest, ImageManifest
from app.services.challenge_engine import load_challenge_manifests, load_valid_challenge_manifests
from app.services.challenge_engine import validate_manifest_file

ROOT = Path(__file__).resolve().parents[2]


def test_repository_challenge_manifest_is_valid():
    manifests = load_valid_challenge_manifests(ROOT / "challenges")
    expected = {
        "ftp-anonymous-audit",
        "ftp-02-anonymous-access",
        "ftp-03-default-credentials",
        "ftp-04-enumeration",
        "ftp-05-credential-attacks",
        "ftp-06-cleartext-capture",
        "ftp-07-data-channel",
        "ftp-08-upload-bounce",
        "ftp-09-vsftpd-backdoor",
        "ssh-basic-audit",
        "ssh-02-host-keys",
        "ssh-03-auth-methods",
        "ssh-04-default-credentials",
        "ssh-05-credential-attacks",
        "ssh-06-authenticated-enumeration",
        "ssh-07-config-audit",
        "ssh-08-port-forwarding",
        "ssh-09-sudo-privilege-escalation",
        "telnet-clear-text-audit",
        "telnet-02-default-credentials",
        "telnet-03-command-execution",
        "telnet-04-protocol-security",
        "telnet-05-hardening",
        "smtp-service-audit",
        "smtp-02-vrfy-enumeration",
        "smtp-03-open-relay",
        "smtp-04-protocol-security",
        "smtp-05-hardening",
        "dns-bind-service-audit",
        "dns-02-zone-transfer",
        "dns-03-protocol-security",
        "dns-04-hardening",
        "web-service-audit",
        "web-02-app-fingerprinting",
        "web-03-hidden-path-discovery",
        "web-04-protocol-security",
        "web-05-hardening",
        "rpcbind-service-audit",
        "rpcbind-02-protocol-security",
        "rpcbind-03-hardening",
        "samba-share-audit",
        "samba-02-share-enumeration",
        "samba-03-anonymous-share-access",
        "samba-04-protocol-security",
        "samba-05-hardening",
        "rexec-service-audit",
        "rexec-02-protocol-security",
        "rexec-03-hardening",
        "rlogin-service-audit",
        "rlogin-02-protocol-security",
        "rlogin-03-hardening",
        "rsh-service-audit",
        "rsh-02-protocol-security",
        "rsh-03-hardening",
        "java-rmi-service-audit",
        "java-02-protocol-security",
        "java-03-hardening",
        "bindshell-service-audit",
        "bindshell-02-root-shell-proof",
        "bindshell-03-protocol-security",
        "bindshell-04-hardening",
        "nfs-service-audit",
        "nfs-02-protocol-security",
        "nfs-03-hardening",
        "proftpd-service-audit",
        "proftpd-02-default-credentials",
        "proftpd-03-directory-listing",
        "proftpd-04-protocol-security",
        "proftpd-05-hardening",
        "mysql-service-audit",
        "mysql-02-passwordless-root",
        "mysql-03-database-enumeration",
        "mysql-04-protocol-security",
        "mysql-05-hardening",
        "distcc-service-audit",
        "distcc-02-command-execution",
        "distcc-03-protocol-security",
        "distcc-04-hardening",
        "postgresql-service-audit",
        "postgresql-02-default-credentials",
        "postgresql-03-database-enumeration",
        "postgresql-04-protocol-security",
        "postgresql-05-hardening",
        "vnc-service-audit",
        "vnc-02-security-type",
        "vnc-03-protocol-security",
        "vnc-04-hardening",
        "x11-service-audit",
        "x11-02-protocol-security",
        "x11-03-hardening",
        "unrealircd-service-audit",
        "unrealircd-02-protocol-security",
        "unrealircd-03-hardening",
        "ajp-connector-audit",
        "ajp-02-protocol-security",
        "ajp-03-hardening",
        "tomcat-service-audit",
        "tomcat-02-manager-protection",
        "tomcat-03-default-manager-credentials",
        "tomcat-04-protocol-security",
        "tomcat-05-hardening",
        "ruby-drb-service-audit",
        "ruby-02-protocol-security",
        "ruby-03-hardening",
    }
    assert set(manifests) == expected
    assert len(manifests) == 104

    covered_ports = set()
    for manifest in manifests.values():
        ports = {
            obj.validation.port  # type: ignore[attr-defined]
            for obj in manifest.objectives
            if obj.validation.type in {"service_check", "service_fingerprint"}
        }
        assert len(ports) <= 2, f"{manifest.id} is not a single-service challenge: {ports}"
        if len(ports) == 2:
            assert manifest.id in {
                "samba-share-audit",
                "unrealircd-service-audit",
                "ftp-09-vsftpd-backdoor",
            }
        covered_ports |= ports
    assert {
        21, 22, 23, 25, 53, 80, 111, 139, 445, 512, 513, 514, 1099, 1524,
        2049, 2121, 3306, 3632, 5432, 5900, 6000, 6667, 6697, 8009, 8180, 8787,
    } <= covered_ports

    manifest = manifests["ssh-basic-audit"]
    assert manifest.environment.provider == "libvirt"
    assert manifest.environment.target_image == "redrabbit-metasploitable2"
    assert manifest.computed_xp == 25

    for manifest in manifests.values():
        assert len(manifest.lessons) >= 1, manifest.id
        visible = [o for o in manifest.objectives if not o.internal]
        assert visible, manifest.id
        if not manifest.id.startswith(("ftp-", "ssh-")) and manifest.id.endswith("-audit"):
            assert len(manifest.lessons) == 4, manifest.id
            assert {o.validation.type for o in visible} == {"flag_check"}, manifest.id
            assert len(manifest.hints) == 3, manifest.id

    ssh_manifests = [m for cid, m in manifests.items() if cid.startswith("ssh-")]
    assert len(ssh_manifests) == 9
    assert sum(len(m.lessons) for m in ssh_manifests) == 14
    assert len(manifests["ssh-basic-audit"].lessons) == 4
    for ssh_manifest in ssh_manifests:
        assert {o.validation.type for o in ssh_manifest.objectives if not o.internal} == {
            "flag_check"
        }, ssh_manifest.id
        assert any(
            o.internal
            and o.validation.type == "service_check"
            and o.validation.port == 22
            for o in ssh_manifest.objectives
        ), ssh_manifest.id
        assert len(ssh_manifest.hints) == 3, ssh_manifest.id

    web = manifests["web-service-audit"]
    http_obj = next(o for o in web.objectives if o.id == "identify-http-server")
    assert http_obj.validation.type == "service_fingerprint"
    assert (http_obj.validation.probe or "").endswith("\r\n\r\n")
    assert "HEAD / HTTP/1.0" in (http_obj.validation.probe or "")

    mysql = manifests["mysql-service-audit"]
    assert {o.validation.type for o in mysql.objectives} == {
        "service_check",
        "service_fingerprint",
        "instructor_review",
        "flag_check",
    }


def test_ftp_manifest_has_focused_beginner_lessons():
    manifests = load_valid_challenge_manifests(ROOT / "challenges")
    ftp = manifests["ftp-anonymous-audit"]
    assert len(ftp.lessons) == 4
    block_types = {block.type for section in ftp.lessons for block in section.blocks}
    assert {"text", "diagram", "table", "command", "checklist", "callout"} <= block_types
    section_ids = {section.id for section in ftp.lessons}
    assert {"ftp-basics", "how-ftp-works", "recon", "banner"} <= section_ids
    assert sum(len(section.blocks) for section in ftp.lessons) == 13
    assert {o.validation.type for o in ftp.objectives} == {
        "service_check",
        "flag_check",
    }
    assert sum(1 for challenge_id in manifests if challenge_id.startswith("ftp-")) == 9


def test_manifest_rejects_bad_lesson_block():
    data = _base_manifest()
    data["lessons"] = [
        {
            "id": "bad-section",
            "title": "Bad",
            "blocks": [{"type": "raw_html", "html": "<script>alert(1)</script>"}],
        }
    ]
    with pytest.raises(ValidationError):
        ChallengeManifest.model_validate(data)

    data = _base_manifest()
    data["lessons"] = [
        {
            "id": "bad-table",
            "title": "Bad table",
            "blocks": [{"type": "table", "headers": ["A", "B"], "rows": [["only-one-cell"]]}],
        }
    ]
    with pytest.raises(ValidationError):
        ChallengeManifest.model_validate(data)


def test_repository_image_manifest_is_valid():
    raw = yaml.safe_load((ROOT / "images" / "redrabbit-metasploitable2.yaml").read_text())
    manifest = ImageManifest.model_validate(raw)
    assert manifest.id == "redrabbit-metasploitable2"
    assert manifest.network.role == "target"


def _base_manifest() -> dict:
    return {
        "id": "test-challenge",
        "name": "Test Challenge",
        "version": "1.0.0",
        "category": "network-security",
        "difficulty": "beginner",
        "estimated_minutes": 10,
        "description": "desc",
        "environment": {"provider": "libvirt", "target_image": "redrabbit-metasploitable2"},
        "learning_goals": ["one goal"],
        "objectives": [
            {
                "id": "obj-one",
                "title": "Objective one",
                "validation": {"type": "service_check", "port": 22},
            }
        ],
    }


def test_manifest_rejects_unknown_fields():
    data = _base_manifest()
    data["shell_hook"] = "rm -rf /"
    with pytest.raises(ValidationError):
        ChallengeManifest.model_validate(data)


def test_manifest_rejects_unknown_provider_and_validator():
    data = _base_manifest()
    data["environment"]["provider"] = "shell"
    with pytest.raises(ValidationError):
        ChallengeManifest.model_validate(data)
    data = _base_manifest()
    data["objectives"][0]["validation"] = {"type": "arbitrary_command", "cmd": "id"}
    with pytest.raises(ValidationError):
        ChallengeManifest.model_validate(data)


def test_manifest_rejects_nul_probe():
    data = _base_manifest()
    data["objectives"][0]["validation"] = {
        "type": "service_fingerprint",
        "port": 80,
        "pattern": "Apache",
        "probe": "HEAD / HTTP/1.0\r\n\x00",
    }
    with pytest.raises(ValidationError):
        ChallengeManifest.model_validate(data)


def test_manifest_rejects_unsafe_file_state_path():
    data = _base_manifest()
    data["objectives"][0]["validation"] = {"type": "file_state", "path": "/etc/../../etc/shadow"}
    with pytest.raises(ValidationError):
        ChallengeManifest.model_validate(data)
    data["objectives"][0]["validation"] = {"type": "file_state", "path": "/root/.ssh/id_rsa"}
    with pytest.raises(ValidationError):
        ChallengeManifest.model_validate(data)


def test_manifest_validators_all_supported():
    validators = [
        {"type": "service_check", "port": 22},
        {"type": "service_fingerprint", "port": 22, "pattern": "SSH-2\\.0-OpenSSH"},
        {"type": "flag_check", "flag_sha256": "a" * 64},
        {"type": "file_state", "path": "/etc/passwd", "exists": True},
        {"type": "account_state", "username": "msfadmin", "exists": True},
        {"type": "instructor_review"},
    ]
    for validator in validators:
        data = _base_manifest()
        data["objectives"][0]["validation"] = validator
        parsed = ChallengeManifest.model_validate(data)
        assert parsed.objectives[0].validation.type == validator["type"]


def test_manifest_rejects_duplicate_objectives_and_bad_hint_reference():
    data = _base_manifest()
    data["objectives"].append(dict(data["objectives"][0]))
    with pytest.raises(ValidationError):
        ChallengeManifest.model_validate(data)
    data = _base_manifest()
    data["hints"] = [{"level": 1, "text": "hint", "objective_id": "missing"}]
    with pytest.raises(ValidationError):
        ChallengeManifest.model_validate(data)


def test_image_manifest_rejects_excessive_resources():
    data = {
        "id": "test-image",
        "version": "1.0.0",
        "name": "Test Image",
        "source": {"name": "src", "provider": "test", "format": "vmdk"},
        "resources": {"memory_mb": 999999, "vcpus": 64, "disk_gb": 9999},
        "formats": ["vmdk", "qcow2"],
        "hypervisors": ["kvm"],
    }
    with pytest.raises(ValidationError):
        ImageManifest.model_validate(data)


def test_invalid_yaml_files_are_rejected_not_loaded(tmp_path: Path):
    (tmp_path / "bad.yaml").write_text("id: [unclosed\n")
    (tmp_path / "unsafe.yaml").write_text(
        yaml.safe_dump({**_base_manifest(), "id": "unsafe-test", "extra": "nope"})
    )
    results = load_challenge_manifests(tmp_path)
    assert len(results) == 2
    assert all(manifest is None and error for _, manifest, error in results)
    assert load_valid_challenge_manifests(tmp_path) == {}


def test_manifest_file_validation_rejects_wrong_yaml_shape(tmp_path: Path):
    path = tmp_path / "list.yaml"
    path.write_text("- one\n- two\n")
    with pytest.raises(Exception):
        validate_manifest_file(path)
