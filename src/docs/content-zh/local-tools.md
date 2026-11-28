# Caveman 本地工具：记忆、浏览器、Shrink 与 MCP

> 无需 Caveman Cloud 账户，使用 Caveman 的本地 MCP 服务器、记忆存储、浏览器桥接、输出压缩器和工具目录压缩器。

Caveman 附带用于恢复、记忆、浏览器上下文和大命令输出的本地工具。它们无需 Caveman 账户，完全在你的机器上运行。

## MCP 服务器

为检测到的智能体注册恢复服务器：

```bash
caveman tools mcp install
```

运行 `caveman tools mcp uninstall` 移除注册。直接服务器二进制 `caveman-mcp` 通过标准输入输出通信。

它暴露五类工具：

| 工具 | 用途 |
| --- | --- |
| Compress | 缩减符合条件的上下文并返回恢复引用 |
| Retrieve | 按恢复句柄取回确切原文 |
| Stats | 读取本地压缩统计 |
| TOON encode | 编码受支持的结构化输入 |
| TOON decode | 解码并校验 TOON 输入 |

MCP 传输是本地进程 I/O，由宿主智能体决定何时可以调用工具。请尽可能收窄其工具权限。

### 通过 npx 安装

对 Claude Code，把 MCP 服务器加入配置：

```json
{
  "mcpServers": {
    "caveman": { "command": "npx", "args": ["-y", "caveman-mcp"] }
  }
}
```

启动器在首次运行时下载匹配的二进制，校验密钥签名的校验清单和产物 SHA-256，并缓存到 `~/.caveman/bin` 下。不需要 Go 工具链或全局 Caveman 安装。若要改用已审查的现有二进制：

```bash
CAVEMAN_MCP_BIN=/path/to/caveman-mcp npx caveman-mcp
```

## Cavemem

Cavemem 把持久的项目事实存入 SQLite，并用本地 BM25 文本排序检索。

主要操作：

```bash
caveman tools mem remember "fact"
caveman tools mem recall "query"
caveman tools mem supersede <id> "replacement"
caveman tools mem history <id>
caveman tools mem forget <id>
```

Recall 默认返回当前事实，默认的推断 token 预算为 2,000。被取代的历史仍可供检查。被召回的紧凑记录可能包含指向确切存储原文的恢复引用。

记忆是本地持久化，不是模型训练。被记住的陈述可能错误或过时；来源与取代元数据帮助调用方判断。

构建独立二进制：

```bash
go build -o cavemem ./mem/cmd/cavemem
```

## 浏览器桥接

浏览器桥接通过 Chrome DevTools Protocol 连接 Chrome。它捕获无障碍树表示，按查询过滤、压缩，并返回可操作的元素引用。

```bash
caveman tools browse https://example.com "pricing"
caveman tools browse act '<reference>' click
caveman tools browse eval 'document.title'
caveman tools browse recover '<handle>'
caveman tools browse close
```

当语义结构足够时，快照可避免截图。恢复让确切的捕获原文保持可用。浏览器操作和 JavaScript 求值可能改变页面或账户状态；宿主权限策略应区分读取和写入操作。

构建桥接：

```bash
go build ./browse/cmd/caveman-browse
```

作为 MCP 服务器运行：

```bash
caveman-browse
```

直接 CLI 辅助：

```bash
caveman-browse snapshot http://127.0.0.1:3000
caveman-browse snapshot http://127.0.0.1:3000 "save settings"
caveman-browse act <uid> click
caveman-browse recover <handle>
caveman-browse close
```

直接命令共享同一个分离、隔离的 Chrome，直到 `close`；首次使用会创建配置和 CCR 目录。在另一次聚焦快照证明状态之前，操作会报告 `settled:false`。导航允许 `http(s)`、`about:blank` 和有界的 `data:text/html`，但拒绝本地文件和特权协议。

## 输出压缩器

输出压缩器解析大型命令和工具结果，保留高信号结构，并把完整原文存入 CCR。它适用于编译器日志、测试输出、diff、搜索结果和终端记录。

```bash
some-command | caveman tools shrink
caveman tools shrink -- go test ./...
```

结构化 shrink 输入上限为 32 MiB。CLI 命令捕获使用单独的有界限制，默认 8 MiB。超大输入会被拒绝或按调用方策略处理；它不会被静默当作完整内容。

压缩器必须保留错误类别、退出状态、相关路径和恢复句柄。缺少这些字段的简短摘要不是调试输出的安全替代品。

## 工具目录压缩器

`caveman-shrink` 专门处理 MCP 和 OpenAI 风格的工具体目录。它保留工具名、参数、枚举、必填字段、默认值、常量和 `$ref` 目标，同时移除注记并缩短长描述。描述缩减是有损的，可能改变工具选择。

```bash
cat tools.json | caveman-shrink > tools.min.json
caveman-shrink lint tools.json
caveman-shrink recover <handle> > tools.original.json
```

输入上限为 32 MiB。格式错误或未胜出的输入原样通过。在输出紧凑目录和句柄之前，确切原文必须已提交到 CCR。

## 本地存储

本地代理和工具通常使用这些路径：

```text
~/.caveman/caveman.db
~/.caveman/ccr.db
~/.caveman/mem/mem.db
~/.caveman/mem/ccr.db
~/.caveman/caveman.yaml
~/.caveman-cloud/config.json
```

项目覆盖使用 `./.caveman/config.json`。备份或删除这些文件前请知悉：恢复句柄和学到的观测可能不再可解析，本地记忆也会一起消失。
