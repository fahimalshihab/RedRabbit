#!/usr/bin/env python3
"""Refresh the in-tool Web Security catalog from PortSwigger and vendored writeups.

Requires: python-markdown, beautifulsoup4, bleach, git (optional if --writeups-repo is supplied).
"""
from __future__ import annotations

import argparse
import concurrent.futures
import hashlib
import html as htmllib
import json
import re
import shutil
import subprocess
import tempfile
import urllib.parse
import urllib.request
from pathlib import Path

import bleach
import markdown as mdlib
from bs4 import BeautifulSoup

ROOT = Path(__file__).resolve().parents[1]
PUB = ROOT / "frontend" / "public" / "writeups" / "portswigger"
CORE_DIR = PUB / "core"
CORE_IMAGES = CORE_DIR / "images"
USER_AGENT = {"User-Agent": "Mozilla/5.0"}

CARD_MAP = {
    "SQL injection": "sql-injection",
    "Authentication": "authentication",
    "Path traversal": "path-traversal",
    "Command injection": "os-command-injection",
    "Business logic vulnerabilities": "business-logic-vulnerabilities",
    "Information disclosure": "information-disclosure",
    "Access control": "access-control-vulnerabilities",
    "File upload vulnerabilities": "file-upload-vulnerabilities",
    "Race conditions": "race-conditions",
    "Server-side request forgery (SSRF)": "server-side-request-forgery-ssrf",
    "XXE injection": "xml-external-entity-xxe-injection",
    "NoSQL injection": "nosql-injection",
    "API testing": "api-testing",
    "Web cache deception": "web-cache-deception",
    "Cross-site scripting (XSS)": "cross-site-scripting",
    "Cross-site request forgery (CSRF)": "cross-site-request-forgery-csrf",
    "Cross-origin resource sharing (CORS)": "cross-origin-resource-sharing-cors",
    "Clickjacking": "clickjacking",
    "DOM-based vulnerabilities": "dom-based-vulnerabilities",
    "WebSockets": "websockets",
    "Insecure deserialization": "insecure-deserialization",
    "MCP server vulnerabilities": "mcp-server-vulnerabilities",
    "Web LLM attacks": "web-llm-attacks",
    "GraphQL API vulnerabilities": "graphql-api-vulnerabilities",
    "Server-side template injection": "server-side-template-injection",
    "Web cache poisoning": "web-cache-poisoning",
    "HTTP Host header attacks": "http-host-header-attacks",
    "HTTP request smuggling": "http-request-smuggling",
    "OAuth authentication": "oauth-authentication",
    "JWT attacks": "jwt",
    "Prototype pollution": "prototype-pollution",
    "Essential skills": "essential-skills",
}

BSCP_STAGES = [
    {"id": "scanning", "title": "Scanning & Enumeration", "stage": "Recon", "summary": "Fast targeted scanning, non-standard insertion points, and information disclosure before choosing an exploit.", "repoUrl": "https://github.com/botesjuan/Burp-Suite-Certified-Practitioner-Exam-Study#scanning", "topicIds": ["essential-skills", "information-disclosure"]},
    {"id": "foothold", "title": "Foothold", "stage": "Stage 1", "summary": "Find an initial bug and prove impact: XSS, DOM XSS, cache poisoning, host headers, request smuggling, auth, and brute-force mistakes.", "repoUrl": "https://github.com/botesjuan/Burp-Suite-Certified-Practitioner-Exam-Study#foothold", "topicIds": ["dom-based-vulnerabilities", "cross-site-scripting", "web-cache-poisoning", "http-host-header-attacks", "http-request-smuggling", "authentication", "web-cache-deception"]},
    {"id": "privilege-escalation", "title": "Privilege Escalation", "stage": "Stage 2", "summary": "Turn a foothold into account takeover or admin access: CSRF, auth logic, SQLi, JWT, prototype pollution, API/GraphQL, access control, and CORS.", "repoUrl": "https://github.com/botesjuan/Burp-Suite-Certified-Practitioner-Exam-Study#privilege-escalation", "topicIds": ["cross-site-request-forgery-csrf", "authentication", "sql-injection", "jwt", "prototype-pollution", "api-testing", "access-control-vulnerabilities", "graphql-api-vulnerabilities", "cross-origin-resource-sharing-cors"]},
    {"id": "data-exfiltration", "title": "Data Exfiltration", "stage": "Stage 3", "summary": "Read files, secrets, and server data: XXE, SSRF, SSTI, server-side prototype pollution, path traversal, file uploads, deserialization, and command injection.", "repoUrl": "https://github.com/botesjuan/Burp-Suite-Certified-Practitioner-Exam-Study#data-exfiltration", "topicIds": ["xml-external-entity-xxe-injection", "server-side-request-forgery-ssrf", "server-side-template-injection", "prototype-pollution", "path-traversal", "file-upload-vulnerabilities", "insecure-deserialization", "os-command-injection"]},
]
SOURCES = [
    {"label": "PortSwigger · All topics", "url": "https://portswigger.net/web-security/all-topics"},
    {"label": "PortSwigger · All labs", "url": "https://portswigger.net/web-security/all-labs"},
    {"label": "BSCP Exam Study notes", "url": "https://github.com/botesjuan/Burp-Suite-Certified-Practitioner-Exam-Study"},
    {"label": "PortSwigger Labs writeups", "url": "https://github.com/ricardojoserf/Portswigger-Labs"},
]
ALLOWED_TAGS = ["h1", "h2", "h3", "h4", "h5", "h6", "p", "br", "hr", "ul", "ol", "li", "strong", "em", "code", "pre", "blockquote", "table", "thead", "tbody", "tr", "th", "td", "a", "img", "div", "span", "del", "sup", "sub", "figure", "figcaption", "details", "summary"]
ALLOWED_ATTRS = {"a": ["href", "title", "target", "rel"], "img": ["src", "alt", "title"], "th": ["colspan", "rowspan"], "td": ["colspan", "rowspan"], "pre": ["class"], "code": ["class"]}


def fetch(url: str, timeout: int = 30) -> str:
    with urllib.request.urlopen(urllib.request.Request(url, headers=USER_AGENT), timeout=timeout) as r:
        return r.read().decode("utf-8", "ignore")


def norm_title(text: str) -> str:
    return re.sub(r"[^a-z0-9]+", "", text.lower())


def slugify(text: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")[:80]


def parse_core_cards(html: str) -> list[dict]:
    soup = BeautifulSoup(html, "html.parser")
    root = soup.find("main") or soup.find("body")
    cur = None
    cards = []
    for el in root.find_all(["h2", "a"]):
        if el.name == "h2":
            cur = el.get_text(" ", strip=True)
        elif el.name == "a" and el.find("h3"):
            title = el.find("h3").get_text(" ", strip=True)
            if title in CARD_MAP and cur in ("Server-side topics", "Client-side topics", "Advanced topics"):
                href = el.get("href", "")
                if href.startswith("/"):
                    href = "https://portswigger.net" + href
                p = el.find("p")
                cards.append({"title": title, "topic_id": CARD_MAP[title], "section": cur.replace(" topics", ""), "url": href, "desc": p.get_text(" ", strip=True) if p else ""})
    return cards


def fetch_labs() -> list[dict]:
    html = fetch("https://portswigger.net/web-security/all-labs")
    pat = re.compile(r'<h2[^>]*id="([^"]+)"[^>]*>([^<]+)</h2>|widget-lab-id="([0-9A-F]+)"')
    entries, cur = [], None
    for m in pat.finditer(html):
        if m.group(1):
            cur = (m.group(1), htmllib.unescape(m.group(2)).strip())
        elif m.group(3) and cur:
            entries.append({"topic_id": cur[0], "topic_name": cur[1], "lab_id": m.group(3)})
    results = []
    for i in range(0, len(entries), 80):
        chunk = entries[i:i + 80]
        payload = [{"widgetId": "academy-labstatus", "additionalData": {"widget-lab-id": e["lab_id"]}} for e in chunk]
        req = urllib.request.Request("https://portswigger.net/api/widgets?", data=json.dumps(payload).encode(), headers={**USER_AGENT, "Content-Type": "application/json", "Widget-Source": "/web-security/all-labs"}, method="POST")
        with urllib.request.urlopen(req, timeout=60) as r:
            results.extend(json.load(r))
    labels = {"APPRENTICE": "Apprentice", "PRACTITIONER": "Practitioner", "EXPERT": "Expert"}
    out = []
    for e, res in zip(entries, results):
        hh = res.get("Html", "")
        m = re.search(r'<span class="label-[^"]*">([^<]+)</span>', hh)
        a = re.search(r'<a[^>]*href="([^"]+)"[^>]*>(.*?)</a>', hh, re.S)
        if not (m and a):
            continue
        url = a.group(1)
        if url.startswith("/"):
            url = "https://portswigger.net" + url
        out.append({"topic_id": e["topic_id"], "topic_name": e["topic_name"], "level": labels.get(m.group(1).strip().upper(), m.group(1).strip().title()), "title": htmllib.unescape(re.sub("<[^>]+>", "", a.group(2))).strip(), "url": url})
    return out


def build_core(cards: list[dict]) -> list[dict]:
    CORE_DIR.mkdir(parents=True, exist_ok=True)
    CORE_IMAGES.mkdir(parents=True, exist_ok=True)
    core_url_map = {c["url"].rstrip("/"): c["topic_id"] for c in cards}
    img_cache: dict[str, str] = {}

    def local_img(src: str) -> str:
        if src in img_cache:
            return img_cache[src]
        url = src if src.startswith("http") else "https://portswigger.net" + src
        base = re.sub(r"[^A-Za-z0-9._-]", "_", Path(urllib.parse.urlparse(url).path).name) or "image.png"
        fname = f"{hashlib.sha1(url.encode()).hexdigest()[:8]}-{base}"
        path = CORE_IMAGES / fname
        if not path.exists():
            try:
                with urllib.request.urlopen(urllib.request.Request(url, headers=USER_AGENT), timeout=25) as r:
                    path.write_bytes(r.read())
            except Exception:
                return url
        img_cache[src] = "/writeups/portswigger/core/images/" + fname
        return img_cache[src]

    def convert(card: dict) -> dict:
        soup = BeautifulSoup(fetch(card["url"]), "html.parser")
        main = soup.find("main")
        div = main.find("div", class_="section") if main else None
        if not div:
            raise RuntimeError(f"No content found for {card['topic_id']}")
        for bad in div.select("script,style,form,[widget-id],.youtube-wrapper,noscript"):
            bad.decompose()
        h1 = div.find("h1")
        if h1:
            h1.decompose()
        for a in div.find_all("a"):
            href = a.get("href", "")
            if not href:
                continue
            if href.startswith("/"):
                href = "https://portswigger.net" + href
            key = href.split("#")[0].rstrip("/")
            if key in core_url_map:
                a["href"] = f"/challenges/categories/web/learn/{core_url_map[key]}"
            else:
                a["href"] = href
                a["target"] = "_blank"
                a["rel"] = "noreferrer"
        for img in div.find_all("img"):
            src = img.get("src", "")
            if src.startswith("/") or src.startswith("https://portswigger.net/"):
                img["src"] = local_img(src)
            for attr in ("srcset", "sizes", "class", "loading", "width", "height"):
                if img.has_attr(attr):
                    del img[attr]
        clean = bleach.clean(str(div), tags=ALLOWED_TAGS, attributes=ALLOWED_ATTRS, strip=True)
        desc = card["desc"]
        if not desc:
            p = BeautifulSoup(clean, "html.parser").find("p")
            desc = p.get_text(" ", strip=True) if p else f"Core learning material for {card['title']}."
        desc = re.sub(r"\s+", " ", desc)[:320]
        (CORE_DIR / f"{card['topic_id']}.html").write_text(f'<div class="article-content">{clean}</div>\n', encoding="utf-8")
        return {"id": card["topic_id"], "name": card["title"], "section": card["section"], "description": desc, "sourceUrl": card["url"], "lessonUrl": f"/writeups/portswigger/core/{card['topic_id']}.html"}

    with concurrent.futures.ThreadPoolExecutor(max_workers=8) as ex:
        core_topics = list(ex.map(convert, cards))
    order = {c["topic_id"]: i for i, c in enumerate(cards)}
    section_order = {"Server-side": 0, "Client-side": 1, "Advanced": 2}
    core_topics.sort(key=lambda x: (section_order.get(x["section"], 9), order.get(x["id"], 999)))
    return core_topics


def build_labs(labs: list[dict], repo: Path) -> list[dict]:
    def norm(s: str) -> str:
        return norm_title(s)

    writeup_map: dict[str, Path] = {}
    for p in repo.rglob("*.md"):
        if p.name == "README.md":
            continue
        rel = p.relative_to(repo)
        if rel.parts[0] == "STEP 1":
            continue
        title = re.sub(r"^\d+\s*-\s*", "", p.stem)
        writeup_map.setdefault(norm(title), rel)

    used: set[str] = set()
    topic_images: dict[str, str] = {}
    lab_slugs: dict[str, str] = {}
    slug_to_topic: dict[str, str] = {}
    topics: list[dict] = []
    idx: dict[str, int] = {}

    for lab in labs:
        tid = lab["topic_id"]
        if tid not in idx:
            idx[tid] = len(topics)
            topics.append({"id": tid, "name": lab["topic_name"], "labs": []})
        slug = f"{tid}-{slugify(lab['title'])}"
        base = slug
        n = 2
        while slug in used:
            slug = f"{base}-{n}"
            n += 1
        used.add(slug)
        lab_slugs[lab["url"]] = f"/challenges/categories/web/topics/{tid}/labs/{slug}"
        slug_to_topic[slug] = tid
        rel = writeup_map.get(norm(lab["title"]))
        if rel:
            topic_images.setdefault(tid, rel.parts[0])
            text = (repo / rel).read_text(encoding="utf-8", errors="ignore")
            text = re.sub(r"^\s*#\s+.*\n", "", text, count=1)
            text = text.replace("](images/", f"](/writeups/portswigger/images/{tid}/").replace('src="images/', f'src="/writeups/portswigger/images/{tid}/')
            text = text.replace("---------------------------------------------", "")
            rendered = mdlib.markdown(text, extensions=["fenced_code", "tables", "sane_lists"])
            rendered = bleach.clean(rendered, tags=ALLOWED_TAGS, attributes=ALLOWED_ATTRS, strip=True)
            (PUB / f"{slug}.html").write_text(f'<div class="article-content">{rendered}</div>\n', encoding="utf-8")
            kind = "writeup"
        else:
            kind = "brief"
            page = PUB / f"{slug}.html"
            if not page.exists():
                try:
                    page_html = fetch(lab["url"], timeout=25)
                    m = re.search(r'<meta\s+content="([^"]*)"\s+name="description"', page_html)
                    if not m:
                        m = re.search(r'<meta\s+name="description"\s+content="([^"]*)"', page_html)
                    desc = htmllib.unescape(m.group(1)) if m else ""
                except Exception:
                    desc = ""
                desc = htmllib.escape(desc or f"PortSwigger Web Security Academy lab for {lab['topic_name']}.")
                body = f'<h2>Lab brief</h2><p>{desc}</p><h2>What to practise</h2><ul><li>Review the {htmllib.escape(lab["topic_name"])} core lesson before starting.</li><li>Use Burp Proxy/Repeater to inspect the request and response around the vulnerable input.</li><li>Confirm your exploit on the PortSwigger lab instance using Open Lab.</li><li>No bundled community writeup is available for this lab yet.</li></ul>'
                page.write_text(f'<div class="article-content">{body}</div>\n', encoding="utf-8")
        topics[idx[tid]]["labs"].append({"id": slug, "title": lab["title"], "level": lab["level"], "url": lab["url"], "lessonUrl": f"/writeups/portswigger/{slug}.html", "contentKind": kind})

    # copy topic image dirs used by vendored writeups
    for tid, topdir in topic_images.items():
        src = repo / topdir / "images"
        if src.is_dir():
            shutil.copytree(src, PUB / "images" / tid, dirs_exist_ok=True)
    rank = {"Apprentice": 0, "Practitioner": 1, "Expert": 2}
    for topic in topics:
        topic["labs"].sort(key=lambda x: rank.get(x["level"], 9))
    return topics


def main() -> None:
    parser = argparse.ArgumentParser(description="Refresh Web Security catalog and in-tool lessons")
    parser.add_argument("--writeups-repo", type=Path, default=None, help="Path to ricardojoserf/Portswigger-Labs checkout (cloned if omitted)")
    parser.add_argument("--skip-core", action="store_true", help="Keep existing core lesson HTML pages")
    args = parser.parse_args()
    PUB.mkdir(parents=True, exist_ok=True)
    cards = parse_core_cards(fetch("https://portswigger.net/web-security/all-topics"))
    labs = fetch_labs()
    core_topics = []
    # Use existing JSON core metadata when skipping core download
    existing = {}
    catalog_path = PUB / "catalog.json"
    if catalog_path.exists():
        try:
            existing = json.loads(catalog_path.read_text())
        except Exception:
            existing = {}
    if args.skip_core and existing.get("coreTopics"):
        core_topics = existing["coreTopics"]
    else:
        core_topics = build_core(cards)
    tmpdir = None
    repo = args.writeups_repo
    try:
        if repo is None:
            tmpdir = Path(tempfile.mkdtemp(prefix="rr-web-writeups-"))
            subprocess.run(["git", "clone", "--depth", "1", "https://github.com/ricardojoserf/Portswigger-Labs.git", str(tmpdir / "repo")], check=True)
            repo = tmpdir / "repo"
        topics = build_labs(labs, repo)
        data = {"coreTopics": core_topics, "topics": topics, "stages": BSCP_STAGES, "sources": SOURCES}
        catalog_path.write_text(json.dumps(data, ensure_ascii=False, indent=1))
        meta = {"coreTopics": len(core_topics), "topics": len(topics), "labs": sum(len(t["labs"]) for t in topics)}
        (PUB / "meta.json").write_text(json.dumps(meta, indent=1) + "\n")
        print(f"Updated Web catalog: {len(core_topics)} core topics, {len(topics)} lab topics, {meta['labs']} labs")
    finally:
        if tmpdir and tmpdir.exists():
            shutil.rmtree(tmpdir, ignore_errors=True)


if __name__ == "__main__":
    main()
