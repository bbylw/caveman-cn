# Caveman Learn：审计你的智能体 token 花费

> 运行 caveman learn 查看编码智能体的 token 去了哪里、给你的配置打分，并在你同意后逐个 diff 应用修复。

`caveman learn` 显示你的编码智能体 token 去了哪里，以及应该先修什么。它读取你电脑上已有的配置文件和会话历史。不向任何地方发送内容。

你会得到：

- 一个 0 到 100 的 **Setup Score**（越高越精简）
- 一份 **findings** 列表：token 的去处，从大到小，每项附建议修复
- 一份本地 HTML 报告和一个 JSON 文件

它从不编辑你的文件。修复在 Claude Code 或 Codex 内部、通过 `caveman-learn` 技能、一次一个编辑、且只在你同意后进行。

每个数字都是根据你自己历史的估算（JSON 中为 `inferred`）。任何本地数字都不会被提升为 `verified`；见[账目与证据](/caveman/accounting-and-evidence)。

## 快速开始

```bash
caveman learn             # 读取你的会话、打分、显示最主要发现
caveman learn implement   # 打开 Claude Code 或 Codex，在同意下审查并修复
caveman learn savings     # 之后：已应用修复带来了什么
```

## 隐私：它读什么、写什么

分析在本地运行。`export` 写出一个文件供你检查，不发送任何内容。

### 读取

| 智能体 | 会话记录 | 配置与记忆文件 | 根目录覆盖 |
| --- | --- | --- | --- |
| Claude Code | `~/.claude/projects/**/*.jsonl` | `~/.claude/CLAUDE.md`、`~/.claude/skills/*`、来自 `~/.claude/settings.json` 的 hook 计数、来自 `~/.claude/plugins/installed_plugins.json` 的插件计数、来自 `~/.claude.json` 和 `.mcp.json` 的 MCP 服务器、从当前目录到 `/` 的每个 `CLAUDE.md` | `CAVEMAN_CLAUDE_ROOT`，然后 `CLAUDE_CONFIG_DIR` |
| Codex | `~/.codex/sessions/**/rollout-*.jsonl`、`~/.codex/archived_sessions/` | `~/.codex/AGENTS.md`、`./AGENTS.md` | `CAVEMAN_CODEX_ROOT`，然后 `CODEX_HOME` |
| Gemini CLI | `~/.gemini/tmp/*/chats/session-*.json` | `~/.gemini/GEMINI.md`、从仓库根到 cwd 的 `GEMINI.md` | `CAVEMAN_GEMINI_ROOT` |
| opencode | `~/.local/share/opencode/storage/{session,message,part}` | 无 | `CAVEMAN_OPENCODE_ROOT` |
| aider | 根目录下的 `.aider.chat.history.md` 文件 | 无 | `CAVEMAN_AIDER_ROOT`（必需；没有则关闭） |

记忆与规则 doctor 还会读取 `.claude/CLAUDE.md`、`CLAUDE.local.md`、`.claude/rules/*.md` 和 `~/.claude/rules/*.md`（带 `paths:` frontmatter 的路径作用域规则会被跳过，因为它们按需加载），以及位于 `<claude root>/projects/<repo-key>/memory/MEMORY.md` 及其主题文件的 Claude Code 自动记忆，并遵循 `CLAUDE_CODE_PROJECT_DIR_NAME`。

另外两个输入：`session_outcomes` 发现项最多在 12 个仓库中用 `git` 读取提交时间戳（每次调用 3 秒，整体有预算）；`wrap_measured` 块读取 Caveman 代理已记录在 `caveman.db` 中的行。

### 写入

除非另有说明，所有路径都在 `$CAVEMAN_HOME`（默认 `~/.caveman`）下。`CAVEMAN_DB` 覆盖数据库路径。

| 何时 | 写入什么 |
| --- | --- |
| 任何构建计划（plan）的命令 | `caveman.db` 表 `config_snapshots`、`config_snapshot_history`、`learn_sinks` |
| `caveman learn` 和 `learn scan`（不加 `--no-remember`） | 另外：每个 `reducible` sink 在 `mem/mem.db` 中写一条 cavemem 记忆，并在 `learnings` 表中写对应行 |
| `caveman learn`、`learn scan --write-report`、`learn report` | `reports/caveman-learn.html`、`reports/caveman-learn.json`、`reports/caveman-learn.YYYY-MM-DD.json`（保留最近 8 个带日期的快照） |
| `learn apply <sink>` 不带 `--dry-run` | `candidates/learn-<sink>.json` |
| `learn applied` | `applied_fixes` 中的行 |
| `learn experiment start\|arm\|stop` | `experiments`、`experiment_arms` 中的行 |
| `learn export` | `reports/caveman-learn-digest.json`（或 `--out <path>`） |
| Autopilot | `runtime/learn-autopilot.json`、`.lock`、`-nudge.json`、`-nudge.inflight.json`、`-announced.json`，以及 `runtime/learn-autopilot/reports/` 下自己的报告 |
| `learn autopilot on/off` | `~/.caveman-cloud/config.json` 中的键 `learnAutopilot` |
| `learn implement` | 技能文件，仅在缺失时：`./.claude/skills/caveman-learn/SKILL.md`（Claude Code）或 `$CODEX_HOME/skills/caveman-learn/SKILL.md`（Codex） |

报告文件以模式 `0600` 创建。

## 命令与参数

默认窗口为 `--since 30d`。扫描在 120 秒后超时（`CAVE_LEARN_TIMEOUT`，秒）。

| 命令 | 做什么 |
| --- | --- |
| `caveman learn` | 交互式终端中：进度、Setup Score、主要发现，然后菜单（implement、显示全部发现、打开报告、完成）。否则输出紧凑文本。 |
| `--plain` | 紧凑文本；无动画或菜单。`CAVEMAN_PLAIN=1` 或 `TERM=dumb` 效果相同。 |
| `--all` | 每条发现带内部 id、依据、证据和建议；已确认结果；按仓库的行。 |
| `--json` | 在 stdout 输出 `caveman.learn.v1` 计划。 |
| `--md` | 详细 Markdown。 |
| `--since <Nd>` | 窗口，例如 `7d`。 |
| `--sources <list>` | 任意 `claude,codex,gemini,opencode,aider`。默认全部。 |
| `--repo <substring>` | 在任何检测器运行前，只保留仓库匹配的会话。配置仍从当前目录读取。 |
| `--retro` | 增加「本可节省」重放块。预算：`--behavior-budget-ms`、`--retro-budget-ms`。设置 `--repo` 时省略。 |
| `implement [claude\|codex] [--prompt "<focus>"]` | 打开带 `caveman-learn` 技能和当前报告的智能体。 |
| `apply <sink_id> [--dry-run]` | 为 `reducible` 或 `recurring_context` sink 生成候选。不改任何东西。 |
| `applied <sink_id> [--fix-kind <k>] [--note <t>]` | 在结果账本中记录一个已批准、重新测量过的修复。 |
| `simulate <sink_id...>` | 仅对扫描历史做 token 反事实。 |
| `savings` | 归因节省账本，按测量方法分组。 |
| `experiment start\|arm\|report\|list\|stop` | 在你自己的会话上做开/关留出实验。 |
| `export [--out <path>]` | 隐私缩减后的摘要文件。 |
| `reconcile --usage-export <csv>` | 实测 token 与提供方用量导出对比。 |
| `autopilot [status\|on\|off]` | 会话结束后的后台刷新。 |
| `scan`、`report` | 对代理的底层直通。`report --json` 打印计划并重写报告文件。 |

示例：

```bash
caveman learn --plain --since 7d --sources claude,codex
caveman learn --repo my-service --all
caveman learn --json > plan.json
caveman learn implement codex --prompt "only config trims"
caveman learn apply claude_md_weight:project --dry-run
caveman learn applied claude_md_weight:project --note "trimmed setup section"
caveman learn simulate claude_md_weight:project recurring_context:repaste:<fingerprint>
caveman learn savings --json
caveman learn experiment start deploy-skill --sink procedure_repeat:<key> --fix-kind skill_distillation
caveman learn experiment arm deploy-skill off
caveman learn experiment report deploy-skill
caveman learn experiment list
caveman learn experiment stop deploy-skill
caveman learn export --out ./learn-digest.json
caveman learn reconcile --usage-export ~/Downloads/usage.csv
caveman learn autopilot off
```

逐命令说明：

- 对 `behavioral` 或 `load_bearing` sink 运行 `apply` 会返回 `applied: false` 并附带原因；没有机械修复。`recurring_context` 候选携带定位信息（文件、JSONL 行、块索引、SHA-256），绝不携带块文本。
- `applied` 需要修复类型。它取自 sink 的证据或默认值（`claude_md_weight`、`claude_md_sections`、`config_tax`、`dead_load`、`dumbzone_advice`）；否则传 `--fix-kind`。"before" 值来自早于当前扫描的最新报告快照，因此你编辑之后运行的扫描不会被当作基线。编辑过的文件在记录时做指纹。
- `simulate` 只接受 `claude_md_weight:*`、`claude_md_sections:*`、`dead_load:skills` 和 `recurring_context:repaste:*`。Config sink 是每回合 token 乘以扫描到的提供方计数回合；重复块是出现次数之和减去最大一次出现，再加每次出现一个指针。同一文件上的重叠选择只计一次。没有美元数字，没有前向预测。
- `experiment report` 默认窗口从实验开始算起。
- `export` 携带 sink id、类别、量级、分数、花费总额和按模型的行。它不携带路径、定位符、证据映射、仓库名或会话文本。
- `reconcile` 只按表头名匹配 CSV 列，任何歧义表头都会失败。覆盖率是 token 比较，不是节省。

## Setup Score

Setup Score（JSON 中的 `cave_score`）评估你本地配置的精简程度。它从 100 开始，减去四项有上限的惩罚。上限合计为 100。

| 组件 | 惩罚 | 上限 | 何时测量 |
| --- | --- | --- | --- |
| `config_tax` | 50 × (config tokens/回合 + 重复重贴 tokens/回合) / 回合上下文中位数 | 35 | config 税 > 0 且存在带用量的记录 |
| `dumbzone` | 50 × 超过模型窗口 50% 的回合占比 | 25 | 任何带用量的回合 |
| `dead_load` | 40 × 未检测到使用的技能描述 token / config token | 20 | 已扫描会话且 config 税 > 0 |
| `subagent_pressure` | 20 × min(1, 每会话子智能体启动数 / 5) | 20 | 任何已扫描会话 |

每回合 config token = 用户 `CLAUDE.md` + 从 cwd 到 `/` 的每个 `CLAUDE.md` + Claude 技能描述。`AGENTS.md` 有自己的发现，不计入此和。无法测量的组件惩罚为 0，`measured: false`，并附说明原因的 detail 字符串。

它不是什么：

- 不是钱。它不带货币，也不由花费推导。
- 不是计费用量。它是记录和文件的算术。
- 不是 Caveman Cloud 的 Cave Score，后者用不同尺度给组织流量打分。两者不会一致。

终端和 TUI 只有在至少一个块在三个或更多会话中重复出现（存在 `recurring_context` sink）后才显示分数。在此之前，learn 打印会话数和主要发现而不给分数。`--json` 始终包含它。

## Sink 类别

Sink 会排名：前向速率 sink 按每天 token 排在前，历史 sink 按观测 token 排在后。

类别（报告中的标签在括号内）：

- `reducible`（"safe fix"）：存在机械修复，且必须通过净 token 为负的闸门。
- `recurring_context`（"repeated text"）：跨会话重新建立的内容；修复方式是 cavemem 卸载。
- `behavioral`（"habit"）：已测量的习惯。数字会说明；建议是软性的。
- `load_bearing`（"needed"）：你确实需要的已测量配置。列出以保持分数诚实；永不编辑。

## 修复

### 同意循环

`caveman learn implement`（或 TUI 的 "Implement with agent"）打开带 `caveman-learn` 技能的 Claude Code 或 Codex，缺失时安装它。该技能：

1. 读取 `caveman learn report --json`，显示分数、组件和排名的 sink。
2. 对你选择的每个 sink，提出一个具体 diff，附每回合前后 token，并询问是或否。
3. 只应用批准的编辑，使用智能体自己的文件工具。
4. 重新测量。**净 token 为负闸门：** 如果每回合 token 没有下降，就还原编辑。
5. 对 cavemem 卸载，还会检查 `caveman mem recall` 返回内容且指针就位；否则还原（`caveman mem forget <id>` 并恢复源文件）。
6. 编辑通过闸门后，运行 `caveman learn applied <sink_id>`。

`load_bearing` sink 永不编辑。`procedure_repeat` 候选跳过闸门，改为进入实验，因为技能每个会话都会增加前缀 token，只在部分场景回本。

你可以直接安装该技能：`caveman tools skills install caveman-learn`（加 `--user` 对所有仓库生效，`--agent codex` 用于 Codex）。

### 已应用账本与判定

之后每次扫描把 `applied_at` 之后的会话与记录的 before 值比较，并在 `confirmed` 中报告一行：

| 修复 | After 值 | 判定规则（需要修复后 3+ 会话） | 方法 |
| --- | --- | --- | --- |
| `claude_md_weight`、`claude_md_sections`、`dead_load`、`config_tax` | 同一文件、节或技能的当前 token 数 | 更低 = `improved`，更高 = `regressed`，相等 = `unchanged` | `deterministic_remeasure` |
| `cavemem_offload` | 修复后该块的指纹是否再次出现 | 不出现 = `improved`，出现 = `unchanged` | `interrupted_time_series` |
| `dumbzone_advice` | 超过窗口 50% 的回合占比 | 低 5+ 个百分点 = `improved`，高 5+ = `regressed` | `interrupted_time_series` |
| 其他 | 无 | 始终 `insufficient_data` | `unattributed` |

来源校验把文件 SHA-256 与 `applied` 时的指纹比较：`intact`、`changed_since`（有人在修复后又编辑过）、`target_missing` 或 `not_fingerprinted`。`changed_since` 和 `target_missing` 会把置信度强制降为 `low`。

### 节省

`caveman learn savings` 列出每个已记录修复，包括回退，按测量方法（梯级）分组，最强在前：

| 梯级 | 方法 | 置信度 |
| --- | --- | --- |
| 4 | `deterministic_remeasure`：重新计数被编辑的文件 | 高 |
| 3 | `controlled_holdout`：本机上变更开与关对比 | 高 |
| 2 | `counterfactual_replay`：用变更重跑扫描历史 | 中 |
| 1 | `interrupted_time_series`：前后会话比较，无对照 | 低 |

梯级从不加总，也没有混合标题数字。每行携带其方法的持续混杂因素。只有当计划有 `spend` 块时，正节省才按扫描窗口的每日费率、以你测得的有效输入费率定价。`total_saved_usd_by_rung` 只在一个梯级内求和。没有内容被外推到一个月，也没有被标为已验证。

### 实验

留出实验在你自己的会话上比较两组：

1. `experiment start <label> [--sink <id>] [--fix-kind <kind>] [--note <t>]` 打开 `on` 组。
2. `experiment arm <label> off`（之后再 `on`）切换组。切换到正在运行的组是空操作。
3. `experiment report <label>` 把每个会话分配给其开始时活动的组，并比较每会话 token 中位数。
4. `experiment stop <label>` 关闭它。

| 判定 | 条件 |
| --- | --- |
| `insufficient_data` | 任一组少于 5 个会话（方法降为 `unattributed`） |
| `improved` | on 组中位数比 off 组低 10% |
| `regressed` | on 组中位数比 off 组高 10% |
| `unchanged` | 其他情况 |

当 on 组每回合工具错误超过 off 组的 1.25 倍时，报告会说明。两组在不同时间做不同工作，因此结果仍是 `inferred`。

### 还原

每个编辑都由技能完成并精确报告，因此可以用你自己的工具或版本控制撤销。卸载用 `caveman mem forget <id>` 加恢复被裁剪的文本来还原。`regressed` 判定显示时不带美元数字；技能会提供还原路径。

## Autopilot

Autopilot 在后台重新扫描，并在你未运行 learn 时告知新发现。它把报告保存在 `runtime/learn-autopilot/reports/` 下：其扫描使用上一个会话结束 hook 的工作目录和环境，因此绝不覆盖你自己 `caveman learn` 写入的规范报告、带日期快照或趋势历史。

| 方面 | 行为 |
| --- | --- |
| 触发 | Caveman 原生 hook 的 `SessionEnd` 事件（Claude Code、Codex、Gemini CLI；opencode 和 Hermes 桥接会转发它）。hook 启动一个分离的、空闲优先级的 `caveman learn autopilot run` 并立即返回。 |
| 节流 | 最多每 6 小时一次扫描。`CAVEMAN_LEARN_AUTOPILOT_HOURS` 可修改。一次只跑一个扫描（锁文件；超时 + 60 秒后过期）。 |
| 扫描 | `learn scan --write-report --no-remember --reports-home $CAVEMAN_HOME/runtime/learn-autopilot`，使用默认窗口和来源，在 `CAVE_LEARN_TIMEOUT` 时终止。 |
| 代理检查 | 扫描前，分离的子进程运行 `caveman-proxy learn capabilities`，需要 `no_remember`、`reports_home` 和 `memory_health`。旧代理会忽略这些参数并写入 cavemem 和规范报告，因此它绝不扫描：`last_error` 变为 "proxy too old for autopilot (needs learn capabilities)"，`learn autopilot status` 会显示。结果按代理路径、mtime 和大小缓存，因此升级后会重新探测。`SessionEnd` hook 本身从不探测。 |
| 写入 | 自己的报告文件、每次扫描都会更新的 `caveman.db` 计划表，以及自己的 `runtime/learn-autopilot*` 状态。绝不写 cavemem 记忆或 `learnings` 行：`--no-remember` 会跳过它们，因为 sink 标题携带变化的计数，每次无人值守运行都会添加近乎重复的内容。 |
| 启用优先级 | `CAVEMAN_LEARN_AUTOPILOT` 环境变量（`0`、`false`、`off`、`no` 禁用；其他任何值启用），然后 `~/.caveman-cloud/config.json` 中的 `learnAutopilot`，然后在设置 `CI`（非 `0`/`false`）或 `NODE_TEST_CONTEXT` 下关闭，否则开启。 |
| 退出 | `caveman learn autopilot off`，或 `CAVEMAN_LEARN_AUTOPILOT=0`。 |
| 状态 | `$CAVEMAN_HOME/runtime/learn-autopilot*.json`。写入采用临时文件 + 重命名，并拒绝符号链接父目录。 |
| 查看 | `caveman learn autopilot status`：开关及原因、上次扫描、下次扫描、最后错误、最后显示的行，以及等待显示的一行。 |

### 会话开始提示

后台扫描后，autopilot 可能在下一次会话开始时显示一行，例如：

```text
caveman learn: new finding — <title> (~2.4k tokens in every message, estimate). Run `caveman learn` to review.
```

规则：

- 类别为 `reducible` 或 `recurring_context` 且 `tokens_per_turn` >= 2000 的 sink 符合条件。这包括 `memory_health:duplicate_rules` 和 `memory_health:memory_orphans`，当它们是 `reducible` 且高于阈值时。
- `memory_health:broken_imports` 和 `memory_health:memory_truncation` 没有 token 阈值：它们会破坏智能体加载的内容。当它们全是新发现时，它们领衔该行（`caveman learn: memory files (<repo>) — <title>. Run \`caveman learn --all\` to review.`）；否则作为「，plus N memory-file findings」追加。
- 只包含早先 autopilot 扫描未见的 sink。首次扫描记录基线，不宣布任何内容。
- 当提示仍未被认领时，更新的 sink 保持未见，并在其后宣布。
- 只在 Claude Code、Codex 和 Gemini CLI 的 `SessionStart` 且来源为 `startup` 或 `clear` 时显示；绝不在 `resume`、`compact` 或 `fork` 上显示。它作为用户可见的 `systemMessage` 投递，不是模型上下文。
- 用一次原子重命名认领，因此并发会话只宣布一次。认领把它停在 `runtime/learn-autopilot-nudge.inflight.json` 中并带认领者令牌；只有当该认领者在行写入宿主后确认（快速 hook 拥有令牌，并在转发委派输出后确认）才算已宣布。最多一个提示在途：更新的提示排在一个未确认提示之后。未确认的提示（例如委派达到 3 秒超时后）会在 10 分钟后再显示一次，绝不显示两次。
- autopilot 禁用时抑制。

## 趋势

`trends` 块按周比较你自己的会话。

| 方面 | 规则 |
| --- | --- |
| 分桶 | UTC ISO 周（`2026-W39`），窗口内最多 8 个。会话按开始时间分桶；无日期会话计入 `undated_sessions` 并排除。 |
| 比较周 | 最后一个完整周（`current_week`）。进行中的周会显示（`in_progress: true`），但绝不驱动比较。窗口中没有完整周时没有趋势块。 |
| 先前 | 比较周之前最多 4 周的会话，合并计算。 |
| 下限 | 少于 5 个会话的桶值为空并标 `insufficient_data`。 |
| 方向 | `improved`、`worse`、`flat` 或 `insufficient_data`。相对变化低于 10% 时为 flat；对百分比和每百指标，绝对变化至多 1 个百分点时为 flat。 |
| 不完整周 | `partial: true` 标记被窗口起点截断或仍在进行的周。 |

指标：

| 键 | 统计量 | 更好 |
| --- | --- | --- |
| `tokens_per_session` | 中位数 | 更低 |
| `peak_context_pct` | 中位数 | 更低 |
| `dumbzone_turn_pct` | 回合的合并占比 | 更低 |
| `first_turn_tokens` | 中位数 | 更低 |
| `cache_read_pct` | 上下文的合并占比 | 更高 |
| `tool_errors_per_100_turns` | 合并比率 | 更低 |
| `score_session_penalty` | 重新计算的 dumbzone + 子智能体惩罚 | 更低 |

只有会话派生的分数组件按周重新计算；`config_tax` 和 `dead_load` 依赖今天的配置，不会重放。完整分数历史来自带日期的报告快照（`score.history`）。`movers` 列出最多三个增长和三个缩减、且相对至少 7 天前最新快照（否则最新快照）变化至少 10 tokens/回合的 sink。

趋势不是节省，也不说明变化的起因。

## 输出文件与 JSON

`caveman learn --json` 和 `caveman learn report --json` 打印一个文档，带 `schema: "caveman.learn.v1"` 和 `basis: "inferred"`。同一计划加上 `moves`、`generated_at` 和 `generation` 保存为 `reports/caveman-learn.json`。Go 类型位于 [`proxy/internal/store/learn_types.go`](https://github.com/JuliusBrussee/caveman/blob/main/proxy/internal/store/learn_types.go)。

| 块 | 何时出现 | 内容 |
| --- | --- | --- |
| `window` | 总是 | `from`、`to`、`since` |
| `cave_score` | 总是 | `score`、`scope: local_setup`、四个 `components` |
| `sessions_scanned`、`sessions_by_source` | 总是 | 计数 |
| `sinks` | 总是 | 排名的 sink：`sink_id`、`class`、`basis`、`framing`（`forward_rate` 或 `historical`）、token 字段、`evidence`、`suggestion` |
| `caveats` | 总是 | 本次运行的平实限制说明 |
| `spend` | 存在已编目模型用量 | 窗口成本按带日期目录费率、按组件和按模型的行、`unpriced` 模型、有效输入费率和倍数 |
| `confirmed` | 记录过修复 | 带判定和归因的账本行 |
| `trends` | 存在带日期会话的完整周 | 见趋势 |
| `context_depth` | 存在带用量会话 | 按 10% 分桶的峰值深度直方图 |
| `wrap_measured` | 代理在窗口内记录过节省 | 仅 token，由代理计数 |
| `retro` | `--retro` 且有可报告内容 | 按族的重放总计 |
| `portfolio` | sink 共享修复族 | 现有 sink 的分组，不产生新估算 |
| `repos` | 2+ 仓库各有 2+ 会话 | 按仓库摘要 |

其他子命令打印自己的 schema：`caveman.learn.savings.v1`、`caveman.learn.simulate.v1`、`caveman.learn.experiment.v1`、`caveman.learn.digest.v1`、`caveman.learn.reconcile.v1`。

`spend` 是扫描窗口按公开费率的成本。当 `unpriced` 非空时它是下限，它不是发票，在订阅计划上边际成本为零。紧凑纯文本视图把若干无定价模型合并为一行；`--all`、`--md`、JSON 和 HTML 报告会逐模型列出。

## 限制与已知缺口

- **无头会话可能消耗提示。** 脚本化的 `claude -p` 或 `codex exec` 会以来源 `startup` 触发 `SessionStart`，因此它可能认领并确认提示，而没人看到。
- **不支持的智能体。** 只扫描上述五个来源。Cursor、Windsurf、Hermes、Pi 和其他智能体不会被读取。
- **aider** 默认关闭，除非 `CAVEMAN_AIDER_ROOT` 指向要遍历的目录。aider 历史没有提供方用量，因此对深度、dumbzone、花费或趋势没有贡献。
- **上下文窗口。** 窗口来自共享模型目录。对未编目模型，learn 假定：id 含 `1m` 时为 1M，OpenAI 为 400k，Gemini 为 1,048,576，其他为 200k。如果会话上下文增长超过假定窗口，整个会话会按 1M（然后 2M）重新测量。从未超过 200k 的 1M 窗口会话仍按 200k 测量。假定窗口会加一条 caveat，并从超额 token 下限和 `cross_provider:depth` 中排除。
- **第 1 回合前缀** 包含第一条用户提示词，因此测得的前缀是上界。
- **插件** 会被计数，但其 token 不被测量。
- **`claude_md_sections`** 只看可见的记录文本。Claude Code 把 `CLAUDE.md` 注入系统提示词，因此只有当至少一节回显（阳性对照）时才发出发现。
- **`--repo`** 丢弃 Gemini 会话（其记录没有工作目录）并省略 `retro`。
- **自动记忆** 位置忽略自定义 `autoMemoryDirectory` 设置。
- **时间预算。** 使用 `--retro` 时，达到预算的扫描只覆盖部分历史；仓库、节回显、趋势和已应用修复块会被省略，而不是填零。
- **账本覆盖。** `memory_health` 修复可以用 `applied` 记录，但尚无 after 值测量，因此保持 `insufficient_data`。`simulate` 不接受 `memory_health` sink。
- **节省梯级。** 已确认账本行目前只在 `deterministic_remeasure` 和 `interrupted_time_series` 梯级产生。`controlled_holdout` 结果出现在 `experiment report` 中，不在 `savings` 中，且尚无命令产生 `counterfactual_replay` 行。
