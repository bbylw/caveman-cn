# Caveman：用声音和代理减少 AI 智能体 token

> Caveman 让你的 AI 智能体说得更少、读得更少。只想要更短回答就装技能，想减少输入 token 就装 CLI 代理（减少 33.2%）。

Caveman 让你的 AI 智能体说得更少、读得更少。代码保持精确，大脑依然强大。这是一个开源项目，有两块石头：一个缩短智能体回答的响应技能，以及一个缩小智能体所读内容的本地代理。两者都在你的机器上、用你的密钥运行，本地使用不需要任何托管账户。

## caveman 怎么说话

Caveman 是一种声音，不是破碎的语法。每条回复都遵循同一结构：

| 规则 | 含义 |
| --- | --- |
| **先给答案** | `[东西] [动作] [原因]. [下一步].` 不打招呼，不说 "let me"，不复述，不说 "希望这有帮助" |
| **一句一个意思** | 基于 ASD-STE100，为飞机维修手册编写的受控英语：最多 20 词，主动语态，一物一词 |
| **意思从不丢** | 冠词可以删。`not`、`never`、`no`、`only` 永不删。数字和单位保持精确 |
| **载荷原样** | 代码、命令、路径、错误信息，以及你已有的代码注释逐字符不动。小修复只显示改动行，不重贴整个文件 |
| **工具运行安静** | 工具调用之间不闲聊。每个阶段一行，结果一行 |
| **知道何时停** | 安全警告、不可逆操作、分步指令、向你反问、困惑的用户，使用完整句子。然后恢复咕哝 |
| **从不表演** | 没有 "me think"，没有 caveman 前缀。caveman 说法不更短，普通说法胜出 |
| **你的提示词归你** | 永不改写。研究说那样会反效果 |

每条回复发送前都会过一遍检查：宣告计划的开场白删掉；总结性的结尾删掉；每个否定、路径和数字都还在。

## 两块石头

### 技能（小石头）

只想要更短的回答？这只是输出压缩，不需要代理。

```bash
npx skills add JuliusBrussee/caveman -g
```

适用于 Claude Code、Codex、Gemini CLI、Cursor、Windsurf、Cline、Copilot 以及 30+ 其他智能体。如果它没有自己启动，输入 `/caveman`（Codex 中为 `$caveman`）。说 `stop caveman` 恢复原样。

选择你的档位：

| 技能 | 相同答案 | Token |
| --- | --- | --: |
| `/caveman` | New object ref each render, so React re-renders. Wrap the prop in `useMemo`. | 20 |
| `/ultracave` | Inline object prop, new ref, re-render. `useMemo`. | 14 |
| `/megacave` | 新參照致重繪。`useMemo`。 | **13** |

<sub>Token 计数：tiktoken o200k。</sub>

### 代理（大石头）

技能缩小智能体**说**的东西。代理缩小它**读**的东西：日志、测试输出、JSON、diff、网页。它在你的机器上运行，用你的密钥和 Claude Pro/Max 登录。每个原始文件都留在你的磁盘上，智能体随时可以拉回来。

```bash
npm install -g @caveman-ai/cli && caveman setup --install
caveman claude        # 或 codex、gemini、aider、kilo、qwen、opencode、hermes、openclaw、pi
```

整个会话中，你的智能体读到的输入 token 减少 33.2%，答案不变。它在你的机器上运行，用你的密钥和 Claude Pro/Max 登录。需要 Node.js 22.13+。首次运行之后，直接执行 `claude` 也保持 caveman 化。

## 关键数字

先看外部实验室，再看我们自己的。没有向上取整。

| 谁 | 设置 | 结果 |
| --- | --- | --- |
| **Adobe Research**，CAVEWOMAN 论文（引用本仓库） | Caveman 风格输出，八个模型，五个数据集 | **每个模型成本降低 1.4 到 2.4×，最高 3×** |
| **Elastic**，Elasticsearch Labs | 为 Elasticsearch 重制的 caveman 模式，八个实时 MCP 场景 | **响应 token 减少 63.6%。** "零信息损失。" |
| **JetBrains** | 86 个真实编码任务，配对 A/B | **无可测量的质量损失**（p = 0.82）。输出 token 减少 8.5% |

两个发现塑造了 caveman。Adobe 发现把*你的*提示词 caveman 化会让回答更长、更差，所以 caveman 从不碰你的提示词。JetBrains 发现智能体会话大部分是代码和工具调用，技能不会碰它们。于是 caveman 长出第二块石头，缩小智能体*读到*的内容：代理。

### 代理基准：减少 33.2% 输入 token

| 文件类型 | 文件经过 caveman | 文件节省 | 整个 Claude Code 会话，3 次运行 | 会话节省 |
| --- | --: | --: | --: | --: |
| CSV | 28,041 → **314** | **98.9%** | 165,823 → 74,484 | **55.1%** |
| 日志 | 22,810 → **348** | **98.5%** | 148,807 → 74,068 | **50.2%** |
| YAML | 20,447 → **178** | **99.1%** | 132,124 → 71,027 | **46.2%** |
| 测试输出 | 18,806 → **203** | **98.9%** | 150,377 → 108,514 | **27.8%** |
| JSON | 18,837 → **281** | **98.5%** | 147,975 → 108,939 | **26.4%** |
| HTML | 21,670 → 21,670 | 暂无 | 140,687 → 154,641 | 差了 9.9% |
| **全部六项** | 130,611 → 22,994 | 82.4% | **885,793 → 591,673** | **33.2%** |

**18/18 答案正确。** "文件"是指每个基准文件单独经过今天的压缩器。"会话"指整个智能体运行，它还携带系统提示词、工具定义、对话和 caveman 自己的规则，所以降幅小于文件本身。HTML 还没有压缩器，所以 caveman 付了开销却没有收回任何东西。每个文件都在 61 到 72 KB 的噪声里藏了一条记录；你的文件会不同。同一套件的上限：18 个中 15 个正确，这 15 个的 token 减少 6.7%。

### 其他一切

| 什么 | 结果 |
| --- | --- |
| 智能体读取的网页（`caveman browse`，200 行表格） | 对 Playwright 快照，**121 token 而非 15,704**，小 129.8×。极小表单反而大 2.3×。 |
| 类似 `CLAUDE.md` 的记忆文件（`/caveman-compress`） | 五个夹具合计 **4,138 token 而非 6,198**，每个文件减少 22.8% 到 49.1%，所有标题、代码块和路径完好。 |

`/caveman` 规则本身约 1,160 token 文本（tiktoken 计数）。它给你的账单增加多少取决于缓存；尚未测量。如果你按请求而非按 token 付费（GitHub Copilot 高级请求），更短的回答成本相同，那就跳过它。caveman 落败的每一个案例：见[诚实数字](/caveman/benchmarks)。

## 你会得到什么

| 命令 | 做什么 |
| --- | --- |
| `/caveman` · `/ultracave` · `/megacave` | 声音、咕哝、文言文。`/caveman status` 显示模式，`/caveman off` 停止 |
| `/caveman-commit` | 单行 Conventional Commit |
| `/caveman-review` | 一行一个发现：`L42: null deref. Guard it.` |
| `/caveman-compress <file>` | 缩小记忆文件并备份原始文件 |
| `/caveman-stats` | 这个 Claude Code 会话的真实 token 用量 |
| `/caveman-help` | 所有模式和命令，一屏搞定 |
| `cavecrew` | 负责查找、编辑、审查代码的子智能体，用 caveman 汇报 |
| `investigate-first` · `lean-build` · `surgical-patch` · `safe-refactor` · `migration` · `verify-and-stop` | 写更少代码的工作模式。任务合适时你的智能体会采用 |
| `caveman-setup` · `caveman-discover` · `caveman-learn` · `caveman-manage` · `caveman-optimize` · `caveman-explore` · `caveman-evidence-review` | 在智能体内部驱动代理 |

## 隐私

技能在你的机器上运行，不发送任何内容。`caveman` CLI 默认发送使用统计：运行的命令、token 计数、随机安装 ID、操作系统和 IP。绝不发送你的提示词、代码或文件路径。一个人免费维护它，这些统计显示下一步该做什么。永久关闭：`caveman telemetry off` 或 `DO_NOT_TRACK=1`。完整列表，以及如何删除已发送内容：[SECURITY.md](https://github.com/JuliusBrussee/caveman/blob/main/SECURITY.md)。

## 下一步

- [快速开始](/caveman/quickstart)：两分钟内安装 Caveman 并跑完第一次压缩会话。
- [技能](/caveman/skills)：了解响应技能如何工作，以及如何使用 `/caveman`、`/ultracave` 和 `/megacave`。
- [引擎](/caveman/engine)：了解引擎如何检测载荷形态并应用转换。
- [CLI 参考](/caveman/cli-reference)：浏览每个 `caveman` 命令、参数和环境变量。
- [中间件](/caveman/middleware)：用 TypeScript 或 Python 中间件给自己的智能体或应用加上压缩。
- [Caveman Cloud](/index)：在找托管产品？前往 Caveman Cloud 文档。
