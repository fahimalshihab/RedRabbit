#!/usr/bin/env python3
"""Scrape CryptoHack's public challenge listings into the RedRabbit CTF catalog.

Collects public challenge metadata, category artwork, public descriptions, and
public challenge files into local static assets. Flags, solutions, and
account-only content require a CryptoHack account and are never scraped.
"""
from __future__ import annotations

import argparse
import json
import re
import time
import urllib.parse
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
from pathlib import Path

from bs4 import BeautifulSoup

ROOT = Path(__file__).resolve().parents[1]
DEFAULT_OUT = ROOT / "frontend" / "public" / "ctf" / "cryptohack.json"
DEFAULT_META = ROOT / "frontend" / "public" / "ctf" / "cryptohack-meta.json"
DEFAULT_ASSETS = ROOT / "frontend" / "public" / "ctf" / "cryptohack"
INDEX_URL = "https://cryptohack.org/challenges/"
BASE_URL = "https://cryptohack.org"
BRAND_ICON_URL = f"{BASE_URL}/static/favicon/android-icon-192x192.png"
BRAND_BANNER_URL = f"{BASE_URL}/static/img/banner.png"
PUBLIC_ASSET_PREFIX = "/ctf/cryptohack"
USER_AGENT = {"User-Agent": "RedRabbit-CTF-Catalog/1.0 (+local learning platform)"}
SUMMARY_LIMIT = 420


def fetch(url: str, timeout: int = 30) -> str:
    request = urllib.request.Request(url, headers=USER_AGENT)
    with urllib.request.urlopen(request, timeout=timeout) as response:
        return response.read().decode("utf-8", "ignore")


def fetch_bytes(url: str, timeout: int = 90) -> bytes:
    request = urllib.request.Request(url, headers=USER_AGENT)
    with urllib.request.urlopen(request, timeout=timeout) as response:
        return response.read()


def download_to(url: str, destination: Path, skip_if_exists: bool = True) -> bool:
    if skip_if_exists and destination.exists() and destination.stat().st_size > 0:
        return True
    try:
        data = fetch_bytes(url)
    except Exception:
        return False
    destination.parent.mkdir(parents=True, exist_ok=True)
    destination.write_bytes(data)
    return True


def clean_text(value: str) -> str:
    return re.sub(r"\s+", " ", value).strip()


def safe_filename(value: str, fallback: str = "file", max_length: int = 140) -> str:
    cleaned = re.sub(r"[^A-Za-z0-9._-]+", "_", value).strip("._") or fallback
    if len(cleaned) > max_length:
        stem, dot, suffix = cleaned.rpartition(".")
        keep = max_length - (len(suffix) + 1) if dot else max_length
        cleaned = f"{stem[:keep]}.{suffix}" if dot else cleaned[:max_length]
    if cleaned.startswith("."):
        cleaned = f"_{cleaned.lstrip('.')}"
    return cleaned or fallback


def html_to_text(element) -> str:
    """Convert a challenge description fragment into readable plain text."""
    if element is None:
        return ""
    fragment = BeautifulSoup(str(element), "html.parser")
    for br in fragment.find_all("br"):
        br.replace_with("\n")
    for item in fragment.find_all("li"):
        item.insert_before("\n- ")
    for block in fragment.find_all(["p", "div", "tr"]):
        block.insert_before("\n")
        block.insert_after("\n")
    text = fragment.get_text("", strip=False).replace("\xa0", " ")
    lines: list[str] = []
    for raw_line in text.split("\n"):
        line = re.sub(r"\s+", " ", raw_line).strip()
        if line:
            lines.append(line)
    grouped: list[str] = []
    for line in lines:
        if grouped and (line.startswith("- ") or grouped[-1].startswith("- ")):
            grouped[-1] = f"{grouped[-1]}\n{line}"
        else:
            grouped.append(line)
    return "\n\n".join(grouped).strip()


def parse_number(text: str, pattern: str) -> int | None:
    match = re.search(pattern, text)
    if not match:
        return None
    return int(match.group(1).replace(",", ""))


def parse_index(html: str) -> list[dict]:
    soup = BeautifulSoup(html, "html.parser")
    categories: list[dict] = []
    seen: set[str] = set()
    for link in soup.select('ul.listCards > a[href^="/challenges/"]'):
        href = link.get("href", "").strip()
        parts = [part for part in href.strip("/").split("/") if part]
        if len(parts) != 2 or parts[0] != "challenges":
            continue
        slug = parts[1]
        if slug in seen:
            continue
        seen.add(slug)
        title_el = link.select_one("h4")
        name = clean_text(title_el.get_text(" ", strip=True)) if title_el else slug.title()
        count_el = link.select_one(".cardComplete")
        count_text = clean_text(count_el.get_text(" ", strip=True)) if count_el else ""
        expected_match = re.search(r"/\s*(\d+)", count_text)
        categories.append(
            {
                "id": slug,
                "name": name,
                "url": f"{BASE_URL}/challenges/{slug}/",
                "expectedChallenges": int(expected_match.group(1)) if expected_match else None,
            }
        )
    return categories


def parse_category(slug: str, name: str, url: str, html: str) -> dict:
    soup = BeautifulSoup(html, "html.parser")

    title_el = soup.select_one(".categoryDescription .categoryTitle")
    category_name = clean_text(title_el.get_text(" ", strip=True)) if title_el else name

    description = ""
    text_container = soup.select_one(".categoryDescription .categoryText")
    if text_container:
        for heading in text_container.select(".categoryTitle"):
            heading.decompose()
        description = clean_text(text_container.get_text(" ", strip=True))

    image_url = None
    image_el = soup.select_one(".categoryImage img[src]")
    if image_el:
        image_url = urllib.parse.urljoin(BASE_URL, image_el.get("src"))

    stages: list[dict] = []
    for stage_el in soup.select("span.stage"):
        stage_id = stage_el.get("data-stage") or ""
        stage_title_el = stage_el.select_one(".challengeInfo h4")
        stage_name = (
            clean_text(stage_title_el.get_text(" ", strip=True))
            if stage_title_el
            else stage_id.replace("_", " ").title()
        )
        challenges: list[dict] = []
        for item in stage_el.select("li.challenge"):
            header = item.select_one(".collapsible-header")
            if header is None:
                continue
            challenge_id = header.get("data-challenge") or ""
            title_el = item.select_one(".challenge-text")
            title = clean_text(title_el.get_text(" ", strip=True)) if title_el else challenge_id
            right = item.select_one(".right")
            right_text = clean_text(right.get_text(" ", strip=True)) if right else ""
            points = parse_number(right_text, r"(\d[\d,]*)\s*pts")
            solves = parse_number(right_text, r"([\d,]+)\s*Solves")
            solutions = parse_number(right_text, r"([\d,]+)\s*Solutions")
            desc_el = item.select_one(".challengeDescription")
            description_text = html_to_text(desc_el)
            description_text = re.sub(
                r"\n{2,}Challenge files:\n(?:- [^\n]*(?:\n|$))+", "", description_text
            )
            description_text = re.sub(
                r"\n+Challenge contributed by [^\n]+", "", description_text
            ).strip()
            summary = clean_text(description_text)
            if len(summary) > SUMMARY_LIMIT:
                summary = summary[: SUMMARY_LIMIT - 1].rstrip() + "…"

            files: list[dict] = []
            seen_files: set[str] = set()
            if desc_el is not None:
                for link in desc_el.select("a[href]"):
                    href = (link.get("href") or "").strip()
                    if not href.startswith("/static/"):
                        continue
                    absolute = urllib.parse.urljoin(BASE_URL, href)
                    if absolute in seen_files:
                        continue
                    seen_files.add(absolute)
                    display_name = clean_text(link.get_text(" ", strip=True))
                    if not display_name:
                        display_name = Path(urllib.parse.urlparse(absolute).path).name
                    files.append({"name": display_name, "url": absolute})

            challenges.append(
                {
                    "id": challenge_id,
                    "title": title,
                    "points": points,
                    "solves": solves,
                    "solutions": solutions,
                    "summary": summary,
                    "description": description_text,
                    "url": f"{url}#header-{challenge_id}" if challenge_id else url,
                    "files": files,
                }
            )
        if challenges:
            stages.append(
                {
                    "id": stage_id or f"stage-{len(stages) + 1}",
                    "name": stage_name,
                    "challenges": challenges,
                }
            )

    return {
        "id": slug,
        "name": category_name or name,
        "description": description[:900],
        "url": url,
        "imageUrl": image_url,
        "image": None,
        "stages": stages,
    }


def localize_assets(
    results: list[dict],
    assets_dir: Path,
    *,
    download_files: bool = True,
    skip_existing: bool = True,
    workers: int = 6,
) -> tuple[list[str], dict]:
    warnings: list[str] = []
    assets_dir.mkdir(parents=True, exist_ok=True)

    logo_dest = assets_dir / "cryptohack-logo.png"
    banner_dest = assets_dir / "cryptohack-banner.png"
    if not download_to(BRAND_ICON_URL, logo_dest, skip_if_exists=skip_existing):
        warnings.append("Could not download CryptoHack logo icon")
    if not download_to(BRAND_BANNER_URL, banner_dest, skip_if_exists=skip_existing):
        warnings.append("Could not download CryptoHack banner")

    category_jobs: list[tuple[str, Path]] = []
    for category in results:
        if category.get("imageUrl"):
            dest = assets_dir / "categories" / f"{safe_filename(category['id'])}.png"
            category_jobs.append((category["imageUrl"], dest))
            category["image"] = f"{PUBLIC_ASSET_PREFIX}/categories/{dest.name}"
        else:
            category["image"] = None

    with ThreadPoolExecutor(max_workers=min(workers, max(1, len(category_jobs)))) as pool:
        category_results = list(
            pool.map(lambda job: download_to(job[0], job[1], skip_if_exists=skip_existing), category_jobs)
        ) if category_jobs else []
    for (category, ok) in zip(
        [category for category in results if category.get("imageUrl")], category_results
    ):
        if not ok:
            category["image"] = None
            warnings.append(f"{category['id']}: category artwork download failed")

    file_jobs: list[tuple[dict, str, Path, str]] = []
    url_cache: dict[str, tuple[str, str]] = {}
    referenced_paths: set[str] = set()
    for category in results:
        for stage in category["stages"]:
            for challenge in stage["challenges"]:
                challenge_id = challenge["id"] or "challenge"
                folder = safe_filename(challenge_id)
                used_names: set[str] = set()
                for index, file_entry in enumerate(challenge.get("files", [])):
                    if file_entry["url"] in url_cache:
                        public_path, local_name = url_cache[file_entry["url"]]
                        file_entry["path"] = public_path if download_files else None
                        file_entry["localName"] = local_name
                        if download_files:
                            referenced_paths.add(public_path)
                        continue
                    display = file_entry["name"]
                    source_name = Path(urllib.parse.urlparse(file_entry["url"]).path).name
                    base_name = safe_filename(display or source_name, fallback=f"file-{index + 1}")
                    if "." not in base_name and "." in source_name:
                        base_name = f"{base_name}{Path(source_name).suffix}"
                    name = base_name
                    counter = 2
                    while name.lower() in used_names:
                        stem, dot, suffix = base_name.rpartition(".")
                        name = (
                            f"{stem}-{counter}.{suffix}"
                            if dot
                            else f"{base_name}-{counter}"
                        )
                        counter += 1
                    used_names.add(name.lower())
                    destination = assets_dir / "files" / folder / name
                    public_path = f"{PUBLIC_ASSET_PREFIX}/files/{folder}/{name}"
                    url_cache[file_entry["url"]] = (public_path, name)
                    file_entry["path"] = public_path if download_files else None
                    file_entry["localName"] = name
                    if download_files:
                        referenced_paths.add(public_path)
                    file_jobs.append((file_entry, file_entry["url"], destination, public_path))

    if download_files and file_jobs:
        def worker(job: tuple[dict, str, Path, str]) -> tuple[dict, bool]:
            entry, url, dest, _ = job
            return entry, download_to(url, dest, skip_if_exists=skip_existing)

        with ThreadPoolExecutor(max_workers=workers) as pool:
            outcomes = list(pool.map(worker, file_jobs))
        for entry, ok in outcomes:
            if not ok:
                entry["path"] = None
                warnings.append(f"file download failed: {entry['url']}")

    if download_files:
        files_root = assets_dir / "files"
        if files_root.is_dir():
            for existing in files_root.rglob("*"):
                if not existing.is_file():
                    continue
                relative = existing.relative_to(assets_dir).as_posix()
                public_path = f"{PUBLIC_ASSET_PREFIX}/{relative}"
                if public_path not in referenced_paths:
                    existing.unlink()
            for directory in sorted(files_root.rglob("*"), reverse=True):
                if directory.is_dir():
                    try:
                        directory.rmdir()
                    except OSError:
                        pass

    assets = {
        "logo": f"{PUBLIC_ASSET_PREFIX}/cryptohack-logo.png",
        "banner": f"{PUBLIC_ASSET_PREFIX}/cryptohack-banner.png",
        "categoryDir": f"{PUBLIC_ASSET_PREFIX}/categories",
        "filesDir": f"{PUBLIC_ASSET_PREFIX}/files",
    }
    return warnings, assets


def scrape(
    *,
    delay: float = 0.35,
    assets_dir: Path | None = None,
    download_files: bool = True,
    skip_existing: bool = True,
    workers: int = 6,
) -> dict:
    index_html = fetch(INDEX_URL)
    categories = parse_index(index_html)
    if not categories:
        raise RuntimeError("No CryptoHack categories found on the challenges index")

    results: list[dict] = []
    warnings: list[str] = []
    for position, category in enumerate(categories):
        if position:
            time.sleep(delay)
        html = fetch(category["url"])
        parsed = parse_category(category["id"], category["name"], category["url"], html)
        count = sum(len(stage["challenges"]) for stage in parsed["stages"])
        expected = category.get("expectedChallenges")
        if expected is not None and count != expected:
            warnings.append(
                f"{category['id']}: parsed {count} challenges, index showed {expected}"
            )
        results.append(parsed)

    assets: dict = {}
    if assets_dir is not None:
        asset_warnings, assets = localize_assets(
            results,
            assets_dir,
            download_files=download_files,
            skip_existing=skip_existing,
            workers=workers,
        )
        warnings.extend(asset_warnings)
    else:
        for category in results:
            category["image"] = None
            for stage in category["stages"]:
                for challenge in stage["challenges"]:
                    for file_entry in challenge.get("files", []):
                        file_entry["path"] = None

    scraped_at = datetime.now(timezone.utc).replace(microsecond=0).isoformat()
    total_challenges = sum(
        len(stage["challenges"]) for category in results for stage in category["stages"]
    )
    total_stages = sum(len(category["stages"]) for category in results)
    total_files = len(
        {
            file_entry["path"]
            for category in results
            for stage in category["stages"]
            for challenge in stage["challenges"]
            for file_entry in challenge.get("files", [])
            if file_entry.get("path")
        }
    )
    return {
        "source": {
            "name": "CryptoHack",
            "url": INDEX_URL,
            "scrapedAt": scraped_at,
            "note": (
                "Public challenge metadata, public descriptions, category artwork, and public "
                "challenge files are sourced from CryptoHack. Flags, solutions, and account-only "
                "content require a CryptoHack account and are not included. RedRabbit uses "
                "CryptoHack only for flag submission."
            ),
        },
        "assets": assets,
        "totals": {
            "categories": len(results),
            "stages": total_stages,
            "challenges": total_challenges,
            "localFiles": total_files,
        },
        "warnings": warnings,
        "categories": results,
    }


def main() -> None:
    parser = argparse.ArgumentParser(description="Sync CryptoHack challenge catalog")
    parser.add_argument("--output", type=Path, default=DEFAULT_OUT)
    parser.add_argument("--meta", type=Path, default=DEFAULT_META)
    parser.add_argument("--assets-dir", type=Path, default=DEFAULT_ASSETS)
    parser.add_argument("--delay", type=float, default=0.35)
    parser.add_argument("--workers", type=int, default=6)
    parser.add_argument("--skip-files", action="store_true", help="Do not download challenge files")
    parser.add_argument(
        "--overwrite",
        action="store_true",
        help="Re-download existing local assets and challenge files",
    )
    args = parser.parse_args()

    data = scrape(
        delay=args.delay,
        assets_dir=args.assets_dir,
        download_files=not args.skip_files,
        skip_existing=not args.overwrite,
        workers=max(1, args.workers),
    )
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(json.dumps(data, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    meta = {
        "source": data["source"]["name"],
        "sourceUrl": data["source"]["url"],
        "scrapedAt": data["source"]["scrapedAt"],
        "categories": data["totals"]["categories"],
        "stages": data["totals"]["stages"],
        "challenges": data["totals"]["challenges"],
        "localFiles": data["totals"]["localFiles"],
        "logo": data.get("assets", {}).get("logo"),
        "banner": data.get("assets", {}).get("banner"),
    }
    args.meta.write_text(json.dumps(meta, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print(
        f"Scraped CryptoHack: {meta['categories']} categories, {meta['stages']} stages, "
        f"{meta['challenges']} challenges, {meta['localFiles']} local files -> {args.output}"
    )
    for warning in data["warnings"][:20]:
        print(f"WARNING: {warning}")
    if len(data["warnings"]) > 20:
        print(f"... and {len(data['warnings']) - 20} more warnings")


if __name__ == "__main__":
    main()
