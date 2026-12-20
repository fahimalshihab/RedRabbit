#!/usr/bin/env python3
"""Sync the CryptoHack CTF Archive repository into the RedRabbit Cryptography CTF module.

Reads challenge metadata (``description.yml``) and public player files
(``release_files/``) from https://github.com/cryptohack/ctf_archive.git into
local static assets. Flags, solutions, and server-only challenge files are
never copied.
"""
from __future__ import annotations

import argparse
import json
import re
import shutil
import subprocess
import tempfile
from datetime import datetime, timezone
from pathlib import Path

import yaml

ROOT = Path(__file__).resolve().parents[1]
DEFAULT_OUT = ROOT / "frontend" / "public" / "ctf" / "ctf-archive.json"
DEFAULT_META = ROOT / "frontend" / "public" / "ctf" / "ctf-archive-meta.json"
DEFAULT_ASSETS = ROOT / "frontend" / "public" / "ctf" / "ctf-archive"
REPO_URL = "https://github.com/cryptohack/ctf_archive.git"
REPO_WEB_URL = "https://github.com/cryptohack/ctf_archive"
PUBLIC_ASSET_PREFIX = "/ctf/ctf-archive"
DEFAULT_LOGO = "/ctf/cryptohack/cryptohack-logo.png"
DEFAULT_BANNER = "/ctf/cryptohack/cryptohack-banner.png"


def safe_filename(value: str, fallback: str = "file", max_length: int = 140) -> str:
    cleaned = re.sub(r"[^A-Za-z0-9._-]+", "_", value).strip("._") or fallback
    if len(cleaned) > max_length:
        stem, dot, suffix = cleaned.rpartition(".")
        keep = max_length - (len(suffix) + 1) if dot else max_length
        cleaned = f"{stem[:keep]}.{suffix}" if dot else cleaned[:max_length]
    if cleaned.startswith("."):
        cleaned = f"_{cleaned.lstrip('.')}"
    return cleaned or fallback


def normalize_text(value) -> str:
    if value is None:
        return ""
    text = str(value).replace("\r\n", "\n").replace("\r", "\n").replace("\xa0", " ")
    return text.strip()


def normalize_authors(value) -> list[str]:
    if value is None:
        return []
    if isinstance(value, str):
        return [value.strip()] if value.strip() else []
    if isinstance(value, (list, tuple)):
        return [str(item).strip() for item in value if str(item).strip()]
    return [str(value).strip()]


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
    commit = result.stdout.strip()
    return commit or None


def clone_repo(repo_url: str, destination: Path) -> None:
    subprocess.run(
        ["git", "clone", "--depth", "1", repo_url, str(destination)],
        check=True,
        capture_output=True,
        text=True,
    )


def discover_challenge_dirs(repo_root: Path) -> list[Path]:
    dirs: list[Path] = []
    for entry in sorted(repo_root.iterdir(), key=lambda item: item.name.lower()):
        if not entry.is_dir() or entry.name.startswith("."):
            continue
        if (entry / "description.yml").is_file():
            dirs.append(entry)
    return dirs


def localize_files(
    challenge_dir: Path,
    challenge_id: str,
    assets_dir: Path,
    *,
    copy_files: bool,
    skip_existing: bool,
) -> list[dict]:
    release_dir = challenge_dir / "release_files"
    if not release_dir.is_dir():
        return []

    destination_dir = assets_dir / "files" / safe_filename(challenge_id)
    files: list[dict] = []
    used_names: set[str] = set()

    for source in sorted(release_dir.iterdir(), key=lambda item: item.name.lower()):
        if source.name.startswith("."):
            continue
        resolved = source.resolve()
        if not resolved.is_file():
            continue

        base_name = safe_filename(source.name, fallback="file")
        name = base_name
        counter = 2
        while name.lower() in used_names:
            stem, dot, suffix = base_name.rpartition(".")
            name = f"{stem}-{counter}.{suffix}" if dot else f"{base_name}-{counter}"
            counter += 1
        used_names.add(name.lower())

        destination = destination_dir / name
        public_path = f"{PUBLIC_ASSET_PREFIX}/files/{safe_filename(challenge_id)}/{name}"
        if copy_files:
            already_present = destination.exists() and destination.stat().st_size > 0
            if not (skip_existing and already_present):
                destination.parent.mkdir(parents=True, exist_ok=True)
                shutil.copyfile(resolved, destination)

        files.append(
            {
                "name": source.name,
                "path": public_path,
                "size": resolved.stat().st_size,
            }
        )

    return files


def parse_challenge(
    challenge_dir: Path,
    assets_dir: Path,
    *,
    copy_files: bool,
    skip_existing: bool,
    repo_url: str,
) -> dict:
    with (challenge_dir / "description.yml").open(encoding="utf-8") as handle:
        data = yaml.safe_load(handle) or {}

    challenge_id = challenge_dir.name
    title = normalize_text(data.get("name")) or challenge_id
    description = normalize_text(data.get("description"))
    authors = normalize_authors(data.get("authors"))
    original_ctf = normalize_text(data.get("original_ctf")) or "Unknown CTF"
    year_value = data.get("year")
    try:
        year = int(year_value) if year_value is not None else 0
    except (TypeError, ValueError):
        year = 0
    flag_format = normalize_text(data.get("flag_format")) or None
    dynamic = (challenge_dir / "server_files").is_dir()

    files = localize_files(
        challenge_dir,
        challenge_id,
        assets_dir,
        copy_files=copy_files,
        skip_existing=skip_existing,
    )

    return {
        "id": challenge_id,
        "title": title,
        "authors": authors,
        "originalCtf": original_ctf,
        "year": year,
        "description": description,
        "summary": re.sub(r"\s+", " ", description).strip(),
        "flagFormat": flag_format,
        "dynamic": dynamic,
        "type": "dynamic" if dynamic else "static",
        "repoPath": challenge_id,
        "repoUrl": f"{repo_url.rstrip('/').removesuffix('.git')}/tree/main/{challenge_id}",
        "files": files,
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


def sync(
    repo_root: Path,
    *,
    assets_dir: Path,
    copy_files: bool = True,
    skip_existing: bool = True,
    repo_url: str = REPO_URL,
) -> dict:
    challenge_dirs = discover_challenge_dirs(repo_root)
    if not challenge_dirs:
        raise RuntimeError(f"No challenge directories with description.yml found in {repo_root}")

    challenges: list[dict] = []
    for challenge_dir in challenge_dirs:
        challenges.append(
            parse_challenge(
                challenge_dir,
                assets_dir,
                copy_files=copy_files,
                skip_existing=skip_existing,
                repo_url=repo_url,
            )
        )

    if copy_files:
        referenced = {
            file_entry["path"]
            for challenge in challenges
            for file_entry in challenge["files"]
        }
        prune_assets(assets_dir, referenced)

    by_year: dict[int, list[dict]] = {}
    for challenge in challenges:
        by_year.setdefault(challenge["year"], []).append(challenge)

    years: list[dict] = []
    for year in sorted(by_year.keys(), reverse=True):
        ordered = sorted(
            by_year[year],
            key=lambda item: (item["originalCtf"].lower(), item["title"].lower(), item["id"].lower()),
        )
        years.append(
            {
                "id": str(year) if year else "unknown",
                "name": str(year) if year else "Undated",
                "challenges": ordered,
            }
        )

    scraped_at = datetime.now(timezone.utc).replace(microsecond=0).isoformat()
    commit = git_commit(repo_root)
    total_files = len(
        {
            file_entry["path"]
            for challenge in challenges
            for file_entry in challenge["files"]
        }
    )
    dynamic_count = sum(1 for challenge in challenges if challenge["dynamic"])
    ctfs = sorted({challenge["originalCtf"] for challenge in challenges})

    return {
        "source": {
            "name": "CryptoHack CTF Archive",
            "url": REPO_WEB_URL,
            "repoUrl": repo_url,
            "scrapedAt": scraped_at,
            "commit": commit,
            "note": (
                "Public challenge metadata, descriptions, and public player release files are "
                "sourced from the CryptoHack CTF Archive GitHub repository, released under the "
                "MIT license with credit to the challenge authors and original CTFs. Flags, "
                "solutions, and server-only files are not included. Use CryptoHack to submit flags."
            ),
        },
        "assets": {
            "logo": DEFAULT_LOGO,
            "banner": DEFAULT_BANNER,
            "filesDir": f"{PUBLIC_ASSET_PREFIX}/files",
        },
        "totals": {
            "challenges": len(challenges),
            "ctfs": len(ctfs),
            "years": len(years),
            "dynamic": dynamic_count,
            "static": len(challenges) - dynamic_count,
            "localFiles": total_files,
        },
        "warnings": [],
        "years": years,
    }


def main() -> None:
    parser = argparse.ArgumentParser(description="Sync the CryptoHack CTF Archive into RedRabbit")
    parser.add_argument(
        "--source",
        type=Path,
        default=None,
        help="Path to an existing ctf_archive checkout (skips git clone)",
    )
    parser.add_argument("--repo-url", default=REPO_URL)
    parser.add_argument("--output", type=Path, default=DEFAULT_OUT)
    parser.add_argument("--meta", type=Path, default=DEFAULT_META)
    parser.add_argument("--assets-dir", type=Path, default=DEFAULT_ASSETS)
    parser.add_argument("--skip-files", action="store_true", help="Do not copy challenge files")
    parser.add_argument(
        "--overwrite",
        action="store_true",
        help="Re-copy existing local challenge files",
    )
    args = parser.parse_args()

    assets_dir: Path = args.assets_dir
    assets_dir.mkdir(parents=True, exist_ok=True)

    if args.source is not None:
        repo_root = args.source.resolve()
        if not repo_root.is_dir():
            raise SystemExit(f"Source checkout not found: {repo_root}")
        data = sync(
            repo_root,
            assets_dir=assets_dir,
            copy_files=not args.skip_files,
            skip_existing=not args.overwrite,
            repo_url=args.repo_url,
        )
    else:
        with tempfile.TemporaryDirectory(prefix="ctf-archive-") as temp_dir:
            checkout = Path(temp_dir) / "ctf_archive"
            clone_repo(args.repo_url, checkout)
            data = sync(
                checkout,
                assets_dir=assets_dir,
                copy_files=not args.skip_files,
                skip_existing=not args.overwrite,
                repo_url=args.repo_url,
            )

    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(
        json.dumps(data, ensure_ascii=False, indent=1) + "\n", encoding="utf-8"
    )

    meta = {
        "source": data["source"]["name"],
        "sourceUrl": data["source"]["url"],
        "scrapedAt": data["source"]["scrapedAt"],
        "commit": data["source"].get("commit"),
        "challenges": data["totals"]["challenges"],
        "ctfs": data["totals"]["ctfs"],
        "years": data["totals"]["years"],
        "dynamic": data["totals"]["dynamic"],
        "static": data["totals"]["static"],
        "localFiles": data["totals"]["localFiles"],
        "logo": data["assets"].get("logo"),
        "banner": data["assets"].get("banner"),
    }
    args.meta.parent.mkdir(parents=True, exist_ok=True)
    args.meta.write_text(json.dumps(meta, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")

    print(
        f"Synced CTF Archive: {meta['challenges']} challenges across {meta['ctfs']} CTFs "
        f"({meta['dynamic']} dynamic, {meta['static']} static), "
        f"{meta['localFiles']} local files -> {args.output}"
    )


if __name__ == "__main__":
    main()
