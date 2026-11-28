# 安装 Caveman：技能、代理与逐智能体矩阵

> 把 Caveman 装成 30+ 智能体的技能、本地代理 CLI，或两者都装。覆盖单行命令、逐智能体命令、Windows 与卸载。

Caveman 提供一个响应技能安装器和一个独立的本地运行时 CLI。任选其一，或两个都装。本页覆盖运行要求、统一单行命令、逐智能体安装命令、Windows 说明，以及如何彻底移除 Caveman。

## 要求

| 界面 | 最低运行时 |
| --- | --- |
| 技能安装器 | Node.js 18 |
| `@caveman-ai/cli` | Node.js 22.13 |
| 源码构建 | `go.mod` 中的 Go 版本、Node.js 和 pnpm |
| 浏览器扩展开发 | Node.js 加固定版本的 Playwright 依赖 |

预构建配套二进制覆盖 macOS、Linux 和 Windows 的 amd64 与 arm64。运行 `caveman setup` 检查当前机器的支持情况。

## 统一单行命令

**macOS / Linux / WSL / Git Bash**

```bash
curl -fsSL https://raw.githubusercontent.com/JuliusBrussee/caveman/v3.2.0/install.sh | bash
```

**Windows（PowerShell 5.1+）**

```powershell
irm https://raw.githubusercontent.com/JuliusBrussee/caveman/v3.2.0/install.ps1 | iex
```

它会做什么：

- 自动检测你机器上安装的每个受支持智能体（Claude Code、Cursor、Codex 等）。
- 对每个智能体，运行其原生安装路径（插件 / 扩展 / 规则文件 / `npx skills add`）。
- 在宿主支持原生子智能体的地方安装 Cavecrew 的 investigator、builder 和 reviewer 预设。
- 在此基础上接好 Claude Code 的 hook 和状态栏徽章，再加一个 Codex 会话开始 hook，让 Codex 不用开口就 caveman 化。
- 跳过你没有的东西。可安全重跑。端到端约 30 秒。

想安装前预览？使用 `--dry-run`：

```bash
curl -fsSL https://raw.githubusercontent.com/JuliusBrussee/caveman/v3.2.0/install.sh | bash -s -- --dry-run
```

## 逐智能体安装矩阵

如果你想只为一个智能体安装（或者想知道底层究竟运行什么命令），使用下表。每一行也可以作为统一安装器的 `--only <id>` 使用。

> **在 npm 12 或更新版本上，请给下面任何裸 `npx -y github:...` 命令加 `--allow-git=root`。** npm 12 默认关闭 git 包抓取，所以直接运行 `npx -y github:JuliusBrussee/caveman` 会以 `npm error code EALLOWGIT` 停止。该参数只为你请求的那一个包开启许可：`npx --allow-git=root -y github:JuliusBrussee/caveman -- --only <id>`。用 `npx --version` 检查。`install.sh` 和 `install.ps1` 从 v3.2.0 起会检测 npm 主版本并自行添加该参数，因此它们在 npm 12 上可用。

> **选择你的智能体实际读取的安装作用域。** `-g` 安装到智能体的用户技能目录。不加它，技能属于当前项目。统一安装器使用用户作用域，但 Replit 例外，其文档记录的文件位置是项目的 `.agents/skills`。

| 智能体 | 安装命令 | 自动激活？ |
| --- | --- | :-: |
| **Claude Code** | `claude plugin marketplace add JuliusBrussee/caveman && claude plugin install caveman@caveman` | 是 |
| **Gemini CLI** | `gemini extensions install https://github.com/JuliusBrussee/caveman` | 是 |
| **opencode** | `node installer/install.js --only opencode`（或 `npx -y github:JuliusBrussee/caveman -- --only opencode`） | 是（插件 + AGENTS.md） |
| **Oh My Pi (OMP)** | `npx -y github:JuliusBrussee/caveman -- --only omp`（或在克隆中运行 `node installer/install.js --only omp`） | 是（原生 OMP 插件） |
| **OpenClaw** | `npx -y github:JuliusBrussee/caveman -- --only openclaw` | 是（工作区技能 + SOUL.md） |
| **Hermes Agent** | `npx -y github:JuliusBrussee/caveman -- --only hermes`（或在克隆中运行 `node installer/install.js --only hermes`） | 是（原生技能，加载时启用） |
| **Antigravity CLI**（`agy`） | `npx -y github:JuliusBrussee/caveman -- --only antigravity-cli` | 是（[agy 插件](https://github.com/JuliusBrussee/caveman/blob/main/INSTALL.md#antigravity-cli)） |
| **Codex CLI** | `npx -y github:JuliusBrussee/caveman -- --only codex`（仅技能、不带 hook：`npx skills add JuliusBrussee/caveman -a codex -g`） | 是（SessionStart hook；仅技能时用 `$caveman`） |
| **Cursor** | `npx -y github:JuliusBrussee/caveman -- --only cursor`（或 [Cursor 插件](https://github.com/JuliusBrussee/caveman/blob/main/INSTALL.md#cursor)） | 是（会话 hook） |
| **Windsurf** | `npx skills add JuliusBrussee/caveman -a windsurf -g` | 默认按会话；`--with-init` 写常驻规则文件 |
| **Cline** | `npx skills add JuliusBrussee/caveman -a cline -g` | 默认按会话；`--with-init` 写常驻规则文件 |
| **GitHub Copilot** | `npx -y github:JuliusBrussee/caveman -- --only copilot --with-init` | Copilot CLI：是（会话 hook）。VS Code：通过 `--with-init` 写仓库级指令 |
| **Continue** | `npx -y github:JuliusBrussee/caveman -- --only continue` | 否：手动调用 Caveman 技能 |
| **Kilo Code** | `npx skills add JuliusBrussee/caveman -a kilo -g` | 否 |
| **Roo Code** | `npx skills add JuliusBrussee/caveman -a roo -g` | 否 |
| **Augment Code** | `npx skills add JuliusBrussee/caveman -a augment -g` | 否 |
| **AiderDesk** | `npx -y github:JuliusBrussee/caveman -- --only aider-desk` | 否：需启用 Skills Tools |
| **Sourcegraph Amp** | `npx skills add JuliusBrussee/caveman -a amp -g` | 否 |
| **IBM Bob** | `npx skills add JuliusBrussee/caveman -a bob -g` | 否 |
| **CodeBuddy Code** | `npx skills add JuliusBrussee/caveman -a codebuddy -g` | 否 |
| **Crush** | `npx -y github:JuliusBrussee/caveman -- --only crush` | 否 |
| **Devin（终端）** | `npx skills add JuliusBrussee/caveman -a devin -g` | 否 |
| **Droid (Factory)** | `npx skills add JuliusBrussee/caveman -a droid -g` | 否 |
| **ForgeCode** | `npx skills add JuliusBrussee/caveman -a forgecode -g` | 否 |
| **Block Goose** | `npx skills add JuliusBrussee/caveman -a goose -g` | 否 |
| **Grok Build** | `npx -y github:JuliusBrussee/caveman -- --only grok` | 是，按 xAI 文档（写入 `~/.grok/AGENTS.md` 块；尚未实测） |
| **iFlow CLI** | `npx -y github:JuliusBrussee/caveman -- --only iflow` | 否 |
| **Kiro（IDE + CLI）** | `npx skills add JuliusBrussee/caveman -a kiro-cli -g` | 否（[常驻 steering](https://github.com/JuliusBrussee/caveman/blob/main/INSTALL.md#kiro-ide-and-cli)） |
| **Mistral Vibe** | `npx skills add JuliusBrussee/caveman -a mistral-vibe -g` | 否 |
| **OpenHands** | `npx skills add JuliusBrussee/caveman -a openhands -g` | 否 |
| **Qwen Code** | `npx skills add JuliusBrussee/caveman -a qwen-code -g` | 否 |
| **Atlassian Rovo Dev** | `npx skills add JuliusBrussee/caveman -a rovodev -g` | 否 |
| **Tabnine CLI** | `npx skills add JuliusBrussee/caveman -a tabnine-cli -g` | 否 |
| **Trae** | `npx skills add JuliusBrussee/caveman -a trae -g` | 否 |
| **Warp** | `npx skills add JuliusBrussee/caveman -a warp -g` | 否 |
| **Replit Agent** | 在项目 Shell 中：`npx skills add JuliusBrussee/caveman -a replit` | 否 |
| **JetBrains Junie**（软探测） | `npx skills add JuliusBrussee/caveman -a junie -g` | 否 |
| **Qoder**（软探测） | `npx skills add JuliusBrussee/caveman -a qoder -g` | 否 |
| **Antigravity IDE**（软探测） | `npx -y github:JuliusBrussee/caveman -- --only antigravity` | 否 |
| **Antigravity 2.0**（显式选择） | `npx -y github:JuliusBrussee/caveman -- --only antigravity-2` | 否 |

不在表中、有单独步骤的：[Claude 应用（claude.ai、桌面、移动、Cowork）](https://github.com/JuliusBrussee/caveman/blob/main/INSTALL.md#claude-apps-claudeai-desktop-mobile-cowork)、[VS Code 中的 GitHub Copilot](https://github.com/JuliusBrussee/caveman/blob/main/INSTALL.md#github-copilot-in-vs-code-agent-plugin)、[nanocoder](https://github.com/JuliusBrussee/caveman/blob/main/INSTALL.md#nanocoder)，以及[开发容器](https://github.com/JuliusBrussee/caveman/blob/main/INSTALL.md#dev-containers-codespaces-remote-machines)。

对于「自动激活？」为「否」的智能体，请通过宿主的技能菜单、受支持时的 `/caveman`（Codex 中为 `$caveman`），或一条点名该技能的提示词来调用 Caveman 技能。如果你的宿主需要，先启用技能。

**选择新会话的起始模式。** 在 `~/.config/caveman/config.json` 中放入 `{"defaultMode": "ultracave"}`（或 `"caveman"`、`"megacave"`、`"off"`），或在项目根目录的 `.caveman.json` 中为单个项目设置。

脚本化的 Claude Code 运行（`claude -p` 和 Agent SDK）无论该文件怎么写都以 caveman 关闭状态开始，这样读取 Claude 回复的工具拿到的是纯文本。在提示词中输入 `/caveman`，或在其环境中设置 `CAVEMAN_DEFAULT_MODE=caveman`（或其他模式）来开启它。

## 本地运行时安装

```bash
npm install -g @caveman-ai/cli
caveman setup --install
```

`setup --install` 下载发布校验清单和签名。它验证固定的公钥，检查每个产物的 SHA-256，并通过原子重命名安装到 `~/.caveman/bin` 下。验证失败会留下未安装的候选二进制。

检查结果：

```bash
caveman setup
caveman setup --json
```

必需的二进制驱动代理、引擎、MCP 恢复和记忆。浏览器和工具目录压缩二进制是可选的。

## 首次运行

```bash
caveman claude
```

该命令持久启用 Claude 的原生 Caveman 集成，然后运行 Claude。用 `caveman disable claude` 撤销。使用 `caveman wrap claude` 进行一次临时会话，不写持久宿主配置。交互式首次运行可以安装缺失的签名二进制并继续。非交互运行绝不会静默下载运行时；请用 `caveman setup --install` 预先准备。

在启用转换前先检查直接透传：

```bash
caveman wrap --off claude
caveman status
```

然后使用默认的可恢复压缩：

```bash
caveman claude
```

两种本地模式都不需要 Caveman 账户。

## 从源码构建

克隆仓库并运行平台安装器：

```bash
git clone https://github.com/JuliusBrussee/caveman.git
cd caveman
./scripts/install-local-cli.sh
```

Windows PowerShell：

```powershell
git clone https://github.com/JuliusBrussee/caveman.git
Set-Location caveman
pwsh -File scripts/install-local-cli.ps1
```

源码构建使用仓库清单固定的版本。不要把旧 CLI 与更新的配套二进制混用；`caveman setup` 会报告版本漂移。

## 使用已审查的二进制

每个配套程序都接受环境变量覆盖：

```bash
export CAVEMAN_PROXY_BIN=/reviewed/path/caveman-proxy
export CAVEMAN_ENGINE_BIN=/reviewed/path/caveman-engine
export CAVEMAN_MCP_BIN=/reviewed/path/caveman-mcp
export CAVEMAN_BROWSE_BIN=/reviewed/path/caveman-browse
export CAVEMAN_SHRINK_BIN=/reviewed/path/caveman-shrink
```

这会绕过下载查找，适用于源码构建或受控部署镜像。

## 更新

通过 npm 更新 JavaScript CLI，然后修复二进制包：

```bash
npm install -g @caveman-ai/cli@latest
caveman setup --install
caveman setup
```

技能/插件更新遵循宿主的插件或 Skills CLI 更新流程。对安装器拥有的文件，重跑 GitHub 安装器是幂等的。

**Claude Code 插件更新：** 插件名为 `caveman@caveman`，请使用全名：

```bash
claude plugin update caveman@caveman
```

更新后重启 Claude Code。hook 在会话开始时只读取一次。

## 卸载

先移除安装器管理的技能集成**和**原生智能体路由。顺序很重要：这一步会调用 `caveman disable --all`，因此需要 CLI 仍在安装状态。

```bash
npx -y github:JuliusBrussee/caveman -- --uninstall
```

然后通过 npm 移除全局 CLI：

```bash
npm uninstall -g @caveman-ai/cli
```

顺序反过来，原生路由会残留。对 Claude Code 而言，这会在 `~/.claude/settings.json` 中留下 `ANTHROPIC_BASE_URL` 和 `_CLAUDE_CODE_ASSUME_FIRST_PARTY_BASE_URL`，并使 Remote Control 不可用。安装器发现仍有智能体走路由时会点名它；重装 CLI 后用 `caveman disable --all` 恢复，或手动删除这两个键。

这些命令不会删除本地用量、CCR 或账户状态。删除 `~/.caveman` 或 `~/.caveman-cloud` 前请阅读 [SECURITY.md](https://github.com/JuliusBrussee/caveman/blob/main/SECURITY.md#local-storage)。

通过 `npx skills add` 安装的技能由 `skills` CLI 管理。运行 `npx skills remove caveman`（或使用 IDE 的技能管理器）。由 `--with-init` 写入的按仓库规则文件（`.cursor/rules/`、`.windsurf/rules/`、`.clinerules/`、`.github/copilot-instructions.md`、`.opencode/AGENTS.md`、`AGENTS.md`）需要手动删除。

## Windows 说明

PowerShell 5.1+ 可以运行根安装器 shim。无法创建符号链接时，Skills CLI 可能需要 `--copy`。原生 Windows 支持本地运行时二进制；需要操作系统级网络隔离的工具应在 WSL2 中运行。

如果 `irm | iex` 失败，请手动设置插件技能激活。这不会安装独立 hook 或状态栏。要安装它们，之后运行统一 Node 安装器：

```powershell
npx -y github:JuliusBrussee/caveman -- --only claude
```

### 手动恢复 Windows 插件

```powershell
$ClaudeDir = if ($env:CLAUDE_CONFIG_DIR) { $env:CLAUDE_CONFIG_DIR } else { Join-Path $HOME ".claude" }
$PluginSkillDir = Join-Path $ClaudeDir ".agents\plugins\caveman\skills\caveman"
$MarketplaceDir = Join-Path $ClaudeDir ".agents\plugins"
$MarketplaceFile = Join-Path $MarketplaceDir "marketplace.json"

New-Item -ItemType Directory -Path $PluginSkillDir -Force | Out-Null
Copy-Item ".\skills\caveman\SKILL.md" "$PluginSkillDir\SKILL.md" -Force

New-Item -ItemType Directory -Path $MarketplaceDir -Force | Out-Null
if (Test-Path $MarketplaceFile) {
  $marketplace = Get-Content $MarketplaceFile -Raw | ConvertFrom-Json
} else {
  $marketplace = [pscustomobject]@{}
}
if (-not ($marketplace.PSObject.Properties.Name -contains "plugins")) {
  $marketplace | Add-Member -NotePropertyName plugins -NotePropertyValue ([pscustomobject]@{})
}
$plugins = [ordered]@{}
foreach ($p in $marketplace.plugins.PSObject.Properties) { $plugins[$p.Name] = $p.Value }
$plugins["caveman"] = [ordered]@{ name = "caveman"; source = "JuliusBrussee/caveman"; version = "main" }
$marketplace.plugins = [pscustomobject]$plugins
$marketplace | ConvertTo-Json -Depth 10 | Set-Content -Path $MarketplaceFile -Encoding UTF8
```

验证：`Test-Path "$PluginSkillDir\SKILL.md"` 应输出 `True`。重启 Claude Code，然后运行 `/caveman` 确认技能加载。

### Windows 上的 Codex

1. 先启用符号链接：`git config --global core.symlinks true`（需要开发者模式或管理员权限）。
2. 克隆仓库，打开 VS Code，进入 Codex Settings > Plugins，在本地市场下找到 "Caveman"，安装并重载窗口。
3. Codex hook 目前在 Windows 上被禁用，因此每次会话用 `$caveman` 手动启动模式。

### 符号链接回退

`npx skills` 默认使用符号链接。如果符号链接失败，加 `--copy`：

```powershell
npx skills add JuliusBrussee/caveman --copy
```

## 有用的安装器参数

| 参数 | 效果 |
| --- | --- |
| `--dry-run` | 打印命令和写入操作，不改变状态 |
| `--force` | 重装已有目标 |
| `--minimal` | 只装插件或扩展，不带 hook 或项目规则 |
| `--with-hooks` / `--no-hooks` | 控制 Claude Code hook |
| `--with-init` | 写当前项目的规则文件 |
| `--with-mcp-shrink="<command>"` | 包装一个上游 MCP 服务器 |
| `--non-interactive` | 禁用提示 |
| `--config-dir <path>` | 选择 Claude Code hook/配置目录 |
| `--only <id>` | 只装一个智能体。可重复。 |
| `--all` | 在 `$PWD` 中装插件 + hook + 状态栏 + 按仓库规则文件 |
| `--skip-skills` | 不运行 npx-skills 自动检测回退 |
| `--list` | 打印完整智能体矩阵并退出 |
| `--uninstall` | 移除一切 |
