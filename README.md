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

当前是占位仓库，已确定命名从 `atom-engine` 简化为 `atom`。

## 验证

```bash
go test ./...
```

