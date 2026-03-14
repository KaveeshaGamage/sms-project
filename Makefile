.PHONY: help test test-auth test-history test-course test-clean test-logs

help:
	@echo "Available commands:"
	@echo "  make test          - Run all tests"
	@echo "  make test-auth     - Run auth service tests"
	@echo "  make test-history  - Run history service tests"
	@echo "  make test-course   - Run course service tests"
	@echo "  make test-clean    - Clean up test containers"
	@echo "  make test-logs     - View test logs"

test:
	@chmod +x scripts/run-docker-tests.sh
	@./scripts/run-docker-tests.sh

test-auth:
	@docker-compose -f docker-compose.test.yml up --abort-on-container-exit auth-service-test

test-history:
	@docker-compose -f docker-compose.test.yml up --abort-on-container-exit history-service-test

test-course:
	@docker-compose -f docker-compose.test.yml up --abort-on-container-exit course-service-test

test-clean:
	@docker-compose -f docker-compose.test.yml down -v

test-logs:
	@docker-compose -f docker-compose.test.yml logs -f

test-shell-auth:
	@docker-compose -f docker-compose.test.yml run --rm auth-service-test sh

test-shell-history:
	@docker-compose -f docker-compose.test.yml run --rm history-service-test sh

test-shell-course:
	@docker-compose -f docker-compose.test.yml run --rm course-service-test sh