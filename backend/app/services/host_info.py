from __future__ import annotations

import os
import platform
import shutil
import socket
import subprocess
import time
from typing import Any

import psutil


def read_os_release() -> dict[str, str]:
    data: dict[str, str] = {}
    path = "/etc/os-release"
    if os.path.exists(path):
        for line in open(path, encoding="utf-8", errors="replace"):
            if "=" in line:
                key, value = line.strip().split("=", 1)
                data[key] = value.strip().strip('"')
    return data


def detect_host_ip() -> str:
    try:
        proc = subprocess.run(
            ["ip", "-4", "route", "get", "1.1.1.1"],
            capture_output=True,
            text=True,
            timeout=5,
        )
        if proc.returncode == 0:
            parts = proc.stdout.split()
            if "src" in parts:
                index = parts.index("src")
                if index + 1 < len(parts):
                    return parts[index + 1]
    except (OSError, subprocess.TimeoutExpired):
        pass
    try:
        for name, addrs in psutil.net_if_addrs().items():
            if name == "lo":
                continue
            for addr in addrs:
                if addr.family == socket.AF_INET and not addr.address.startswith("127."):
                    return addr.address
    except Exception:
        pass
    return "127.0.0.1"


def host_summary() -> dict[str, Any]:
    os_release = read_os_release()
    vm = psutil.virtual_memory()
    disk = shutil.disk_usage("/")
    boot_time = psutil.boot_time()
    kvm_present = os.path.exists("/dev/kvm")
    kvm_accessible = bool(kvm_present and os.access("/dev/kvm", os.R_OK | os.W_OK))
    distro_id = os_release.get("ID", "").lower()
    supported_host = distro_id in {"ubuntu", "debian"}
    recommendation = None
    if not supported_host:
        recommendation = (
            f"Detected {os_release.get('PRETTY_NAME', platform.platform())}. "
            "Ubuntu Server 24.04 LTS or Debian 12 is recommended as a long-running "
            "virtualization host; Kali Linux is a rolling release and may change "
            "underneath the lab stack. RedRabbit will continue on this host if explicitly accepted."
        )
    cpu_percent = psutil.cpu_percent(interval=0.05)
    return {
        "hostname": socket.gethostname(),
        "platform": platform.platform(),
        "os_name": os_release.get("PRETTY_NAME", platform.platform()),
        "os_id": distro_id,
        "os_version": os_release.get("VERSION_ID", ""),
        "kernel": platform.release(),
        "architecture": platform.machine(),
        "cpu_count": psutil.cpu_count(logical=True),
        "cpu_percent": round(cpu_percent, 1),
        "memory_total_mb": round(vm.total / (1024 * 1024)),
        "memory_used_mb": round((vm.total - vm.available) / (1024 * 1024)),
        "memory_percent": round(vm.percent, 1),
        "disk_total_gb": round(disk.total / (1024**3), 1),
        "disk_free_gb": round(disk.free / (1024**3), 1),
        "disk_percent": round(disk.used / disk.total * 100, 1),
        "kvm_device": kvm_present,
        "kvm_accessible": kvm_accessible,
        "host_ip": detect_host_ip(),
        "supported_host_os": supported_host,
        "host_os_recommendation": recommendation,
        "uptime_seconds": int(time.time() - boot_time),
    }
