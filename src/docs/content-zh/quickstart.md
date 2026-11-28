# 两分钟上手 Caveman

> 安装 Caveman CLI，为 Claude Code 启用代理，跑完第一次压缩会话。或者只装技能，让回答更短。

两分钟让 Caveman 跑起来。你可以装完整代理来做输入压缩，也可以只装技能让回答更短。本指南覆盖这两条路径，然后介绍用来 learn、trial、shrink 和 browse 的内置命令。

## 安装完整代理

代理是大石头。它缩小智能体读到的内容（日志、CSV、JSON、网页），在你的机器上、用你的密钥运行。

**第 1 步：安装 CLI**

```bash
npm install -g @caveman-ai/cli && caveman setup --install
```

`setup --install` 会下载发布校验清单和签名，验证固定的公钥，检查每个产物的 SHA-256，并通过原子重命名安装到 `~/.caveman/bin` 下。

**第 2 步：通过 Caveman 启动智能体**

```bash
caveman claude
```

这会持久启用 Claude 原生的 Caveman 集成，然后运行 Claude。首次运行之后，直接执行 `claude` 也保持 caveman 化。你也可以使用 `codex`、`gemini`、`aider`、`kilo`、`qwen`、`opencode`、`hermes`、`openclaw` 或 `pi`。

**第 3 步：试一条命令**

```bash
caveman learn
```

它会根据磁盘上已有的智能体历史，给你的 token 去处排名。

## 只安装技能

只想要更短的回答？这只是输出压缩。不需要代理，也不需要 Node.js 22。

```bash
npx skills add JuliusBrussee/caveman -g
```

适用于 Claude Code、Codex、Gemini CLI、Cursor、Windsurf、Cline、Copilot 以及 30+ 其他智能体。如果它没有自己启动，输入 `/caveman`（Codex 中为 `$caveman`）。说 `stop caveman` 恢复原样。

## 接下来试什么

安装完成后，运行这些命令探索 Caveman 能做什么：

| 命令 | 做什么 |
| --- | --- |
| `caveman learn` | 根据磁盘上已有的智能体历史，给你的 token 去处排名 |
| `caveman learn implement` | 每次一个 diff 应用修复，只在你同意时 |
| `caveman trial -- claude` | 在你自己的工作上来一次真实会话 A/B |
| `caveman shrink -- pnpm test` | 压缩嘈杂的命令输出 |
| `caveman browse <url>` | 用压缩后的网页替代 15,000 token 的倾倒 |
| `caveman convert --dry-run` | 像素模式：模型以图片读取的技能 |
| `caveman stats` | 你的 token 历史 |

## 要构建自己的智能体？

同样的压缩，做成一个包装层，套在你已有的 Vercel AI SDK、LangChain、OpenAI 或 Anthropic 调用上：

```bash TypeScript
npm install @caveman-ai/middleware @caveman-ai/sdk
```

```bash Python
pip install 'caveman-middleware[langchain]' caveman-sdk
```

框架指南见[中间件](/caveman/middleware)和 [SDK 与包](/caveman/sdks-and-packages)。
