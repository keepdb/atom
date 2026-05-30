import { initWasm, callCollapse, callExpand, stressTest } from './wasm-loader.ts'

const $ = (sel: string) => document.querySelector(sel) as HTMLElement

const formatBytes = (bytes: number): string => {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / 1024 / 1024).toFixed(2)} MB`
}

const formatMs = (ms: number): string => `${ms.toFixed(2)} ms`

const runCollapse = () => {
  const input = $('#input-area') as HTMLTextAreaElement
  const output = $('#output-area') as HTMLTextAreaElement
  const timing = $('#collapse-timing') as HTMLElement

  const { result, duration } = callCollapse(input.value)
  output.value = result
  timing.textContent = formatMs(duration)
}

const runExpand = () => {
  const input = $('#input-area') as HTMLTextAreaElement
  const output = $('#output-area') as HTMLTextAreaElement
  const timing = $('#expand-timing') as HTMLElement

  const { result, duration } = callExpand(input.value)
  output.value = result
  timing.textContent = formatMs(duration)
}

const runStressTest = () => {
  const iterations = 10_000
  const input = $('#input-area') as HTMLTextAreaElement

  const collapseTime = stressTest(
    () => callCollapse(input.value),
    iterations,
  )
  const expandTime = stressTest(
    () => callExpand(input.value),
    iterations,
  )

  const stressOutput = $('#stress-output') as HTMLElement
  stressOutput.innerHTML = `Collapse ${iterations} 次: ${formatMs(collapseTime)}<br/>Expand ${iterations} 次: ${formatMs(expandTime)}<br/>平均单次: ${formatMs((collapseTime + expandTime) / (iterations * 2))}`
}

const setInputPlaceholder = () => {
  const mode = document.querySelector('input[name="mode"]:checked') as HTMLInputElement
  const input = $('#input-area') as HTMLTextAreaElement
  const output = $('#output-area') as HTMLTextAreaElement

  if (mode.value === 'collapse') {
    input.placeholder = '{"Type":"input","Width":250,"BgColor":"slate","IsRequired":true}'
    output.placeholder = 'form-input w-250 bg-slate required'
  } else {
    input.placeholder = 'required bg-blue form-select'
    output.placeholder = '{"Type":"select","Width":0,"BgColor":"blue","IsRequired":true}'
  }

  input.value = ''
  output.value = ''
}

export const bootstrap = async () => {
  const statusEl = $('#wasm-status') as HTMLElement
  const metricsEl = $('#wasm-metrics') as HTMLElement

  statusEl.textContent = '⏳ 加载中...'
  statusEl.className = 'badge badge-warning'

  try {
    const metrics = await initWasm()

    statusEl.textContent = '✅ 就绪'
    statusEl.className = 'badge badge-success'
    metricsEl.innerHTML = `
      <div class="text-sm"><span class="font-bold">加载耗时:</span> ${formatMs(metrics.loadTime)}</div>
      <div class="text-sm"><span class="font-bold">Wasm 大小:</span> ${formatBytes(metrics.wasmSize)}</div>
    `

    // 绑定事件
    $('#btn-collapse')?.addEventListener('click', runCollapse)
    $('#btn-expand')?.addEventListener('click', runExpand)
    $('#btn-stress')?.addEventListener('click', runStressTest)
    document.querySelectorAll('input[name="mode"]').forEach((el) => {
      el.addEventListener('change', setInputPlaceholder)
    })

    // 初始化 placeholder
    setInputPlaceholder()
  } catch (err) {
    statusEl.textContent = `❌ 加载失败: ${err}`
    statusEl.className = 'badge badge-error'
  }
}
