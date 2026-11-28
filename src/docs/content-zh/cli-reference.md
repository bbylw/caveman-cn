# Caveman CLI 参考：命令、参数与输出

> caveman 与 cave CLI 的完整参考。覆盖主命令、本地工具、运行时控制、学习命令，以及带参数和示例的互联云命名空间。

`caveman` 命令行程序（也可用短别名 `cave`）是本地包装、代理控制、工具管理和云互联操作的主要接口。脚本中应优先使用 `caveman` 以保持清晰；`cave` 适合交互式终端。npm CLI 需要 Node.js 22.13 或更新版本。

运行 `caveman help <command>` 查看已安装版本的帮助。本页说明命令组和重要行为。

## 主命令

这些是运行智能体和检查状态时最常用的命令。

| 命令 | 用途 | 需要账户 |
| --- | --- | --: |
| `caveman <agent>` | 持久启用原生集成，然后运行受支持智能体 | 否 |
| `caveman wrap <agent>` | 运行一次临时包装会话，不写持久宿主配置 | 否 |
| `caveman run -- <command>` | 通过本地层运行任意命令 | 否 |
| `caveman learn` | 对本地观测到的改进排名 | 否 |
| `caveman status` | 显示本地运行时、模式和连接状态 | 否 |
| `caveman login` | 把安装连接到 Caveman Cloud | 是 |
| `caveman tools` | 打开本地工具命名空间 | 否 |
| `caveman cloud` | 打开互联服务命名空间 | 是 |

支持的智能体快捷方式有 `aider`、`claude`、`codex`、`gemini`、`hermes`、`kilo`（`kilocode` 别名）、`openclaw`、`opencode`、`pi` 和 `qwen`。

```bash
caveman claude
caveman kilo run "review this repository"
caveman qwen -p "review this repository"
caveman codex --full-auto
caveman run -- my-agent --project .
```

智能体名之后的参数会传给该智能体。`caveman run` 中 `--` 之后的参数会传给所选命令。

## 本地工具命名空间

`caveman tools` 按职责对较少使用的本地命令分组。

| 组 | 命令 |
| --- | --- |
| Think | `compress`、`shrink`、`toon`、`convert` |
| Remember | `mem`、`retrieve` |
| Execute | `mcp`、`hooks`、`browse`、`skills`、`sdk` |
| Inspect | `stats`、`trial`、`evals`、`config` |

### compress

压缩来自标准输入或文件的文本。压缩在本地进行。有恢复存储时，有损输出包含恢复句柄。

```bash
caveman tools compress < long-context.txt
caveman tools retrieve ccr_0123456789abcdef0123456789abcdef
```

当应用需要 HTTP 代理而不是一次性命令时，使用 `caveman start`。

### shrink

缩减大型命令或工具输出，同时保留选定的结构和恢复引用。超过命令限制的输入会被拒绝，而不是部分处理。

### toon

使用 TOON 编码或解码结构化数据。编码只在合适数据上胜出，通常是统一的对象数组。它不是字节保持的转换。

### convert

把受支持的已安装技能打包为像素形式，用于选定的智能体或项目。参数包括 `--agent`、`--project`、`--skill`、`--dir`、`--density`、`--dry-run`、`--revert` 和 `--force`。改动大型技能树前先运行 dry run。

### mem

管理本地持久记忆。可用操作包括 `remember`、`recall`、`supersede`、`history` 和 `forget`。见[本地工具](/caveman/local-tools)。

### mcp

为检测到的智能体安装或移除本地模型上下文协议注册。服务器选项包括恢复、浏览器、互联只读证据和可选委派工具。

```bash
caveman tools mcp install claude --server caveman
caveman tools mcp uninstall claude --server caveman
caveman tools mcp install qwen --server caveman
caveman tools mcp uninstall qwen --server caveman
```

Qwen 注册写入 `~/.qwen/settings.json`。Caveman 保留同级设置，并拒绝替换或移除未记录为 Caveman 所有的条目。

`caveman-mcp` 二进制本身通过标准输入输出提供压缩、恢复、统计和 TOON 工具。

### hooks

安装或检查受支持的智能体 hook。hook 为智能体原生事件系统加入本地上下文和紧凑输出行为。见[技能与智能体](/caveman/skills)。

### browse

通过本地浏览器桥接控制 Chrome 会话。

```bash
caveman tools browse https://example.com "main article"
caveman tools browse act '<element-reference>' click
caveman tools browse eval 'document.title'
caveman tools browse recover '<recovery-handle>'
caveman tools browse close
```

浏览器求值会在所附页面中执行 JavaScript。请把表达式当作代码，只在信任的页面上使用。

### skills

列出、预览、安装、添加或导入技能。安装前预览外部技能。

```bash
caveman tools skills list
caveman tools skills preview owner/repository
caveman tools skills install owner/repository
```

### sdk

打印或应用受支持 SDK 与智能体框架的集成配方。配方覆盖 Anthropic、OpenAI、Google Gen AI、Vercel AI SDK、LangChain、LiteLLM、CrewAI、Pydantic AI、OpenAI Agents SDK 和直接 `curl` 用法。

### stats、trial 与 evals

- `stats` 报告本地压缩和用量记录。
- `trial` 针对夹具或配置的提供方演练本地特性。
- `evals` 运行安装构建中可用的评估相关命令。

本地观测不是已验证的节省。见[账目与证据](/caveman/accounting-and-evidence)。

### config

读取或修改本地特性配置。

```bash
caveman tools config path
caveman tools config get think.mode
caveman tools config set think.mode compress
```

键、值和优先级见[配置](/caveman/configuration)。

## 运行时命令

### start

启动回环 HTTP 代理。默认地址为 `127.0.0.1:8787`。

```bash
caveman start
```

代理使用 `~/.caveman/caveman.yaml`，除非 `CAVEMAN_CONFIG` 指定了其他文件。它把本地运维数据存在 `~/.caveman/caveman.db`。

### setup

检查或安装本地运行时组件。

```bash
caveman setup
caveman setup --install
caveman setup --json
caveman setup --agent-native claude
caveman setup --agent-native codex
```

在 `--agent-native` 命令上加 `--remove` 可移除该集成。

### wrap

`wrap` 是智能体快捷方式使用的显式形式。

```bash
caveman wrap claude
caveman wrap --off codex
caveman wrap --pixel gemini
caveman wrap --workflow review opencode
caveman wrap qwen
```

- 默认模式启用受支持的本地压缩、结构化数据编码、恢复和输出缩减。
- `--off` 运行字节安全的直通记录。
- `--pixel` 为配置中列出的模型启用有损的文本转图片上下文传输。
- `--workflow` 在已安装配置支持时选择具名工作流。

记录模式从不改变模型可见的请求字节。

## 学习命令

`caveman learn` 读取本地观测并对可能的改进排名。

```bash
caveman learn
caveman learn --since 7d --sources claude,codex,gemini,opencode,aider
caveman learn --all
caveman learn --repo my-project
caveman learn --json
caveman learn implement codex --prompt "focus on config fixes"
caveman learn apply claude_md_weight:project --dry-run
caveman learn simulate claude_md_weight:project recurring_context:repaste:<fingerprint>
caveman learn applied claude_md_weight:project --fix-kind claude_md_weight --note "approved and re-measured"
```

输出格式包括纯文本、JSON 和 Markdown。`--all` 会增加每个 sink、已确认结果、按仓库观测和高级命令提示。`--repo` 在分析前过滤会话。`apply` 准备一个候选；`simulate` 在扫描历史上汇总反事实规模；`applied` 在 Caveman 的结果存储中记录一个已完成、重新测量过的修复。在出现更强证据之前，建议仍是推断的机会。Aider 扫描仍通过 `CAVEMAN_AIDER_ROOT` 选择加入，因为它的历史是仓库本地的。完整参考：[caveman learn](/caveman/learn)。

## 互联命名空间

`caveman cloud` 是账户与网络命名空间。其命令组覆盖：

- **account**：`whoami`、`projects`、`keys`、`providers`、`billing`
- **evidence**：`score`、`costs`、`plan`、`traces`、`experiments`、`receipts`
- **governance**：`audit`、`sync`、`agent`

这些命令需要已连接的安装，并可能依赖计划或组织策略。本参考记录客户端行为和公开契约，不涉及托管实现细节。

## 退出与失败行为

命令在参数无效、配置被拒、依赖缺失和操作失败时使用非零退出状态。破坏性或含义不明的本地转换应在提供时使用 `--dry-run`。压缩路径优先使用原始输入，而不是不安全或不完整的输出。
