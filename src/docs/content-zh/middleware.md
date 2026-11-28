# Caveman 中间件：TypeScript 与 Python 框架适配器

> 用 TypeScript 和 Python 中间件适配器为你的 AI 框架接入 Caveman 压缩：入口点、作用域、预算、版本闸门与恢复。

Caveman 中间件为 Caveman 压缩运行时提供原生框架适配器。你的框架保留自己的推理客户端、工具、重试、流和原始对话。Caveman 把符合条件的工具结果文本投影到复制出的出站请求中，而推理仍由你的提供方完成。

安装客户端包：

```bash TypeScript
npm install @caveman-ai/middleware @caveman-ai/sdk
```

```bash Python
pip install 'caveman-middleware[langchain]' caveman-sdk
```

> **注意：** 本地运行时需单独启动；客户端包不包含它。见托管的[运行时安装指南](https://docs.caveman.so/docs/sdk/middleware/deployment#run-it-as-a-process)。

**TypeScript**

本快速开始面向中间件 `1.0.1` 和 SDK `1.2.0`。升级前请阅读[发布说明与限制](https://github.com/JuliusBrussee/caveman/blob/main/packages/middleware/typescript/CHANGELOG.md)。

### 运行完整示例

在新环境中按 [AI SDK 快速开始](https://docs.caveman.so/docs/sdk/middleware/vercel-ai-sdk)操作。

```bash
npm install --save-exact @caveman-ai/sdk@1.2.0 @caveman-ai/middleware@1.0.1 ai@7.0.94 @ai-sdk/provider@4.0.11 zod@4.4.3
curl -fsSLo quickstart.ts https://docs.caveman.so/examples/middleware/quickstart.ts
DEMO_MODE=record node --experimental-strip-types quickstart.ts
DEMO_MODE=compress node --experimental-strip-types quickstart.ts
DEMO_MODE=off node --experimental-strip-types quickstart.ts
```

默认示例不向提供方发请求。它针对真实的本地运行时运行确定性的原生模型/工具循环，检查压缩和精确分页恢复，并断言应用历史保留原文。可选的提供方运行会单独标注，可能产生费用。

### 入口点：哪些会压缩

压缩需要一个由适配器自己注册的恢复工具，这样模型总能取回精确原文。无法注册恢复工具的入口点只会记录：在 `compress` 模式下它们原样传递内容，报告 `recovery_unbound`，并记录一次应改用哪个入口点。

| 适配器 | 层级 | 会压缩 | 仅记录（compress 模式下为 `recovery_unbound`） |
| --- | --- | --- | --- |
| `ai-sdk` | 认证 | `withCaveman` | `createCavemanMiddleware`（`wrapLanguageModel`） |
| `openai` | 认证 | `withCavemanOpenAITools`、在 `withCavemanOpenAI` 上的 `chat.completions.runTools` | 在 `withCavemanOpenAI` 上的普通 `create` 调用 |
| `anthropic` | 认证 | 在 `withCavemanAnthropic` 上的 `beta.messages.toolRunner` | `messages.create` / `messages.stream` |
| `langchain` | 认证 | `withCavemanAgent`、`createCavemanLangChain` | `withCavemanModel`、`CavemanChatModel` |
| `google` | 实验 | 带可调用工具（自动函数调用）的 `CavemanGoogleGenAI` | 没有可调用工具的调用 |
| `strands` | 实验 | `withCavemanStrands` | `withCavemanStrandsModel` |
| `mastra` | 实验 | `withCavemanMastra` | `createCavemanMastraProcessor` |
| `mcp` | 实验 | 注册了 `register()` 工具的 `CavemanMCPHost` |  |

认证适配器由一致性套件把关。实验适配器有同样的 fail-open 保护、日志和测试，但可能在次版本中变化。`CavemanGoogleGenAI` 挂接 Google SDK 内部的 `ApiClient`；如果它变动，客户端回退到原生实现（`adapter_error`）。`CavemanDocumentCompressor`（LangChain RAG）只有在有 `sourceExpansion` 读取器时才压缩。`@caveman-ai/middleware/langchain` 会加载 `langchain`；如果你只包装聊天模型或压缩文档，请改为从 `@caveman-ai/middleware/langchain-model` 导入 `withCavemanModel`、`CavemanChatModel`、`CavemanDocumentCompressor` 和 `scopeFromConfig`，它只需 `@langchain/core`。如果你的工具中已有一个名为 `caveman_retrieve` 的工具，每个压缩入口点都会禁用恢复；调用随后报告 `recovery_name_conflict`。

### 框架版本

该包把框架声明为无版本范围（`*`）的可选 peer，因此 Yarn PnP 等严格解析器可以导入它们。带范围的 peer 曾让普通 `npm install` 因 `ERESOLVE` 失败（0.1.0-alpha.1），所以版本检查改在运行时针对适配器实际运行的那份副本进行：对 `openai` 和 `@anthropic-ai/sdk`，用你传入客户端的版本；对其他框架，用本包解析到的副本，无论工作目录。当你的应用解析到与本包不同的框架副本时，闸门仍读取本包的副本，并记录一条同时点名两个版本的警告。

在工作区（npm、pnpm、Yarn）中，`@caveman-ai/middleware` 可能被提升到仓库根，与另一个包引入的旧框架副本（例如 `ai@6`）相邻，而你的应用使用自己的 `ai@7`。适配器随后运行 `ai@6` 并以 `unsupported_version` 直通。让两者解析到同一副本：找到另一个（`npm ls ai`、`pnpm why ai`），然后去重（`npm dedupe`、`pnpm dedupe`）或为仓库固定一个版本（npm 的 `overrides`、`pnpm.overrides`）。在 `hoist=false` 的 pnpm 下，把你使用的框架加入 `public-hoist-pattern`。`@strands-agents/sdk` 本身声明了 `openai` 6、`@ai-sdk/provider` 3 和 `@anthropic-ai/sdk` 0.109 的 peer，因此 npm 需要 `--legacy-peer-deps` 才能把它与这些更新的版本一起安装。

来自 `@caveman-ai/middleware/compatibility` 的 `inspectFrameworkCompatibility(adapter)` 报告本包解析到的副本版本、支持范围、已测试版本和层级，且不导入框架（它没有客户端，因此对 `openai` 和 `anthropic` 可能与被包装客户端报告的不同）。`package.json` 在 `supportedFrameworkVersions` 和 `testedFrameworkVersions` 中列出相同数据。

- **超出范围**（包括每个预发布版，如 `7.1.0-canary.3`）：调用原样通过，报告 `unsupported_version`，并给一条警告。测试过该版本后，在适配器选项中设置 `acceptFrameworkVersion: true`。
- **无法读取**（没有 `node_modules` 的部署包）：适配器检查其需要的框架 hook 存在并运行，并给一条 `version_unverified` 警告。如果 hook 缺失，则以 `version_unavailable` 直通。
- 包装客户端时不会抛错。使用 `strict: true` 时，版本决策从 `runtime.ready()` / `preflight()` 暴露。

### 每请求作用域

每个适配器都接受 `scope`，值或函数均可。函数会在每个请求的异步上下文中逐请求调用，因此一个模块级客户端可以服务多个用户，而 `runtime.deleteSession(scope)` 精确删除一个用户的原文：

```ts
const client = withCavemanOpenAI(new OpenAI(), { runtime, fetch, scope: () => ({ namespace: 'app', session_id: currentUser().id }) });
```

LangChain 传入 `RunnableConfig`（`config => scopeFromConfig(config, 'app')` 读取 `configurable.thread_id`），Mastra 传入其 `RequestContext`，Strands 传入智能体。任何 ID 文本都可以：`[A-Za-z0-9._:/-]` 之外的值（邮箱、`user 42 / chat #7`）会变成稳定的 `h-` 哈希。缺少作用域（没有 `thread_id`）时调用以无恢复方式运行，报告 `recovery_unbound`。不可用的作用域报告 `invalid_scope`。除严格模式下的 `invalid_scope` 外，都不抛错。

### 预算与日志

大历史绝不会跳过整个调用。每个超过运行时 `segment_bytes` 的工具结果会单独跳过（`payload_budget`），图片或字节以哈希形式进入上下文清单。`manifestBytes`（默认 2 MiB）限制对多少历史做哈希，`wireBytes`（默认 16 MiB，OpenAI 和 Anthropic）限制适配器解析的请求体。OpenAI Responses 回合以 `provider_state_retained` 直通，除非 `store: false`，因为 OpenAI 会存储压缩后的回合；`allowStoredResponses: true` 可显式选择加入。

每个直通原因每进程通过 `console.warn` 记录一次，格式为 `adapter=<id> reason=<code>`，绝不包含内容、作用域值或凭据。适配器代码内的任何异常都会变成带 `adapter_error` 的直通；使用 `strict: true` 时，调用改为抛出 `MiddlewareError('adapter_error')`。

### 运行时与模块系统

Node.js 22.12 或更高，ESM `import` 或 CommonJS `require()`。TypeScript 通过 `moduleResolution` 的 `bundler`、`nodenext`、`node16` 或 `node10` 解析类型。不支持边缘运行时（Cloudflare `workerd`、Vercel `edge-light`）：适配器依赖 `node:async_hooks` 的调用归属，在这些环境下导入会抛出解释性错误。请改在 Node.js 函数中运行适配器。

**Python**

本快速开始面向中间件 `1.0.0` 和 SDK `1.2.0`。升级前请阅读[发布说明与限制](https://github.com/JuliusBrussee/caveman/blob/main/packages/middleware/python/CHANGELOG.md)。

### 运行完整示例

在新环境中按 [LangChain 快速开始](https://docs.caveman.so/docs/sdk/middleware/python)操作。

```bash
python -m pip install 'caveman-sdk==1.2.0' 'caveman-middleware[langchain]==1.0.0' 'langchain==1.4.1' 'langchain-core==1.6.3' 'langgraph==1.2.11'
curl -fsSLo quickstart.py https://docs.caveman.so/examples/middleware/quickstart.py
DEMO_MODE=record python quickstart.py
DEMO_MODE=compress python quickstart.py
DEMO_MODE=off python quickstart.py
```

默认示例不向提供方发请求。它针对真实的本地运行时运行确定性的原生模型/工具循环，检查压缩和精确分页恢复，并断言应用历史保留原文。可选的提供方运行会单独标注，可能产生费用。

### 适配器、层级与哪些会压缩

认证适配器（`langchain`、`openai`、`anthropic`、`litellm`）为每次发布把关。实验适配器有同样的 fail-open 保护、日志和行为测试，但其 API 可能在次版本中变化。`caveman_middleware.COMPATIBILITY` 暴露每个族的层级和已测试版本范围。

压缩需要模型可调用的恢复工具，因此只有部分入口点会压缩。仅记录的入口点绝不改变输入：在 `compress` 模式下每次调用报告 `recovery_unbound`，只记录一次。

| Extra | 层级 | 会压缩 | 仅记录 |
| --- | --- | --- | --- |
| `langchain` | 认证 | `with_caveman_agent`，或把 `CavemanMiddleware` 及其 `recovery_tool` 放入智能体工具 | `with_caveman_model`；没有 `source_expansion` 的 `CavemanDocumentCompressor` |
| `openai` | 认证 | `with_caveman_openai_tools` | `with_caveman_openai` |
| `anthropic` | 认证 | 在 `with_caveman_anthropic` 客户端上的 `beta.messages.tool_runner` | 该客户端上的 `messages.create` |
| `litellm` | 认证 | 带 `operator_recovery` 的 `CavemanLiteLLM` | 没有 `operator_recovery` 的调用 |
| `google` | 实验 | 带可调用 AFC 工具的 `with_caveman_google` / `with_caveman_google_chat`，经由 Caveman 传输 | 没有可调用工具的调用 |
| `strands` | 实验 | `with_caveman_agent` | `with_caveman_model` |
| `agno` | 实验 | `with_caveman_agent` | `with_caveman_model` |
| `crewai` | 实验 | 对带工具的智能体使用 `with_caveman_agent` | 仅 `with_caveman_llm` |
| `pydantic-ai` | 实验 | `Agent` 上的 `CavemanCapability` | `with_caveman_model` |
| `autogen` | 实验 | `with_caveman_agent`，或带客户端的 `CavemanWorkbench` | `with_caveman_model` |
| `llama-index` | 实验 | `CavemanFunctionAgent`、`with_caveman_tools` | `with_caveman_model`；没有 `source_expansion` 的 `CavemanNodePostprocessor` |
| `mcp` | 实验 | `CavemanMCPHost.register` 加 `project_result` | 无 |
| `asgi` | 实验 | 带 `ASGIContext.recovery` 绑定的 `CavemanASGIMiddleware` | 没有该绑定的同一中间件 |

如果你的应用已有名为 `caveman_retrieve` 的工具，该工具保留原名，该注册的恢复关闭，适配器记录一次 `recovery_name_conflict`。

### 提供方

- **OpenAI：** openai 2.x（基于 `httpx`）和 3.x（基于 `httpx2`）。适配器跟随已安装 SDK 使用的 HTTP 库。提供方会存储的 Responses API 调用（`store` 默认为 true）原样发送，原因 `provider_state_retained`。传 `store=False`，或 `allow_stored_responses=True` 显式选择加入。
- **Anthropic：** `Anthropic`、`AnthropicBedrock` 和 `AnthropicVertex`，同步和异步。
- **LiteLLM：** 异步和代理路径可投影任何提供方，因为它们编辑 LiteLLM 的 OpenAI 格式输入。同步 `Router` 路径编辑转换后的请求，只支持 `openai` 和 `anthropic` 提供方；其他提供方以 `unsupported_provider` 直通。
- **LlamaIndex：** `OpenAI` 和 `Anthropic` LLM，包括 `AzureOpenAI` 等子类。Bedrock Converse、Vertex 和其他 LLM 以 `unsupported_provider` 直通。
- **Pydantic AI：** `OpenAIChatModel`（包括 Azure 和 OpenAI 兼容提供方）和 `AnthropicModel`（包括 Bedrock 和 Vertex 客户端）。`FallbackModel`、Google/Gemini、Bedrock Converse 和其他模型以 `unsupported_provider` 直通。
- **Google：** 包装返回克隆，因此你的 `Client` 或 `Chat` 永不被修改。包装已包装对象不会叠加，`unwrap_google()` 返回原始对象。一个 Caveman 传输服务所有克隆：每次调用携带发起它的克隆的作用域。

### 框架版本

每个适配器检查已安装框架版本是否在其测试范围内：

- **超出范围：** 适配器跳过（原始输入，原因 `unsupported_version`）并记录一次警告。自行测试更新的发布后传 `accept_framework_version=True`。
- **无法读取版本**（vendored 或打包构建）：适配器运行并记录一次 `version_unverified`。
- **太旧或太新而无法导入：** 导入适配器会抛出 `ImportError`，点名已安装版本和测试范围，`code == "unsupported_version"`。

包装绝不会因版本问题抛错，即使在严格模式下。要在启动时快速失败，调用 `caveman_middleware.preflight(runtime, "langchain")`，它对未测试框架报告 `unavailable`。`caveman_middleware.ready(...)` 则会抛错。

| Extra | 接受（闸门与 extra） | 最旧已测试 | 最新已测试 |
| --- | --- | --- | --- |
| `langchain` | langchain 1.1 至 2，langchain-core 1.1 至 2，langgraph 1.0.2 至 2 | 1.1.0 / 1.1.0 / 1.0.2 | 1.4.2 / 1.6.5 / 1.2.12 |
| `openai` | openai 2.20 至 4 | 2.20.0 | 2.54.0、3.19.2 |
| `anthropic` | anthropic 1.0 至 2 | 1.0.0 | 1.8.0 |
| `litellm` | litellm 1.95 至 2 | 1.95.0 | 1.102.1 |
| `google` | google-genai 2.18 至 3 | 2.18.0 | 2.25.0 |
| `strands` | strands-agents 1.43 至 2 | 1.43.0 | 1.57.0 |
| `agno` | agno 3.0 至 4 | 3.0.0 | 3.0.11 |
| `crewai` | crewai 1.15.3 至 2 | 1.15.3 | 1.15.22 |
| `pydantic-ai` | pydantic-ai-slim 2.36 至 3 | 2.36.0 | 2.49.0 |
| `autogen` | autogen-agentchat、-core、-ext 0.7 至 0.8 | 0.7.0 | 0.7.5 |
| `llama-index` | llama-index-core 0.14.5 至 0.15 | 0.14.5 | 0.14.25 |
| `mcp` | mcp 2.0 至 3 | 2.0.0 | 2.2.0 |
| `asgi` | 无（ASGI 3） | 不适用 | 不适用 |

`[openai]` 接受 openai 2.20 至 3.x。LiteLLM 和 CrewAI 要求 `openai<3`，因此 `[openai,litellm]` 或 `[openai,crewai]` 会安装 openai 2.x。`[asgi]` 没有依赖；它可与任何 ASGI 3 服务器或框架配合。

### 失败、作用域与日志

- **Fail-open：** 非严格模式下，任何适配器或运行时失败都会发送你的原始请求并报告原因（适配器代码缺陷为 `adapter_error`）。严格模式下这些原因会抛出 `MiddlewareError`，版本问题除外。
- **每个问题一条警告：** 每个适配器在 `caveman.middleware` logger 上按适配器和原因各记录一条 `WARNING`。该行绝不包含内容、作用域值或凭据。
- **恢复错误：** 当模型用未知或过期句柄调用 `caveman_retrieve`，或运行时不可用，工具通过框架自己的工具错误结果返回错误 JSON，运行继续，即使在严格模式下。取消仍会传播。
- **作用域：** 线程和会话 ID 可以自由格式。邮箱或 `user 42 / chat #7` 会被哈希成有效作用域令牌。缺少作用域（例如 `scope_from_config` 没有 `thread_id`）以 `invalid_scope` 直通；严格模式抛错。
- **运行时：** 每个适配器接受 `MiddlewareRuntime` 或 `AsyncMiddlewareRuntime`，并在同步与异步路径上使用匹配的视图。
- **长历史：** 历史哈希在 2 MiB 处停止（`manifest_bytes`），图片或字节被哈希。ASGI 适配器的正文限制是 `max_body_bytes`（默认 2 MiB）；更大的正文以 `payload_budget` 直通。

## 必须遵守的契约

保留原始存储历史。通过原生辅助函数注册实际的恢复执行器；仅有工具 schema 不能证明恢复能力。句柄与作用域绑定，并按运行时保留策略过期。运行时拒绝的恢复（未知或过期句柄、运行时宕机）以错误 JSON 对象回答模型并警告一次，使工具循环继续运行；调用方取消仍会传播。可恢复性不保证模型质量。

客户端模式为 `off`、`record` 和 `compress`。客户端默认压缩；独立运行时默认记录。请明确设置两者。

> **警告：** 最终决策报告包含状态、原因、转换 ID、替换/复用计数和调用 ID。它们不包含 token 计数。本地分段估算是推断值；提供方用量和计费节省是单独证据。见[账目与证据](/caveman/accounting-and-evidence)。

关闭时关闭运行时客户端和原生框架/提供方资源。关闭客户端不会停止运行时进程。在跨 worker 或租户共享运行时之前，见[为团队部署代理](/caveman/deploy)。

## 协议与许可

完整的[中间件协议](https://github.com/JuliusBrussee/caveman/blob/main/docs/technical/middleware-protocol.md)覆盖路由、认证、作用域归一化、特性协商、错误语义、原因码、预算和传输规则。

客户端、适配器和引擎运行时均为 Apache-2.0。请阅读 [LICENSING.md](https://github.com/JuliusBrussee/caveman/blob/main/LICENSING.md)。请在 [Caveman issues](https://github.com/JuliusBrussee/caveman/issues) 提交脱敏的可复现问题。
