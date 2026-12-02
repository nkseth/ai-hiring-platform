DOMAIN := hireflow.example.com

.PHONY: help backend-start backend-start-no-cache backend-restart backend-stop backend-ps backend-logs \
        backend-prod-start backend-prod-restart backend-prod-stop backend-prod-logs \
        make-ssl renew-ssl nginx-reload nginx-test \
        worker-resume worker-screening worker-assessment worker-interview worker-calls worker-bulk worker-email \
        worker-restart worker-logs

help: ## Show this help menu
	@echo "Usage: make [TARGET ...]"
	@echo ""
	@grep --no-filename -E '^[a-zA-Z_%-]+:.*?## .*$$' $(MAKEFILE_LIST) | \
		awk 'BEGIN {FS = ":.*?## "}; {printf "%-25s %s\n", $$1, $$2}'

backend-start: ## Start the backend services
	@echo "Starting backend services..."
	docker compose --profile backend up -d --build --remove-orphans
	@echo "Backend services started."

backend-start-no-cache: ## Force rebuild without cache
	@echo "Rebuilding backend services from scratch..."
	docker compose --profile backend build --no-cache
	docker compose --profile backend up -d --remove-orphans
	@echo "Backend services rebuilt and started."

backend-restart: ## Restart all backend services
	@echo "Restarting backend services..."
	docker compose --profile backend restart
	@echo "Backend services restarted."

backend-stop: ## Stop all backend services
	@echo "Stopping backend services..."
	docker compose --profile backend down --remove-orphans
	@echo "Backend services stopped."

backend-ps: ## List running backend services
	@docker compose --profile backend ps

backend-logs: ## Tail logs for backend services
	@docker compose --profile backend logs -f --tail=100

make-ssl: ## Generate a Let's Encrypt SSL certificate
	@echo "Generating Let's Encrypt SSL certificate for $(DOMAIN)..."
	certbot certonly \
		--dns-cloudflare \
		--dns-cloudflare-credentials configs/cloudflare.ini \
		--dns-cloudflare-propagation-seconds 60 \
		-d $(DOMAIN) \
		--email $(CERTBOT_EMAIL)
	@echo "SSL certificate generated."

renew-ssl: ## Renew the Let's Encrypt SSL certificate
	@echo "Renewing Let's Encrypt SSL certificate for $(DOMAIN)..."
	certbot renew \
		--dns-cloudflare \
		--dns-cloudflare-credentials configs/cloudflare.ini \
		--dns-cloudflare-propagation-seconds 60
	@echo "SSL certificate renewed."

backend-prod-start: ## Start production backend + nginx
	@echo "Starting production backend services..."
	docker compose --profile backend --profile nginx up -d --build --remove-orphans
	@echo "Production backend services started."

backend-prod-restart: ## Restart production backend + nginx
	@echo "Restarting production backend services..."
	docker compose --profile backend --profile nginx restart
	@echo "Production backend services restarted."

backend-prod-stop: ## Stop production backend + nginx
	@echo "Stopping production backend services..."
	docker compose --profile backend --profile nginx down --remove-orphans
	@echo "Production backend services stopped."

backend-prod-logs: ## Tail logs for production backend + nginx
	@docker compose --profile backend --profile nginx logs -f --tail=100

nginx-reload: ## Reload nginx config (no downtime)
	docker-compose exec nginx nginx -s reload

nginx-test: ## Test nginx conf
	docker-compose exec nginx nginx -t

# Per-worker service helpers. Each one scales that queue worker independently.
worker-services := worker-resume worker-screening worker-assessment worker-interview worker-calls worker-bulk worker-email

worker-restart: ## Restart all worker services (e.g. make worker-restart)
	@echo "Restarting all worker services..."
	@for svc in $(worker-services); do \
		docker compose --profile backend restart $$svc; \
	done
	@echo "All worker services restarted."

worker-logs: ## Tail logs for all worker services
	@docker compose --profile backend logs -f --tail=100 $(worker-services)

worker-resume worker-screening worker-assessment worker-interview worker-calls worker-bulk worker-email: ## Restart a single worker service
	@docker compose --profile backend restart $(subst worker-,,$@)
