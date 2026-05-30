export interface WasmMetrics {
  loadTime: number
  wasmSize: number
}

export interface CallResult {
  result: string
  duration: number
}

/**
 * 加载 Go Wasm 模块
 * 需要 wasm_exec.js 在全局可用
 */
const loadWasmModule = (): Promise<void> => {
  // @ts-expect-error Go 全局对象由 wasm_exec.js 提供
  const go = new Go()

  return WebAssembly.instantiateStreaming(
    fetch('/wasm/atom-tinygo.wasm'),
    go.importObject,
  ).then(({ instance }) => {
    go.run(instance)
  })
}

/**
 * 初始化 Wasm 并返回性能指标
 */
export const initWasm = async (): Promise<WasmMetrics> => {
  const t0 = performance.now()

  // 检查 wasm_exec.js 是否已加载
  if (!(globalThis as Record<string, unknown>).Go) {
    await new Promise<void>((resolve, reject) => {
      const script = document.createElement('script')
      script.src = '/wasm_exec.js'
      script.onload = () => resolve()
      script.onerror = () => reject(new Error('Failed to load wasm_exec.js'))
      document.head.appendChild(script)
    })
  }

  await loadWasmModule()

  const response = await fetch('/wasm/atom-tinygo.wasm')
  const wasmSize = (await response.arrayBuffer()).byteLength

  return {
    loadTime: performance.now() - t0,
    wasmSize,
  }
}

/**
 * 调用 Collapse: JSON 字符串 → UnoCSS 风格类名
 */
export const callCollapse = (jsonStr: string): CallResult => {
  const t0 = performance.now()
  // @ts-expect-error wasmCollapse 由 Go Wasm 导出到全局
  const result = globalThis.wasmCollapse(jsonStr) as string
  return { result, duration: performance.now() - t0 }
}

/**
 * 调用 Expand: UnoCSS 风格类名 → JSON 字符串
 */
export const callExpand = (classStr: string): CallResult => {
  const t0 = performance.now()
  // @ts-expect-error wasmExpand 由 Go Wasm 导出到全局
  const result = globalThis.wasmExpand(classStr) as string
  return { result, duration: performance.now() - t0 }
}

/**
 * 压力测试: 循环调用指定次数并返回总耗时
 */
export const stressTest = (fn: () => CallResult, iterations: number): number => {
  const t0 = performance.now()
  for (let i = 0; i < iterations; i++) {
    fn()
  }
  return performance.now() - t0
}
