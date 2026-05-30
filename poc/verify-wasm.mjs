// 独立验证 TinyGo Wasm 产物（Bun / Node.js）
// bun run verify-wasm.mjs

import { readFileSync } from 'fs'

// 模拟最小浏览器全局对象（wasm_exec.js 需要）
globalThis.self = globalThis
globalThis.window = globalThis
globalThis.document = {
  createElement: () => ({
    set src(v) {},
    set onload(v) { v() },
    set onerror(v) {},
  }),
  readyState: 'complete',
  head: { appendChild: () => {} },
}
globalThis.Location = function () {}
globalThis.Navigator = function () {}

// 加载 wasm_exec.js
const wasmExecCode = readFileSync('poc/web/public/wasm_exec.js', 'utf-8')
eval(wasmExecCode)

async function main() {
  console.log('=== TinyGo Wasm 独立验证 (Bun) ===\n')

  const wasmPath = 'poc/web/public/wasm/atom-tinygo.wasm'
  const wasmBytes = readFileSync(wasmPath)
  console.log(`📦 文件大小: ${(wasmBytes.length / 1024).toFixed(1)} KB`)

  const t0 = performance.now()

  // 使用 wasm_exec.js 的 Go 运行时
  const go = new globalThis.Go()

  const result = await WebAssembly.instantiate(wasmBytes, go.importObject)
  go.run(result.instance)

  const loadTime = performance.now() - t0
  console.log(`✅ Wasm 加载+初始化成功 (耗时: ${loadTime.toFixed(2)} ms)\n`)

  // 验证全局函数是否存在
  if (!globalThis.wasmCollapse || !globalThis.wasmExpand) {
    console.log('❌ wasmCollapse / wasmExpand 未找到')
    return
  }

  console.log('🧪 功能测试:\n')

  // Test 1: Collapse
  const jsonInput = '{"Type":"input","Width":250,"BgColor":"slate","IsRequired":true}'
  const collapseResult = globalThis.wasmCollapse(jsonInput)
  const collapseExpected = 'form-input w-250 bg-slate required'
  console.log(`Collapse: "${collapseResult}"`)
  console.log(`  预期:   "${collapseExpected}"`)
  console.log(`  ${collapseResult === collapseExpected ? '✅ 通过' : '❌ 失败'}\n`)

  // Test 2: Expand
  const classInput = 'required bg-blue form-select'
  const expandResult = globalThis.wasmExpand(classInput)
  const expandExpected = '{"Type":"select","Width":0,"BgColor":"blue","IsRequired":true}'
  console.log(`Expand:   "${expandResult}"`)
  console.log(`  预期:   "${expandExpected}"`)
  console.log(`  ${expandResult === expandExpected ? '✅ 通过' : '❌ 失败'}\n`)

  // Test 3: 容错 - 非法标签
  const faultInput = 'form-textarea invalid-tag w-500 unknown'
  const faultResult = globalThis.wasmExpand(faultInput)
  const faultExpected = '{"Type":"textarea","Width":500,"BgColor":"","IsRequired":false}'
  console.log(`容错测试: "${faultResult}"`)
  console.log(`  预期:    "${faultExpected}"`)
  console.log(`  ${faultResult === faultExpected ? '✅ 通过' : '❌ 失败'}\n`)

  // Test 4: Round trip
  const roundTrip = globalThis.wasmExpand(globalThis.wasmCollapse(jsonInput))
  console.log(`Round trip: ${roundTrip === jsonInput ? '✅ 通过' : '❌ 失败'}`)
  console.log(`  ${jsonInput} → Collapse → Expand → ${roundTrip}\n`)

  // Test 5: 压力测试
  const iterations = 10_000
  const t1 = performance.now()
  for (let i = 0; i < iterations; i++) {
    globalThis.wasmCollapse(jsonInput)
    globalThis.wasmExpand(classInput)
  }
  const stressTime = performance.now() - t1
  console.log(`⚡ 压力测试: ${iterations * 2} 次调用, 总耗时 ${stressTime.toFixed(2)} ms, 平均 ${(stressTime / (iterations * 2)).toFixed(4)} ms/次`)
}

main().catch((err) => {
  console.error('❌', err)
})
