.PHONY: test build build-go build-tinygo copy-exec-go copy-exec-tinygo web-install web-dev web-build bench-data bench verify-wasm clean size

GO ?= go
TINYGO ?= tinygo
BUN ?= bun

WASM_DIR := poc/web/public/wasm
GO_OUT := $(WASM_DIR)/atom.wasm
TINYGO_OUT := $(WASM_DIR)/atom-tinygo.wasm

check-go:
	@command -v $(GO) >/dev/null 2>&1 || (echo "Go not installed"; exit 1)

check-tinygo:
	@command -v $(TINYGO) >/dev/null 2>&1 || (echo "TinyGo not installed"; exit 1)

check-bun:
	@command -v $(BUN) >/dev/null 2>&1 || (echo "Bun not installed"; exit 1)

test: check-go
	$(GO) test ./...

build-go: check-go
	@mkdir -p $(WASM_DIR)
	GOOS=js GOARCH=wasm $(GO) build -o $(GO_OUT) ./cmd/wasm
	@ls -lh $(GO_OUT)

build-tinygo: check-tinygo
	@mkdir -p $(WASM_DIR)
	GOOS=js GOARCH=wasm $(TINYGO) build -o $(TINYGO_OUT) --no-debug -opt=z ./cmd/wasm
	@ls -lh $(TINYGO_OUT)

build: build-go build-tinygo

copy-exec-go: check-go
	cp $$($(GO) env GOROOT)/lib/wasm/wasm_exec.js poc/web/public/wasm_exec.js

copy-exec-tinygo: check-tinygo
	cp $$($(TINYGO) env TINYGOROOT)/targets/wasm_exec.js poc/web/public/wasm_exec.js

web-install: check-bun
	cd poc/web && pnpm install

web-dev:
	cd poc/web && pnpm dev

web-build:
	cd poc/web && pnpm build

bench-data: check-bun
	$(BUN) run poc/benchmark/data-generator.mjs

bench: check-bun
	$(BUN) run poc/benchmark/run-bench.mjs

verify-wasm: check-bun
	$(BUN) run poc/verify-wasm.mjs

size:
	@if [ -f $(GO_OUT) ]; then echo -n "Go: "; wc -c < $(GO_OUT); fi
	@if [ -f $(TINYGO_OUT) ]; then echo -n "TinyGo: "; wc -c < $(TINYGO_OUT); fi

clean:
	rm -f $(WASM_DIR)/*.wasm
	rm -f poc/web/public/wasm_exec.js
	rm -f poc/benchmark/bench-data.json poc/benchmark/bench-report.json
	cd poc/web && rm -rf dist

