# 用 Caveman 端点与 Hook 包装你的智能体

> 用 Caveman 代理端点、hook、技能和恢复工具启动任何受支持的编码智能体。配置负责环境注入和协议路由。

智能体包装用本地 Caveman 端点、hook、技能和恢复工具启动一个现有的编码智能体。Caveman 不替换智能体。智能体仍掌管自己的模型调用、用户界面、权限和项目工作流。

## 受支持的智能体

| 智能体 | 线协议 | 配置方式 | 原生扩展 |
| --- | --- | --- | --- |
| Aider | OpenAI Chat Completions | 环境变量 | 无 |
| Claude Code | Anthropic Messages | 环境变量 | 命令与记忆 hook、技能 |
| Codex | OpenAI Responses | 环境变量 | 命令 hook、技能 |
| Gemini CLI | Gemini GenerateContent | 环境变量 | 工具执行前 hook |
| Hermes Agent | OpenAI Chat Completions | 环境变量 | 插件 |
| Kilo Code | OpenAI Chat Completions | 通过环境变量的内联配置 | 无 |
| OpenClaw | OpenAI Chat Completions | 配置文件 | 插件 |
| OpenCode | OpenAI Chat Completions | 配置加环境变量 | 插件 |
| Pi | OpenAI Chat Completions | 原生扩展 | 原生扩展、技能 |
| Qwen Code | OpenAI Chat Completions | 临时系统设置覆盖层 | 无 |

配置记录已测试的上游版本，但上游 CLI 会独立变化。依赖某个配置前，先运行 `caveman setup` 检查已安装的支持。

## 启动智能体

使用具名快捷方式启动带 Caveman 路由的智能体：

```bash
caveman claude
caveman codex
caveman gemini
caveman aider
caveman hermes
caveman kilo
caveman qwen
caveman openclaw
caveman opencode
caveman pi
```

快捷方式之后的参数会透传：

```bash
caveman codex --full-auto
```

等价的显式形式：

```bash
caveman wrap codex --full-auto
```

对于未列出的命令，使用：

```bash
caveman run -- my-agent --flag value
```

通用包装只提供代理环境变量，无法推断每个智能体的原生 hook 或插件格式。

### Kilo Code 细节

`caveman kilocode` 是 Kilo CLI 包发布的第二个二进制的别名。两者都启动同一个 `kilo` 配置。CLI 包装不会重新配置已在运行的 Kilo 编辑器扩展。

在使用任一快捷方式前，安装已验证的 Kilo CLI 版本：

```bash
npm install -g @kilocode/cli@7.5.6
caveman kilo
```

包装器把 Kilo 的活动提供方限制为注入的 `caveman` 提供方。显式的非 Caveman `--model`/`--m`/`-m`、顶层 `attach`、`cloud` 或 `roll-call`，或 `run --attach`，会直接启动并给出警告。附加和云会话在 Kilo 本地路由进程之外执行；`roll-call` 刻意跨模型，而不是遵循单一路由模型。

Kilo 的组织和企业托管配置会在内联环境配置之后加载。当任一更高优先级来源处于活动状态，或账户状态无法安全验证时，包装器直接启动 Kilo，而不是声称代理限制或后续策略可能覆盖的 MCP 恢复。

### Qwen Code 细节

在使用快捷方式前安装 Qwen Code 的 CLI：

```bash
npm i -g @qwen-code/qwen-code@0.22.3
caveman qwen
```

Qwen 配置读取由 `QWEN_CODE_SYSTEM_SETTINGS_PATH` 命名的现有系统设置源，未设置该变量时使用平台企业默认值：

- macOS：`/Library/Application Support/QwenCode/settings.json`
- Linux：`/etc/qwen-code/settings.json`
- Windows：`%ProgramData%\qwen-code\settings.json`

它把选定的本地或托管 OpenAI 兼容路由深度合并到临时文件，并让 Qwen 指向该覆盖层。企业策略和无关的提供方设置会在合并中保留；源系统设置和 `~/.qwen/settings.json` 不会被改写。固定真实 CLI 的路由冒烟测试覆盖 Qwen Code 0.22.3 的本地和托管模式。

## 配置能改变什么

配置是由 CLI 编译的数据文件。配置可以声明：

- 可执行文件名和线协议
- 环境变量或配置文件注入
- 本地代理端点模板
- 受支持的命令与记忆 hook
- 要安装的技能
- 原生插件
- 版本与能力说明

配置编译器拒绝未知键、不安全路径、不支持的注入类型、保留命令冲突和未批准的环境模板。支持的协议是 Anthropic Messages、OpenAI Chat Completions、OpenAI Responses 和 Gemini GenerateContent。

## 包装模式

### 压缩（默认）

默认包装模式在本地压缩符合条件的上下文，并可对更小的结构化数据使用 TOON。受支持的命令输出可能被缩减；有损转换需要恢复存储或等价的恢复路径。

### 记录

```bash
caveman wrap --off claude
```

记录模式观察本地流量，不改变模型可见的请求字节。用它建立基线或排查集成问题。

### 像素

```bash
caveman wrap --pixel gemini
```

像素模式可以为配置的具备视觉能力的模型把文本编码成图片。它是有损的，且依赖模型。所选模型必须出现在 `think.pixel.models` 中；Caveman 不会根据模型名假定图片兼容性。

## 智能体原生设置

Claude Code 和 Codex 可以使用显式原生设置：

```bash
caveman setup --agent-native claude
caveman setup --agent-native codex
```

移除它：

```bash
caveman setup --agent-native claude --remove
```

原生设置只安装该智能体需要的文件。Caveman hook 和插件把本地状态放在 Caveman 目录或智能体拥有的配置路径下。提交 dotfiles 或项目配置前先审查改动。

## 智能体运行期间的恢复

压缩后的上下文包含 `ccr_...` 句柄或类型化的 `ccr://...` 指针。带有 MCP 集成的智能体可以通过工具调用取回确切源码。操作者也可以从终端取回同样的源码：

```bash
caveman tools retrieve <handle>
```

为 Qwen 安装或移除恢复 MCP 注册：

```bash
caveman tools mcp install qwen --server caveman
caveman tools mcp uninstall qwen --server caveman
```

安装器保留同级条目，并拒绝覆盖或移除它不拥有的 Qwen MCP 条目。带有该自有注册的已包装 Qwen 0.22 会话使用阻塞式 MCP 发现，使恢复在第一个请求之前就可用。

恢复默认在本地。句柄只有在其后端存储可用时才有用。

## 技能与 hook 的交互

响应技能改变智能体怎么写；引擎压缩改变发给模型的上下文。它们是分开的控制。hook 可以加入提醒、暴露恢复工具或压缩命令输出。已安装技能并不证明请求压缩处于活动状态，代理流量也不证明响应技能处于活动状态。

生命周期和信任边界见[技能与 Hook](/caveman/skills)。

## 故障排查

1. 运行 `caveman status` 确认所选模式。
2. 运行 `caveman setup` 确认运行时二进制。
3. 以 `--off` 模式启动。如果仍然失败，问题不在请求转换。
4. 检查提供方凭据变量，不要打印密钥值。
5. 确认智能体使用配置输出的本地端点。
6. 使用已安装版本的帮助，因为上游配置要求可能变化。

如果转换无法解析输入、无法存储恢复数据，或无法产生更小的安全输出，Caveman 会发送原始输入。

### Claude Code Remote Control

Claude Code 2.1.196 及之后只在 `ANTHROPIC_BASE_URL` 指向 `api.anthropic.com` 时允许 Remote Control；其第一方逃生通道不覆盖这个检查。因此经代理的会话无法启动 Remote Control。`caveman claude --remote-control` 和 `caveman wrap claude --remote-control` 会检测该参数（包括 `--remote-control <name>`、`--remote-control=<name>`，以及旧的裸 `remote-control` 子命令），并直接启动未压缩的 Claude Code。`--remote-control-session-name-prefix` 只命名自动生成的会话，不会启动 Remote Control，因此仍通过代理路由。

如果 `caveman enable claude` 已把路由写进 `settings.json`，在从普通 `claude` 命令启动 Remote Control 会话前运行 `caveman disable claude`，之后再运行 `caveman enable claude`。
