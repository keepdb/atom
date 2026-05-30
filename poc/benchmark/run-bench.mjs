/**
 * 阶梯压力验证（含 JS 对照组）
 * bun run poc/benchmark/run-bench.mjs
 *
 * 对比: TinyGo Wasm vs 纯 JavaScript 实现
 * 小阶梯用预生成数据，10w/100w 用流式随机生成（避免 OOM）
 */
import { readFileSync } from 'fs'

// ---- 纯 JS 对照实现 ----
const jsCollapse = (jsonStr) => {
  const cfg = JSON.parse(jsonStr)
  const tokens = []
  if (cfg.Type) tokens.push(`form-${cfg.Type}`)
  if (cfg.Width > 0) tokens.push(`w-${cfg.Width}`)
  if (cfg.BgColor) tokens.push(`bg-${cfg.BgColor}`)
  if (cfg.IsRequired) tokens.push('required')
  return tokens.join(' ')
}

const jsExpand = (classStr) => {
  const cfg = { Type: '', Width: 0, BgColor: '', IsRequired: false }
  for (const token of classStr.split(' ')) {
    if (token.startsWith('form-')) cfg.Type = token.slice(5)
    else if (token.startsWith('w-')) cfg.Width = parseInt(token.slice(2)) || 0
    else if (token.startsWith('bg-')) cfg.BgColor = token.slice(3)
    else if (token === 'required') cfg.IsRequired = true
  }
  return JSON.stringify(cfg)
}

// ---- 随机数据生成器（流式，用完即弃） ----
const TYPES = ['input', 'select', 'textarea', 'checkbox', 'radio', 'file', 'hidden', 'button', 'submit', 'reset', 'color', 'date', 'email', 'number', 'password', 'range', 'search', 'tel', 'url', 'week']
const COLORS = ['slate', 'gray', 'zinc', 'neutral', 'stone', 'red', 'orange', 'amber', 'yellow', 'lime', 'green', 'emerald', 'teal', 'cyan', 'sky', 'blue', 'indigo', 'violet', 'purple', 'fuchsia', 'pink', 'rose']
const ri = (a, b) => Math.floor(Math.random() * (b - a + 1)) + a
const pick = (arr) => arr[ri(0, arr.length - 1)]

const randJSON = () => JSON.stringify({ Type: pick(TYPES), Width: ri(0, 2000), BgColor: pick(COLORS), IsRequired: Math.random() > 0.5 })
const randClass = () => {
  const t = []
  if (Math.random() > 0.1) t.push(`form-${pick(TYPES)}`)
  if (Math.random() > 0.1) t.push(`w-${ri(0, 2000)}`)
  if (Math.random() > 0.1) t.push(`bg-${pick(COLORS)}`)
  if (Math.random() > 0.3) t.push('required')
  for (let i = 0; i < ri(0, 2); i++) t.splice(ri(0, t.length), `invalid-${ri(1000, 9999)}`)
  for (let i = t.length - 1; i > 0; i--) { const j = ri(0, i); [t[i], t[j]] = [t[j], t[i]] }
  return t.join(' ')
}

// ---- 模拟浏览器全局对象（Wasm 用） ----
globalThis.self = globalThis
globalThis.window = globalThis
globalThis.document = {
  createElement: () => ({ set src(v) {}, set onload(v) { v() }, set onerror(v) {} }),
  readyState: 'complete',
  head: { appendChild: () => {} },
}
globalThis.Location = function () {}
globalThis.Navigator = function () {}

const wasmExecCode = readFileSync('poc/web/public/wasm_exec.js', 'utf-8')
eval(wasmExecCode)

async function loadWasm() {
  const wasmBytes = readFileSync('poc/web/public/wasm/atom-tinygo.wasm')
  const go = new globalThis.Go()
  const { instance } = await WebAssembly.instantiate(wasmBytes, go.importObject)
  go.run(instance)
}

const getMemoryMB = () => {
  try { return (process.memoryUsage().heapUsed / 1024 / 1024).toFixed(1) } catch { return 'N/A' }
}

/**
 * 执行单阶梯 — 预生成数据版本
 */
const runTierFromData = (label, collapseData, expandData, collapseFn, expandFn, skipRT = false) => {
  const count = collapseData.length

  const cT0 = performance.now()
  let cErrors = 0
  for (let i = 0; i < count; i++) {
    try { if (!collapseFn(collapseData[i])) cErrors++ } catch { cErrors++ }
  }
  const collapseTime = performance.now() - cT0

  const eT0 = performance.now()
  let eErrors = 0
  for (let i = 0; i < count; i++) {
    try { if (!expandFn(expandData[i])) eErrors++ } catch { eErrors++ }
  }
  const expandTime = performance.now() - eT0

  let rtErrors = -1, rtTime = 0, rtSample = 0
  if (!skipRT) {
    rtSample = Math.min(count, 100)
    const rtT0 = performance.now()
    for (let i = 0; i < rtSample; i++) {
      try {
        const expanded = expandFn(collapseFn(collapseData[i]))
        if (JSON.parse(expanded).Type !== JSON.parse(collapseData[i]).Type) rtErrors = (rtErrors < 0 ? 0 : rtErrors) + 1
      } catch { rtErrors = (rtErrors < 0 ? 0 : rtErrors) + 1 }
    }
    rtErrors = Math.max(0, rtErrors)
    rtTime = performance.now() - rtT0
  }

  return {
    label, count,
    collapse: { timeMs: collapseTime, opsPerSec: (count / collapseTime) * 1000, avgUs: (collapseTime / count) * 1000, errors: cErrors },
    expand: { timeMs: expandTime, opsPerSec: (count / expandTime) * 1000, avgUs: (expandTime / count) * 1000, errors: eErrors },
    roundTrip: { sampleSize: rtSample, timeMs: rtTime, errors: rtErrors },
  }
}

/**
 * 执行单阶梯 — 流式生成版本（大数据量，边生成边跑）
 */
const runTierStreaming = (label, count, collapseFn, expandFn) => {
  const cT0 = performance.now()
  let cErrors = 0
  for (let i = 0; i < count; i++) {
    try { if (!collapseFn(randJSON())) cErrors++ } catch { cErrors++ }
  }
  const collapseTime = performance.now() - cT0

  const eT0 = performance.now()
  let eErrors = 0
  for (let i = 0; i < count; i++) {
    try { if (!expandFn(randClass())) eErrors++ } catch { eErrors++ }
  }
  const expandTime = performance.now() - eT0

  // RT 抽样
  const rtSample = Math.min(count, 100)
  const rtT0 = performance.now()
  let rtErrors = 0
  for (let i = 0; i < rtSample; i++) {
    try {
      const json = randJSON()
      const expanded = expandFn(collapseFn(json))
      if (JSON.parse(expanded).Type !== JSON.parse(json).Type) rtErrors++
    } catch { rtErrors++ }
  }
  const rtTime = performance.now() - rtT0

  return {
    label, count,
    collapse: { timeMs: collapseTime, opsPerSec: (count / collapseTime) * 1000, avgUs: (collapseTime / count) * 1000, errors: cErrors },
    expand: { timeMs: expandTime, opsPerSec: (count / expandTime) * 1000, avgUs: (expandTime / count) * 1000, errors: eErrors },
    roundTrip: { sampleSize: rtSample, timeMs: rtTime, errors: rtErrors },
  }
}

// ---- 主流程 ----

async function main() {
  console.log('=== 加载 Wasm ===')
  const loadT0 = performance.now()
  await loadWasm()
  console.log(`✅ Wasm 加载完成 (${(performance.now() - loadT0).toFixed(2)} ms)\n`)

  const benchData = JSON.parse(readFileSync('poc/benchmark/bench-data.json', 'utf-8'))
  const memBefore = getMemoryMB()
  console.log(`  初始内存: ${memBefore} MB\n`)

  // 预生成数据的阶梯
  const pregenTiers = [
    ['edge', benchData.edge, true],
    ['long', benchData.long, true],
    ['small', benchData.small],
    ['medium', benchData.medium],
    ['large', benchData.large],
    ['xl', benchData.xl],
    ['xxl', benchData.xxl],
  ]

  // 流式生成的阶梯（10w, 100w）
  const streamingTiers = [
    { label: '10 万级', count: 1_000_000 },
    { label: '100 万级', count: 10_000_000 },
  ]

  // ---- Wasm ----
  console.log('=== TinyGo Wasm 测试 ===\n')
  const wasmResults = []

  for (const [key, ds, skipRT = false] of pregenTiers) {
    const result = runTierFromData(ds.label, ds.collapse, ds.expand, globalThis.wasmCollapse, globalThis.wasmExpand, skipRT)
    result.memAfter = getMemoryMB()
    wasmResults.push(result)
    const ok = result.collapse.errors === 0 && result.expand.errors === 0 && (skipRT || result.roundTrip.errors === 0)
    console.log(`  ${ok ? '✅' : '❌'} ${result.label.padEnd(6, '　')} | ${String(result.count).padStart(9)} 条 | Collapse ${result.collapse.timeMs.toFixed(1).padStart(10)}ms avg ${result.collapse.avgUs.toFixed(1).padStart(6)}μs | Expand ${result.expand.timeMs.toFixed(1).padStart(10)}ms avg ${result.expand.avgUs.toFixed(1).padStart(6)}μs | 内存 ${result.memAfter}MB${skipRT ? '' : ` | RT ${result.roundTrip.errors}错`}`)
  }

  for (const tier of streamingTiers) {
    console.log(`  ⏳ ${tier.label} (${tier.count.toLocaleString()} 条) 运行中...`)
    const result = runTierStreaming(tier.label, tier.count, globalThis.wasmCollapse, globalThis.wasmExpand)
    result.memAfter = getMemoryMB()
    wasmResults.push(result)
    const ok = result.collapse.errors === 0 && result.expand.errors === 0 && result.roundTrip.errors === 0
    console.log(`  ${ok ? '✅' : '❌'} ${result.label.padEnd(6, '　')} | ${String(result.count).padStart(9)} 条 | Collapse ${result.collapse.timeMs.toFixed(1).padStart(10)}ms avg ${result.collapse.avgUs.toFixed(1).padStart(6)}μs | Expand ${result.expand.timeMs.toFixed(1).padStart(10)}ms avg ${result.expand.avgUs.toFixed(1).padStart(6)}μs | 内存 ${result.memAfter}MB | RT ${result.roundTrip.errors}错`)
  }

  // ---- JS 对照组 ----
  console.log('\n=== 纯 JavaScript 对照组 ===\n')
  const jsResults = []

  for (const [key, ds, skipRT = false] of pregenTiers) {
    const result = runTierFromData(ds.label, ds.collapse, ds.expand, jsCollapse, jsExpand, skipRT)
    jsResults.push(result)
    const ok = result.collapse.errors === 0 && result.expand.errors === 0 && (skipRT || result.roundTrip.errors === 0)
    console.log(`  ${ok ? '✅' : '❌'} ${result.label.padEnd(6, '　')} | ${String(result.count).padStart(9)} 条 | Collapse ${result.collapse.timeMs.toFixed(1).padStart(10)}ms avg ${result.collapse.avgUs.toFixed(1).padStart(6)}μs | Expand ${result.expand.timeMs.toFixed(1).padStart(10)}ms avg ${result.expand.avgUs.toFixed(1).padStart(6)}μs${skipRT ? '' : ` | RT ${result.roundTrip.errors}错`}`)
  }

  for (const tier of streamingTiers) {
    console.log(`  ⏳ ${tier.label} (${tier.count.toLocaleString()} 条) 运行中...`)
    const result = runTierStreaming(tier.label, tier.count, jsCollapse, jsExpand)
    jsResults.push(result)
    const ok = result.collapse.errors === 0 && result.expand.errors === 0 && result.roundTrip.errors === 0
    console.log(`  ${ok ? '✅' : '❌'} ${result.label.padEnd(6, '　')} | ${String(result.count).padStart(9)} 条 | Collapse ${result.collapse.timeMs.toFixed(1).padStart(10)}ms avg ${result.collapse.avgUs.toFixed(1).padStart(6)}μs | Expand ${result.expand.timeMs.toFixed(1).padStart(10)}ms avg ${result.expand.avgUs.toFixed(1).padStart(6)}μs | RT ${result.roundTrip.errors}错`)
  }

  // ---- 对比汇总 ----
  const memAfter = getMemoryMB()
  const allTiers = wasmResults.filter(r => r.count >= 1000)
  const allJsTiers = jsResults.filter(r => r.count >= 1000)

  const wasmTotalCalls = allTiers.reduce((s, r) => s + r.count, 0) * 2
  const wasmTotalTime = allTiers.reduce((s, r) => s + r.collapse.timeMs + r.expand.timeMs, 0)
  const jsTotalCalls = allJsTiers.reduce((s, r) => s + r.count, 0) * 2
  const jsTotalTime = allJsTiers.reduce((s, r) => s + r.collapse.timeMs + r.expand.timeMs, 0)

  console.log('\n=== 对比汇总 ===\n')
  console.log(`  Wasm 阶梯吞吐:  ${wasmTotalCalls.toLocaleString()} 次 / ${(wasmTotalTime / 1000).toFixed(2)}s = ${(wasmTotalCalls / (wasmTotalTime / 1000)).toLocaleString(undefined, { maximumFractionDigits: 0 })} ops/s`)
  console.log(`  JS   阶梯吞吐:  ${jsTotalCalls.toLocaleString()} 次 / ${(jsTotalTime / 1000).toFixed(2)}s = ${(jsTotalCalls / (jsTotalTime / 1000)).toLocaleString(undefined, { maximumFractionDigits: 0 })} ops/s`)
  console.log(`  Wasm vs JS:      ${(wasmTotalTime / jsTotalTime).toFixed(2)}x (数字越>1, JS 越快)`)

  // ---- 报告 JSON ----
  const report = {
    timestamp: new Date().toISOString(),
    wasmSize: '49.6 KB',
    wasmCompiler: 'TinyGo 0.41.1',
    runtime: 'Bun',
    memoryBefore: `${memBefore} MB`,
    memoryAfter: `${memAfter} MB`,
    wasmTotalCalls, wasmTotalTimeMs: +wasmTotalTime.toFixed(2),
    wasmOpsPerSec: wasmTotalCalls / (wasmTotalTime / 1000),
    jsTotalCalls, jsTotalTimeMs: +jsTotalTime.toFixed(2),
    jsOpsPerSec: jsTotalCalls / (jsTotalTime / 1000),
    speedRatio: +(wasmTotalTime / jsTotalTime).toFixed(2),
    wasm: { tiers: wasmResults.map(r => ({ label: r.label, count: r.count, collapse: { timeMs: +r.collapse.timeMs.toFixed(2), opsPerSec: +r.collapse.opsPerSec.toFixed(0), avgUs: +r.collapse.avgUs.toFixed(2), errors: r.collapse.errors }, expand: { timeMs: +r.expand.timeMs.toFixed(2), opsPerSec: +r.expand.opsPerSec.toFixed(0), avgUs: +r.expand.avgUs.toFixed(2), errors: r.expand.errors }, roundTrip: { sampleSize: r.roundTrip.sampleSize, timeMs: +r.roundTrip.timeMs.toFixed(2), errors: r.roundTrip.errors }, memAfterMB: r.memAfter })) },
    js: { tiers: jsResults.map(r => ({ label: r.label, count: r.count, collapse: { timeMs: +r.collapse.timeMs.toFixed(2), opsPerSec: +r.collapse.opsPerSec.toFixed(0), avgUs: +r.collapse.avgUs.toFixed(2), errors: r.collapse.errors }, expand: { timeMs: +r.expand.timeMs.toFixed(2), opsPerSec: +r.expand.opsPerSec.toFixed(0), avgUs: +r.expand.avgUs.toFixed(2), errors: r.expand.errors }, roundTrip: { sampleSize: r.roundTrip.sampleSize, timeMs: +r.roundTrip.timeMs.toFixed(2), errors: r.roundTrip.errors } })) },
  }

  await Bun.write('poc/benchmark/bench-report.json', JSON.stringify(report, null, 2))
  console.log(`\n📄 报告已保存: poc/benchmark/bench-report.json`)
}

main().catch((err) => console.error('❌', err))
