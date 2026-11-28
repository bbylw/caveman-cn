# Caveman 技能、Hook 与插件

> 安装并管理 Caveman 响应技能、生命周期 hook 和智能体插件。选择声音档位、运行专用技能，并控制 Caveman 如何与你的智能体集成。

Caveman 通过三种机制与你的智能体集成：改变模型写作方式的响应技能、在智能体事件期间运行的生命周期 hook，以及为不支持 hook 的智能体提供的原生插件。每种机制有不同的权限和失败行为。本页覆盖每个内置技能、如何安装与移除，以及在信任某个集成之前该检查什么。

## 响应技能

响应技能是告诉智能体用更少废话沟通的指令，同时保留技术术语、代码、错误文本和必要的顺序。它们影响生成的散文。它们不压缩请求上下文，也不证明某个 token 缩减百分比。

通过受支持的技能安装器安装主技能：

```bash
npx skills add JuliusBrussee/caveman
```

来源不熟悉时，安装前先预览远程技能内容。

### 声音档位

Caveman 附带三个同级的声音技能。每个有不同的输出契约，可随时切换。

| 技能 | 命令 | 改变什么 |
| --- | --- | --- |
| `caveman` | `/caveman` | 声音。默认。先给答案，废话消失，每个事实保留。 |
| `ultracave` | `/ultracave` | 语法剥离。片段、一个词够就一个词、每个事实只说一次。 |
| `megacave` | `/megacave` | 文言文。字符数远更少，技术术语原样。 |

`/caveman ultra` 和 `/caveman wenyan` 仍作为别名可用。

自动清晰：遇到安全警告、不可逆操作的确认、片段会打乱的分步顺序，以及重复提问的用户时，每个技能都会退回普通散文。清晰部分结束后恢复。

Claude Code 和独立的 OpenCode 插件会读取已存储的模式状态。其他宿主根据对话回答，并标注 `(not tracked by this host)`。

想让 Claude Code 会话以普通散文开始？在项目的 `.caveman.json` 或用户的 `~/.config/caveman/config.json` 中设置 `{"defaultMode":"manual"}`。也可以设置 `CAVEMAN_DEFAULT_MODE=manual`。之后 `/caveman` 激活声音，`/ultracave` 选择 ultracave。停止状态会跨压缩和恢复保留；新会话再次从关闭开始。该启动策略仅限 Claude Code：OpenCode 保持其 caveman 默认值，因为安装器还提供了静态激活规则。

### 示例输出

问题："Why does my React component re-render?"

普通散文：

> Your component re-renders because you create a new object reference each render. Wrapping it in `useMemo` will fix the issue.

caveman：

> New object ref each render, so React re-renders. Wrap the prop in `useMemo`.

ultracave：

> Inline object prop, new ref, re-render. `useMemo`.

megacave：

> 每繪新生對象參照，故重繪；以 `useMemo` 包之則免。

## 专用技能

专用技能以狭窄的契约执行单一任务。它们不改变全局声音档位。

| 技能 | 输出契约 | 副作用 |
| --- | --- | --- |
| `caveman-commit` | 简洁的 Conventional Commit 消息 | 不暂存、不提交、不 amend |
| `caveman-review` | 按行定位的审查发现 | 不批准、不请求修改、不运行 linter |
| `caveman-help` | 一次性命令卡片 | 不改变当前模式 |
| `caveman-stats` | 会话用量加带标签的估算 | 读取本地 Claude Code 会话日志并写入状态后缀 |
| `caveman-compress` | 缩短的受支持记忆文件加备份 | 读取、校验并写入选定的本地文件 |
| `caveman-learn` | 需同意的本地发现审查 | 只应用操作者批准的编辑 |
| `caveman-explore` | 只读的 `path:line` 引用 | 安装受限的探索器智能体 |

`caveman-stats` 把直接的会话计数与显式估算的基线和规则开销字段混在一起。估算净值可能为负。请查看每行的证据依据，不要把它整体当作实测。

`caveman-compress` 在数据目录备份中保留原文，并校验标题、代码块、URL、路径和列表结构。这些检查并不证明语义等价。替换高风险指令前先审查 diff。

探索器和 Cavecrew 的边界见[探索与委派](/caveman/exploration-and-delegation)。

## Hook

hook 包支持智能体生命周期事件，包括：

- 会话开始
- 用户提交提示词
- 命令或工具执行前
- 状态栏更新

hook 可以加入模式提醒、暴露恢复上下文、压缩命令输出。它们不应改变用户命令或隐藏执行失败。

hook 状态使用原子写入和限制性文件权限。符号链接检查防止项目控制的链接把可信状态写入重定向。

用[智能体包装](/caveman/agent-wrapping)中记录的有安装命令安装受支持的原生 hook。

## 原生插件

有些智能体不提供等价的 hook。它们的配置使用原生插件：

- Hermes Agent 插件
- OpenClaw 插件
- OpenCode 插件

OpenCode 集成监听原生会话和提示词事件，并可使用项目的 `AGENTS.md` 指令。插件仍受宿主智能体的插件权限和版本兼容性约束。

## 浏览器扩展

MV3 扩展会在受支持的 ChatGPT、Claude 和 Gemini 网页界面的外发消息中加入可见的 Caveman Mode 指令。它在本地运行，不向 Caveman 服务发送分析数据或提示词内容。

扩展注入在发送前可见。它不会静默改写已发送的消息。浏览器站点标记变化可能破坏选择器，因此扩展测试覆盖受支持的宿主，并在失败时不提交内容。

构建与测试：

```bash
npm --prefix extension run package
npm --prefix extension test
```

通过浏览器扩展开发者模式加载生成的未打包扩展。

## 信任清单

安装技能、hook 或插件之前：

1. 阅读源码和请求的权限。
2. 确认仓库以及 commit 或 release 来源。
3. 检查它将修改的文件。
4. 验证移除命令或手动回滚路径。
5. 在一次性项目中测试。
6. 避免授予超出功能需要的 shell 或浏览器访问。

技能是指令，可能影响模型行为。hook 和插件是代码，可能按宿主权限与本地文件或命令交互。请相应看待。

## 移除集成

在可用时使用智能体原生的设置移除：

```bash
caveman setup --agent-native claude --remove
```

通过安装器或智能体技能管理器移除技能包，并通过浏览器设置移除浏览器扩展。之后检查智能体配置中是否有残留的端点变量。
