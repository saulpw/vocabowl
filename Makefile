PORT ?= 8000

.PHONY: dev
dev: ## Serve the static site locally on $(PORT)
	python3 -m http.server $(PORT)
