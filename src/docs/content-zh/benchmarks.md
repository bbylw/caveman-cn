# Caveman 基准测试与诚实的数字

> 查看 Caveman 的实测结果、基准方法，以及如何针对你的具体工作负载运行自己的 A/B 对比来验证节省。

Caveman 发布带完整来源和明确限制的实测结果。本页覆盖 CaveBench Wrap 基准、响应技能的实测输出缩减、逐文件压缩结果、社区 A/B 对比，以及如何运行自己的基准。

## CaveBench Wrap 基准

在六个确定性的、智能体形态的工具输出工作负载上，Caveman 包装的 Claude Code 使用的**提供方报告输入 token 比直接使用 Claude Code 少 33.2%**：18 对配对运行中为 **591,673 vs 885,793 tokens**。Caveman 通过全部 **18/18 精确答案检查**。按案例聚类的 95% 区间为 **14.6% 到 48.5%**。

> **注意：** 声明依据：`benchmark_counterfactual`。这是受控基准证据，不是生产流量、客户花费、提供方发票或 Caveman `verified_savings`。

| 组 | 精确质量 | 保留配对上的提供方输入 | 相对直接使用的缩减 | 按案例聚类 95% 区间 |
| --- | --: | --: | --: | --: |
| 直接 Claude Code | 18/18 | 885,793 | 基线 | 不适用 |
| Caveman 包装 + 技能 | 18/18 | 591,673 | **33.2%** | **14.6% 到 48.5%** |
| Headroom 包装 | 15/18 | 703,202 vs 匹配的直接使用 | 6.7% | -0.7% 到 17.9% |

Caveman 赢得 18 对中的 15 对。Headroom 的三个 YAML 运行未通过精确答案闸门，仍被展示，而不计入保持质量下的节省。

### 逐案例结果

每个案例每组运行三次。

| 案例 | 形态 | 直接使用输入 | Caveman 输入 | 缩减 | Caveman 质量 |
| --- | --- | --: | --: | --: | --: |
| `sre-log-needle` | 日志 | 148,807 | 74,068 | 50.2% | 3/3 |
| `deployment-json-drift` | JSON | 147,975 | 108,939 | 26.4% | 3/3 |
| `fraud-csv-outlier` | CSV | 165,823 | 74,484 | 55.1% | 3/3 |
| `test-output-failure` | 测试输出 | 150,377 | 108,514 | 27.8% | 3/3 |
| `config-yaml-drift` | YAML | 132,124 | 71,027 | 46.2% | 3/3 |
| `dashboard-html-alert` | HTML | 140,687 | 154,641 | **-9.9%** | 3/3 |

不支持和无操作的输入保留在汇总中。HTML 出现回退，因为没有压缩转换生效，而完整的 Caveman 技能开销仍被计入。

### 方法

- 六个不可变 MCP 夹具，每个 60–95 KB：日志；部署 JSON；欺诈 CSV；测试输出；配置 YAML；仪表盘 HTML。
- 直接 Claude Code、Caveman 和 Headroom 各三轮轮换重复：共 54 次智能体运行和 18 对直接/Caveman。
- Claude Code `2.1.223`，模型 `claude-sonnet-5`。
- Headroom `0.33.0`，固定在上游提交 `e0ce4b1d`。
- 每组对同一夹具恰好调用一次，并返回由精确语义 JSON oracle 检查的结构化答案。
- 每组使用 Claude Code 的 `modelUsage` 计数器。主要输入指标：`input_tokens + cache_read_input_tokens + cache_creation_input_tokens`。
- 缓存桶求和时不做价格加权。包装器原生分词器估算不驱动比较。
- 仅当可见压缩内容缺少所需答案数据时才使用恢复。恢复调用和后续提供方输入仍被计入。
- 完整 Caveman 技能提示词开销从第一个请求起就计入。
- 汇总缩减比较 Caveman 输入总和与配对直接输入总和。区间使用按案例聚类的确定性 10,000 次重采样百分位自助法。

### 验证与来源

- 生成时间：`2026-08-06T14:31:43Z`
- 发布闸门：通过
- 同一提供方用量来源：54/54 次运行
- 夹具恰好调用一次：54/54 次运行
- Caveman 技能已安装、加载并应用：18/18 次运行
- 观察到正代理压缩：15/18 次 Caveman 运行；无操作运行仍被包含
- 权限拒绝：0
- 语料 SHA-256：`9a400a6dc38591dc3ce59bc2e3fa6fc59d99e211dc9185b430979de78991760a`
- Caveman 技能 SHA-256：`5e30bb56afbd0b01bd736f2da84180e76f18db4a64de8e124525d5c8dc2e8605`
- 测试框架源码 SHA-256：`e6322a3a55cfdfa6c7942022a1be9adb49fa30c380352c819c99bbd4bff30cc4`
- 夹具 MCP 二进制 SHA-256：`5c71768780582708c00fa1d6862a6a5b93fc33fc23655ff430b0edb8fee1e790`
- Claude 二进制 SHA-256：`4163c57c719e27680336f323ebdcd2ba8aa48a683fdfa427240ec4b506a21e45`
- 测试框架 Git 提交：`630e157246b68b63559fb8baab29b87042db996b`
- 执行时工作区有未提交改动：`false`

### 复现可用性

本仓库包含已发布报告和来源哈希，但不包含此结果的原始测试框架或运行产物。无法从本检出独立复现。在测试框架和原始产物发布于此之前，请把结果视为固定报告，而非可复现的公开基准。

发布要求至少六个案例和三次重复；每次运行都有精确的直接与 Caveman 质量；每次运行一次夹具调用；同一提供方用量来源；Caveman 技能处于活动状态；至少一次已证明的压缩；正的汇总缩减；以及完全高于零的 95% 区间。负向和无操作案例不得移除。

### 边界

- 工作负载是确定性的大型工具输出，不是开放式编码任务或客户流量。
- 结果适用于这个固定套件和运行时。它不是通用的节省承诺。
- 本地主机隔离在每组运行前重置专用 Claude 配置。这不是密封容器，也不声称精确的文件系统或出口隔离。
- 成本、延迟和输出 token 差异是次要的，因为智能体轨迹可能不同。主要声明是在保持质量下的配对提供方输入 token。

## 响应技能的实测数字

Caveman 响应技能让模型写更短的输出。该技能本身不压缩输入、上下文、文件或模型思考 token。Caveman 本地引擎和代理是单独组件，可以压缩可恢复输入。

| 内容 | 数字 | 如何测量 | 来源 |
| --- | --- | --- | --- |
| 相对普通 `Answer concisely.` 对照的输出缩减 | caveman 3%、ultracave 35%、megacave 9%（中位数；n=10，单次运行，仅输出长度，tiktoken o200k 近似；在 3.1.0 技能文本上测量，3.2.0 规则变化后未重跑） | 在隔离宿主设置下用 `evals/llm_run.py` 对 claude-opus-5-5 运行；`evals/measure.py` | [`evals/snapshots/results.json`](https://github.com/JuliusBrussee/caveman/blob/main/evals/snapshots/results.json) |
| 相对默认冗长回复的输出缩减（未运行基准框架） | 未发布 | `benchmarks/` 框架存在，但仓库没有已提交、经审查的原始结果 | [`benchmarks/`](https://github.com/JuliusBrussee/caveman/blob/main/benchmarks/) |
| 技能带来的输入缩减 | 0% | 它是输出风格指令 | 不适用 |
| 技能**增加**的输入成本 | 尚未测量 | `evals/llm_run.py` 现在会保存 Claude Code 每次调用报告的使用量，`evals/measure.py` 报告技能相对简洁对照增加的中位输入 token。已提交快照早于用量捕获。 | [`evals/README.md`](https://github.com/JuliusBrussee/caveman/blob/main/evals/README.md) |
| 对记忆文件运行 `/caveman-compress` | 五个列出的夹具总输入缩减 33.2%（每文件 22.8–49.1%，tiktoken o200k） | 在 `tests/caveman-compress/` 上运行 `skills/caveman-compress/scripts/benchmark.py`，加结构检查；不声称普遍的质量等价 | [caveman-compress 夹具](https://github.com/JuliusBrussee/caveman/blob/main/skills/caveman-compress/README.md#benchmarks) |

token 计数运行只测量输出长度。它们不证明语义或技术等价。只有提交原始配对并单独进行质量审查后才发布缩减。现在已有保真度评估（`evals/score_fidelity.py`：固定案例、对保留数字、否定、语言和安全措辞做正则检查，每臂都评分），但尚未提交经审查的保真度快照，因此不发布质量声明。

## 逐文件压缩

测量于 2026-10-03，不在任何智能体运行内。六个语料文件逐个按字节重新生成（语料 SHA-256 与上文一致），并在 compress 模式下各通过一次 `engine.Simulate`，以案例问题作为查询。这是代理的查询感知 `CompressSegmentQuery` 所走的路径。token 用引擎的 `o200k_base` 计数器计数。没有模型调用，没有恢复。

| 案例 | 形态 | 文件 token | 今天的引擎（caveman `aeb45e2f`） | 上述运行时的引擎（Caveman-Cloud `630e1572`，`public/`） |
| --- | --- | --: | --: | --: |
| `fraud-csv-outlier` | CSV | 28,041 | 314（小 98.9%） | 170（小 99.4%） |
| `sre-log-needle` | 日志 | 22,810 | 348（小 98.5%） | 224（小 99.0%） |
| `config-yaml-drift` | YAML | 20,447 | 178（小 99.1%） | 178（小 99.1%） |
| `test-output-failure` | 测试输出 | 18,806 | 203（小 98.9%） | 203（小 98.9%） |
| `deployment-json-drift` | JSON | 18,837 | 281（小 98.5%） | 8,106（小 57.0%） |
| `dashboard-html-alert` | HTML | 21,670 | 21,670（无压缩器） | 21,670（无压缩器） |
| 全部六个 |  | 130,611 | 22,994（小 82.4%） |  |

上面的会话结果运行在较旧引擎上。今天的引擎对 CSV 和日志稍微温和一些，对 JSON 激进得多（2026-09-30 落地了三个 JSON 省略修复）。会话基准尚未在它上面重跑。没有查询时，旧引擎给测试输出 161 token、YAML 119 token；今天的引擎两种情况相同。

文件缩减不是会话缩减。每个请求还携带系统提示词、工具定义、对话和 caveman 技能，任何恢复读取也计入。所有五个被压缩文件使用 S4 转换，需要本地恢复存储。

复现：用 Caveman-Cloud `internal/wrapbench/corpus.go` 中的 `CorpusCases()` 生成载荷，然后调用 `engine.New(nil, nil).Simulate(payload, engine.Options{Mode: engine.ModeCompress, Query: question})`。

## Caveman 何时占优

- 冗长啰嗦的输出给简洁风格更多可删除的散文。请测量你自己的 A/B；目前未发布汇总缩减。
- 更长的会话可以累积输出缩减；在同一比较中测量规则的输入成本和缓存行为。
- 更短的回复可以更快完成，阅读时间更少。

## Caveman 何时吃亏（净负）

规则可能增加输入 token。更短输出是否抵消该成本取决于智能体、缓存行为、工作负载和计费模式。仅比较原始输入和输出 token 计数不能确立货币净结果。

- 简洁编码问答（[#145](https://github.com/JuliusBrussee/caveman/issues/145)）：固定提示词开销可能超过任何输出缩减。#145 中的用户测到净损失。
- 按请求或额度计费的智能体（[#506](https://github.com/JuliusBrussee/caveman/issues/506)）：GitHub Copilot 按高级**请求**计费。更短答案仍是同一请求，因此 Caveman 无法降低 Copilot 额度使用。其他按消息定价同理。
- 会话总计可能与仅输出变化差异很大，因为提示词、上下文、文件和注入规则消耗 token。提供方计费的 A/B 总计优先于仅输出估算。
- 工具侧计数器可能朝错误方向走（[#550](https://github.com/JuliusBrussee/caveman/issues/550)）。一次 Cursor A/B 显示带 caveman 为 4.3M token，不带为 1M，墙钟时间翻倍。该次运行无法复现，因此唯一安全的结论是：规则重新注入、重试和缓存或上下文记账可能压倒输出节省。如果你的 A/B 为净负，请关闭 Caveman。

## 社区 A/B 对比

其他人的运行，不是我们的。每项都注明其测试的技能版本。Caveman 3 在这些运行之后重写了规则，因此请把它们视为关于方法的证据，而非关于今天确切文件的证据。

- **LemonCrow**（[#727](https://github.com/JuliusBrussee/caveman/issues/727)）：20 个工程提示 × 5 次重复 × 3 轮运行（每组 300 次运行），`claude-opus-4-8`，2026 年 7 月的 `skills/caveman/SKILL.md` 作为唯一额外系统指令。计费输出 -44.1%。总成本 +0.06%。初始缓存上下文每次运行 +1,532 token。[方法](https://github.com/lemoncrow-lab/lemoncrow/blob/main/BENCHMARKS.md#telegraphic-qa-benchmark) · [原始结果](https://github.com/lemoncrow-lab/lemoncrow/tree/main/benchmarks/codebench/results/telegraphic_2026_07_17)
- **edubraqd**（[#733 评论，2026-09-14](https://github.com/JuliusBrussee/caveman/issues/733#issuecomment-5657222190)）：10 个 pt-BR 开发问题，`haiku-4-5`，每组 20 条回复，`full` 级别的 3.0 前 SKILL.md。在已经要求简洁回复的 CLAUDE.md 之上，caveman 将输出缩减 8%（中位数 -5%，标准差 25%）。另外，在 662 个 Claude Code 会话中，输出占全部 token 的 0.3%，caveman 对账单的净影响在 ±0.2% 以内。
- **JetBrains**（[博客，2026 年 7 月](https://blog.jetbrains.com/ai/2026/07/speak-to-ai-agents-like-cavemen-tosave-tokens/)）：86 个真实编码任务，配对 A/B。输出 token 少 8.5%，无可测量质量损失（p = 0.82）。

共同点：输出缩小，但一次智能体运行的账单主要是输入和缓存重读，输出风格规则触及不到。[代理](/caveman/proxy-and-providers)针对的正是那部分输入。

## 自己测量

1. `/caveman-stats`（Claude Code）读取会话日志并打印记录的输出/缓存读取计数和模式归因。它把节省报告为未知，因为该记录没有 Caveman 下的实测对比。在其他任务上的基准无法验证本会话的节省。
2. 在同一任务上分别带与不带 Caveman 运行，然后比较提供方用量或计费页。该 A/B 优先于仓库估算。
3. 用 `benchmarks/run.py`（需要 Anthropic 密钥）和 `evals/measure.py`（离线已提交快照）复现仓库数字。

## 经验法则

> **警告：** 在同一任务上比较带与不带 Caveman 的提供方计费总额。如果 Caveman 增加了同一任务的计费成本，请为该工作负载关闭它。

早期 stats 发布在无已提交审查结果的情况下应用了固定 65% 输出比率。当前报告忽略那些历史 `est_saved_*` 字段，同时保留原始历史行。终身和共享报告不会把那些估算转成已验证节省，状态行也不再显示数字节省后缀。记忆文件比较报告原始和当前字节；它们不证明任一文件被发送给提供方。

如果你的 A/B 与这些数字矛盾，请[开一个 issue](https://github.com/JuliusBrussee/caveman/issues)。我们会把结果加到本页。

## 仓库中的测试与基准

仓库使用按语言划分的测试加跨包验证。先运行最小相关命令，发布前再跑更广的闸门。

### 核心测试命令

**Go：**

```bash
go test ./...
go vet ./...
go build ./...
```

这覆盖模块中的引擎、代理、记忆、浏览器桥接、缓存规划器和其他 Go 包。

**TypeScript 和 JavaScript：**

```bash
pnpm install --frozen-lockfile
pnpm -r build
pnpm -r test
```

单个包暴露更窄的脚本：

```bash
pnpm --dir packages/cli test
npm --prefix extension test
pnpm --dir packages/shared/contracts test
```

用包清单确认确切脚本。

**Python：**

```bash
python -m pytest -q packages/sdk/python
```

**仓库验证：**

```bash
python tests/verify_repo.py
```

验证器检查普通单元测试不覆盖的仓库不变量，包括生成或打包期望。编辑 `src/hooks/` 中的任何内容都需要重新生成 `src/hooks/checksums.sha256`，验证器会逐摘要比较。

**Claude Code hook：**

```bash
npm test                                   # 包含 tests/hooks/*.test.mjs
node --test --test-force-exit tests/*.js
python -m unittest discover -s tests
bash tests/manual/session-mode-smoke.sh    # 端到端，一次性配置目录
```

冒烟脚本用 Claude Code 发送的载荷驱动真实 hook 二进制，且绝不触碰你自己的 `~/.claude`。

### 平台覆盖

持续集成构建并测试原生 Go 和 JavaScript 路径，并包含针对平台敏感启动器行为的 Windows 覆盖。原生发布工作流构建 36 个产物的操作系统、架构和二进制矩阵，然后发布签名校验和。

在单一平台上的本地通过不证明完整发布矩阵。请报告确切命令和测试环境。

### 基准类别

- **引擎夹具：** 在已提交夹具上比较原始和紧凑表示。有效报告包含所选压缩器、恢复结果、字节或 token 计数器，以及任何不变量检查。
- **浏览器夹具：** 在录制页面上测量可访问性树捕获、查询焦点、压缩和恢复。见 [`browse/BENCHMARK.md`](https://github.com/JuliusBrussee/caveman/blob/main/browse/BENCHMARK.md)。
- **缓存语料：** 压测能力与 fail-safe 闸门。报告不支持与被拒绝的案例；原始通过率不是市场排名结果。
- **子智能体税：** `packages/subagent-tax` 在不发提供方请求的情况下运行本地夹具。其反事实结果只适用于确切夹具、组装方法和 token 计数器。
- **Wrap 报告：** 已发布的 wrap 基准记录一次比较和来源。复现可用性和声明限制见上文 [CaveBench Wrap 基准](#cavebench-wrap-基准)一节。

### 编写基准报告

每个公开结果都应包含：

1. 正在测试的问题
2. 夹具名称、来源和哈希
3. 代码修订和日期
4. 相关时的硬件或提供方/模型
5. 确切命令
6. 计数基准和价格来源
7. 基线和处理定义
8. 恢复、解析和质量检查
9. 失败、排除和负向差异
10. 数据支持的狭窄结论

夹具级结果不是生产验证。本地 token 估算不是提供方成本，成功检索也不确立质量对等。

### 失败测试

压缩和集成测试应覆盖：

- 畸形输入
- 重复或歧义 JSON
- 空和边界大小载荷
- 转换后大于原始
- 恢复存储已满或失败
- 未知模式、提供方、模型和评分器
- 流中断
- 不安全的端点和重定向
- 携带密钥的请求头
- 不支持的平台或上游版本

预期的安全结果通常是原始输入或显式拒绝。测试应断言该行为，而不仅是成功压缩。
