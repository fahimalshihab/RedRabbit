SHELL := /bin/bash
ROOT := $(CURDIR)
PYTHONPATH_BACKEND := PYTHONPATH=$(ROOT)/backend

.PHONY: help install preflight migrate backend frontend build test test-backend test-frontend typecheck sync-assets demo-assets fetch-image import-image firewall-install firewall-remove

help:
	@echo "RedRabbit targets:"
	@echo "  make preflight        Run read-only host preflight (OS, KVM, libvirt, Docker, networks)"
	@echo "  make install          Install dependencies, create .env, migrate DB, build UI"
	@echo "  make migrate          Run Alembic database migrations"
	@echo "  make backend          Start FastAPI backend on 0.0.0.0:8000 (serves built UI)"
	@echo "  make frontend         Start Vite dev server on 127.0.0.1:5174"
	@echo "  make build            Typecheck + build frontend production bundle"
	@echo "  make test             Run backend + frontend tests"
	@echo "  make test-backend     Run pytest"
	@echo "  make test-frontend    Run Vitest"
	@echo "  make typecheck        TypeScript typecheck"
	@echo "  make sync-assets      Sync generated CTF catalogs/write-ups (MODULES='cryptohack forensics ...')"
	@echo "  make demo-assets      Rebuild committed demo snapshot for the Vercel UI preview"
	@echo "  make fetch-image      Download target image archive with checksum check (URL from image manifest)"
	@echo "  make import-image     Import Metasploitable2 archive (SOURCE=..., IMAGE_ID=...)"
	@echo "  make firewall-install Install privileged nftables rules (requires sudo)"
	@echo "  make firewall-remove  Remove RedRabbit nftables rules (requires sudo)"

preflight:
	bash scripts/preflight.sh

install:
	bash scripts/install.sh

migrate:
	cd backend && python3 -m alembic upgrade head

backend:
	cd backend && PYTHONPATH=. uvicorn app.main:app --host 0.0.0.0 --port 8000

frontend:
	cd frontend && npm run dev

build:
	cd frontend && npm run build

typecheck:
	cd frontend && npm run typecheck

test-backend:
	cd backend && PYTHONPATH=. python3 -m pytest -q

test-frontend:
	cd frontend && npm test

test: test-backend test-frontend

sync-assets:
	bash scripts/sync_ctf_assets.sh $(MODULES)

demo-assets:
	bash scripts/build_demo_assets.sh

fetch-image:
	bash scripts/fetch_image.sh "$(SOURCE_URL)" "$(IMAGE_ID)"

import-image:
	bash scripts/import_image.sh "$(SOURCE)" "$(IMAGE_ID)"

firewall-install:
	sudo bash scripts/setup_firewall.sh

firewall-remove:
	sudo bash scripts/setup_firewall.sh --remove
