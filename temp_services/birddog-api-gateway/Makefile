.PHONY: build test lint load-test

# Build the application
build:
	npm run build

# Run tests
test:
	npm test

# Run linting
lint:
	npm run lint

# Run typechecking
typecheck:
	npm run typecheck

# Run load tests with default settings (health check with smoke profile)
load-test:
	npm run load-test

# Run smoke tests across all scenarios
load-test-smoke:
	npm run load-test:smoke

# Run a specific load test scenario with a specific profile
# Usage: make load-test-scenario SCENARIO=health-check PROFILE=load
load-test-scenario:
	node load-tests/run-load-test.js $(SCENARIO) $(PROFILE)

# Run all load test scenarios with all profiles (comprehensive testing)
load-test-all:
	@echo "Running smoke tests..."
	npm run load-test:smoke
	@echo "Running load tests..."
	node load-tests/run-load-test.js all load
	@echo "Running stress tests..."
	node load-tests/run-load-test.js all stress
	@echo "Running spike tests..."
	node load-tests/run-load-test.js all spike
	@echo "Running soak test on health check only (takes 7+ minutes)..."
	node load-tests/run-load-test.js health-check soak

# Start the application in development mode
dev:
	npm run dev

# Start the application in production mode
start:
	npm start

# Default target
all: lint typecheck build test