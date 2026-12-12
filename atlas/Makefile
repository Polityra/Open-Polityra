.PHONY: server dev build test icons fmt check

server: ## run the standalone API daemon (http://127.0.0.1:8790)
	cargo run -p atlas-server --bin atlasd

dev: ## run the Tauri desktop app in dev mode (hot reload)
	cd desktop && npm run tauri dev

build: ## release-build the desktop bundles
	cd desktop && npm run tauri build

test:
	cargo test --workspace

check:
	cargo check --workspace && cd desktop && npx tsc --noEmit

icons: ## regenerate desktop app icons
	cd desktop && node scripts/make-icons.mjs

fmt:
	cargo fmt --all
