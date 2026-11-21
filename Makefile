# Tienda estática LatAm (l55-tienda-estatica-latam). Thin wrapper over the pnpm scripts: every
# validation target runs scripts/task.ts, which appends its line to devlog/ci.jsonl (ADR 0005).
# There is no `up`: the site is static and needs no containers (odd/tasks/docker-phase.md).
SHELL := /bin/sh
.DEFAULT_GOAL := help
PNPM ?= corepack pnpm
export COREPACK_ENABLE_DOWNLOAD_PROMPT = 0

.PHONY: help setup install dev build ci e2e eval load lighthouse doctor deploy report demo seed

help: ## List targets
	@grep -hE '^[a-zA-Z_-]+:.*?## ' $(MAKEFILE_LIST) | awk 'BEGIN{FS=":.*?## "}{printf "  %-12s %s\n", $$1, $$2}'

setup: install ## Install dependencies, Playwright Chromium and the pre-push hook
	$(PNPM) setup:hooks
	$(PNPM) exec playwright install chromium

install: ## Install dependencies (pnpm downloads Node 24 for this project only)
	$(PNPM) install --frozen-lockfile

dev: ## Dev server on http://127.0.0.1:25500
	$(PNPM) dev

build: ## Build both demos into dist/ (showcase layout)
	$(PNPM) build:showcase

ci: ## Full local validation (< 10 min); logs to devlog/ci.jsonl
	$(PNPM) run ci

e2e: ## Playwright e2e + axe + keyboard + visual (1 worker)
	$(PNPM) e2e

eval: ## Evals: order goldens, build time 50/500/2000 products, steps to order
	$(PNPM) eval

load lighthouse: ## Lighthouse CI, mobile, 3 runs, median
	$(PNPM) lighthouse

doctor: ## Explain what is missing (toolchain, browsers, deploy settings)
	node scripts/doctor.mjs

seed demo: ## Switch the default demo: make demo DEMO=pranika
	$(PNPM) demo:switch $(or $(DEMO),cafe)

report: ## Regenerate docs/development-report.md from devlog/
	$(PNPM) devlog:report

deploy: ## Build with the real URL, re-check dist/ and deploy it to Cloudflare Pages (stops if settings are missing)
	@set -a; if [ -f .env ]; then . ./.env; fi; set +a; \
	if [ -z "$${PORTFOLIO_DOMAIN:-}" ]; then sh scripts/deploy.sh; exit 1; fi; \
	export SITE_URL="https://$${PROJECT_SUBDOMAIN:-tienda-estatica-latam}.$$PORTFOLIO_DOMAIN"; \
	$(PNPM) build:showcase && $(PNPM) check:dist && sh scripts/deploy.sh
