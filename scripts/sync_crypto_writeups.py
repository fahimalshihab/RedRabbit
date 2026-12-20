#!/usr/bin/env python3
"""Sync community cryptography writeup repositories into the RedRabbit CTF module.

Reads markdown writeups, public challenge files, and attack toolkit scripts from
public GitHub repositories into local static assets under
``frontend/public/ctf/crypto-writeups/``. Content is copied as published by the
repository authors, with attribution.
"""
from __future__ import annotations

import argparse
import json
import re
import shutil
import subprocess
import tempfile
import urllib.parse
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DEFAULT_OUT = ROOT / "frontend" / "public" / "ctf" / "crypto-writeups.json"
DEFAULT_META = ROOT / "frontend" / "public" / "ctf" / "crypto-writeups-meta.json"
DEFAULT_ASSETS = ROOT / "frontend" / "public" / "ctf" / "crypto-writeups"
PUBLIC_ASSET_PREFIX = "/ctf/crypto-writeups"

MAX_FILES_PER_ENTRY = 120
MAX_FILE_BYTES = 2 * 1024 * 1024
MAX_ENTRY_COPY_BYTES = 8 * 1024 * 1024
SUMMARY_LIMIT = 240

REPOS = [
    {
        "id": "pcw109550-write-up",
        "name": "pcw109550 Write-ups",
        "owner": "pcw109550",
        "repoUrl": "https://github.com/pcw109550/write-up",
        "cloneUrl": "https://github.com/pcw109550/write-up.git",
        "kind": "writeups",
        "description": (
            "Personal CTF write-ups by pcw109550, mostly cryptography and blockchain."
        ),
    },
    {
        "id": "sonickun-ctf-crypto-writeups",
        "name": "sonickun CTF Crypto Writeups",
        "owner": "sonickun",
        "repoUrl": "https://github.com/sonickun/ctf-crypto-writeups",
        "cloneUrl": "https://github.com/sonickun/ctf-crypto-writeups.git",
        "kind": "writeups",
        "description": (
            "Japanese-language write-ups for CTF cryptography challenges by sonickun."
        ),
    },
    {
        "id": "valardragon-ctf-crypto",
        "name": "ValarDragon CTF-Crypto",
        "owner": "ValarDragon",
        "repoUrl": "https://github.com/ValarDragon/CTF-Crypto",
        "cloneUrl": "https://github.com/ValarDragon/CTF-Crypto.git",
        "kind": "toolkit",
        "description": (
            "Scripts and notes for common cryptography attacks in CTFs "
            "(RSA, Diffie-Hellman, pairings, AES)."
        ),
    },
]

SKIP_DIRS = {".git", ".svn", ".hg", "__pycache__", "node_modules"}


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


def git_commit(path: Path) -> str | None:
    try:
        result = subprocess.run(
            ["git", "-C", str(path), "rev-parse", "HEAD"],
            check=True,
            capture_output=True,
            text=True,
        )
    except (OSError, subprocess.CalledProcessError):
        return None
    return result.stdout.strip() or None


def git_branch(path: Path) -> str:
    try:
        result = subprocess.run(
            ["git", "-C", str(path), "rev-parse", "--abbrev-ref", "HEAD"],
            check=True,
            capture_output=True,
            text=True,
        )
        branch = result.stdout.strip()
        return branch or "main"
    except (OSError, subprocess.CalledProcessError):
        return "main"


def clone_repo(repo_url: str, destination: Path) -> None:
    subprocess.run(
        ["git", "clone", "--depth", "1", repo_url, str(destination)],
        check=True,
        capture_output=True,
        text=True,
    )


def iter_repo_files(base: Path) -> list[Path]:
    found: list[Path] = []
    for path in base.rglob("*"):
        if any(part in SKIP_DIRS for part in path.relative_to(base).parts):
            continue
        if path.is_file() and not path.is_symlink():
            found.append(path)
    return sorted(found, key=lambda item: item.as_posix().lower())


def first_heading(content: str) -> str:
    for line in content.splitlines():
        match = re.match(r"^#\s+(.+?)\s*#*$", line.strip())
        if match:
            return clean_text(match.group(1))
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
        if line.startswith("#") or line.startswith("|") or line.startswith(">"):
            continue
        if line.startswith("**Category:") or line.startswith("**Points:") or line.startswith("**Solves:"):
            continue
        if line.startswith("## Other write-ups") or line.startswith("## Write-up"):
            break
        text = re.sub(r"!\[[^\]]*\]\([^)]*\)", "", line)
        text = re.sub(r"\[([^\]]*)\]\([^)]*\)", r"\1", text)
        text = re.sub(r"[`*_~#]", "", text).strip()
        if text and text.upper() != "TODO":
            lines.append(text)
        if len(" ".join(lines)) >= SUMMARY_LIMIT:
            break
    summary = clean_text(" ".join(lines))
    if len(summary) > SUMMARY_LIMIT:
        summary = summary[: SUMMARY_LIMIT - 1].rstrip() + "…"
    return summary


def parse_pcw_metadata(content: str) -> tuple[str | None, int | None, int | None, str | None]:
    subtitle = None
    category = None
    points = None
    solves = None
    for raw_line in content.splitlines():
        line = raw_line.strip()
        if line.startswith("### "):
            subtitle = clean_text(line[4:])
            break
    if subtitle:
        match = re.search(r"\b(crypto|blockchain|reversing|misc|pwn|web|forensics|hardware)\b\s+(\d+)", subtitle, re.I)
        if match:
            category = match.group(1).capitalize()
            points = int(match.group(2))
        solves_match = re.search(r"(\d+)\s+solves?\b", subtitle, re.I)
        if solves_match:
            solves = int(solves_match.group(1))
    return subtitle, points, solves, category


def parse_sonickun_metadata(content: str) -> tuple[int | None, int | None, str | None]:
    points = solves = None
    category = None
    for line in content.splitlines():
        cleaned = line.strip()
        if cleaned.startswith("**Category:**"):
            category = clean_text(cleaned.split("**Category:**", 1)[1]) or None
        elif cleaned.startswith("**Points:**"):
            match = re.search(r"\d+", cleaned)
            if match:
                points = int(match.group(0))
        elif cleaned.startswith("**Solves:**"):
            match = re.search(r"\d+", cleaned)
            if match:
                solves = int(match.group(0))
    return points, solves, category


def rewrite_markdown_links(
    content: str,
    *,
    entry_dir: Path,
    repo_root: Path,
    repo_url: str,
    branch: str,
    file_local_paths: dict[str, str],
) -> str:
    def github_blob(path: Path) -> str:
        rel = path.relative_to(repo_root).as_posix()
        return f"{repo_url}/blob/{branch}/{urllib.parse.quote(rel)}"

    def replace_match(match: re.Match[str]) -> str:
        prefix, target, suffix, closing = match.groups()
        if not target or target.startswith(("#", "/", "http://", "https://", "mailto:", "data:", "//")):
            return match.group(0)
        path_part, sep, fragment = target.partition("#")
        decoded = urllib.parse.unquote(path_part)
        if not decoded:
            return match.group(0)
        candidate = (entry_dir / decoded).resolve()
        try:
            candidate.relative_to(repo_root)
        except ValueError:
            return match.group(0)
        if not candidate.is_file():
            return match.group(0)
        if candidate.name.lower() == "readme.md" and candidate.parent == entry_dir:
            return match.group(0)
        try:
            rel_in_entry = candidate.relative_to(entry_dir).as_posix()
        except ValueError:
            rel_in_entry = None
        resolved = None
        if rel_in_entry is not None and rel_in_entry in file_local_paths:
            resolved = file_local_paths[rel_in_entry]
        if resolved is None:
            resolved = github_blob(candidate)
        new_target = resolved + (sep + fragment if sep else "")
        return f"{prefix}{new_target}{suffix or ''}{closing}"

    pattern = re.compile(r"(!?\[[^\]]*\]\()([^)\s]+)(\s+\"[^\"]*\")?(\))")
    return pattern.sub(replace_match, content)


def entry_files(
    entry_dir: Path,
    repo_root: Path,
    entry_id: str,
    assets_dir: Path,
    *,
    copy_files: bool,
    skip_existing: bool,
    repo_url: str,
    branch: str,
    recursive: bool = True,
) -> tuple[list[dict], dict[str, str], int, bool]:
    if recursive:
        all_files = iter_repo_files(entry_dir)
    else:
        all_files = sorted(
            [
                child
                for child in entry_dir.iterdir()
                if child.is_file() and not child.is_symlink() and not child.name.startswith(".")
            ],
            key=lambda item: item.as_posix().lower(),
        )
    candidates = [
        path
        for path in all_files
        if not (path.parent == entry_dir and path.name.lower() == "readme.md")
        and not path.name.startswith(".")
    ]
    total_count = len(candidates)
    if total_count > MAX_FILES_PER_ENTRY:
        return [], {}, total_count, True

    destination_root = assets_dir / "files" / safe_segment(entry_id)
    files: list[dict] = []
    local_paths: dict[str, str] = {}
    copied_bytes = 0

    for path in candidates:
        rel = path.relative_to(entry_dir).as_posix()
        size = path.stat().st_size
        github_url = f"{repo_url}/blob/{branch}/{urllib.parse.quote(path.relative_to(repo_root).as_posix())}"
        public_path: str | None = None
        if size <= MAX_FILE_BYTES and copied_bytes + size <= MAX_ENTRY_COPY_BYTES:
            rel_parts = [safe_segment(part) for part in path.relative_to(entry_dir).parts]
            destination = destination_root.joinpath(*rel_parts)
            if copy_files:
                already_present = destination.exists() and destination.stat().st_size > 0
                if not (skip_existing and already_present):
                    destination.parent.mkdir(parents=True, exist_ok=True)
                    shutil.copyfile(path, destination)
            public_path = (
                f"{PUBLIC_ASSET_PREFIX}/files/{safe_segment(entry_id)}/"
                + "/".join(urllib.parse.quote(part) for part in rel_parts)
            )
            copied_bytes += size
            local_paths[rel] = public_path
        else:
            local_paths[rel] = github_url
        files.append(
            {
                "name": rel,
                "path": public_path,
                "size": size,
                "githubUrl": github_url,
            }
        )

    return files, local_paths, total_count, False


def build_entry(
    *,
    entry_dir: Path,
    repo_root: Path,
    repo: dict,
    branch: str,
    assets_dir: Path,
    used_ids: set[str],
    copy_files: bool,
    skip_existing: bool,
    heading_override: str | None = None,
    toolkit: bool = False,
    recursive_files: bool = True,
) -> dict:
    readme = None
    for candidate in entry_dir.iterdir():
        if candidate.is_file() and candidate.name.lower() == "readme.md":
            readme = candidate
            break
    raw_content = readme.read_text(encoding="utf-8", errors="ignore") if readme else ""

    rel_dir = entry_dir.relative_to(repo_root).as_posix()
    base_id = slugify(f"{repo['id']} {rel_dir if rel_dir != '.' else 'overview'}")
    entry_id = base_id
    counter = 2
    while entry_id in used_ids:
        entry_id = f"{base_id}-{counter}"
        counter += 1
    used_ids.add(entry_id)

    files, local_paths, total_file_count, files_omitted = entry_files(
        entry_dir,
        repo_root,
        entry_id,
        assets_dir,
        copy_files=copy_files,
        skip_existing=skip_existing,
        repo_url=repo["repoUrl"],
        branch=branch,
        recursive=recursive_files,
    )
    content = rewrite_markdown_links(
        raw_content,
        entry_dir=entry_dir,
        repo_root=repo_root,
        repo_url=repo["repoUrl"],
        branch=branch,
        file_local_paths=local_paths,
    )

    heading = first_heading(raw_content)
    title = heading_override or (heading or clean_text(rel_dir.replace("_", " ").replace("-", " ")))

    year = 0
    ctf = ""
    category = None
    points = None
    solves = None
    subtitle = None

    if toolkit:
        ctf = "Toolkit"
        category = "Attack scripts"
        if rel_dir in ("", "."):
            title = heading or "CTF-Crypto Overview"
        else:
            title = rel_dir.split("/")[0]
    else:
        for part in entry_dir.relative_to(repo_root).parts:
            if part.isdigit():
                year = int(part)
                break
        parts = entry_dir.relative_to(repo_root).parts
        if len(parts) >= 2 and parts[1] and not parts[1].isdigit():
            ctf = parts[1]
        if heading and " : " in heading:
            before, after = heading.split(" : ", 1)
            if repo["id"].startswith("sonickun") and after.strip():
                title = after.strip()
                ctf = before.strip() or ctf
            else:
                title = heading
        elif heading:
            title = re.sub(r"\s+write-?up\s*$", "", heading, flags=re.I).strip() or heading
        subtitle, s_points, s_solves, s_category = parse_pcw_metadata(raw_content)
        points, solves, category = s_points, s_solves, s_category
        if repo["id"].startswith("sonickun"):
            k_points, k_solves, k_category = parse_sonickun_metadata(raw_content)
            points = k_points if k_points is not None else points
            solves = k_solves if k_solves is not None else solves
            category = k_category or category
        if not ctf:
            ctf = "Unknown CTF"
        if not category:
            category = "Crypto"

    if rel_dir in ("", "."):
        source_url = repo["repoUrl"]
    else:
        source_url = f"{repo['repoUrl']}/tree/{branch}/{urllib.parse.quote(rel_dir)}"

    return {
        "id": entry_id,
        "repoId": repo["id"],
        "title": title,
        "ctf": clean_text(ctf) if ctf else "",
        "year": year,
        "category": category or "Crypto",
        "points": points,
        "solves": solves,
        "subtitle": subtitle,
        "summary": build_summary(raw_content),
        "path": rel_dir,
        "sourceUrl": source_url,
        "content": content,
        "files": files,
        "fileCount": total_file_count,
        "filesOmitted": files_omitted,
    }


def build_writeup_repo(repo: dict, repo_root: Path, assets_dir: Path, *, copy_files: bool, skip_existing: bool) -> dict:
    branch = git_branch(repo_root)
    used_ids: set[str] = set()
    entries: list[dict] = []

    readme_paths = [
        path
        for path in iter_repo_files(repo_root)
        if path.name.lower() == "readme.md" and path.parent != repo_root
    ]
    for readme in sorted(readme_paths, key=lambda item: item.as_posix().lower()):
        entry = build_entry(
            entry_dir=readme.parent,
            repo_root=repo_root,
            repo=repo,
            branch=branch,
            assets_dir=assets_dir,
            used_ids=used_ids,
            copy_files=copy_files,
            skip_existing=skip_existing,
        )
        entries.append(entry)

    by_year: dict[int, list[dict]] = {}
    for entry in entries:
        by_year.setdefault(entry["year"], []).append(entry)

    groups: list[dict] = []
    for year in sorted(by_year.keys(), reverse=True):
        ordered = sorted(
            by_year[year],
            key=lambda item: (item["ctf"].lower(), item["title"].lower(), item["id"]),
        )
        groups.append(
            {
                "id": str(year) if year else "undated",
                "name": str(year) if year else "Undated",
                "entries": ordered,
            }
        )

    return {
        "id": repo["id"],
        "name": repo["name"],
        "owner": repo["owner"],
        "url": repo["repoUrl"],
        "kind": repo["kind"],
        "description": repo["description"],
        "branch": branch,
        "commit": git_commit(repo_root),
        "groups": groups,
    }


def build_toolkit_repo(repo: dict, repo_root: Path, assets_dir: Path, *, copy_files: bool, skip_existing: bool) -> dict:
    branch = git_branch(repo_root)
    used_ids: set[str] = set()
    entries: list[dict] = []

    root_readme = None
    for candidate in repo_root.iterdir():
        if candidate.is_file() and candidate.name.lower() == "readme.md":
            root_readme = candidate
            break
    if root_readme is not None:
        entries.append(
            build_entry(
                entry_dir=repo_root,
                repo_root=repo_root,
                repo=repo,
                branch=branch,
                assets_dir=assets_dir,
                used_ids=used_ids,
                copy_files=copy_files,
                skip_existing=skip_existing,
                toolkit=True,
                recursive_files=False,
            )
        )

    topic_dirs = sorted(
        [
            child
            for child in repo_root.iterdir()
            if child.is_dir()
            and child.name not in SKIP_DIRS
            and not child.name.startswith(".")
            and any(iter_repo_files(child))
        ],
        key=lambda item: item.name.lower(),
    )
    for topic in topic_dirs:
        entries.append(
            build_entry(
                entry_dir=topic,
                repo_root=repo_root,
                repo=repo,
                branch=branch,
                assets_dir=assets_dir,
                used_ids=used_ids,
                copy_files=copy_files,
                skip_existing=skip_existing,
                toolkit=True,
            )
        )

    return {
        "id": repo["id"],
        "name": repo["name"],
        "owner": repo["owner"],
        "url": repo["repoUrl"],
        "kind": repo["kind"],
        "description": repo["description"],
        "branch": branch,
        "commit": git_commit(repo_root),
        "groups": [
            {
                "id": "topics",
                "name": "Topics",
                "entries": sorted(entries, key=lambda item: item["title"].lower()),
            }
        ],
    }


def sync_repo(repo: dict, repo_root: Path, assets_dir: Path, *, copy_files: bool, skip_existing: bool) -> dict:
    if repo["kind"] == "toolkit":
        return build_toolkit_repo(
            repo, repo_root, assets_dir, copy_files=copy_files, skip_existing=skip_existing
        )
    return build_writeup_repo(
        repo, repo_root, assets_dir, copy_files=copy_files, skip_existing=skip_existing
    )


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
    parser = argparse.ArgumentParser(description="Sync crypto writeup repositories into RedRabbit")
    parser.add_argument("--output", type=Path, default=DEFAULT_OUT)
    parser.add_argument("--meta", type=Path, default=DEFAULT_META)
    parser.add_argument("--assets-dir", type=Path, default=DEFAULT_ASSETS)
    parser.add_argument("--pcw-source", type=Path, default=None, help="Local pcw109550/write-up checkout")
    parser.add_argument(
        "--sonickun-source", type=Path, default=None, help="Local sonickun/ctf-crypto-writeups checkout"
    )
    parser.add_argument("--valar-source", type=Path, default=None, help="Local ValarDragon/CTF-Crypto checkout")
    parser.add_argument("--skip-files", action="store_true", help="Do not copy challenge files")
    parser.add_argument("--overwrite", action="store_true", help="Re-copy existing local files")
    args = parser.parse_args()

    local_sources = {
        "pcw109550-write-up": args.pcw_source,
        "sonickun-ctf-crypto-writeups": args.sonickun_source,
        "valardragon-ctf-crypto": args.valar_source,
    }

    assets_dir: Path = args.assets_dir
    assets_dir.mkdir(parents=True, exist_ok=True)

    synced_repos: list[dict] = []
    with tempfile.TemporaryDirectory(prefix="crypto-writeups-") as temp_dir:
        for repo in REPOS:
            source = local_sources.get(repo["id"])
            if source is not None:
                repo_root = source.resolve()
                if not repo_root.is_dir():
                    raise SystemExit(f"Source checkout not found for {repo['id']}: {repo_root}")
                synced_repos.append(
                    sync_repo(
                        repo,
                        repo_root,
                        assets_dir,
                        copy_files=not args.skip_files,
                        skip_existing=not args.overwrite,
                    )
                )
            else:
                checkout = Path(temp_dir) / repo["id"]
                clone_repo(repo["cloneUrl"], checkout)
                synced_repos.append(
                    sync_repo(
                        repo,
                        checkout,
                        assets_dir,
                        copy_files=not args.skip_files,
                        skip_existing=not args.overwrite,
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

    total_entries = sum(
        len(group["entries"]) for repo in synced_repos for group in repo["groups"]
    )
    total_files = len(referenced)
    scraped_at = datetime.now(timezone.utc).replace(microsecond=0).isoformat()

    data = {
        "source": {
            "name": "Community Crypto Writeups",
            "scrapedAt": scraped_at,
            "note": (
                "Public writeups, notes, and attack scripts are synced from public GitHub "
                "repositories with attribution to their authors, including any solutions or "
                "flags the authors published. Content remains subject to each repository's "
                "license."
            ),
        },
        "assets": {"filesDir": f"{PUBLIC_ASSET_PREFIX}/files"},
        "totals": {
            "repos": len(synced_repos),
            "entries": total_entries,
            "files": total_files,
            "writeupRepos": sum(1 for repo in synced_repos if repo["kind"] == "writeups"),
            "toolkitRepos": sum(1 for repo in synced_repos if repo["kind"] == "toolkit"),
        },
        "repos": synced_repos,
    }

    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(json.dumps(data, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")

    meta = {
        "source": data["source"]["name"],
        "scrapedAt": scraped_at,
        "repos": data["totals"]["repos"],
        "entries": data["totals"]["entries"],
        "files": total_files,
        "repoSummaries": [
            {
                "id": repo["id"],
                "name": repo["name"],
                "kind": repo["kind"],
                "entries": sum(len(group["entries"]) for group in repo["groups"]),
            }
            for repo in synced_repos
        ],
    }
    args.meta.parent.mkdir(parents=True, exist_ok=True)
    args.meta.write_text(json.dumps(meta, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")

    print(
        f"Synced crypto writeups: {meta['repos']} repos, {meta['entries']} entries, "
        f"{meta['files']} local files -> {args.output}"
    )
    for summary in meta["repoSummaries"]:
        print(f"  - {summary['name']}: {summary['entries']} entries ({summary['kind']})")


if __name__ == "__main__":
    main()
