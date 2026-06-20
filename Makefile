PORT ?= 8000
SITE_ID ?= 511f9435-a078-43ed-8419-79a21971a551
DEPLOY_FILES = index.html favicon.svg netlify.toml src

.PHONY: dev
dev: ## Serve the static site locally on $(PORT)
	python3 -m http.server $(PORT)

.PHONY: deploy
deploy: ## Zip-deploy to Netlify (needs NETLIFY_AUTH_TOKEN; override SITE_ID to retarget)
	@test -n "$$NETLIFY_AUTH_TOKEN" || { echo "NETLIFY_AUTH_TOKEN is not set"; exit 1; }
	@rm -f /tmp/vocabowl-deploy.zip
	@zip -qr /tmp/vocabowl-deploy.zip $(DEPLOY_FILES)
	@curl -fsS -H "Authorization: Bearer $$NETLIFY_AUTH_TOKEN" -H "Content-Type: application/zip" \
		--data-binary @/tmp/vocabowl-deploy.zip \
		https://api.netlify.com/api/v1/sites/$(SITE_ID)/deploys \
		| python3 -c "import sys,json;r=json.load(sys.stdin);print('deployed:',r.get('state'),'->',r.get('ssl_url'))"
	@rm -f /tmp/vocabowl-deploy.zip
