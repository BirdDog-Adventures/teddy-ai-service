.PHONY: all build dev test clean docker-prep docker-build docker-up docker-down

# Default target
all: build

# Build the application
build:
	npm run build

# Run development mode
dev:
	npm run dev

# Run tests
test:
	npm test

# Clean the build
clean:
	npm run clean

# Prepare for Docker build (install dependencies)
docker-prep:
	@if [ -z "$$NPM_TOKEN" ]; then \
		echo "Error: NPM_TOKEN environment variable is required."; \
		echo "Please set it with: export NPM_TOKEN=your_github_token"; \
		exit 1; \
	fi
	./scripts/prepare-docker.sh

# Build Docker image
docker-build: docker-prep
	docker compose build

# Start Docker containers
docker-up:
	docker compose up

# Build and start Docker containers
docker-up-build: docker-prep
	docker compose up --build

# Stop Docker containers
docker-down:
	docker compose down

# Help
help:
	@echo "Available targets:"
	@echo "  make           - Build the application"
	@echo "  make build     - Build the application"
	@echo "  make dev       - Run in development mode"
	@echo "  make test      - Run tests"
	@echo "  make clean     - Clean build files"
	@echo "  make docker-build  - Build Docker image (using docker compose v2)"
	@echo "  make docker-up     - Start Docker containers (using docker compose v2)"
	@echo "  make docker-up-build - Build and start Docker containers (using docker compose v2)"
	@echo "  make docker-down   - Stop Docker containers (using docker compose v2)"
	@echo ""
	@echo "Note: This project requires Docker Compose V2 and the NPM_TOKEN environment variable."
	@echo "Set your GitHub token with: export NPM_TOKEN=your_github_token"