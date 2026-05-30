//go:build js && wasm

package main

import (
	"syscall/js"

	"github.com/keepdb/atom"
)

func main() {
	c := make(chan struct{}, 0)

	js.Global().Set("wasmCollapse", js.FuncOf(collapseWrapper))
	js.Global().Set("wasmExpand", js.FuncOf(expandWrapper))

	<-c
}

func collapseWrapper(this js.Value, args []js.Value) interface{} {
	if len(args) < 1 {
		return ""
	}
	return atom.Collapse(args[0].String())
}

func expandWrapper(this js.Value, args []js.Value) interface{} {
	if len(args) < 1 {
		return ""
	}
	return atom.Expand(args[0].String())
}
