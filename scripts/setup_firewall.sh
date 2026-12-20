#!/usr/bin/env bash
set -euo pipefail
# PRIVILEGED, OPTIONAL host firewall rules for RedRabbit target networks.
#
# What this does (consequences):
#   - Creates an nftables table `inet redrabbit` with two base chains.
#   - INPUT: for interfaces named rrbr* (RedRabbit isolated target bridges), allows
#     established/related replies and DHCP (target -> dnsmasq), then DROPS all other
#     target-initiated traffic to host services.
#   - FORWARD: drops traffic entering or leaving rrbr* interfaces, preventing routing
#     between target networks and other networks (internet/LAN/Docker/host networks).
#   - Host-initiated connections to targets (backend probes and the host-side TCP
#     port forwarder) are unaffected because they are local OUTPUT / established replies.
#   - Does NOT touch existing libvirt networks, Docker networks, or other nftables rules.
#
# Usage:
#   sudo ./scripts/setup_firewall.sh            # install/refresh rules
#   sudo ./scripts/setup_firewall.sh --remove   # remove only the redrabbit table
#
# Nothing destructive is done unless you explicitly run this as root.

MARKER=/run/redrabbit-firewall.active

if [ "${EUID:-$(id -u)}" -ne 0 ]; then
  echo "This script must be run as root (sudo) because it installs host firewall rules." >&2
  echo "It was NOT run. Review the rules above and run explicitly if you accept the consequences." >&2
  exit 1
fi

if ! command -v nft >/dev/null 2>&1; then
  echo "nftables (nft) is not installed; install nftables and re-run." >&2
  exit 1
fi

if [ "${1:-}" = "--remove" ]; then
  nft delete table inet redrabbit 2>/dev/null || true
  rm -f "$MARKER"
  echo "Removed RedRabbit nftables table (if present) and marker."
  exit 0
fi

nft delete table inet redrabbit 2>/dev/null || true
nft -f - <<'NFT'
table inet redrabbit {
  chain input {
    type filter hook input priority 0; policy accept;
    iifname "rrbr*" ct state established,related accept
    iifname "rrbr*" udp sport 68 udp dport 67 accept
    iifname "rrbr*" drop
  }
  chain forward {
    type filter hook forward priority 0; policy accept;
    iifname "rrbr*" drop
    oifname "rrbr*" drop
  }
}
NFT

touch "$MARKER"
echo "Installed RedRabbit nftables rules (table inet redrabbit) and marker $MARKER."
echo "Target-initiated access to host services and forwarding out of rrbr* networks is now blocked."
