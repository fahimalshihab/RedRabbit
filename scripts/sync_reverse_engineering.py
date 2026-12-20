#!/usr/bin/env python3
"""Sync reverse-engineering CTF write-ups and resources into the RedRabbit CTF module.

Reads public GitHub repositories through the GitHub tree API and
raw.githubusercontent.com (no repository clones, so multi-gigabyte repositories
are safe) and writes a local catalog, markdown write-ups, and small text/code
attachments under ``frontend/public/ctf/reverse-engineering/``.

Also includes the curated reverse-engineering challenge databases and GitHub
topic resources shown in the Reverse Engineering module.
"""
from __future__ import annotations

import argparse
import json
import os
import re
import shutil
import time
import urllib.error
import urllib.parse
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DEFAULT_OUT = ROOT / "frontend" / "public" / "ctf" / "reverse-engineering.json"
DEFAULT_META = ROOT / "frontend" / "public" / "ctf" / "reverse-engineering-meta.json"
DEFAULT_ASSETS = ROOT / "frontend" / "public" / "ctf" / "reverse-engineering"
PUBLIC_ASSET_PREFIX = "/ctf/reverse-engineering"

MAX_MD_BYTES = 1_500_000
MAX_FILE_BYTES = 512 * 1024
MAX_ENTRY_FILES = 30
MAX_ENTRY_COPY_BYTES = 2 * 1024 * 1024
MAX_FILES_PER_ENTRY_LIST = 30
SUMMARY_LIMIT = 240
WORKERS = 12

USER_AGENT = {"User-Agent": "RedRabbit-RE-Catalog/1.0 (+local learning platform)"}

SKIP_DIRS = {
    ".git",
    ".github",
    ".svn",
    ".hg",
    "node_modules",
    "__pycache__",
    "target",
    "dist",
    "build",
    ".venv",
    "venv",
    "vendor",
    "lib",
    ".idea",
    ".vscode",
}

AUX_DIRS = {"solver", "solution", "solutions", "solve", "src", "writeup", "writeups"}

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
    ".sage",
    ".sol",
    ".v",
    ".sv",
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
    ".kt",
    ".swift",
    ".m",
    ".mm",
    ".r",
    ".d",
    ".zig",
    ".nim",
    ".pas",
}

NON_REVERSE_CATEGORIES = {
    "pwn",
    "web",
    "crypto",
    "cryptography",
    "forensics",
    "stego",
    "steganography",
    "osint",
    "bash",
    "misc",
    "blockchain",
    "ai",
    "boot2root",
    "android",
    "hardware",
    "programming",
    "jail",
    "misc-jail",
    "tryhackme",
    "web exploitation",
    "cryptography",
}

REVERSE_CATEGORIES = {"rev", "reverse", "reversing", "re", "reversing/"}

YEAR_PART_RE = re.compile(r"^((?:19|20)\d{2})(?:[-_ ].*)?$")

REPOS = [
    {
        "id": "kasimir123-ctfwriteups",
        "name": "Kasimir123 CTF WriteUps",
        "owner": "Kasimir123",
        "repo": "CTFWriteUps",
        "branch": "main",
        "license": None,
        "description": "CTF write-ups organized by event date, covering reverse engineering, misc, and more.",
        "ctf_override": None,
    },
    {
        "id": "deffreustheda-ctf",
        "name": "DeffreusTheda CTF — Reverse Engineering",
        "owner": "DeffreusTheda",
        "repo": "CTF",
        "branch": "maint",
        "license": "GPL-3.0",
        "description": "The Reverse Engineering section of DeffreusTheda's CTF write-up collection.",
        "include_prefixes": ["Reverse Engineering/"],
    },
    {
        "id": "against-all-odds-07-reverse-engineering-writeups",
        "name": "Against-All-Odds-07 Reverse Engineering Writeups",
        "owner": "Against-All-Odds-07",
        "repo": "reverse-engineering-writeups",
        "branch": "main",
        "license": "MIT",
        "description": "Hack The Box, TryHackMe, and picoCTF reverse-engineering write-ups.",
        "ctf_prefix_map": {
            "HTB-": "Hack The Box",
            "THM-": "TryHackMe",
            "picoCTF-": "picoCTF",
        },
    },
    {
        "id": "konatabrk-ctf-writeups",
        "name": "konatabrk CTF Write-ups",
        "owner": "konatabrk",
        "repo": "ctf-writeups",
        "branch": "master",
        "license": "GPL-3.0",
        "description": "CTF write-ups grouped by year, including reverse-engineering challenges.",
        "ctf_index": 1,
        "exclude_categories": NON_REVERSE_CATEGORIES,
    },
    {
        "id": "bytebandits-writeups",
        "name": "ByteBandits Writeups",
        "owner": "bytebandits",
        "repo": "writeups",
        "branch": "master",
        "license": None,
        "description": "ByteBandits team CTF write-ups (reverse-engineering entries filtered).",
        "include_categories": {"rev", "reverse", "reversing", "re"},
        "strip_last_dir": True,
        "author_last": True,
    },
    {
        "id": "frigidsec-ctfwriteups",
        "name": "FrigidSec CTFWriteups",
        "owner": "FrigidSec",
        "repo": "CTFWriteups",
        "branch": "master",
        "license": "MIT",
        "description": "FrigidSec team CTF write-ups (reverse-engineering entries filtered).",
        "exclude_categories": NON_REVERSE_CATEGORIES,
    },
    {
        "id": "naivenom-reversing-list",
        "name": "naivenom Reversing List",
        "owner": "naivenom",
        "repo": "reversing-list",
        "branch": "master",
        "license": "GPL-3.0",
        "description": "Curated list of reverse-engineering write-ups and malware analysis notes.",
    },
    {
        "id": "senorgpt-ctf-crackmes-one",
        "name": "senorGPT CTF crackmes.one",
        "owner": "senorGPT",
        "repo": "CTF_crackmes.one",
        "branch": "main",
        "license": None,
        "description": "Solutions for crackmes.one challenges.",
        "ctf_override": "crackmes.one",
        "category_override": "Crackme",
        "exclude_prefixes": ["_template", "_typora", "_relib"],
    },
    {
        "id": "moriartyputh-crackmes-writeup",
        "name": "MoriartyPuth Labs Crackmes WriteUp",
        "owner": "MoriartyPuth-Labs",
        "repo": "Crackmes-WriteUp",
        "branch": "main",
        "license": None,
        "description": "Crackme lab write-ups including the Lack Level Series.",
        "category_override": "Crackme",
    },
    {
        "id": "0xmalcore-reverse-engineering-writeups",
        "name": "0xMalCore Reverse Engineering Writeups",
        "owner": "0xMalCore",
        "repo": "reverse-engineering-writeups",
        "branch": "main",
        "license": "NOASSERTION",
        "description": "Crackme reverse-engineering write-ups.",
        "ctf_override": "crackmes",
        "category_override": "Crackme",
    },
    {
        "id": "shadowstrike-labs-reverse-engineering",
        "name": "ShadowStrike Labs Reverse Engineering",
        "owner": "ShadowStrike-Labs",
        "repo": "reverse-engineering",
        "branch": "main",
        "license": None,
        "description": "Crackme and malware-analysis reverse-engineering write-ups.",
        "ctf_override": "ShadowStrike Labs",
    },
    {
        "id": "securityinnovation-ctf-writeups",
        "name": "Security Innovation CTF Writeups",
        "owner": "SecurityInnovation",
        "repo": "ctf-writeups",
        "branch": "main",
        "license": None,
        "description": "Hack The Box Business CTF write-ups.",
        "ctf_override": "Hack The Box BusinessCTF 2025",
        "category_override": "Reverse Engineering",
    },
]

RESOURCES = {
    "databases": [
        {
            "id": "crackmes-one",
            "name": "crackmes.one",
            "url": "https://crackmes.one/",
            "kind": "Challenge database",
            "description": (
                "Community database of crackme challenges for reverse engineering practice, "
                "with downloadable binaries and difficulty ratings."
            ),
        },
        {
            "id": "challenges-re",
            "name": "challenges.re",
            "url": "https://challenges.re/",
            "kind": "Challenge database",
            "description": (
                "Dennis Yurichev's collection of reverse-engineering challenges and exercises, "
                "many with detailed solutions."
            ),
        },
        {
            "id": "z0fcourse-reverse-engineering",
            "name": "Z0F Course — Reverse Engineering",
            "url": "https://github.com/0xZ0F/Z0FCourse_ReverseEngineering",
            "kind": "Course",
            "description": (
                "Hands-on reverse-engineering course covering binary basics, assembly, tools, "
                "reversing techniques, DLLs, and Windows internals (AGPL-3.0)."
            ),
        },
        {
            "id": "radare2-extras",
            "name": "radare2-extras",
            "url": "https://github.com/radareorg/radare2-extras",
            "kind": "Tooling",
            "description": (
                "Extra plugins and utilities for the radare2 reverse-engineering framework "
                "(LGPL-3.0)."
            ),
        },
        {
            "id": "angr-doc",
            "name": "angr-doc",
            "url": "https://github.com/angr/angr-doc",
            "kind": "Documentation",
            "description": (
                "Documentation, examples, and papers for angr, the binary analysis platform "
                "(BSD-2-Clause, archived repository)."
            ),
        },
        {
            "id": "mytechnotalent-reverse-engineering",
            "name": "mytechnotalent Reverse-Engineering",
            "url": "https://github.com/mytechnotalent/Reverse-Engineering",
            "kind": "Course",
            "description": (
                "Reverse-engineering tutorial repository with x86 and x64 examples and "
                "debugging walkthroughs (Apache-2.0)."
            ),
        },
    ],
    "topics": [
        {
            "id": "gh-topic-reverse-engineering",
            "name": "reverse-engineering",
            "url": "https://github.com/topics/reverse-engineering",
            "description": "GitHub repositories tagged with the reverse-engineering topic.",
        },
        {
            "id": "gh-topic-ctf-reversing",
            "name": "ctf-reversing",
            "url": "https://github.com/topics/ctf-reversing",
            "description": "CTF reversing tooling, write-ups, and challenge repositories.",
        },
        {
            "id": "gh-topic-crackme",
            "name": "crackme",
            "url": "https://github.com/topics/crackme",
            "description": "Crackme challenges and crackme solutions.",
        },
        {
            "id": "gh-topic-binary-analysis",
            "name": "binary-analysis",
            "url": "https://github.com/topics/binary-analysis",
            "description": "Binary analysis frameworks, plugins, and notes.",
        },
        {
            "id": "gh-topic-reverse-engineering-challenges",
            "name": "reverse-engineering-challenges",
            "url": "https://github.com/topics/reverse-engineering-challenges",
            "description": "Practice challenges for reverse engineering.",
        },
        {
            "id": "gh-topic-ctf-writeups",
            "name": "ctf-writeups",
            "url": "https://github.com/topics/ctf-writeups",
            "description": "Community CTF write-up collections.",
        },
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
    text = re.sub(r"[_-]+", " ", value).strip()
    return clean_text(text) or value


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
    for line in content.splitlines():
        match = re.match(r"^#\s+(.+?)\s*#*$", line.strip())
        if match:
            text = clean_text(match.group(1))
            text = re.sub(r"!\[([^\]]*)\]\([^)]*\)", r"\1", text)
            text = re.sub(r"\[([^\]]*)\]\([^)]*\)", r"\1", text)
            text = re.sub(r"[`*_~]", "", text).strip()
            return text
    return ""


def build_summary(content: str) -> str:
    lines: list[str] = []
    in_code = False
    for raw_line in content.splitlines():
        line = raw_line.strip()
        if line.startswith("```"):
            in_code = not in_code
            continue
        if in_code or not line:
            continue
        if line.startswith(("#", "|", ">")):
            continue
        if re.match(r"^\*\*(Category|Points|Solves|Description|Author|Flag):", line, re.I):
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


def normalize_entry_dir(path: str, repo: dict) -> tuple[str, str | None]:
    """Return (entry_rel_dir, author) using the repo's include prefix as base."""
    prefix = ""
    for candidate in repo.get("include_prefixes", []):
        if path.startswith(candidate):
            prefix = candidate
            break
    rel = path[len(prefix):] if prefix else path
    parent = rel.rsplit("/", 1)[0] if "/" in rel else ""
    parts = [part for part in parent.split("/") if part]
    author = None
    if repo.get("strip_last_dir") and len(parts) > 1:
        author = parts[-1]
        parts = parts[:-1]
    while parts and parts[-1].lower() in AUX_DIRS:
        parts.pop()
    return "/".join(parts), author


def derive_year(*values: str) -> int | None:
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


def derive_ctf(parts: list[str], repo: dict, title: str) -> str:
    if repo.get("ctf_override"):
        return repo["ctf_override"]
    prefix_map = repo.get("ctf_prefix_map")
    if prefix_map and parts:
        first = parts[0]
        for prefix, name in prefix_map.items():
            if first.lower().startswith(prefix.lower()):
                return name
    ctf_index = repo.get("ctf_index")
    if ctf_index is not None and len(parts) > ctf_index:
        return parts[ctf_index]
    if parts:
        return parts[0]
    return repo["name"]


def infer_category(parts: list[str], repo: dict) -> str:
    if repo.get("category_override"):
        return repo["category_override"]
    for part in parts:
        lower = part.lower()
        if lower in REVERSE_CATEGORIES or "reverse" in lower or lower in {"rev", "re"}:
            return "Reverse Engineering"
        if "crackme" in lower:
            return "Crackme"
        if "malware" in lower:
            return "Malware Analysis"
        if lower in NON_REVERSE_CATEGORIES:
            return part.title()
    return "Reverse Engineering"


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
        try:
            rel_in_entry = candidate[len(entry_repo_dir) + 1 :]
        except Exception:
            rel_in_entry = None
        resolved = None
        if rel_in_entry and rel_in_entry in local_paths:
            resolved = local_paths[rel_in_entry]
        if resolved is None:
            is_tree = any(p.startswith(candidate + "/") for p in repo_paths)
            resolved = github_tree_url(repo, candidate) if is_tree else github_blob_url(repo, candidate)
        new_target = resolved + (sep + fragment if sep else "")
        return f"{prefix}{new_target}{suffix or ''}{closing}"

    pattern = re.compile(r"(!?\[[^\]]*\]\()([^)\s]+)(\s+\"[^\"]*\")?(\))")
    return pattern.sub(replace_match, content)


def select_attachment_candidates(
    entry_repo_dir: str,
    blobs: dict[str, dict],
    primary_md: str,
    extra_md: list[str],
) -> list[str]:
    candidates: list[str] = []
    prefix = entry_repo_dir + "/" if entry_repo_dir else ""
    for path in sorted(blobs.keys()):
        if not path.startswith(prefix):
            continue
        if path == primary_md:
            continue
        rel = path[len(prefix):]
        if is_hidden_or_skipped(rel.split("/")[:-1]):
            continue
        name = rel.rsplit("/", 1)[-1]
        if name.startswith("."):
            continue
        suffix = Path(name).suffix.lower()
        if suffix not in TEXT_EXTENSIONS and path not in extra_md:
            continue
        if blobs[path].get("size", 0) > MAX_FILE_BYTES:
            continue
        candidates.append(path)
    return candidates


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

    grouped: dict[str, list[str]] = {}
    authors_by_dir: dict[str, str | None] = {}
    for path, item in blobs.items():
        if not path.lower().endswith((".md", ".markdown")):
            continue
        if item.get("size", 0) > MAX_MD_BYTES:
            continue
        if not path_passes_filter(path, repo):
            continue
        entry_rel_dir, author = normalize_entry_dir(path, repo)
        if not entry_rel_dir:
            continue
        grouped.setdefault(entry_rel_dir, []).append(path)
        if author and entry_rel_dir not in authors_by_dir:
            authors_by_dir[entry_rel_dir] = author

    entry_specs: list[dict] = []
    for entry_rel_dir, md_paths in grouped.items():
        md_paths_sorted = sorted(md_paths)
        readme_like = [
            p for p in md_paths_sorted if p.rsplit("/", 1)[-1].lower() in ("readme.md", "readme.markdown")
        ]
        primary = readme_like[0] if readme_like else min(md_paths_sorted, key=lambda p: (p.count("/"), p))
        extra_md = [p for p in md_paths_sorted if p != primary]
        prefix = ""
        for candidate in repo.get("include_prefixes", []):
            if primary.startswith(candidate):
                prefix = candidate
                break
        entry_repo_dir = f"{prefix}{entry_rel_dir}" if prefix else entry_rel_dir
        entry_specs.append(
            {
                "entry_rel_dir": entry_rel_dir,
                "entry_repo_dir": entry_repo_dir,
                "primary_md": primary,
                "extra_md": extra_md,
                "author": authors_by_dir.get(entry_rel_dir),
            }
        )

    def fetch_primary(spec: dict) -> str:
        content = request_text(raw_url(repo, spec["primary_md"]))
        if content is None:
            warnings.append(f"{repo['id']}: failed to fetch {spec['primary_md']}")
            return ""
        return content

    with ThreadPoolExecutor(max_workers=WORKERS) as pool:
        contents = list(pool.map(fetch_primary, entry_specs))

    used_ids: set[str] = set()
    entries: list[dict] = []
    file_jobs: list[tuple[dict, str, Path, str]] = []

    for spec, raw_content in zip(entry_specs, contents):
        entry_rel_dir = spec["entry_rel_dir"]
        entry_repo_dir = spec["entry_repo_dir"]
        parts = [part for part in entry_rel_dir.split("/") if part]

        base_id = slugify(f"{repo['id']} {entry_rel_dir}")
        entry_id = base_id
        counter = 2
        while entry_id in used_ids:
            entry_id = f"{base_id}-{counter}"
            counter += 1
        used_ids.add(entry_id)

        files: list[dict] = []
        local_paths: dict[str, str] = {}
        total_file_count = 0
        files_omitted = False
        destinations_root = assets_dir / "files" / safe_segment(entry_id)

        attachment_candidates = select_attachment_candidates(
            entry_repo_dir, blobs, spec["primary_md"], spec["extra_md"]
        )
        total_file_count = len(attachment_candidates)
        selected = attachment_candidates[:MAX_FILES_PER_ENTRY_LIST]
        files_omitted = total_file_count > len(selected)
        copied_bytes = 0

        for path in selected:
            rel = path[len(entry_repo_dir) + 1 :]
            size = blobs[path].get("size", 0)
            rel_parts = [safe_segment(part) for part in rel.split("/")]
            public_path: str | None = None
            if copied_bytes + size <= MAX_ENTRY_COPY_BYTES:
                public_path = (
                    f"{PUBLIC_ASSET_PREFIX}/files/{safe_segment(entry_id)}/"
                    + "/".join(urllib.parse.quote(part) for part in rel_parts)
                )
                destination = destinations_root.joinpath(*rel_parts)
                file_jobs.append((spec, path, destination, public_path))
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

        content = rewrite_markdown_links(
            raw_content,
            entry_repo_dir=entry_repo_dir,
            repo=repo,
            repo_paths=repo_paths,
            local_paths=local_paths,
        )

        heading = first_heading(raw_content)
        primary_name = spec["primary_md"].rsplit("/", 1)[-1]
        stem = Path(primary_name).stem
        generic_heads = {"writeup", "write-up", "write up", "solution", "readme", "writeups"}
        if heading and heading.lower() not in generic_heads:
            title = heading
        elif stem and stem.lower() != "readme":
            title = prettify_name(stem)
        else:
            title = prettify_name(parts[-1] if parts else repo["name"])

        year = derive_year(entry_repo_dir)
        ctf = derive_ctf(parts, repo, title)
        category = infer_category(parts, repo)
        author = spec.get("author")

        entries.append(
            {
                "id": entry_id,
                "repoId": repo["id"],
                "title": title,
                "ctf": clean_text(ctf),
                "year": year,
                "category": category,
                "authors": [author] if author else [],
                "summary": build_summary(raw_content),
                "path": entry_repo_dir,
                "sourceUrl": github_tree_url(repo, entry_repo_dir),
                "content": content,
                "files": files,
                "fileCount": total_file_count,
                "filesOmitted": files_omitted,
            }
        )

    def download_file(job: tuple[dict, str, Path, str]) -> bool:
        spec, path, destination, _ = job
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
                    if file_entry["path"] and not (assets_dir / file_entry["path"].removeprefix(PUBLIC_ASSET_PREFIX + "/")).exists():
                        file_entry["path"] = None

    years = [entry["year"] for entry in entries if entry["year"]]
    group_by = "year" if years and len(years) >= max(1, len(entries) // 2) else "ctf"
    group_key_field = "year" if group_by == "year" else "ctf"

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
        "url": f"https://github.com/{repo['owner']}/{repo['repo']}",
        "branch": repo["branch"],
        "license": repo.get("license"),
        "description": repo["description"],
        "groupBy": group_by,
        "entryCount": len(entries),
        "groups": groups,
    }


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
    parser = argparse.ArgumentParser(description="Sync reverse-engineering write-ups into RedRabbit")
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
    for index, repo in enumerate(REPOS):
        if index:
            time.sleep(0.2)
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
            "name": "Reverse Engineering CTF Write-ups",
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
            "databases": len(RESOURCES["databases"]),
            "topics": len(RESOURCES["topics"]),
        },
        "repos": synced_repos,
        "resources": RESOURCES,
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
        "databases": data["totals"]["databases"],
        "topics": data["totals"]["topics"],
    }
    args.meta.parent.mkdir(parents=True, exist_ok=True)
    args.meta.write_text(json.dumps(meta, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")

    print(
        f"Synced reverse engineering: {meta['repos']} repos, {meta['entries']} entries, "
        f"{meta['files']} local files -> {args.output}"
    )
    for repo in synced_repos:
        print(f"  - {repo['name']}: {repo['entryCount']} entries")
    if warnings:
        print(f"Warnings: {len(warnings)} (see catalog warnings)")


if __name__ == "__main__":
    main()
