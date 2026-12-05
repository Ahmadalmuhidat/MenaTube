.PHONY: help dev-up dev-down dev-build dev-logs dev-restart

COMPOSE ?= $(shell if command -v docker-compose >/dev/null 2>&1; then echo docker-compose; else echo "docker compose"; fi)
DEV_COMPOSE = -f docker-compose.dev.yml

help:
	@echo "MenaTube commands:"
	@echo "  make dev-up         Start the development stack"
	@echo "  make dev-down       Stop the development stack"
	@echo "  make dev-build      Build the development containers"
	@echo "  make dev-logs       Tail development logs"
	@echo "  make dev-restart    Restart the development stack"

dev-up:
	$(COMPOSE) $(DEV_COMPOSE) up -d --build

dev-down:
	$(COMPOSE) $(DEV_COMPOSE) down

dev-build:
	$(COMPOSE) $(DEV_COMPOSE) build

dev-logs:
	$(COMPOSE) $(DEV_COMPOSE) logs -f

dev-restart: dev-down dev-up

dev-status:
	$(COMPOSE) $(DEV_COMPOSE) ps

clean:
	$(COMPOSE) $(DEV_COMPOSE) down --rmi all --volumes --remove-orphans