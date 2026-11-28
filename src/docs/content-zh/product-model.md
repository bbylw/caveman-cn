# Caveman 产品模型：技能、代理与本地运行时分层

> Caveman 有两条采用路径：用于更短回答的响应技能，以及用于上下文压缩的本地运行时。了解各层如何组合。

Caveman 有两条本地采用路径。想要更短回答就安装响应技能；想减少发给模型的上下文、保留本地测量，或给智能体提供恢复工具，就安装运行时。两者可以独立运行。

## 分层图

| 层 | 职责 | 账户 | 许可证 |
| --- | --- | --- | --- |
| 技能、hook 与插件 | 要求智能体用更少废话回答，同时保留技术文本 | 不需要 | Apache-2.0 |
| CLI | 安装组件、启动智能体、暴露本地命令，并连接可选的托管命令 | 本地命令不需要 | Apache-2.0 |
| 引擎 | 检测载荷形态、应用匹配的转换、统计估算 token，并存储恢复数据 | 不需要 | Apache-2.0 |
| 本地代理 | 让提供方请求经过引擎，并写入本地用量行 | 不需要 | Apache-2.0 |
| MCP、memory、browser 与 shrink 二进制 | 暴露恢复与专用本地上下文工具 | 不需要 | Apache-2.0 |
| SDK 与中间件 | 向应用代码加入压缩、上下文组装、工具、追踪和提供方路由 | 本地使用不需要账户 | Apache-2.0 |
| 互联命令 | 访问已认证的托管项目 | 需要 | CLI 仍为 Apache-2.0 |

整个仓库为 Apache-2.0。见 [LICENSING.md](https://github.com/JuliusBrussee/caveman/blob/main/LICENSING.md)。

## 响应压缩

`caveman` 技能改变回答风格。它删除废话、缩短常见措辞，并在更强档位允许使用片段。代码块、确切错误、命令、标识符和技术细节保持完好。

这条路径影响模型输出。它的指令文本也会消耗输入 token。短任务在启用技能后可能总 token 更高。正确的比较方式是同等任务的提供方报告用量。见[诚实数字](/caveman/benchmarks)。

## 上下文压缩

本地运行时改变选定的模型输入。智能体可能反复发送旧的工具结果和日志，加上文件、schema 或历史。引擎对每个候选分类，并应用针对内容的压缩器。每个有损结果都遵循这个顺序：

1. 把确切的原始字节存入 Caveman Context Recovery（CCR）。
2. 返回更小的模型可见表示。
3. 附带一个可以恢复原文的句柄。
4. 如果存储、解析或大小检查失败，就原样透传原始字节。

本地代理监听回环地址，用调用方的提供方凭据转发请求。它把用量记录到本地 SQLite 数据库。本地 token 缩减的依据是 `inferred`，因为引擎使用离线分词器，而不是提供方的计费计数器。

## 保留你现有的智能体

CLI 通过为子进程改变提供方端点来包装已安装的编码智能体。它不会替换智能体循环。声明式配置描述当前七个启动目标：Claude Code、Codex、Gemini CLI、Aider、Hermes、OpenClaw 和 opencode。

应用可以通过修改提供方 SDK 的 base URL 使用同一个代理。可直接复制的配方覆盖 Anthropic、OpenAI、Google Gen AI、Vercel AI SDK、LangChain、LiteLLM、CrewAI、Pydantic AI、OpenAI Agents SDK 和原生 HTTP。运行：

```bash
caveman tools sdk
caveman snippets
caveman snippets openai-ts --app my-service
```

## 本地与互联的边界

本地压缩不需要 Caveman 账户。登录会增加互联命令，并可能持久保存托管网关 URL。命令发现把这两个界面分开：

```bash
caveman help tools   # 本地命令
caveman help cloud   # 已认证命令
```

托管流量的数据流与本地 wrap 不同。本地 wrap 把请求内容发给所选模型提供方，并把 CCR 留在磁盘上。托管网关在代理时必然接收请求和响应内容。[SECURITY.md](https://github.com/JuliusBrussee/caveman/blob/main/SECURITY.md) 列出了两种流程。

## 证据标签

Caveman 使用标签说明数字是如何产生的：

- `inferred`：本地估算，通常来自离线 `o200k_base` 分词器或目录标价
- `provider-reported`：模型提供方返回的用量计数器
- `benchmark_counterfactual`：在固定方法下的配对基准结果
- `verified`：互联证据状态，本地工具永远不会生成

这些标签不会因为措辞而互相转换。本地估算即使结果看起来很合理，也仍然是 `inferred`。

## 选择最小的路径

| 目标 | 命令或组件 |
| --- | --- |
| 更短的回答 | 安装技能；运行 `/caveman` |
| 字节一致的本地计量 | `caveman wrap --off <agent>` |
| 可恢复的本地压缩 | `caveman <agent>` |
| 为受支持的视觉模型渲染密集文本 | `caveman wrap --pixel <agent>` |
| 提供方 SDK 集成 | 修改 base URL 或使用 `@caveman-ai/sdk` |
| 持久本地记忆 | `caveman tools mem` |
| 压缩的浏览器上下文 | `caveman tools browse` |

从一层开始。只有当另一层的实测结果能覆盖它在你工作负载上的开销时，才加上它。
