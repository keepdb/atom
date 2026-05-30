# atom

`atom` 是 KeepDB 的声明式原子协议引擎，用于把任意业务实体坍缩为一维 Token 串，再按需展开、校验并转换为可供检索、存储和约束求解使用的特征矩阵。

目标仓库：

```text
github.com/keepdb/atom
```

## 定位

- `Collapse`：结构化对象 -> 一维 Token 串。
- `Expand`：一维 Token 串 -> 运行时对象。
- `Guard`：Token 长度、格式、类型和安全默认值校验。
- `Preset`：规则注册、双级哈希桶和线性安全匹配。
- `Matrix`：Token 集合 -> 稀疏特征矩阵。

## 边界

- 不直接封装 DuckDB；DuckDB 存储和查询由 `@keepdb/wasm-duckdb` 或其他数据层负责。
- 不直接封装 OR-Tools；约束模型构建和求解由 `@keepdb/wasm-ortools` 或后端求解服务负责。
- 不直接承载 Nuxt UI；前端消费层通过独立 WASM wrapper 接入。

## 当前状态

当前是 PoC 仓库，已从 `/Users/benz/Codes/PoC/golang` 迁入声明式表单协议引擎：

- 根包提供 `Collapse()` 和 `Expand()`，验证 JSON 配置与一维 Token 串的双向转换。
- `cmd/wasm` 提供浏览器/JS 侧 `wasmCollapse` 与 `wasmExpand` 导出。
- `poc/web` 保留 Vite WebAssembly demo。
- `poc/benchmark` 保留阶梯压力测试脚本；完整 100 万级压测结果仍未确认，阶段性报告见 `docs/poc/阶段性压力测试报告.md`。

## 命令

```bash
go test ./...
make build-tinygo
make copy-exec-tinygo
make verify-wasm
make bench-data
make bench
```

## 验证

```bash
go test ./...
```
