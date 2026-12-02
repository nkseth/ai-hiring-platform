DOMAIN := hireflow.example.com

.PHONY: help frontend-start frontend-stop frontend-restart make-ssl renew-ssl nginx-reload nginx-test

help: ## Show this help menu
	@echo "Usage: make [TARGET ...]"
	@echo ""
	@grep --no-filename -E '^[a-zA-Z_%-]+:.*?## .*$$' $(MAKEFILE_LIST) | \
		awk 'BEGIN {FS = ":.*?## "}; {printf "%-25s %s\n", $$1, $$2}'

frontend-start: ## Start the frontend service
	@echo "Starting frontend service..."
	docker compose up -d --build
	@echo "Frontend service started."

frontend-stop: ## Stop the frontend service
	@echo "Stopping frontend service..."
	docker compose down -v
	@echo "Frontend service stopped."

frontend-restart: ## Restart the frontend service
	@echo "Restarting frontend service..."
	docker compose restart
	@echo "Frontend service restarted."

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


nginx-reload: ## Reload nginx config (no downtime)
	docker-compose exec nginx nginx -s reload

nginx-test: ## Test nginx conf
	docker-compose exec nginx nginx -t