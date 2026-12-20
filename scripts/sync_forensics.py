#!/usr/bin/env python3
"""Sync digital forensics CTF write-ups and resources into the RedRabbit CTF module.

Reads public GitHub repositories through the GitHub tree API and
raw.githubusercontent.com (no repository clones) and writes a local catalog,
markdown write-ups, and small public attachments under
``frontend/public/ctf/forensics/``. Also embeds curated platforms, datasets,
resource collections, the Kali toolkit command reference, the learning roadmap,
and the priority collection shown in the Forensics module.
"""
from __future__ import annotations

import argparse
import json
import os
import re
import urllib.error
import urllib.parse
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DEFAULT_OUT = ROOT / "frontend" / "public" / "ctf" / "forensics.json"
DEFAULT_META = ROOT / "frontend" / "public" / "ctf" / "forensics-meta.json"
DEFAULT_ASSETS = ROOT / "frontend" / "public" / "ctf" / "forensics"
PUBLIC_ASSET_PREFIX = "/ctf/forensics"

MAX_MD_BYTES = 1_500_000
DEFAULT_MAX_FILE_BYTES = 512 * 1024
DEFAULT_MAX_ENTRY_COPY_BYTES = 2 * 1024 * 1024
MAX_ENTRY_FILES = 30
SUMMARY_LIMIT = 240
WORKERS = 12

USER_AGENT = {"User-Agent": "RedRabbit-Forensics-Catalog/1.0 (+local learning platform)"}

SKIP_DIRS = {
    ".git",
    ".github",
    ".svn",
    ".hg",
    "node_modules",
    "__pycache__",
    "target",
    "dist",
    ".venv",
    "venv",
    "vendor",
    ".idea",
    ".vscode",
}

AUX_DIRS = {
    "solver",
    "solution",
    "solutions",
    "solve",
    "src",
    "writeup",
    "writeups",
    "build",
    "files",
}

TEXT_EXTENSIONS = {
    ".md",
    ".markdown",
    ".txt",
    ".py",
    ".c",
    ".h",
    ".cpp",
    ".cc",
    ".hpp",
    ".cs",
    ".java",
    ".js",
    ".ts",
    ".sh",
    ".bash",
    ".rb",
    ".go",
    ".rs",
    ".asm",
    ".s",
    ".sol",
    ".json",
    ".yml",
    ".yaml",
    ".toml",
    ".ini",
    ".cfg",
    ".conf",
    ".xml",
    ".csv",
    ".html",
    ".css",
    ".lua",
    ".pl",
    ".php",
    ".ps1",
    ".bat",
}

GENERIC_HEADINGS = {
    "writeup",
    "write-up",
    "write up",
    "solution",
    "readme",
    "writeups",
    "lab overview",
    "overview",
    "introduction",
    "summary",
    "challenge",
    "description",
    "walkthrough",
    "analysis",
}

CATEGORY_LABELS = {
    "forensics": "Forensics",
    "steganography": "Steganography",
    "mobile": "Mobile",
    "network-forensics": "Network Forensics",
    "endpoint-forensics": "Endpoint Forensics",
    "cloud-forensics": "Cloud Forensics",
    "threat-hunting": "Threat Hunting",
    "threat-intel": "Threat Intelligence",
    "dfir": "DFIR",
    "hostbusters": "Host Forensics",
    "stolensecrets": "Stolen Secrets",
}

YEAR_PART_RE = re.compile(r"^((?:19|20)\d{2})(?:[-_= ].*)?$")

NON_FORENSICS_CATEGORIES = {"cryptography", "osint", "pwn", "web"}

REPOS = [
    {
        "id": "cryptonite-mit-dfir-gita",
        "name": "DFIR Gita",
        "owner": "Cryptonite-MIT",
        "repo": "dfir-gita",
        "branch": "main",
        "license": None,
        "description": "Forensics training, tools, memory-analysis tutorials, and challenges.",
        "md_mode": "per_file",
        "include_root_readme": True,
        "ctf_override": "DFIR Gita",
    },
    {
        "id": "youssef-fadl-ctf-forensics-challenges",
        "name": "youssef-fadl CTF Forensics Challenges",
        "owner": "youssef-fadl",
        "repo": "CTF-Forensics-Challenges",
        "branch": "main",
        "license": None,
        "description": "Digital forensics CTF challenges: PCAPs, metadata, steganography, memory and disk.",
        "md_mode": "per_file",
        "include_root_readme": True,
        "ctf_override": "CTF Forensics Challenges",
    },
    {
        "id": "phempshall-ctf-dfir-steganography",
        "name": "phempshall CTF DFIR Steganography",
        "owner": "phempshall",
        "repo": "ctf-dfir-steganography",
        "branch": "main",
        "license": None,
        "description": "Downloadable steganography challenges for CTF and DFIR practice.",
        "md_mode": "per_file",
        "include_root_readme": True,
        "ctf_override": "Steganography Challenges",
        "allowed_extensions": {".zip"},
        "max_file_bytes": 2 * 1024 * 1024,
        "max_entry_copy_bytes": 4 * 1024 * 1024,
    },
    {
        "id": "amira-laichaoui-ctf-forensics-writeups",
        "name": "amira-laichaoui CTF Forensics Writeups",
        "owner": "amira-laichaoui",
        "repo": "ctf-forensics-writeups",
        "branch": "main",
        "license": None,
        "description": "Forensic challenge solutions and write-ups.",
        "md_mode": "dir_readme",
        "include_root_readme": True,
    },
    {
        "id": "isaac-do-ctf-writeups",
        "name": "isaac-do CTF Writeups",
        "owner": "isaac-do",
        "repo": "ctf-writeups",
        "branch": "main",
        "license": None,
        "description": "Memory, disk, network, endpoint, cloud, and threat-hunting forensics write-ups.",
        "md_mode": "per_file",
        "include_prefixes": ["writeups/"],
        "ctf_index": 1,
        "ctf_map": {
            "cyberdefenders": "CyberDefenders",
            "hackthebox": "Hack The Box",
            "tryhackme": "TryHackMe",
        },
        "category_index": 2,
    },
    {
        "id": "watchlistctf-watchlist-ctf",
        "name": "Watchlist CTF",
        "owner": "WatchlistCTF",
        "repo": "Watchlist-CTF",
        "branch": "main",
        "license": "MIT",
        "description": "Downloadable investigation challenges with challenge files, runbooks, and solutions.",
        "md_mode": "dir_readme",
        "include_prefixes": ["2026/forensics/"],
        "include_root_readme": False,
        "ctf_override": "Watchlist CTF 2026",
        "category_override": "Forensics",
    },
    {
        "id": "t4mpr-ctf-writeups",
        "name": "t4mpr CTF Writeups",
        "owner": "t4mpr",
        "repo": "ctf-writeups",
        "branch": "main",
        "license": None,
        "description": "CTF artifacts and forensic write-ups from multiple events.",
        "md_mode": "per_file",
        "exclude_categories": NON_FORENSICS_CATEGORIES,
        "prettify_ctf": True,
    },
    {
        "id": "0xetx-ctf-writeups",
        "name": "0xETX CTF Writeups",
        "owner": "0xETX",
        "repo": "CTF-Writeups",
        "branch": "main",
        "license": None,
        "description": "Historical CTF forensic solutions and challenge write-ups.",
        "md_mode": "per_file",
        "include_root_readme": False,
    },
]

RESOURCES = {
    "platforms": [
        {"id": "cyberdefenders", "name": "CyberDefenders", "url": "https://cyberdefenders.org/", "kind": "Platform", "description": "Blue-team CTF challenges focused on network, endpoint, cloud, and malware forensics."},
        {"id": "blueteamlabs", "name": "Blue Team Labs Online", "url": "https://blueteamlabs.online/", "kind": "Platform", "description": "Defensive security and DFIR investigation challenges with scored labs."},
        {"id": "htb-sherlocks", "name": "Hack The Box Sherlocks", "url": "https://app.hackthebox.com/sherlocks", "kind": "Platform", "description": "Investigation-style DFIR challenges and blue-team scenarios."},
        {"id": "tryhackme", "name": "TryHackMe", "url": "https://tryhackme.com/", "kind": "Platform", "description": "Guided rooms and labs including digital forensics and incident response."},
        {"id": "kc7cyber", "name": "KC7 Cyber", "url": "https://kc7cyber.com/", "kind": "Platform", "description": "Gamified data-analysis and threat-hunting investigations."},
        {"id": "letsdefend", "name": "LetsDefend", "url": "https://letsdefend.io/", "kind": "Platform", "description": "Blue-team training with SOC alerts, malware analysis, and forensics."},
        {"id": "dfirdiva", "name": "DFIR Diva", "url": "https://dfirdiva.com/", "kind": "Platform", "description": "DFIR training resources, challenge lists, and practice guidance."},
        {"id": "forensicscontest", "name": "Forensic Challenges", "url": "https://www.forensicscontest.com/", "kind": "Platform", "description": "Forensic challenge archive with downloadable evidence images."},
        {"id": "digitalcorpora", "name": "Digital Corpora", "url": "https://digitalcorpora.org/", "kind": "Dataset", "description": "Realistic disk images, files, and corpora for forensic research and practice."},
        {"id": "nist-cfreds", "name": "NIST CFReDS", "url": "https://cfreds.nist.gov/", "kind": "Dataset", "description": "NIST Computer Forensic Reference Data Sets for tool testing and training."},
    ],
    "datasets": [
        {"id": "digitalcorpora-ds", "name": "Digital Corpora", "url": "https://digitalcorpora.org/", "description": "Open forensic corpora with disk images, documents, and file trees."},
        {"id": "nist-cfreds-ds", "name": "NIST CFReDS", "url": "https://cfreds.nist.gov/", "description": "Reference data sets for digital forensic tool testing."},
        {"id": "dfrws", "name": "DFRWS datasets", "url": "https://dfrws.org/", "description": "Forensic Research Workshop datasets and challenge evidence."},
        {"id": "govdocs1", "name": "Govdocs1", "url": "https://digitalcorpora.org/corpora/files/govdocs1/", "description": "Large corpus of government documents for file-format forensics."},
        {"id": "cfreds-ref", "name": "Computer Forensic Reference Data", "url": "https://www.cfreds.nist.gov/", "description": "NIST reference data and scenarios for forensic examination."},
        {"id": "malware-traffic-analysis", "name": "Malware Traffic Analysis", "url": "https://www.malware-traffic-analysis.net/", "description": "PCAP exercises with malicious network traffic and analysis write-ups."},
        {"id": "stratosphere", "name": "Stratosphere IPS datasets", "url": "https://www.stratosphereips.org/datasets-overview", "description": "Labeled network capture datasets for intrusion detection analysis."},
        {"id": "gh-topic-digital-forensics", "name": "Digital Forensics datasets on GitHub", "url": "https://github.com/topics/digital-forensics", "description": "GitHub topic page for digital forensics projects and datasets."},
        {"id": "gh-topic-forensics", "name": "Forensic datasets on GitHub", "url": "https://github.com/topics/forensics", "description": "GitHub topic page for forensic tools and collections."},
    ],
    "collections": [
        {"id": "digital-forensics-guide", "name": "Digital Forensics Guide", "url": "https://github.com/mikeroyal/Digital-Forensics-Guide", "description": "Comprehensive guide to digital forensics tools, concepts, and learning paths."},
        {"id": "dfir-gita-collection", "name": "DFIR Gita", "url": "https://github.com/Cryptonite-MIT/dfir-gita", "description": "Forensics training notes, tutorials, tools, and challenges."},
        {"id": "digital-forensics-tools", "name": "Digital Forensics Tools", "url": "https://github.com/GarudaProject/digital-forensics-tools", "description": "Curated collection of digital forensics tools."},
        {"id": "awesome-incident-response", "name": "Awesome Incident Response", "url": "https://github.com/meirwah/awesome-incident-response", "description": "Curated list of incident response tools and resources."},
        {"id": "gh-topic-digital-forensics-coll", "name": "Awesome Forensics", "url": "https://github.com/topics/digital-forensics", "description": "GitHub topic page for digital forensics repositories."},
        {"id": "gh-topic-dfir", "name": "DFIR Resources", "url": "https://github.com/topics/dfir", "description": "GitHub topic page for DFIR tools, notes, and write-ups."},
        {"id": "gh-topic-forensics-coll", "name": "Forensic Tools", "url": "https://github.com/topics/forensics", "description": "GitHub topic page for forensic tools and collections."},
        {"id": "mta-collection", "name": "Malware Traffic Analysis", "url": "https://www.malware-traffic-analysis.net/", "description": "Traffic-analysis exercises with downloadable PCAPs."},
        {"id": "nist-cfreds-coll", "name": "NIST CFReDS", "url": "https://cfreds.nist.gov/", "description": "Reference forensic data sets and test images."},
        {"id": "digitalcorpora-coll", "name": "Digital Corpora", "url": "https://digitalcorpora.org/", "description": "Public forensic corpora and evidence images."},
    ],
    "toolkit": {
        "apt": [
            "sudo apt update",
            "sudo apt install -y sleuthkit autopsy volatility3 wireshark tshark tcpdump "
            "binwalk foremost scalpel testdisk exiftool steghide yara bulk-extractor "
            "libimage-exiftool-perl p7zip-full hexedit sqlite3 ffmpeg",
        ],
        "pip": [
            "python3 -m venv ~/dfir-venv",
            "source ~/dfir-venv/bin/activate",
            "pip install volatility3 dissect pytsk3 pyewf python-registry dfvfs plaso "
            "oletools androguard python-magic yara-python scapy",
        ],
        "note": "Package names and availability depend on your Kali repository version. Check native dependencies and Python compatibility for packages that require compilation.",
    },
    "roadmap": [
        {"id": "file-metadata", "step": "01", "title": "File and Metadata Forensics", "tools": ["ExifTool", "Binwalk", "ImHex", "7-Zip"], "practice": "Hidden files, metadata, file signatures, and embedded data."},
        {"id": "steganography", "step": "02", "title": "Steganography", "tools": ["Steghide", "zsteg", "Stegseek", "StegSolve"], "practice": "Image channels, LSB, audio, and hidden payloads."},
        {"id": "network-forensics", "step": "03", "title": "Network Forensics", "tools": ["Wireshark", "NetworkMiner", "Zeek", "tcpdump"], "practice": "HTTP extraction, DNS analysis, TCP streams, and suspicious traffic."},
        {"id": "disk-forensics", "step": "04", "title": "Disk Forensics", "tools": ["Autopsy", "The Sleuth Kit", "TestDisk", "PhotoRec"], "practice": "Deleted files, partitions, filesystem structures, and browser artifacts."},
        {"id": "memory-forensics", "step": "05", "title": "Memory Forensics", "tools": ["Volatility 3", "MemProcFS"], "practice": "Processes, injected code, network connections, command history, and malware artifacts."},
        {"id": "windows-linux-forensics", "step": "06", "title": "Windows and Linux Forensics", "tools": ["Eric Zimmerman's Tools", "KAPE", "Plaso", "Timesketch"], "practice": "Event logs, registry, Prefetch, persistence, and timeline reconstruction."},
    ],
    "priority": [
        {"name": "CyberDefenders", "url": "https://cyberdefenders.org/", "kind": "Platform"},
        {"name": "DFIR Gita", "url": "https://github.com/Cryptonite-MIT/dfir-gita", "kind": "Repository"},
        {"name": "NIST CFReDS", "url": "https://cfreds.nist.gov/", "kind": "Dataset"},
        {"name": "Digital Corpora", "url": "https://digitalcorpora.org/", "kind": "Dataset"},
        {"name": "Autopsy", "url": "https://github.com/sleuthkit/autopsy", "kind": "Tool"},
        {"name": "Volatility 3", "url": "https://github.com/volatilityfoundation/volatility3", "kind": "Tool"},
        {"name": "Wireshark", "url": "https://www.wireshark.org/", "kind": "Tool"},
        {"name": "NetworkMiner", "url": "https://www.netresec.com/?page=NetworkMiner", "kind": "Tool"},
        {"name": "ExifTool", "url": "https://github.com/exiftool/exiftool", "kind": "Tool"},
        {"name": "Binwalk", "url": "https://github.com/ReFirmLabs/binwalk", "kind": "Tool"},
        {"name": "zsteg", "url": "https://github.com/zed-0xff/zsteg", "kind": "Tool"},
        {"name": "Stegseek", "url": "https://github.com/RickdeJager/stegseek", "kind": "Tool"},
        {"name": "Eric Zimmerman's Tools", "url": "https://github.com/EricZimmerman", "kind": "Tool"},
        {"name": "Plaso", "url": "https://github.com/log2timeline/plaso", "kind": "Tool"},
        {"name": "Timesketch", "url": "https://github.com/google/timesketch", "kind": "Tool"},
    ],
}


def safe_segment(value: str, fallback: str = "file") -> str:
    cleaned = re.sub(r"[^A-Za-z0-9._-]+", "_", value).strip("._") or fallback
    if cleaned.startswith("."):
        cleaned = f"_{cleaned.lstrip('.')}"
    return cleaned or fallback


def slugify(value: str) -> str:
    slug = re.sub(r"[^A-Za-z0-9]+", "-", value).strip("-").lower()
    return slug or "entry"


def clean_text(value: str) -> str:
    return re.sub(r"\s+", " ", value).strip()


def prettify_name(value: str) -> str:
    text = re.sub(r"[=_\-]+", " ", value).strip()
    text = clean_text(text)
    if text.islower():
        text = " ".join(word[:1].upper() + word[1:] if word else word for word in text.split(" "))
    return text or value


def strip_frontmatter(content: str) -> str:
    if content.startswith("---"):
        lines = content.splitlines()
        if lines and lines[0].strip() == "---":
            for index in range(1, len(lines)):
                if lines[index].strip() == "---":
                    return "\n".join(lines[index + 1 :]).lstrip("\n")
    return content


def request_json(url: str, timeout: int = 40) -> dict:
    headers = dict(USER_AGENT)
    headers["Accept"] = "application/vnd.github+json"
    token = os.environ.get("GITHUB_TOKEN")
    if token:
        headers["Authorization"] = f"Bearer {token}"
    request = urllib.request.Request(url, headers=headers)
    with urllib.request.urlopen(request, timeout=timeout) as response:
        return json.loads(response.read().decode("utf-8"))


def request_text(url: str, timeout: int = 40) -> str | None:
    request = urllib.request.Request(url, headers=USER_AGENT)
    try:
        with urllib.request.urlopen(request, timeout=timeout) as response:
            return response.read().decode("utf-8", "ignore")
    except (urllib.error.URLError, TimeoutError, OSError):
        return None


def load_tree(repo: dict, trees_cache: Path | None) -> dict:
    if trees_cache is not None:
        cached = trees_cache / f"{repo['owner']}__{repo['repo']}.json"
        if cached.is_file():
            return json.loads(cached.read_text(encoding="utf-8"))
    url = (
        f"https://api.github.com/repos/{repo['owner']}/{repo['repo']}"
        f"/git/trees/{repo['branch']}?recursive=1"
    )
    return request_json(url)


def first_heading(content: str) -> str:
    for line in strip_frontmatter(content).splitlines():
        stripped = line.strip()
        if not stripped:
            continue
        match = re.match(r"^#\s+(.+?)\s*#*$", stripped)
        if not match:
            return ""
        text = clean_text(match.group(1))
        text = re.sub(r"!\[([^\]]*)\]\([^)]*\)", r"\1", text)
        text = re.sub(r"\[([^\]]*)\]\([^)]*\)", r"\1", text)
        text = re.sub(r"[`*_~]", "", text).strip()
        return text
    return ""


def build_summary(content: str) -> str:
    lines: list[str] = []
    in_code = False
    for raw_line in strip_frontmatter(content).splitlines():
        line = raw_line.strip()
        if line.startswith("```"):
            in_code = not in_code
            continue
        if in_code or not line:
            continue
        if line.startswith(("#", "|", ">", "---")):
            continue
        if re.match(r"^\*\*(Category|Points|Solves|Description|Author|Flag|Title|Difficulty|Status|Delivery|Files):", line, re.I):
            continue
        if line.lower().startswith("## other write-up"):
            break
        text = re.sub(r"!\[[^\]]*\]\([^)]*\)", "", line)
        text = re.sub(r"\[([^\]]*)\]\([^)]*\)", r"\1", text)
        text = re.sub(r"[`*_~#]", "", text).strip()
        if text:
            lines.append(text)
        if len(" ".join(lines)) >= SUMMARY_LIMIT:
            break
    summary = clean_text(" ".join(lines))
    if len(summary) > SUMMARY_LIMIT:
        summary = summary[: SUMMARY_LIMIT - 1].rstrip() + "…"
    return summary


def is_hidden_or_skipped(parts: list[str]) -> bool:
    for part in parts:
        if part in SKIP_DIRS or part.startswith("."):
            return True
    return False


def match_prefix(path: str, repo: dict) -> str:
    for prefix in repo.get("include_prefixes", []):
        if path.startswith(prefix):
            return prefix
    return ""


def path_passes_filter(path: str, repo: dict) -> bool:
    parts = path.split("/")
    dirs = parts[:-1]
    if is_hidden_or_skipped(dirs):
        return False
    include_prefixes = repo.get("include_prefixes")
    if include_prefixes and not any(path.startswith(prefix) for prefix in include_prefixes):
        return False
    exclude_prefixes = repo.get("exclude_prefixes")
    if exclude_prefixes and any(path.startswith(prefix) for prefix in exclude_prefixes):
        return False
    lower_dirs = {part.lower() for part in dirs}
    include_categories = repo.get("include_categories")
    if include_categories and not (lower_dirs & include_categories):
        return False
    exclude_categories = repo.get("exclude_categories")
    if exclude_categories and (lower_dirs & exclude_categories):
        return False
    return True


def derive_year(*values: str | None) -> int | None:
    for value in values:
        if not value:
            continue
        for part in value.split("/"):
            match = YEAR_PART_RE.match(part.strip())
            if match:
                return int(match.group(1))
        match = re.search(r"((?:19|20)\d{2})", value)
        if match:
            return int(match.group(1))
    return None


def derive_ctf(parts: list[str], repo: dict) -> str:
    if repo.get("ctf_override"):
        return repo["ctf_override"]
    ctf_index = repo.get("ctf_index") or 0
    key = parts[ctf_index].lower() if len(parts) > ctf_index else ""
    ctf_map = repo.get("ctf_map")
    if ctf_map and key in ctf_map:
        return ctf_map[key]
    prefix_map = repo.get("ctf_prefix_map")
    if prefix_map and parts:
        for prefix, name in prefix_map.items():
            if parts[0].lower().startswith(prefix.lower()):
                return name
    value = parts[ctf_index] if len(parts) > ctf_index else repo["name"]
    if repo.get("prettify_ctf"):
        value = prettify_name(value)
    return value


def infer_category(parts: list[str], repo: dict) -> str:
    if repo.get("category_override"):
        return repo["category_override"]
    category_index = repo.get("category_index")
    if category_index is not None and len(parts) > category_index:
        segment = parts[category_index]
        if segment.lower() not in {"easy", "medium", "hard", "insane"}:
            return CATEGORY_LABELS.get(segment.lower(), prettify_name(segment))
    for part in parts:
        if part.lower() in CATEGORY_LABELS:
            return CATEGORY_LABELS[part.lower()]
    return "Forensics"


def github_blob_url(repo: dict, path: str) -> str:
    return (
        f"https://github.com/{repo['owner']}/{repo['repo']}/blob/{repo['branch']}/"
        f"{urllib.parse.quote(path)}"
    )


def github_tree_url(repo: dict, path: str) -> str:
    return (
        f"https://github.com/{repo['owner']}/{repo['repo']}/tree/{repo['branch']}/"
        f"{urllib.parse.quote(path)}"
    )


def raw_url(repo: dict, path: str) -> str:
    return (
        f"https://raw.githubusercontent.com/{repo['owner']}/{repo['repo']}/{repo['branch']}/"
        f"{urllib.parse.quote(path)}"
    )


def rewrite_markdown_links(
    content: str,
    *,
    entry_repo_dir: str,
    repo: dict,
    repo_paths: set[str],
    local_paths: dict[str, str],
) -> str:
    def replace_match(match: re.Match[str]) -> str:
        prefix, target, suffix, closing = match.groups()
        if not target or target.startswith(("#", "/", "http://", "https://", "mailto:", "data:", "//")):
            return match.group(0)
        path_part, sep, fragment = target.partition("#")
        decoded = urllib.parse.unquote(path_part)
        if not decoded:
            return match.group(0)
        joined = f"{entry_repo_dir}/{decoded}" if entry_repo_dir else decoded
        normalized = urllib.parse.urlparse(joined).path
        candidate = os.path.normpath(normalized).replace(os.sep, "/")
        if candidate not in repo_paths:
            return match.group(0)
        resolved = None
        if entry_repo_dir:
            prefix_with_slash = entry_repo_dir + "/"
            if candidate.startswith(prefix_with_slash):
                rel_in_entry = candidate[len(prefix_with_slash) :]
                if rel_in_entry in local_paths:
                    resolved = local_paths[rel_in_entry]
        if resolved is None:
            is_tree = any(p.startswith(candidate + "/") for p in repo_paths)
            resolved = github_tree_url(repo, candidate) if is_tree else github_blob_url(repo, candidate)
        new_target = resolved + (sep + fragment if sep else "")
        return f"{prefix}{new_target}{suffix or ''}{closing}"

    pattern = re.compile(r"(!?\[[^\]]*\]\()([^)\s]+)(\s+\"[^\"]*\")?(\))")
    return pattern.sub(replace_match, content)


def build_entry_spec_dir(
    entry_repo_dir: str,
    repo: dict,
    blobs: dict[str, dict],
) -> dict | None:
    prefix = match_prefix(entry_repo_dir + "/", repo) if entry_repo_dir else ""
    rel_dir = entry_repo_dir[len(prefix):] if prefix else entry_repo_dir
    if not rel_dir:
        return None
    return {
        "entry_rel_dir": rel_dir,
        "entry_repo_dir": entry_repo_dir,
        "md_mode": "dir_readme",
        "sibling_scope": False,
    }


def discover_specs(repo: dict, blobs: dict[str, dict], repo_paths: set[str]) -> list[dict]:
    md_blobs = [
        path
        for path, item in blobs.items()
        if path.lower().endswith((".md", ".markdown"))
        and item.get("size", 0) <= MAX_MD_BYTES
    ]
    filtered_md = [path for path in md_blobs if path_passes_filter(path, repo)]
    root_readme = None
    for path, item in blobs.items():
        if path.lower() == "readme.md" and item.get("size", 0) <= MAX_MD_BYTES:
            root_readme = path

    specs: list[dict] = []

    if repo.get("include_root_readme") and root_readme:
        specs.append(
            {
                "entry_rel_dir": "",
                "entry_repo_dir": "",
                "primary_md": root_readme,
                "extra_md": [],
                "md_mode": "root",
                "sibling_scope": True,
            }
        )

    if repo.get("md_mode") == "per_file":
        md_set = set(filtered_md)
        for path in filtered_md:
            if "/" not in path:
                continue
            parent, _, basename = path.rpartition("/")
            sibling_md = [
                other
                for other in md_blobs
                if other != path and other.rpartition("/")[0] == parent and other in md_set
            ]
            if basename.lower() == "readme.md" and sibling_md:
                continue
            specs.append(
                {
                    "entry_rel_dir": parent,
                    "entry_repo_dir": parent,
                    "primary_md": path,
                    "extra_md": [],
                    "md_mode": "per_file",
                    "sibling_scope": True,
                }
            )
        return specs

    grouped: dict[str, list[str]] = {}
    for path in filtered_md:
        prefix = match_prefix(path, repo)
        rel = path[len(prefix):] if prefix else path
        parent = rel.rpartition("/")[0]
        parts = [part for part in parent.split("/") if part]
        while parts and parts[-1].lower() in AUX_DIRS:
            parts.pop()
        entry_rel_dir = "/".join(parts)
        if not entry_rel_dir:
            continue
        grouped.setdefault(entry_rel_dir, []).append(path)

    for entry_rel_dir, md_paths in sorted(grouped.items()):
        sorted_md = sorted(md_paths)
        readme_like = [
            p for p in sorted_md if p.rpartition("/")[-1].lower() in ("readme.md", "readme.markdown")
        ]
        primary = readme_like[0] if readme_like else min(sorted_md, key=lambda p: (p.count("/"), p))
        extra_md = [p for p in sorted_md if p != primary]
        prefix = match_prefix(primary, repo)
        entry_repo_dir = f"{prefix}{entry_rel_dir}" if prefix else entry_rel_dir
        specs.append(
            {
                "entry_rel_dir": entry_rel_dir,
                "entry_repo_dir": entry_repo_dir,
                "primary_md": primary,
                "extra_md": extra_md,
                "md_mode": "dir_readme",
                "sibling_scope": False,
            }
        )
    return specs


def build_files_for_spec(
    spec: dict,
    blobs: dict[str, dict],
    repo: dict,
    entry_id: str,
    assets_dir: Path,
) -> tuple[list[dict], dict[str, str], int, list[tuple[str, Path, str]]]:
    allowed_extensions = set(TEXT_EXTENSIONS) | set(repo.get("allowed_extensions", set()))
    max_file_bytes = repo.get("max_file_bytes", DEFAULT_MAX_FILE_BYTES)
    max_entry_copy_bytes = repo.get("max_entry_copy_bytes", DEFAULT_MAX_ENTRY_COPY_BYTES)
    excluded_md = spec["md_mode"] == "per_file"

    entry_repo_dir = spec["entry_repo_dir"]
    prefix = entry_repo_dir + "/" if entry_repo_dir else ""
    candidates: list[str] = []
    for path in sorted(blobs.keys()):
        if not path.startswith(prefix) or path == spec["primary_md"]:
            continue
        rel = path[len(prefix):]
        rel_parts = rel.split("/")
        if is_hidden_or_skipped(rel_parts[:-1]):
            continue
        if spec["sibling_scope"] and len(rel_parts) > 1:
            continue
        name = rel_parts[-1]
        if name.startswith("."):
            continue
        suffix = Path(name).suffix.lower()
        if excluded_md and suffix in {".md", ".markdown"}:
            continue
        if suffix not in allowed_extensions and path not in spec.get("extra_md", []):
            continue
        if blobs[path].get("size", 0) > max_file_bytes:
            continue
        candidates.append(path)

    total_count = len(candidates)
    selected = candidates[:MAX_ENTRY_FILES]
    files_omitted = total_count > len(selected)
    files: list[dict] = []
    local_paths: dict[str, str] = {}
    jobs: list[tuple[str, Path, str]] = []
    copied_bytes = 0
    destinations_root = assets_dir / "files" / safe_segment(entry_id)

    for path in selected:
        rel = path[len(prefix):]
        size = blobs[path].get("size", 0)
        rel_parts = [safe_segment(part) for part in rel.split("/")]
        public_path = None
        if copied_bytes + size <= max_entry_copy_bytes:
            public_path = (
                f"{PUBLIC_ASSET_PREFIX}/files/{safe_segment(entry_id)}/"
                + "/".join(urllib.parse.quote(part) for part in rel_parts)
            )
            destination = destinations_root.joinpath(*rel_parts)
            jobs.append((path, destination, public_path))
            local_paths[rel] = public_path
            copied_bytes += size
        files.append(
            {
                "name": rel,
                "path": public_path,
                "size": size,
                "githubUrl": github_blob_url(repo, path),
            }
        )
    return files, local_paths, total_count, jobs


def sync_repo(
    repo: dict,
    *,
    trees_cache: Path | None,
    assets_dir: Path,
    copy_files: bool,
    skip_existing: bool,
    warnings: list[str],
) -> dict:
    tree = load_tree(repo, trees_cache)
    tree_items = tree.get("tree", [])
    blobs = {item["path"]: item for item in tree_items if item.get("type") == "blob"}
    repo_paths = {item["path"] for item in tree_items}
    specs = discover_specs(repo, blobs, repo_paths)

    def fetch_primary(spec: dict) -> str:
        content = request_text(raw_url(repo, spec["primary_md"]))
        if content is None:
            warnings.append(f"{repo['id']}: failed to fetch {spec['primary_md']}")
            return ""
        return content

    with ThreadPoolExecutor(max_workers=WORKERS) as pool:
        contents = list(pool.map(fetch_primary, specs))

    used_ids: set[str] = set()
    entries: list[dict] = []
    file_jobs: list[tuple[str, Path, str]] = []

    for spec, raw_content in zip(specs, contents):
        entry_rel_dir = spec["entry_rel_dir"]
        entry_repo_dir = spec["entry_repo_dir"]
        parts = [part for part in entry_rel_dir.split("/") if part]

        id_source = entry_repo_dir if spec["md_mode"] != "per_file" else spec["primary_md"]
        base_id = slugify(f"{repo['id']} {id_source or 'overview'}")
        entry_id = base_id
        counter = 2
        while entry_id in used_ids:
            entry_id = f"{base_id}-{counter}"
            counter += 1
        used_ids.add(entry_id)

        files, local_paths, total_file_count, jobs = build_files_for_spec(
            spec, blobs, repo, entry_id, assets_dir
        )
        file_jobs.extend(jobs)

        content = rewrite_markdown_links(
            raw_content,
            entry_repo_dir=entry_repo_dir,
            repo=repo,
            repo_paths=repo_paths,
            local_paths=local_paths,
        )

        heading = first_heading(raw_content)
        primary_name = spec["primary_md"].rpartition("/")[-1]
        stem = Path(primary_name).stem
        if heading and heading.lower() not in GENERIC_HEADINGS:
            title = heading
        elif stem and stem.lower() != "readme":
            title = prettify_name(stem)
        elif parts:
            title = prettify_name(parts[-1])
        else:
            title = heading or repo["name"]

        if spec["md_mode"] == "root" or not entry_repo_dir:
            ctf = repo.get("ctf_override") or repo["name"]
            category = repo.get("category_override") or "Forensics"
            year = None
        else:
            ctf = derive_ctf(parts, repo)
            category = infer_category(parts, repo)
            year = derive_year(entry_repo_dir)

        entries.append(
            {
                "id": entry_id,
                "repoId": repo["id"],
                "title": title,
                "ctf": clean_text(ctf),
                "year": year,
                "category": category,
                "summary": build_summary(raw_content),
                "path": entry_repo_dir or ".",
                "sourceUrl": github_tree_url(repo, entry_repo_dir) if entry_repo_dir else repo_url(repo),
                "content": content,
                "files": files,
                "fileCount": total_file_count,
                "filesOmitted": files_omitted_check(total_file_count, files),
            }
        )

    def download_file(job: tuple[str, Path, str]) -> bool:
        path, destination, _ = job
        if skip_existing and destination.exists() and destination.stat().st_size > 0:
            return True
        try:
            request = urllib.request.Request(raw_url(repo, path), headers=USER_AGENT)
            with urllib.request.urlopen(request, timeout=40) as response:
                data = response.read()
        except (urllib.error.URLError, TimeoutError, OSError):
            warnings.append(f"{repo['id']}: failed to fetch {path}")
            return False
        destination.parent.mkdir(parents=True, exist_ok=True)
        destination.write_bytes(data)
        return True

    if copy_files and file_jobs:
        with ThreadPoolExecutor(max_workers=WORKERS) as pool:
            outcomes = list(pool.map(download_file, file_jobs))
        if not all(outcomes):
            for entry in entries:
                for file_entry in entry["files"]:
                    if file_entry["path"]:
                        local = assets_dir / file_entry["path"].removeprefix(PUBLIC_ASSET_PREFIX + "/")
                        if not local.exists():
                            file_entry["path"] = None

    years = [entry["year"] for entry in entries if entry["year"]]
    group_by = "year" if years and len(years) >= max(1, len(entries) // 2) else "ctf"
    groups_map: dict[str, list[dict]] = {}
    for entry in entries:
        if group_by == "year":
            key = str(entry["year"]) if entry["year"] else "undated"
            name = str(entry["year"]) if entry["year"] else "Undated"
        else:
            key = entry["ctf"] or "Other"
            name = key
        groups_map.setdefault(f"{key}|{name}", []).append(entry)

    groups: list[dict] = []
    for key_name, group_entries in groups_map.items():
        key, name = key_name.split("|", 1)
        ordered = sorted(group_entries, key=lambda item: (item["title"].lower(), item["id"]))
        groups.append({"id": key, "name": name, "entries": ordered})
    if group_by == "year":
        def year_sort(group: dict):
            try:
                return (0, -int(group["id"]))
            except ValueError:
                return (1, 0)
        groups.sort(key=year_sort)
    else:
        groups.sort(key=lambda group: group["name"].lower())

    return {
        "id": repo["id"],
        "name": repo["name"],
        "owner": repo["owner"],
        "repo": repo["repo"],
        "url": repo_url(repo),
        "branch": repo["branch"],
        "license": repo.get("license"),
        "description": repo["description"],
        "groupBy": group_by,
        "entryCount": len(entries),
        "groups": groups,
    }


def repo_url(repo: dict) -> str:
    return f"https://github.com/{repo['owner']}/{repo['repo']}"


def files_omitted_check(total_file_count: int, files: list[dict]) -> bool:
    return total_file_count > len(files)


def prune_assets(assets_dir: Path, referenced: set[str]) -> None:
    files_root = assets_dir / "files"
    if not files_root.is_dir():
        return
    for existing in files_root.rglob("*"):
        if not existing.is_file():
            continue
        relative = existing.relative_to(assets_dir).as_posix()
        public_path = f"{PUBLIC_ASSET_PREFIX}/{relative}"
        if public_path not in referenced:
            existing.unlink()
    for directory in sorted(files_root.rglob("*"), reverse=True):
        if directory.is_dir():
            try:
                directory.rmdir()
            except OSError:
                pass


def main() -> None:
    parser = argparse.ArgumentParser(description="Sync digital forensics write-ups into RedRabbit")
    parser.add_argument("--output", type=Path, default=DEFAULT_OUT)
    parser.add_argument("--meta", type=Path, default=DEFAULT_META)
    parser.add_argument("--assets-dir", type=Path, default=DEFAULT_ASSETS)
    parser.add_argument(
        "--trees-cache",
        type=Path,
        default=None,
        help="Directory with cached GitHub tree JSON files named Owner__Repo.json",
    )
    parser.add_argument("--skip-files", action="store_true", help="Do not download attachments")
    parser.add_argument("--overwrite", action="store_true", help="Re-download existing local files")
    args = parser.parse_args()

    assets_dir: Path = args.assets_dir
    assets_dir.mkdir(parents=True, exist_ok=True)

    warnings: list[str] = []
    synced_repos: list[dict] = []
    for repo in REPOS:
        synced_repos.append(
            sync_repo(
                repo,
                trees_cache=args.trees_cache,
                assets_dir=assets_dir,
                copy_files=not args.skip_files,
                skip_existing=not args.overwrite,
                warnings=warnings,
            )
        )

    referenced = {
        file_entry["path"]
        for repo in synced_repos
        for group in repo["groups"]
        for entry in group["entries"]
        for file_entry in entry["files"]
        if file_entry.get("path")
    }
    if not args.skip_files:
        prune_assets(assets_dir, referenced)

    total_entries = sum(repo["entryCount"] for repo in synced_repos)
    scraped_at = datetime.now(timezone.utc).replace(microsecond=0).isoformat()

    data = {
        "source": {
            "name": "Digital Forensics CTF Write-ups",
            "scrapedAt": scraped_at,
            "note": (
                "Write-ups and small public attachments are synced from public GitHub "
                "repositories with attribution to their authors, including any solutions or "
                "flags the authors published. Content remains subject to each repository's "
                "license."
            ),
        },
        "assets": {"filesDir": f"{PUBLIC_ASSET_PREFIX}/files"},
        "totals": {
            "repos": len(synced_repos),
            "entries": total_entries,
            "files": len(referenced),
            "platforms": len(RESOURCES["platforms"]),
            "datasets": len(RESOURCES["datasets"]),
            "collections": len(RESOURCES["collections"]),
        },
        "repos": synced_repos,
        "resources": {
            "platforms": RESOURCES["platforms"],
            "datasets": RESOURCES["datasets"],
            "collections": RESOURCES["collections"],
            "toolkit": RESOURCES["toolkit"],
            "roadmap": RESOURCES["roadmap"],
            "priority": RESOURCES["priority"],
        },
        "warnings": warnings[:50],
    }

    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(json.dumps(data, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")

    meta = {
        "source": data["source"]["name"],
        "scrapedAt": scraped_at,
        "repos": data["totals"]["repos"],
        "entries": data["totals"]["entries"],
        "files": data["totals"]["files"],
        "platforms": data["totals"]["platforms"],
        "datasets": data["totals"]["datasets"],
        "collections": data["totals"]["collections"],
    }
    args.meta.parent.mkdir(parents=True, exist_ok=True)
    args.meta.write_text(json.dumps(meta, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")

    print(
        f"Synced forensics: {meta['repos']} repos, {meta['entries']} entries, "
        f"{meta['files']} local files -> {args.output}"
    )
    for repo in synced_repos:
        print(f"  - {repo['name']}: {repo['entryCount']} entries")
    if warnings:
        print(f"Warnings: {len(warnings)} (see catalog warnings)")


if __name__ == "__main__":
    main()
