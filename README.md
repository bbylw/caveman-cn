<div align="center">

## 新：Caveman Code。免费。

**在 Terminal-Bench 4 上，每个已解决任务比 Codex 便宜 21%。** 两边使用同一个模型。

<table>
<tr>
<td align="center"><h3>便宜 21%</h3>比 Codex<br><sub>Terminal-Bench 4，按已解决任务计，GPT-6.1 Sol：$1.21 对 $1.52，双方都解出 192 次运行中的 90 次</sub></td>
<td align="center"><h3>水平相当</h3>与 Claude Code 在噪声范围内持平<br><sub>Terminal-Bench 4，Opus 5.5：解出 180 次中的 97 次 对 177 次中的 83 次；每个已解决任务 $5.19 对 $6.04，95% 区间 0.70x 到 1.02x</sub></td>
</tr>
</table>

<sub>测量的是构建版，基准设置全开，不是已发布的应用：应用发布的是同一套 harness，只关掉三个仅用于基准的设置。两边使用同一个模型：GPT-6.1 Sol 对 Codex，Opus 5.5 对 Claude Code。我们自己的运行，2026 年 11 月，按标价计算。<a href="https://caveman.so/code#benchmarks">我们如何测量</a></sub>

每个编码智能体，一个窗口。免费，用你已有的订阅和密钥。

**[下载 Mac 版 Caveman Code](https://caveman.so/download) · [阅读发布文章](https://caveman.so/news/introducing-caveman-code)**

---

<img src="https://raw.githubusercontent.com/JuliusBrussee/caveman/main/docs/assets/caveman-logo-banner.png" alt="Caveman" width="720">

# why many token when few do trick

**Caveman 让 AI 智能体说得更少、读得更少。代码保持精确。大脑依然强大。**

<a href="https://github.com/JuliusBrussee/caveman/stargazers"><img src="https://img.shields.io/github/stars/JuliusBrussee/caveman?style=flat-square&color=F0A63C&label=stars" alt="GitHub stars"></a>
<a href="https://www.npmjs.com/package/@caveman-ai/cli"><img src="https://img.shields.io/npm/dm/@caveman-ai/cli?style=flat-square&color=F0A63C&label=cli%20downloads" alt="npm downloads"></a>
<a href="https://github.com/JuliusBrussee/caveman/blob/main/INSTALL.md"><img src="https://img.shields.io/badge/works_with-30%2B_agents-orange?style=flat-square" alt="30+ agents"></a>
<a href="#许可证"><img src="https://img.shields.io/badge/license-Apache--2.0-green?style=flat-square" alt="License"></a>

<table>
<tr>
<td align="center" width="25%"><h3>减少 33.2%</h3>输入 token，整个会话<br><sub><a href="#read-less减少-332-输入-token">6 个合成大工具输出任务，18 对</a>，2026 年 8 月引擎，18/18 答案正确</sub></td>
<td align="center" width="25%"><h3>0.46×</h3>Opus 在 xhigh 下的成本，使用 Auto<br><sub><a href="#auto成本为-opus-xhigh-的-046x过渡期">85 个编码任务</a>，过渡期，分数差 ±7 分，未解决</sub></td>
<td align="center" width="25%"><h3>397 → 76</h3>一次测试运行的 token<br><sub><a href="#blocks代码模式脚本只写一次">Blocks</a> 对 <code>| tail -20</code></sub></td>
<td align="center" width="25%"><h3>便宜 1.4 到 2.4×</h3>使用 caveman 风格输出<br><sub><a href="https://arxiv.org/abs/2606.24083">Adobe Research</a>，八个模型</sub></td>
</tr>
</table>

被 **[Adobe Research](https://arxiv.org/abs/2606.24083)** 引用 · 被 **[JetBrains](https://blog.jetbrains.com/ai/2026/07/speak-to-ai-agents-like-cavemen-tosave-tokens/)** A/B 测试 · 被 **[Elasticsearch Labs](https://www.elastic.co/search-labs/blog/elastic-caveman-ai-token-reduction)** 为 Elasticsearch 重制<br>
**[Hacker News](https://news.ycombinator.com/item?id=47647455)** 第 **1** 名 · GitHub Trending 第 **1** 名 · *"这不可能真的有用。"* [ThePrimeagen](https://www.youtube.com/watch?v=L29q2LRiMRc)

**[安装](#安装) · [六块石头](#六块石头一次安装) · [证据](#证据) · [少说](#少说caveman-的声音) · [少读](#read-less减少-332-输入-token) · [Auto](#auto成本为-opus-xhigh-的-046x过渡期) · [Blocks](#blocks代码模式脚本只写一次) · [命令](#命令) · [Caveman Cloud](#caveman-cloud)**

</div>

---

> **汉化说明**：本文档汉化自 [JuliusBrussee/caveman](https://github.com/JuliusBrussee/caveman) 原始英文 README（v4.2.0）。所有数字、链接与命令均与上游保持一致。

<table>
<tr>
<th width="50%">普通智能体 · 63 token</th>
<th width="50%"><img src="https://raw.githubusercontent.com/JuliusBrussee/caveman/main/docs/assets/dancing-rock.svg" width="18" height="18" alt=""> Caveman 智能体 · 20 token</th>
</tr>
<tr>
<td valign="top">

> The reason your React component is re-rendering is likely because you're creating a new object reference on each render cycle. When you pass an inline object as a prop, React's shallow comparison sees it as a different object every time, which triggers a re-render. I'd recommend using useMemo to memoize the object.

</td>
<td valign="top">

> New object ref each render, so React re-renders. Wrap the prop in `useMemo`.

</td>
</tr>
</table>

**相同的修复。63 token 变成 20。大脑依然强大。**

选择你的石头：

| 技能 | 相同答案 | Token |
|---|---|---:|
| `/caveman` | New object ref each render, so React re-renders. Wrap the prop in `useMemo`. | 20 |
| `/ultracave` | Inline object prop, new ref, re-render. `useMemo`. | 14 |
| `/megacave` | 新參照致重繪。`useMemo`。 | 13 |

<sub>Token 计数：tiktoken o200k。</sub>

## 安装

```bash
npx @caveman-ai/cli@latest
```

一条命令。Mac、Linux、Windows。Caveman 找到你的智能体和登录信息，展示它要改什么。按回车。完成。需要 Node.js 22.13+。

之后，直接运行 `claude` 就保持 caveman 化。Codex、Gemini CLI、OpenCode 以及 [30+ 其他智能体](https://github.com/JuliusBrussee/caveman/blob/main/INSTALL.md) 也一样。它在你自己的机器上运行，用你的密钥和你的 Claude Pro/Max 登录。一块石头。就这样。

<sub>4.0 之前装过 caveman？请加上 <code>@latest</code>，否则机器上的旧副本会生效。已经设置好了？<code>caveman setup</code> 会重新打开设置界面。只想要更短的回答？<a href="#少说caveman-的声音">只装技能</a>。</sub>

## 六块石头，一次安装

4.0 新变化：caveman 分成六部分。安装后全部开启。每一块都有自己的开关。

| 石头 | 做什么 | 实测 |
|---|---|---|
| **[少说](#少说caveman-的声音)** | 智能体回答短。代码保持精确 | 比 "Answer concisely." 短 3%（ultracave 35%），n=10 |
| **[少读](#read-less减少-332-输入-token)** | 日志、JSON、CSV、测试输出在模型读之前先缩小 | 每会话输入 token **减少 33.2%**（6 个合成大工具输出任务，18 对，2026 年 8 月引擎） |
| **[Auto](#auto成本为-opus-xhigh-的-046x过渡期)** · 新 | 为每个请求选择模型和思考强度 | 过渡期运行中为 Opus 在 xhigh 下成本的 0.46×（85 个任务）；质量差距未解决 |
| **[Blocks](#blocks代码模式脚本只写一次)** · 新 | 代码模式：智能体保留它写的脚本并再次运行 | 一次测试运行 **397 → 76** token |
| **[浪费修复](#更小的石头)** | 找出你的 token 去了哪里并修复。新增：你暂停时保持提示缓存温热 | 尚未测量 |
| **[Browse](#更小的石头)** | 网页以压缩形式返回 | 整页比 Playwright 小 14.9%；在一个 200 行表格上，带查询时 121 对 15,704 token |

`caveman status` 显示开了什么。`caveman off browse` 关掉一个。只有 Auto 需要账户，而且免费。[4.0.0 发布说明](https://github.com/JuliusBrussee/caveman/releases/tag/v4.0.0)

## 证据

先看外部实验室。我们自己的结果附在下面每块石头里。没有向上取整。红色的行保持红色。

| 谁 | 设置 | 结果 |
|---|---|---|
| **[Adobe Research](https://arxiv.org/abs/2606.24083)**，CAVEWOMAN 论文（引用本仓库） | Caveman 风格输出，八个模型，五个数据集 | **每个模型成本降低 1.4 到 2.4×，最高 3×** |
| **[Elastic](https://www.elastic.co/search-labs/blog/elastic-caveman-ai-token-reduction)**，Elasticsearch Labs | 为 Elasticsearch 重制的 caveman 模式，八个实时 MCP 场景 | **响应 token 减少 63.6%。** *"零信息损失。"* |
| **[JetBrains](https://blog.jetbrains.com/ai/2026/07/speak-to-ai-agents-like-cavemen-tosave-tokens/)** | 86 个真实编码任务，配对 A/B | **无可测量的质量损失**（p = 0.82）。输出 token 减少 8.5% |

两个发现塑造了 caveman。Adobe：把*你的*提示词 caveman 化会让回答变差，所以 caveman 从不碰你的提示词。JetBrains：智能体会话大部分是代码和工具调用，声音不会碰它们。所以 caveman 长出新的石头，缩小智能体*读到*的东西和它*运行*的东西。

## 少说：caveman 的声音

**是一种声音，不是破碎的语法。每条回复都遵循同一结构。**

| 规则 | 含义 |
|---|---|
| **先给答案** | `[东西] [动作] [原因]. [下一步].` 不打招呼，不说 "let me"，不复述 |
| **一句一个意思** | 基于 [ASD-STE100](https://www.asd-ste100.org/)，飞机维修手册的受控英语：最多 20 词，主动语态，一物一词 |
| **意思从不丢** | 冠词可以删。*not*、*never*、*no*、*only* 永不删。数字和单位保持精确 |
| **载荷原样** | 代码、命令、路径、错误信息逐字符不动 |
| **不演戏** | 没有 "me think"。工具调用之间不闲聊。caveman 说法不更短，普通说法胜出 |
| **知道何时停** | 安全警告、不可逆操作、困惑的用户，用完整句子。然后恢复咕哝 |
| **你的提示词归你** | 永不改写。[研究说那样会反效果](#证据) |

示例运行，n=10，不是承诺。十个开发问题，claude-opus-5-5：

| 指令 | 输出 token |
|---|---:|
| 无 | 6,983 |
| `Answer concisely.` | 4,334 |
| `/caveman` | 4,119 |
| `/ultracave` | **2,693** |

"Be concise" 才是真正的基线；新模型已经懂它。在此之上，`/caveman` 中位数再少 3%，`/ultracave` 再少 35%。基于 3.1.0 规则测量，尚未重跑。规则本身约占 1,160 输入 token；如果你按请求付费（GitHub Copilot），更短的答案省不了钱。[测试框架](https://github.com/JuliusBrussee/caveman/blob/main/evals/README.md) · [caveman 落败的每一个案例](https://github.com/JuliusBrussee/caveman/blob/main/docs/HONEST-NUMBERS.md)

<!-- BENCHMARK-TABLE-START -->
<!-- BENCHMARK-TABLE-END -->

**只想要这块石头？** 只装技能，不要代理：

```bash
npx skills add JuliusBrussee/caveman -g
```

<a href="https://skills.sh/JuliusBrussee/caveman"><img src="https://skills.sh/b/JuliusBrussee/caveman" alt="skills.sh"></a>

如果它没有自己启动，输入 `/caveman`（Codex 里是 `$caveman`）。说 `stop caveman` 回去。

<details>
<summary><strong>其他入口</strong>：Claude 应用和手机、Claude Code 插件、Gemini、一次装齐所有智能体、Windows、卸载</summary>

<br>

Claude 网页版、手机应用或 Cowork？没有终端。在你的 Claude 账户里加一次 caveman，位置在 Customize > Plugins：[步骤](https://github.com/JuliusBrussee/caveman/blob/main/INSTALL.md#claude-apps-claudeai-desktop-mobile-cowork)。尚未端到端测试。

```bash
# Claude Code 插件，每个交互会话自动启动，子智能体也生效
claude plugin marketplace add JuliusBrussee/caveman && claude plugin install caveman@caveman

# Gemini CLI
gemini extensions install https://github.com/JuliusBrussee/caveman

# 一次装齐你机器上的所有智能体，外加 Claude Code 状态栏徽章（技能需 Node.js 18+，运行时需 22.13+）
curl -fsSL https://raw.githubusercontent.com/JuliusBrussee/caveman/v4.2.0/install.sh | bash
```

已经在 Claude Code 里？同一块石头，斜杠形式。在跟 Claude 对话的地方输入：

```text
/plugin marketplace add JuliusBrussee/caveman
/plugin install caveman@caveman
```

Windows，PowerShell 5.1+：

```powershell
irm https://raw.githubusercontent.com/JuliusBrussee/caveman/v4.2.0/install.ps1 | iex
```

npm 12 或更新版本会默认阻止 git 安装。上面的单行命令从 v3.2.0 起会自行处理。仍固定在 v3.1.0 或更早的旧单行命令在 npm 12+ 上会失败：请使用上面的命令，或者：
`npx --allow-git=root -y github:JuliusBrussee/caveman#v4.2.0`

改变主意：`npx -y github:JuliusBrussee/caveman -- --uninstall`（npm 12+ 再加 `--allow-git=root`）

只装了技能？`npx skills remove JuliusBrussee/caveman -g` 收回。

安装坏了？在这个仓库里打开你的智能体，说 *"Read INSTALL.md, install caveman for me."* 智能体自己修大脑。

</details>

## Read less：减少 33.2% 输入 token

**声音缩小智能体说的东西。这块缩小它读的东西。答案相同：18/18 正确。** 6 个合成大工具输出任务，18 对，2026 年 8 月引擎。

| 文件类型 | 文件经过 caveman | 文件节省 | 整个 Claude Code 会话，3 次运行 | 会话节省 |
|---|---:|---:|---:|---:|
| CSV | 28,041 → **314** | **98.9%** | 165,823 → 74,484 | **55.1%** |
| 日志 | 22,810 → **348** | **98.5%** | 148,807 → 74,068 | **50.2%** |
| YAML | 20,447 → **178** | **99.1%** | 132,124 → 71,027 | **46.2%** |
| 测试输出 | 18,806 → **203** | **98.9%** | 150,377 → 108,514 | **27.8%** |
| JSON | 18,837 → **281** | **98.5%** | 147,975 → 108,939 | **26.4%** |
| HTML | 21,670 → 21,670 | 暂无 | 140,687 → 154,641 | 差了 9.9% |
| **全部六项** | 130,611 → 22,994 | 82.4% | **885,793 → 591,673** | **33.2%** |

*文件*是指每个测试文件单独经过今天的压缩器。*会话*指整个智能体运行，其中还包含系统提示词和工具，所以降幅更小。诚实说明：会话数据来自 2026 年 8 月的旧引擎，HTML 还没有压缩器所以它输了，每个测试文件都在 61 到 72 KB 噪声里藏了一条记录。你的结果会不同。同一套件的上限：18 个中 15 个正确，token 少 6.7%（区间跨过零；测试框架未公开）。[方法](https://github.com/JuliusBrussee/caveman/blob/main/docs/WRAP-BENCHMARK.md#per-file-compression)

每个原始文件都留在你的磁盘上。智能体随时可以拉回来。

## Auto：成本为 Opus xhigh 的 0.46x（过渡期）

**智能体模型选择器里的新模型。选 Auto，caveman 为每个请求选择模型和强度。难题，大脑袋。简单题，省石头。**

| 设置 | 任务解决率 | 每次尝试成本 | 中位时间 |
|---|---:|---:|---:|
| Opus 5.5，xhigh 强度，每个请求 | 44.3% | $7.83 | 35.2 分钟 |
| **Auto**，仅 Claude 模型 | **43.7%** | **$3.59** | **15.9 分钟** |
| **Auto**，加上 OpenAI 与开源模型 | 42.9% | $3.47 | 16.7 分钟 |

Auto 的成本是 Opus 5.5 在 xhigh 下成本的 0.46×。节省 54%，时间不到一半。85 个来自 SWE-Interact 和 SWE-Together 的真实编码任务，每个尝试一次。诚实说明：运行只完成一半，0.5 分的差距在这个规模下无法区分（±7），大部分节省来自 Auto 在简单请求上降低强度。已经在用 Opus medium？预期收益更小；尚未测量。[完整表格与限制](https://github.com/JuliusBrussee/caveman/blob/main/docs/AUTO-BENCHMARK.md)

```bash
caveman login                  # 免费账户。Auto 出现在模型选择器里
caveman providers add openai   # 可选：用自己的密钥给 Auto 更多模型
```

适用于 Claude Code、OpenCode，以及使用 ChatGPT 登录的 Codex，支持 API 密钥、Claude Pro/Max 或 ChatGPT。你选的其他模型照你选的运行。未登录：没有 Auto，不发送任何内容。[Auto 发送什么](#隐私)

## Blocks：代码模式，脚本只写一次

**代码模式的 skills.sh。** 代码模式是智能体写一个脚本，而不是一次又一次调用工具（[Cloudflare](https://blog.cloudflare.com/code-mode/)、[Anthropic](https://www.anthropic.com/engineering/code-execution-with-mcp)）。问题：智能体每个会话都写同一个脚本，扔掉，再写一遍。Blocks 把它留在你的仓库里，每次 pull request 检查它，再交还给它。

| 输入 | 原始 | 智能体现在打的字 | Block |
|---|---:|---:|---:|
| `go test -v ./...`，326 个测试 | 10,561 | 397 · `\| tail -20` | **76** · `test-summary` |
| 1.4 MB JSON 文件 | 251,893 | 236 · 自己的 heredoc | **227** · `json-peek` |
| 366 行 Go 文件 | 3,111 | **250** · `grep -n` | 489 · `grep-defs` |

数字是智能体读回的 token。一周内，一台机器上的智能体把同一个脚本写了 [394 次](https://github.com/caveman-ai/blocks#one-script-written-394-times-in-a-week)。[Purdue](https://arxiv.org/abs/2609.30725) 测得这个习惯最多占任务成本的 9.57%。`grep-defs` 输给裸 grep；这一行保持红色。[方法](https://github.com/caveman-ai/blocks#blocks-against-what-agents-type-now)

随 caveman 附带。八个 block 就绪：`json-peek` · `jsonl-stats` · `test-summary` · `first-error` · `wait-for` · `grep-defs` · `http-json` · `replace-in-file`。当智能体开始打一个 block 已覆盖的脚本时，它收到一行提示：用这个 block。从不拒绝或改写命令。

```bash
caveman-blocks scan    # 这个月你的智能体重打了什么。脚本内容永不离开你的机器
caveman-blocks init    # 规则和 block 索引写进这个仓库的 AGENTS.md
```

预发布（v0.1.0-rc.5）。仅 Python，尚无沙箱。自己的仓库，自己的星星：**[caveman-ai/blocks](https://github.com/caveman-ai/blocks)**

## 更小的石头

| 石头 | 做什么 | 实测 |
|---|---|---|
| `caveman learn` | 从磁盘上已有的智能体历史中，给你的 token 去处排名。`caveman learn implement` 每次一个 diff 应用修复，只在你同意时 | 暂无 |
| 温热缓存 · 新 | 你离开后提供方会忘掉你的会话，下一个请求就按全价收费。caveman 在你暂停时保持 Anthropic 的提示缓存温热，仅在你自己的历史表明你会及时回来时。每次温热都列在 `caveman stats` 里 | 暂无 |
| `caveman browse <url>` | 给智能体的压缩网页 | 对一个 200 行表格的 Playwright 快照，**121 token 而非 15,704**。极小表单反而大 2.3×。[基准](https://github.com/JuliusBrussee/caveman/blob/main/browse/BENCHMARK.md) |
| `/caveman-compress <file>` | 缩小 `CLAUDE.md` 之类的记忆文件，保留备份 | 五个文件合计 **4,138 token 而非 6,198**，每个减少 22.8% 到 49.1%，所有标题、代码块、路径完好。[基准](https://github.com/JuliusBrussee/caveman/blob/main/skills/caveman-compress/README.md#benchmarks) |
| 中间件 | 在你已有的 Vercel AI SDK、LangChain、OpenAI 或 Anthropic 调用里做同样的压缩。[TypeScript](https://github.com/JuliusBrussee/caveman/blob/main/packages/middleware/typescript/README.md) · [Python](https://github.com/JuliusBrussee/caveman/blob/main/packages/middleware/python/README.md) · [每个框架](https://docs.caveman.so/caveman/middleware) · [团队用一个容器](https://github.com/JuliusBrussee/caveman/blob/main/docs/technical/deploy.md) | 暂无 |

<p align="center">
  <img src="https://raw.githubusercontent.com/JuliusBrussee/caveman/main/docs/assets/learn-report.png" alt="Caveman Learn 报告：左侧是摘要和节省卡片；右侧是 token 去处排名（展开一个修复项）和会话填充程度图表" width="900">
</p>

## 命令

在终端里：

```bash
caveman claude                # 在 caveman 上启动智能体：codex · gemini · opencode · aider · kilo · qwen · hermes · openclaw · pi
caveman status                # 开着什么、覆盖哪些智能体、下一步
caveman on browse             # 开关某块石头：output · input · waste-fixes · routing · scripts · browse
caveman login                 # 免费账户，开启 Auto
caveman learn                 # 你的 token 去了哪里
caveman trial -- claude       # 在你自己的工作上来一次真实会话 A/B
caveman shrink -- pnpm test   # 压缩嘈杂的命令输出
caveman convert --dry-run     # 像素模式：模型以图片读取的技能
caveman stats                 # 你的 token 历史
caveman doctor                # 一行一个问题，附带修复方法
```

在智能体里：

| 命令 | 做什么 |
|---|---|
| `/caveman` · `/ultracave` · `/megacave` | 声音、咕哝、文言文。`/caveman status` 显示模式，`/caveman off` 停止 |
| `/caveman-commit` | 单行 Conventional Commit |
| `/caveman-review` | 一行一个发现：`L42: 🔴 null deref. Guard it.` |
| `/caveman-compress <file>` | 缩小记忆文件并备份原始文件 |
| `/caveman-stats` | 这个 Claude Code 会话的真实 token 用量 |
| `/caveman-help` | 所有模式和命令，一屏搞定 |
| `cavecrew` | 负责查找、编辑、审查代码的子智能体，用 caveman 汇报 |
| `investigate-first` · `lean-build` · `surgical-patch` · `safe-refactor` · `migration` · `verify-and-stop` | 写更少代码的工作模式。任务合适时你的智能体会采用 |
| `caveman-setup` · `caveman-discover` · `caveman-learn` · `caveman-manage` · `caveman-optimize` · `caveman-explore` · `caveman-evidence-review` | 在智能体内部驱动代理 |

## Caveman Cloud

**上面的一切都是给你用的编码智能体。Caveman Cloud 是给你构建的智能体用的。**

你发布一个智能体。每次运行都花钱。它好吗？便宜吗？哪个改动让它变差了？Cloud 回答。

| Cloud 做 | 你得到 |
|---|---|
| **可观测性** | 每次运行追踪到工作内容及其成本。从你的仓库、密钥、已有的日志或 OpenTelemetry 自动设置 |
| **评估** | 在你自己的任务上，从真实流量中给答案质量打分 |
| **Autopilot** | 提出更便宜的改动，在你录制的工作上测试，只有评估说答案一样好时才发布。你批准 pull request |
| **证明** | 每个数字都说明它是实测、推断还是验证。节省只有真实流量显示后才算数 |

<p align="center">
<a href="https://app.caveman.so/signup"><b>免费注册</b></a> &nbsp;·&nbsp; <a href="https://caveman.so/demo">试用演示</a> &nbsp;·&nbsp; <a href="https://cal.com/caveman/chat">预约通话</a> &nbsp;·&nbsp; <a href="https://docs.caveman.so">文档</a>
</p>

## 在野外

<a href="https://www.youtube.com/watch?v=L29q2LRiMRc"><img src="https://img.youtube.com/vi/L29q2LRiMRc/hqdefault.jpg" alt="ThePrimeagen 反应 Caveman：这不可能真的有用" width="340" align="right"></a>

**ThePrimeagen**：*"这不可能真的有用。"* [观看](https://www.youtube.com/watch?v=L29q2LRiMRc)

**Adobe Research**：[CAVEWOMAN](https://arxiv.org/abs/2606.24083)，arXiv，2026 年 6 月

**JetBrains**：*"它很有趣，而且在质量上没有可测量的代价。"* [阅读](https://blog.jetbrains.com/ai/2026/07/speak-to-ai-agents-like-cavemen-tosave-tokens/)

**Elastic**：[elastic-caveman](https://www.elastic.co/search-labs/blog/elastic-caveman-ai-token-reduction)，Elasticsearch Labs，2026 年 4 月

**Hacker News**：[第 1 名，904 分](https://news.ycombinator.com/item?id=47647455)

**GitHub Trending** 总榜第 1，2026 年 7 月 · **[Trendshift](https://trendshift.io/repositories/25391)** 当日第 1 仓库，2026 年 4 月 · **[Product Hunt](https://www.producthunt.com/products/caveman)** 当日第 8

2026 年 4 月作为一个玩笑开始。现在超过 100,000 颗星。玩笑变认真了。声音没有。

<br clear="right">

[![Star History Chart](https://raw.githubusercontent.com/JuliusBrussee/caveman/main/docs/assets/star-history.png)](https://star-history.com/#JuliusBrussee/caveman&Date)

## 隐私

- **技能**在你的机器上运行，不发送任何内容。一个例外：`/caveman-compress` 会把你压缩的文件发送给你配置的模型提供方。
- **CLI** 默认发送使用统计：运行的命令、token 计数、caveman-blocks 命令与使用次数、随机安装 ID、操作系统和 IP。绝不发送你的提示词、代码、文件路径或你写的脚本。一个人免费维护它，这些统计显示下一步该做什么。永久关闭（包括 Blocks）：`caveman telemetry off` 或 `DO_NOT_TRACK=1`。
- **Auto**，只在你登录并选择它之后：每个请求向 Caveman Cloud 发送你最新的请求（连同智能体附带的内容，如 CLAUDE.md、记忆或 @ 提及的文件）、前一个请求、智能体上一条回复的结尾，以及每个请求的工具名、强度、一些智能体头信息和上一个请求的 token 计数。免费计划下 Caveman 可能保留这些以改进路由。`caveman off routing` 停止。
- **请求去哪：** 从你的机器到你的提供方，或用你自己的密钥通过 `caveman providers add` 添加的另一个提供方。只有路由到 Caveman Cloud 模型的请求会完整经过 Caveman Cloud（系统提示词、工具结果、代码），使用你 Caveman 项目存储的密钥，计费到该项目。`caveman providers cloud off` 停止。

完整列表，以及如何删除已发送的遥测：[SECURITY.md](https://github.com/JuliusBrussee/caveman/blob/main/SECURITY.md)。

## 本地开发

站点使用 [Vite+](https://viteplus.dev/) 1.8.0 与 [Bun](https://bun.sh/) 构建：落地页 `index.html`，文档站 `docs.html`。

```bash
bun install        # 安装依赖
bun run dev        # 本地开发（vp dev）
bun run build      # 生产构建到 dist/（vp build）
bun run preview    # 预览生产构建
bun run check      # 格式、Lint、类型检查（vp check）
```

文档内容同步自 [docs.caveman.so/caveman](https://docs.caveman.so/caveman)，页面正文保留官方英文原文，导航与界面已汉化：

```bash
bun run sync:docs  # 重新抓取官方 25 个文档页并生成 src/docs/manifest.ts
```

## 许可证

[Apache-2.0](LICENSE)，整个仓库。阅读它、fork 它、发布它、托管它。自由如开阔平原上的猛犸象。旧版本和第三方声明：[LICENSING.md](https://github.com/JuliusBrussee/caveman/blob/main/LICENSING.md)。"Caveman" 和石头标志是 Julius Brussee 的商标。

## 引用

```bibtex
@software{brussee2026caveman,
  author = {Brussee, Julius},
  title  = {Caveman: why many token when few do trick},
  year   = {2026},
  url    = {https://github.com/JuliusBrussee/caveman}
}
```

---

<div align="center">

🪨 **Caveman 帮你省 token。点星不花钱。公平交易。**

<sub>
<a href="https://github.com/JuliusBrussee/caveman/blob/main/docs/README.md">文档</a> ·
<a href="https://github.com/JuliusBrussee/caveman/blob/main/INSTALL.md">安装矩阵</a> ·
<a href="https://github.com/JuliusBrussee/caveman/blob/main/docs/HONEST-NUMBERS.md">诚实数字</a> ·
<a href="https://github.com/JuliusBrussee/caveman/blob/main/CONTRIBUTING.md">贡献</a> ·
<a href="https://app.caveman.so/signup">Caveman Cloud</a> ·
<a href="https://github.com/JuliusBrussee/caveman/issues">Issues</a>
</sub>

</div>
