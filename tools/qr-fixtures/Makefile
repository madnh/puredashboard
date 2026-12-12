# Regenerate test/fixtures/qr-golden.json from two Python QR libraries. Dev-only.
#
#   make -C tools/qr-fixtures
#
# Run once after changing the cases in gen.py. The fixture is committed; the jsdom
# suite (test/qr.test.mjs) reads it and needs no Python.

IMAGE = puredashboard-qr-fixtures
ROOT  = $(shell cd ../.. && pwd)

fixtures:
	docker build -q -t $(IMAGE) .
	docker run --rm -v "$(ROOT):/work/web:ro" -v "$(ROOT)/test/fixtures:/out" $(IMAGE)

.PHONY: fixtures
