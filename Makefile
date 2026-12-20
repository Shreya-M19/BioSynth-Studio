.PHONY: dev frontend-dev frontend-build test clean

PORT ?= 8765

dev:
	python3 -m backend.server --port $(PORT)

frontend-dev:
	npm --prefix frontend run dev

frontend-build:
	npm --prefix frontend run build
	rm -rf public/*
	cp -R frontend/dist/* public/

test:
	python3 -m unittest discover -s tests -v

clean:
	rm -rf data/biosynth.db frontend/dist
	find . -name "__pycache__" -exec rm -rf {} +
