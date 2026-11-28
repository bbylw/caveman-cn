# 用 Caveman 子智能体做探索与委派

> 使用 Caveman 的只读探索器和紧凑委派指南，把搜索记录挡在主智能体上下文之外，只返回需要的证据。

大范围仓库搜索会在开始编辑前就吃掉主智能体的上下文。Caveman 提供只读探索器和紧凑委派指南，把搜索记录分离出去，只返回解题者需要的证据。

## FastContext 风格探索器

CLI 提供一个名为 `fastcontext` 的 Claude Code 智能体文件。它受 FastContext 研究启发，但没有实现论文中训练过的模型，也不继承论文报告的结果。

为当前项目安装：

```bash
cave explore install
```

为当前用户安装：

```bash
cave explore install --user
```

`explore` 是以下命令的旧别名：

```bash
caveman tools skills install caveman-explore --no-pixel
```

当前安装器支持 Claude Code。Codex 集成暂缓，直到记录隔离有专门的证明。

### 权限边界

探索器智能体只有 Read、Glob 和 Grep 工具。它不能编辑文件或运行命令。其契约要求每行返回一条经过验证的引用：

```text
path/to/file.ext:START-END  reason location matters
```

行范围必须来自探索器读过的文件。没有相关内容时，契约要求输出 `no relevant locations found`，而不是猜测一条引用。

### 何时使用探索器

适用于冷启动定位、跨文件关系梳理，或那些否则会给解题者上下文加入大量文件读取的搜索。当任务已经指明确切文件或符号，或早先的证据已提供可用位置时，跳过它。

隔离是机制，不是结果保证。探索器调用会增加模型用量。在声明净收益之前，请比较总任务用量和解决质量。

## Cavecrew

`cavecrew` 是三个紧凑 Claude Code 子智能体的决策指南：

| 子智能体 | 权限与输出 | 预期范围 |
| --- | --- | --- |
| Investigator | 只读位置清单 | 定义、调用方、测试 |
| Builder | 外科式编辑 | 一到两个已知文件 |
| Reviewer | 紧凑发现 | diff 或文件审查 |

Builder 拒绝三个及以上文件的范围。更大的重构和跨组件决策应由主智能体负责。

### 模型覆盖

启动 Claude Code 之前设置环境变量，可覆盖每个子智能体的默认模型：

| 环境变量 | 智能体 |
| --- | --- |
| `CAVECREW_REVIEWER_MODEL` | `cavecrew-reviewer` |
| `CAVECREW_BUILDER_MODEL` | `cavecrew-builder` |
| `CAVECREW_INVESTIGATOR_MODEL` | `cavecrew-investigator` |

覆盖只修改已安装智能体 frontmatter 中的 model 行；空变量不产生效果。插件更新或重装可能替换该修改。请使用与任何 Claude Code 智能体 frontmatter 相同的模型名字符串（例如 `haiku`、`sonnet`、`opus`）。

### 链式示例

定位、修复、验证（最常见）：

1. `cavecrew-investigator` 返回位置清单（`path:line`、符号、备注）
2. 主线程挑出一到两个位置，把路径交给 `cavecrew-builder`
3. `cavecrew-reviewer` 审查产生的 diff

并行侦察：在一条消息里发起两到三个 `cavecrew-investigator` 调用，各用不同视角（定义、调用方、测试）。在主线程汇总。

## 可选的 delegate 工具

启用 `execute.delegate` 时，CLI 可以注册 `caveman-delegate` MCP 服务器。它是可选项，因为委派工作会消耗单独的权限和模型用量。

```bash
caveman tools config set execute.delegate true
caveman tools mcp install claude --server caveman-delegate
```

宿主智能体和服务器掌管确切的沙箱与审批行为。启用该特性不会授予超出宿主配置允许范围的权限。

## 证据规则

- 在总用量中计入探索器和委派调用。
- 不要从更短的返回散文推断整任务节省。
- 行号可能漂移时，编辑前先验证引用。
- 在基准中保留失败和无结果的情形。
- 把论文结果视为外部研究，而不是包的性能。
