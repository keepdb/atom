import './style.css'
import { bootstrap } from './app.ts'

const app = document.querySelector<HTMLDivElement>('#app')!

app.innerHTML = `
<div class="min-h-screen bg-base-200 flex items-center justify-center p-4">
  <div class="card bg-base-100 shadow-xl w-full max-w-2xl">
    <div class="card-body">
      <!-- 标题栏 -->
      <div class="flex items-center justify-between">
        <h1 class="card-title text-xl">Go Wasm Form Engine</h1>
        <span id="wasm-status" class="badge badge-ghost">等待加载</span>
      </div>

      <!-- Wasm 指标 -->
      <div id="wasm-metrics" class="stats stats-horizontal shadow w-full mt-2">
        <div class="stat text-center">
          <div class="stat-title text-xs">加载耗时</div>
          <div class="stat-value text-lg">--</div>
        </div>
        <div class="stat text-center">
          <div class="stat-title text-xs">Wasm 大小</div>
          <div class="stat-value text-lg">--</div>
        </div>
      </div>

      <!-- 模式选择 -->
      <div class="flex gap-2 mt-4">
        <label class="label cursor-pointer gap-2">
          <input type="radio" name="mode" value="collapse" class="radio radio-primary radio-sm" checked />
          <span class="label-text">Collapse (JSON → Class)</span>
        </label>
        <label class="label cursor-pointer gap-2">
          <input type="radio" name="mode" value="expand" class="radio radio-primary radio-sm" />
          <span class="label-text">Expand (Class → JSON)</span>
        </label>
      </div>

      <!-- 输入输出 -->
      <div class="grid grid-cols-1 gap-3 mt-2">
        <textarea
          id="input-area"
          class="textarea textarea-bordered h-28 font-mono text-sm"
          placeholder='{"Type":"input","Width":250,"BgColor":"slate","IsRequired":true}'
        ></textarea>

        <div class="flex gap-2 justify-center">
          <button id="btn-collapse" class="btn btn-primary btn-sm">To Class ▸</button>
          <button id="btn-expand" class="btn btn-secondary btn-sm">◂ To JSON</button>
          <button id="btn-stress" class="btn btn-outline btn-sm">⚡ 10,000 次压测</button>
        </div>

        <textarea
          id="output-area"
          class="textarea textarea-bordered h-28 font-mono text-sm"
          placeholder="form-input w-250 bg-slate required"
          readonly
        ></textarea>
      </div>

      <!-- 执行耗时 -->
      <div class="flex justify-between items-center mt-2 text-xs opacity-70">
        <span>Collapse: <span id="collapse-timing">--</span></span>
        <span>Expand: <span id="expand-timing">--</span></span>
      </div>

      <!-- 压力测试结果 -->
      <div id="stress-output" class="mt-2 text-sm collapse collapse-arrow bg-base-200 rounded-box">
        <div class="collapse-title text-xs font-bold">压力测试结果</div>
        <div class="collapse-content text-xs">等待执行...</div>
      </div>
    </div>
  </div>
</div>
`

bootstrap()
