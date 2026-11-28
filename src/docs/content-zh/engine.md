# Caveman Engine：为 AI 智能体做本地上下文压缩

> 了解 Caveman Engine 如何检测、压缩并恢复智能体上下文。覆盖压缩流水线、16 个内置压缩器、恢复、token 账目和 CLI 用法。

Caveman Engine 是一个用于缩减模型上下文的本地 Go 库和命令行运行时。它检测输入形态，选择匹配的压缩器，在有损转换需要恢复时存储确切原文，并且只在结果通过大小和安全检查时才输出。引擎在本地运行，不需要 Caveman 账户。

## 库调用

四个操作构成稳定的核心 API：

| 操作 | 用途 |
| --- | --- |
| `Compress` | 在某种模式与策略下检测并压缩输入 |
| `Retrieve` | 从句柄恢复确切的原始字节 |
| `Detect` | 对输入分类而不改变它 |
| `Stats` | 读取本地压缩统计 |

`Simulate` 是辅助操作，在不提交正常运行时副作用的情况下评估转换。

调用方应把原始字节输出视为有效结果。它意味着没有符合条件的转换通过所有闸门。

## 压缩流水线

```mermaid
flowchart LR
    A["输入字节"] --> B["检测形态"]
    B --> C["选择压缩器"]
    C --> D["转换"]
    D --> E{"更小且有效？"}
    E -- 否 --> A
    E -- 是 --> F{"需要恢复？"}
    F -- 否 --> G["输出紧凑字节"]
    F -- 是 --> H["存储确切原文"]
    H --> I{"存储成功？"}
    I -- 否 --> A
    I -- 是 --> G
```

没有压缩器、解析错误、结果更大或恢复存储失败时，都返回原始字节。未知模式也返回原始字节。`record` 模式始终直通输入。

## 自动检测

自动检测能识别：

- JSON
- 测试报告（JUnit XML 根元素，或顶层 pytest-json-report / Jest JSON 键，且至少解析出一个测试）
- 终端输出
- diff
- HTML
- 表格数据
- 源代码
- 日志
- 搜索结果
- 配置文本
- 一般文本

有些压缩器仅限显式使用，因为自动选择会有歧义或不安全。TOON、无障碍树、工具 schema 转换、重复转换和工具 schema 注记转换不会被通用检测选中。

## 压缩器注册表

默认注册表包含 16 个压缩器：

1. JSON
2. 日志
3. 代码
4. diff
5. 搜索结果
6. 文本
7. HTML
8. 表格
9. 配置
10. 工具 schema
11. 工具 schema 注记
12. TOON
13. 无障碍树
14. 重复
15. 终端输出
16. 测试报告（JUnit、pytest、Jest）：保留计数和每个失败

代码压缩器保留 import、签名和类型声明，省略函数体。cgo 构建用 tree-sitter 解析 Go、Python、TypeScript、JavaScript、Rust、Java、C 和 C++；纯 Go 构建用标准库解析 Go。发布的 `caveman-proxy` 和 `caveman-engine` 在全部六个目标上都是 cgo 构建，用固定版本的 zig 交叉编译（`scripts/build-release-binaries.mjs`）；bin-v2.0.2 及更早的发布是纯 Go，所以它们的代码压缩只覆盖 Go。另外四个发布二进制、容器镜像以及任何 `CGO_ENABLED=0` 的源码构建仍是纯 Go。两种构建中 GDScript 都由行扫描器省略：该语言按缩进划分作用域，两者也都没有它的语法。

每个压缩器声明安全类别并实现自己的解析与输出规则。当前压缩器属于有损类 S4，即使某个具体输入在结构上可以往返。调用方不能从压缩器名称推断字节安全。

## 恢复要求

只有当确切原始字节可恢复时，才允许输出有损结果。原生调用方提供恢复存储。浏览器构建使用内存存储；宿主运行时通常使用 SQLite。没有恢复存储时，引擎保留原始输入。

句柄、限制和对象指针见[上下文恢复](/caveman/context-recovery)。

## Token 账目

引擎在可用时使用离线 `o200k_base` 计数器，回退到基于字符的估算。因此本地计数使用 `inferred` 依据，除非提供方提供自己的用量。它们适合比较和容量规划，不用于提供方账单对账。

## 输入限制

CLI 压缩接受最大 64 MiB 的输入。恢复存储有单独配置的容量和默认 512 MiB 的载荷上限。超过限制的输入按调用方契约被拒绝或透传；它们绝不会被静默截断。

## 原生与 WebAssembly 构建

引擎可以作为：

- Go 库
- 由 JavaScript 启动器使用的原生 CLI
- 面向浏览器兼容消费者的 WebAssembly 模块

从仓库根目录构建原生引擎：

```bash
go build ./engine/cmd/caveman-engine
```

运行引擎测试：

```bash
go test ./engine/...
```

WebAssembly 使用内存恢复，因为浏览器运行时不能直接访问宿主 SQLite 存储。

## 引擎 CLI

```text
caveman-engine compress < input
caveman-engine detect < input
caveman-engine retrieve <handle>
caveman-engine stats
caveman-engine registry
caveman-engine toon encode|decode
caveman-engine pixel render|simulate
caveman-engine evals run [--fixtures DIR]
```

读取 stdin 的命令强制执行 64 MiB 输入限制，超过时以 `cave_input_too_large` 失败。调用方提供的 eval 夹具被限制在 `DIR` 内；路径穿越和逃逸的符号链接会故障关闭。

持久 CCR 存储默认最多保留 512 MiB 载荷。启动前把 `CAVEMAN_CCR_MAX_BYTES` 设为正字节数可选择不同上限。达到上限时，新的有损转换故障关闭为原始字节透传；现有句柄绝不被驱逐，并保持可恢复。

## 添加压缩器

新压缩器需要：

1. 无歧义的名称和声明的安全类别
2. 有界解析和确定性输出
3. 无效输入时回退原始字节
4. 有损输出的恢复集成
5. 覆盖有效、无效、更大输出和边界情况的夹具
6. 只有在自动或显式选择行为清晰时，才注册到默认注册表

公开性能声明需要已提交的夹具、方法、token 依据和质量检查。见[测试与基准](https://github.com/JuliusBrussee/caveman/blob/main/docs/technical/testing-and-benchmarks.md)。

引擎源码与仓库其余部分一样采用 Apache-2.0 许可。见 [`LICENSING.md`](https://github.com/JuliusBrussee/caveman/blob/main/LICENSING.md)。
