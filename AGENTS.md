# keepdb-atom 协作规则

## 语言与文档

- 默认使用中文交流、中文记录、中文总结。
- 命令、路径、环境变量、包名、模块名、API 名称和配置键保持原文。
- 未确认事项必须明确写“未确认”，不要补事实。

## 项目边界

- 本仓库是 `github.com/keepdb/atom` 的 Go 真相源。
- `atom` 负责声明式原子协议的 Collapse、Expand、Guard、Preset 匹配和 Feature Matrix 构建。
- 本仓库不直接绑定 DuckDB、OR-Tools、Nuxt 或前端 UI。
- WASM 消费封装放在 `@keepdb/wasm` 仓库的 `wasm.atom` 模块中维护。
- `poc/` 存放当前 Go/WASM 声明式表单协议验证资料；生成的 `.wasm`、benchmark 数据和报告 JSON 不作为真相源提交。

## 实现约定

- Go 包保持小而清晰，优先用标准库。
- 核心解析逻辑必须可编译为 TinyGo/WASM。
- Token 解析必须避免 ReDoS 风险，优先使用 Go 标准 `regexp` 或手写线性扫描。
- 新增能力必须有最小测试，并说明边界条件。

## 验证

```bash
go test ./...
```
