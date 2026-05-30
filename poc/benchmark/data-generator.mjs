/**
 * 压力测试数据生成器
 * bun run poc/benchmark/data-generator.mjs
 *
 * 生成策略:
 * - 标准: 随机 FormConfig JSON + 随机类名字符串
 * - 边界: 空输入、极端值、超长字符串、全非法标签
 * - 混合: 多字段组合 + 乱序 + 大量非法标签
 * - 尺寸阶梯: 小 / 中 / 大 / 超大 / 海量
 */

const randInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min
const pick = (arr) => arr[randInt(0, arr.length - 1)]

const TYPES = ['input', 'select', 'textarea', 'checkbox', 'radio', 'file', 'hidden', 'button', 'submit', 'reset', 'color', 'date', 'email', 'number', 'password', 'range', 'search', 'tel', 'url', 'week']
const COLORS = ['slate', 'gray', 'zinc', 'neutral', 'stone', 'red', 'orange', 'amber', 'yellow', 'lime', 'green', 'emerald', 'teal', 'cyan', 'sky', 'blue', 'indigo', 'violet', 'purple', 'fuchsia', 'pink', 'rose']

const genSingleJSON = () => JSON.stringify({
  Type: pick(TYPES),
  Width: randInt(0, 2000),
  BgColor: pick(COLORS),
  IsRequired: Math.random() > 0.5,
})

const genSingleClass = (injectInvalid = true) => {
  const tokens = []
  if (Math.random() > 0.1) tokens.push(`form-${pick(TYPES)}`)
  if (Math.random() > 0.1) tokens.push(`w-${randInt(0, 2000)}`)
  if (Math.random() > 0.1) tokens.push(`bg-${pick(COLORS)}`)
  if (Math.random() > 0.3) tokens.push('required')
  if (injectInvalid) {
    for (let i = 0; i < randInt(0, 3); i++) {
      tokens.splice(randInt(0, tokens.length), `invalid-${randInt(1000, 9999)}`)
    }
  }
  for (let i = tokens.length - 1; i > 0; i--) {
    const j = randInt(0, i)
    ;[tokens[i], tokens[j]] = [tokens[j], tokens[i]]
  }
  return tokens.join(' ')
}

// ---- 边界场景生成 ----

const genEdgeCases = () => ({
  label: '边界场景',
  count: 8,
  collapse: [
    '{}',                                                          // 空 JSON
    '{"Type":"","Width":0,"BgColor":"","IsRequired":false}',       // 全空值
    '{"Type":"input","Width":99999,"BgColor":"red","IsRequired":true}', // 极大 Width
    '{"Type":"' + 'a'.repeat(500) + '","Width":0,"BgColor":"","IsRequired":false}',  // 超长 Type
    '{"Type":"input","Width":0,"BgColor":"","IsRequired":true}',  // 仅 IsRequired
    '{"Type":"textarea","Width":0,"BgColor":"","IsRequired":false}', // 仅 Type
    '{"Type":"","Width":1,"BgColor":"blue","IsRequired":false}',  // 仅 Width + BgColor
    '{"Type":"checkbox","Width":0,"BgColor":"","IsRequired":false}', // 最短有效
  ],
  expand: [
    '',                                                          // 空字符串
    'invalid-tag unknown-tag bogus',                             // 全非法
    'required',                                                  // 仅 required
    'form-input',                                                // 仅类型
    'w-0',                                                       // 宽度 0
    'bg-transparent',                                            // 不存在的颜色
    'invalid-1 form-text w-300 invalid-2 bg-red invalid-3 required invalid-4', // 混合大量非法
    'form-checkbox required w-99999 bg-' + 'x'.repeat(200),     // 超长背景色
  ],
})

// ---- 超长输入生成 ----

const genLongInputs = () => ({
  label: '超长输入',
  count: 3,
  collapse: [
    JSON.stringify({ Type: 'input', Width: 2147483647, BgColor: 'a'.repeat(1000), IsRequired: true }),
    JSON.stringify({ Type: 'select', Width: 1, BgColor: 'b'.repeat(5000), IsRequired: false }),
    JSON.stringify({ Type: 'textarea', Width: 0, BgColor: '', IsRequired: true }),
  ],
  expand: [
    Array(100).fill('form-input').join(' '),                           // 100 个重复 form
    Array(50).fill('invalid-xxxxx').join(' ') + ' w-100 bg-red',       // 大量非法 + 少量合法
    Array(200).fill('required').join(' '),                               // 200 个 required
  ],
})

// ---- 数据集生成 ----

const generateBenchData = () => {
  const datasets = {
    edge: genEdgeCases(),
    long: genLongInputs(),
    small:  { label: '小', count: 100, collapse: [], expand: [] },
    medium: { label: '中', count: 1_000, collapse: [], expand: [] },
    large:  { label: '大', count: 10_000, collapse: [], expand: [] },
    xl:     { label: '超大', count: 50_000, collapse: [], expand: [] },
    xxl:    { label: '海量', count: 200_000, collapse: [], expand: [] },
  }

  // 10w/100w 不预生成（避免 OOM），由 benchmark 脚本流式生成
  const streamingTiers = [
    { key: 'xxxl', label: '10 万级', count: 1_000_000 },
    { key: 'xxxxl', label: '100 万级', count: 10_000_000 },
  ]

  for (const key of ['small', 'medium', 'large', 'xl', 'xxl']) {
    const ds = datasets[key]
    for (let i = 0; i < ds.count; i++) {
      ds.collapse.push(genSingleJSON())
      ds.expand.push(genSingleClass())
    }
  }

  return datasets
}

const data = generateBenchData()
const outPath = 'poc/benchmark/bench-data.json'
await Bun.write(outPath, JSON.stringify(data))

console.log('=== 压力测试数据集已生成 ===\n')
let total = 0
for (const [key, ds] of Object.entries(data)) {
  const avgJsonLen = ds.collapse.reduce((s, v) => s + v.length, 0) / ds.count
  const avgClassLen = ds.expand.reduce((s, v) => s + v.length, 0) / ds.count
  console.log(`  ${(ds.label + ' ').padEnd(6, '　')}(${key.padEnd(6)}): ${String(ds.count).padStart(7)} 条 × 2 | JSON 均长 ${avgJsonLen.toFixed(0)}B | Class 均长 ${avgClassLen.toFixed(0)}B`)
  total += ds.count * 2
}
console.log(`\n  总计: ${total.toLocaleString()} 条`)
console.log(`  输出: ${outPath} (${(Bun.file(outPath).size / 1024 / 1024).toFixed(1)} MB)`)
