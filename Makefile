# Antes y después (l51-redisenos-conceptuales). Thin wrapper over the pnpm scripts: every validation
# target runs scripts/task.ts, which appends its line to devlog/ci.jsonl. There is no `up`: the
# showcase is static and needs no containers (odd/tasks/docker-phase.md). Ports: 25100-25199.
SHELL := /bin/sh
.DEFAULT_GOAL := help
PNPM ?= corepack pnpm
export COREPACK_ENABLE_DOWNLOAD_PROMPT = 0

.PHONY: help setup install dev build audit ci e2e eval load lighthouse doctor deploy report release

help: ## List targets
	@grep -hE '^[a-zA-Z_ -]+:.*?## ' $(MAKEFILE_LIST) | awk 'BEGIN{FS=":.*?## "}{printf "  %-16s %s\n", $$1, $$2}'

setup: install ## Install dependencies, Playwright browsers and the pre-push hook
	$(PNPM) setup:hooks
	$(PNPM) exec playwright install chromium firefox webkit

install: ## Install dependencies (pnpm downloads Node 24 for this project only)
	$(PNPM) install --frozen-lockfile

dev: ## Showcase dev server on http://127.0.0.1:25100
	$(PNPM) dev

build: ## Whole showcase into dist/: assets, Astro site, before sites, case 3 on L55 v1.0.2
	$(PNPM) build

audit: ## Re-measure every before/after site (3 Lighthouse runs, median) into audits/ and PDFs
	$(PNPM) audit:all

ci: ## Full local validation (< 10 min); logs to devlog/ci.jsonl
	$(PNPM) run ci

e2e: ## Playwright e2e + axe (E2E_ENGINES=all adds Firefox and WebKit)
	$(PNPM) e2e

eval: ## Re-audit everything, check the improvement gate, write evidence/
	$(PNPM) eval

load lighthouse: ## Re-audit the after sites into .cache/audits-load/ (committed audits untouched)
	$(PNPM) lighthouse

doctor: ## Explain what is missing (toolchain, browsers, deploy settings)
	node scripts/doctor.mjs

report: ## Regenerate docs/development-report.md from devlog/
	$(PNPM) devlog:report

release: ## Write evidence/<date>/project-release.json: make release VERSION=1.0.0
	$(PNPM) release $(VERSION)

deploy: ## Build with the real URL, re-check dist/ and deploy to Cloudflare Pages (stops if settings are missing)
	@set -a; if [ -f .env ]; then . ./.env; fi; set +a; \
	if [ -z "$${PORTFOLIO_DOMAIN:-}" ]; then sh scripts/deploy.sh; exit 1; fi; \
	export SITE_URL="https://$${PROJECT_SUBDOMAIN:-redisenos-conceptuales}.$$PORTFOLIO_DOMAIN"; \
	$(PNPM) build && $(PNPM) check:dist && sh scripts/deploy.sh
