.PHONY: dev test clean

PORT ?= 8765

dev:
	python3 -m backend.server --port $(PORT)

test:
	python3 -m unittest discover -s tests -v

clean:
	rm -rf data/biosynth.db data/exports/*
	find . -name "__pycache__" -exec rm -rf {} +
