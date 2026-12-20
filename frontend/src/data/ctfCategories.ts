import {
  Binary,
  Bug,
  Cpu,
  FileSearch,
  Flag,
  Globe,
  Lock,
  Network,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

export type CtfCategory = {
  id: string;
  slug: string;
  name: string;
  description: string;
  icon: LucideIcon;
  logoSrc?: string;
  href: string;
  actionLabel: string;
  status: "practice" | "planned";
};

export const CTF_CATEGORIES: CtfCategory[] = [
  {
    id: "web",
    slug: "web",
    name: "Web Exploitation",
    description:
      "Find authentication bypasses, injection flaws, request smuggling, and client-side bugs in web applications.",
    icon: Globe,
    href: "/ctf/categories/web",
    actionLabel: "Open Web Exploitation",
    status: "planned",
  },
  {
    id: "pwn",
    slug: "pwn",
    name: "Binary Exploitation / Pwn",
    description:
      "Analyze memory corruption, buffer overflows, and exploitation primitives on provided challenge binaries.",
    icon: Binary,
    href: "/ctf/categories/pwn",
    actionLabel: "Open Binary Exploitation / Pwn",
    status: "planned",
  },
  {
    id: "reverse-engineering",
    slug: "reverse-engineering",
    name: "Reverse Engineering",
    description:
      "Reverse engineering CTF archives and write-ups synced from public GitHub repositories, a curated 14-category tool directory (disassemblers, debuggers, emulation, symbolic execution, platform-specific reversing, and more), plus challenge databases and GitHub topic resources.",
    icon: Cpu,
    href: "/ctf/categories/reverse-engineering",
    actionLabel: "Open Reverse Engineering module",
    status: "practice",
  },
  {
    id: "cryptography",
    slug: "cryptography",
    name: "Cryptography",
    description:
      "Cryptography module with four directories: CryptoHack (RSA, Diffie-Hellman, elliptic curves, symmetric ciphers, hashes, lattices, ZKPs, crypto-on-the-web, and more), the CryptoHack CTF Archive (past CTF cryptography challenges from the ctf_archive GitHub repository), Crypto Write-ups (community write-ups and attack-script references synced from public GitHub repositories), and Crypto Tools (curated online tools, automated cryptanalysis, RSA/ECC tooling, cipher solvers, hash cracking, symbolic solvers, and PRNG analysis). Read descriptions and download public files in RedRabbit; open CryptoHack only to submit flags.",
    icon: Lock,
    logoSrc: "/ctf/cryptohack/cryptohack-logo.png",
    href: "/ctf/categories/cryptography",
    actionLabel: "Open Cryptography module",
    status: "practice",
  },
  {
    id: "forensics",
    slug: "forensics",
    name: "Forensics",
    description:
      "Digital forensics and DFIR hub: synced CTF write-up and challenge repositories, a curated 9-category tool directory (disk, memory, network, Windows, Linux, steganography, file format, mobile, timeline/log analysis), online challenge platforms, datasets, resource collections, a learning roadmap, and a priority collection.",
    icon: FileSearch,
    href: "/ctf/categories/forensics",
    actionLabel: "Open Forensics module",
    status: "practice",
  },
  {
    id: "network",
    slug: "network",
    name: "Network & Recon",
    description:
      "Enumerate exposed services, map infrastructure, and trace protocol-level behavior across isolated targets.",
    icon: Network,
    href: "/ctf/categories/network",
    actionLabel: "Open Network & Recon",
    status: "planned",
  },
  {
    id: "misc",
    slug: "misc",
    name: "Misc & Red Team",
    description:
      "Mix of encoding puzzles, operational challenges, and scenario-based tasks that combine multiple disciplines.",
    icon: Bug,
    href: "/ctf/categories/misc",
    actionLabel: "Open Misc & Red Team",
    status: "planned",
  },
];

export const CTF_CATEGORY_DEFAULT_ICON: LucideIcon = Flag;
