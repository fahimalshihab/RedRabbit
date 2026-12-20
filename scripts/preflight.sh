#!/usr/bin/env bash
set -u
# RedRabbit Phase 0 host preflight. Read-only: never modifies the host.

echo "=== RedRabbit host preflight ==="
echo "Date: $(date -u +%Y-%m-%dT%H:%M:%SZ)"
echo

if [ -r /etc/os-release ]; then
  # shellcheck disable=SC1091
  . /etc/os-release
  echo "OS: ${PRETTY_NAME:-unknown} (id=${ID:-unknown} version=${VERSION_ID:-unknown})"
fi
echo "Kernel: $(uname -srn) ($(uname -m))"
echo "Hostname: $(hostname)"
echo "User: $(id -un) uid=$(id -u) groups=$(id -Gn)"
echo

echo "--- CPU / memory ---"
echo "CPU threads: $(nproc 2>/dev/null || getconf _NPROCESSORS_ONLN 2>/dev/null || echo unknown)"
if command -v free >/dev/null 2>&1; then
  free -h
elif command -v python3 >/dev/null 2>&1; then
  python3 - <<'PY'
import os
try:
    total = os.sysconf('SC_PHYS_PAGES') * os.sysconf('SC_PAGE_SIZE')
    print(f"Memory total: {total / (1024**3):.1f} GiB")
except Exception as exc:
    print("Memory: unknown", exc)
PY
fi
echo

echo "--- Disk ---"
df -h / 2>/dev/null || true
echo

echo "--- Virtualization (KVM / libvirt) ---"
if [ -e /dev/kvm ]; then
  if [ -r /dev/kvm ] && [ -w /dev/kvm ]; then
    echo "KVM: /dev/kvm present and accessible"
  else
    echo "KVM: /dev/kvm present but NOT accessible to $(id -un) (add user to kvm group or use libvirt groups)"
  fi
else
  echo "KVM: /dev/kvm missing (enable VT-x/AMD-V in firmware and load kvm module)"
fi
if command -v qemu-img >/dev/null 2>&1; then
  echo "qemu-img: $(qemu-img --version | head -1)"
else
  echo "qemu-img: NOT installed"
fi
if command -v virsh >/dev/null 2>&1; then
  echo "virsh: $(virsh --version 2>/dev/null || echo unknown)"
  if virsh -c qemu:///system list --all >/dev/null 2>&1; then
    echo "libvirt (qemu:///system): connected"
    echo "Existing libvirt domains (read-only list):"
    virsh -c qemu:///system list --all 2>&1 | sed 's/^/  /'
    echo "Existing libvirt networks (read-only list):"
    virsh -c qemu:///system net-list --all 2>&1 | sed 's/^/  /'
  else
    echo "libvirt (qemu:///system): NOT connected"
    echo "  detail: $(virsh -c qemu:///system list --all 2>&1 | tail -1)"
  fi
  if virsh -c qemu:///system pool-list --all >/dev/null 2>&1; then
    echo "libvirt storage pools:"
    virsh -c qemu:///system pool-list --all 2>&1 | sed 's/^/  /'
  fi
else
  echo "virsh: NOT installed"
fi
if python3 -c "import libvirt" 2>/dev/null; then
  echo "libvirt Python bindings: OK"
else
  echo "libvirt Python bindings: MISSING"
fi
echo

echo "--- Docker ---"
if command -v docker >/dev/null 2>&1; then
  echo "docker CLI: $(docker --version 2>/dev/null || echo unknown)"
  if docker info >/dev/null 2>&1; then
    echo "Docker daemon: connected"
  elif id -nG "$(id -un)" 2>/dev/null | tr ' ' '\n' | grep -qx docker && command -v sg >/dev/null 2>&1 && sg docker -c 'docker info' >/dev/null 2>&1; then
    echo "Docker daemon: connected via docker group (current shell predates group change; re-login or use newgrp docker)"
  else
    echo "Docker daemon: NOT accessible to $(id -un)"
    echo "  detail: $(docker info 2>&1 | tail -1)"
  fi
else
  echo "docker CLI: NOT installed"
fi
if python3 -c "import docker" 2>/dev/null; then
  echo "Docker Python SDK: OK"
else
  echo "Docker Python SDK: MISSING (pip install docker)"
fi
echo

echo "--- Other hypervisors ---"
for bin in VBoxManage vmrun; do
  if command -v "$bin" >/dev/null 2>&1; then
    echo "$bin: found at $(command -v "$bin")"
  else
    echo "$bin: NOT found"
  fi
done
echo

echo "--- Network interfaces / routes ---"
ip -br addr 2>/dev/null | sed 's/^/  /' || true
echo
echo "IPv4 routes:"
ip -4 route show 2>/dev/null | sed 's/^/  /' || true
echo

echo "--- Libvirt network subnets (for conflict detection) ---"
if command -v virsh >/dev/null 2>&1; then
  for net in $(virsh -c qemu:///system net-list --all --name 2>/dev/null); do
    xml=$(virsh -c qemu:///system net-dumpxml "$net" 2>/dev/null || true)
    ipv4=$(printf '%s\n' "$xml" | grep -oE "address='[0-9.]+'" | head -1 | cut -d"'" -f2)
    prefix=$(printf '%s\n' "$xml" | grep -oE "(prefix|netmask)='[^']+'" | head -1 | cut -d"'" -f2)
    echo "  $net: ${ipv4:-?}/${prefix:-?}"
  done
fi
echo

echo "--- RedRabbit firewall marker ---"
if [ -e /run/redrabbit-firewall.active ]; then
  echo "nftables marker present: /run/redrabbit-firewall.active (rules applied; re-run after reboot)"
else
  echo "nftables marker absent: run 'sudo ./scripts/setup_firewall.sh' to enforce host firewall rules"
fi
echo

echo "--- Host OS recommendation ---"
DISTRO_ID=$(. /etc/os-release 2>/dev/null; echo "${ID:-unknown}")
case "$DISTRO_ID" in
  ubuntu|debian)
    echo "Supported long-running host OS detected ($DISTRO_ID)."
    ;;
  *)
    echo "Detected '$DISTRO_ID' (rolling/non-recommended host)."
    echo "Recommendation: Ubuntu Server 24.04 LTS or Debian 12 for a long-running virtualization host."
    echo "Kali Linux is a rolling penetration-testing distribution; package and kernel changes may"
    echo "affect libvirt/KVM stability. RedRabbit does not migrate the OS automatically."
    echo "Continuing on this host requires explicit developer acceptance (recorded in README)."
    ;;
esac
echo
echo "Preflight complete. No host resources were modified."
