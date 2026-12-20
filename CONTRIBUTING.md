# Contributing to RedRabbit

Thanks for considering a contribution. RedRabbit is a local-first cybersecurity learning platform that manages **isolated vulnerable target environments only** — it never creates, provisions, launches, or manages attacker machines, and never executes learner commands.

## Ground rules

- Keep the target/attacker separation: RedRabbit manages targets; learners operate their own external machine.
- No arbitrary command execution APIs, no host shell exposure, no unrestricted Docker socket mounts, and no bridged vulnerable target networks.
- Treat uploaded files, manifests, images, terminal output, and third-party content as untrusted input.
- Never commit large VM images, archives, generated catalogs, `.env`, `data/`, or personal files. See `.gitignore`.
- Be respectful; read `CODE_OF_CONDUCT.md`.
- By contributing, you agree that your contributions are licensed under the repository's `LICENSE`.

## Development setup

```bash
# 1. Host preflight (read-only)
make preflight

# 2. Configure
cp .env.example .env

# 3. Install dependencies, sync CTF assets, migrate DB, build UI
make install
# (skip asset sync: REDRABBIT_SKIP_CTF_ASSETS=1 make install)

# 4. Download and import the target VM (not stored in git)
make fetch-image
make import-image
```

Run the stack:

```bash
make backend    # FastAPI + SPA on :8000
make frontend   # Vite dev server on 127.0.0.1:5174
```

Run checks before opening a PR:

```bash
make test-backend
make test-frontend
make typecheck
make build
```

## Generated assets (not in git)

CTF catalogs, write-up HTML/files, and web lessons are generated from public sources and excluded from git:

```bash
make sync-assets
# or individually:
./scripts/sync_ctf_assets.sh cryptohack ctf-archive crypto-writeups reverse-engineering forensics web-catalog
```

Set `GITHUB_TOKEN` when running the GitHub-based sync scripts to avoid unauthenticated API rate limits. Asset sync dependencies live in `backend/requirements-sync.txt`.

## Project layout

- `backend/app/` — FastAPI app, providers, services, models, schemas.
- `backend/tests/` — pytest suite (uses a fake provider by default; real libvirt integration tests are opt-in).
- `frontend/src/` — React/TypeScript UI, CTF modules, and tests.
- `challenges/` — YAML challenge manifests (strict schema; see `docs/CHALLENGE_AUTHORING.md`).
- `images/` — image manifests (no disk images).
- `scripts/` — install, image fetch/import, firewall rules, and catalog sync scripts.

## Adding content

- **New challenge:** add a YAML manifest under `challenges/` following `docs/CHALLENGE_AUTHORING.md`; startup validation must accept it.
- **New CTF module/source:** add a sync script, keep generated output out of git, add types/pages under `frontend/src`, and document attribution/license requirements.
- **Bug fix:** include a regression test when practical.

## Pull requests

- Keep changes focused and describe what changed and how you tested it.
- Do not include generated assets, `.env`, `data/`, VM images, or local tooling directories.
- Update `README.md` and relevant docs when behavior or configuration changes.
- CI must pass (backend pytest, frontend typecheck/tests/build).
