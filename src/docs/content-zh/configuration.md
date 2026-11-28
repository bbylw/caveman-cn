# Caveman 配置：特性与代理设置

> 配置 Caveman 特性开关、代理 YAML、环境覆盖、提供方凭据和企业网络设置。覆盖优先级、键和安全默认值。

Caveman 有两层配置：`caveman wrap` 和智能体快捷方式使用的特性配置，以及 `caveman start` 使用的代理配置。凭据应放在环境变量或提供方原生凭据存储中。不要把 API 密钥放进任何一种配置文件。

## 特性配置

全局特性配置位于：

```text
~/.caveman-cloud/config.json
```

项目可以添加一个受限覆盖层：

```text
./.caveman/config.json
```

用以下命令检查解析后的路径和值：

```bash
caveman tools config path
caveman tools config get think.mode
```

### 键与默认值

| 键 | 默认值 | 接受值 | 含义 |
| --- | --- | --- | --- |
| `think.mode` | `compress` | `compress`、`record`、`pixel` | 主请求模式 |
| `think.core` | `true` | 布尔 | 启用核心上下文压缩 |
| `think.toon` | `true` | 布尔 | 在更小且受支持时允许 TOON |
| `think.shrink` | `true` | 布尔 | 在受支持处启用输出缩减 |
| `think.pixel.models` | `[]` | 模型名数组 | 允许接收像素上下文的模型 |
| `think.pixel.density` | `balanced` | `conservative`、`balanced`、`max` | 像素打包密度 |
| `remember.mem` | `true` | 布尔 | 启用本地记忆集成 |
| `remember.offload` | `auto` | `auto`、`on`、`off` | 控制自动记忆卸载 |
| `remember.recall` | `false` | 布尔 | 启用自动记忆召回 |
| `execute.mcp` | `auto` | `auto`、`marker-only`、`true`、`false` | 控制 MCP 恢复服务器接线 |
| `execute.browse_tool` | `true` | 布尔 | 暴露浏览器工具集成 |
| `execute.browse_cli` | `false` | 布尔 | 启用浏览器命令集成 |
| `execute.delegate` | `false` | 布尔 | 启用受支持的委派集成 |
| `execute.proxy` | `true` | 布尔 | 让受支持智能体走本地代理 |

项目覆盖层可以设置 `think.toon`、`think.shrink`、`remember.*` 和 `execute.*`。它们不能改变 `think.mode`、`think.core` 或像素设置。这防止已提交的项目文件静默启用更具侵入性的转换模式。

### 环境覆盖

环境变量优先于存储的特性配置。

| 变量 | 对应设置 |
| --- | --- |
| `CAVEMAN_WRAP_MODE` | `think.mode` |
| `CAVEMAN_CORE` | `think.core` |
| `CAVEMAN_TOON` | `think.toon` |
| `CAVEMAN_SHRINK` | `think.shrink` |
| `CAVEMAN_MCP` | `execute.mcp` |
| `CAVE_PIXEL_MODELS` | `think.pixel.models` |
| `CAVE_PIXEL_DENSITY` | `think.pixel.density` |

临时会话使用环境覆盖。持久的操作者选择使用 `caveman tools config set`。

## 代理配置

默认代理配置路径：

```text
~/.caveman/caveman.yaml
```

设置 `CAVEMAN_CONFIG` 可加载其他文件。

```yaml
label: local
mode: record
listen: 127.0.0.1:8787
optimizers: {}
subscription_compress: false
toolschema_strip: false
breakpoint_plan: frontier
providers: {}
compat: {}
upstream_proxy: env
ca_bundle: ""
```

### 主要字段

| 字段 | 含义 |
| --- | --- |
| `label` | 人类可读的安装标签 |
| `mode` | 代理运行模式 |
| `listen` | 监听地址。默认回环；非回环地址需要 `CAVEMAN_AUTH_TOKEN` |
| `optimizers` | 优化器覆盖；提供方缓存优化器在优化模式下默认开启，并接受显式 `false` |
| `subscription_compress` | 允许压缩符合条件的订阅流量 |
| `toolschema_strip` | 允许剥离配置的工具 schema 注记 |
| `breakpoint_plan` | 缓存断点计划；默认 `frontier`，用 `off` 显式关闭 |
| `providers` | 提供方端点、计费层级和区域覆盖 |
| `compat` | 具名 OpenAI 兼容提供方挂载 |
| `upstream_proxy` | 提供方流量的出站代理：`env`（默认，遵循 `HTTPS_PROXY`）、`off`，或代理 URL |
| `ca_bundle` | 在系统存储之上额外信任的 PEM 根证书 |

接受的内部代理模式有 `record`、`recommend`、`shadow`、`canary`、`active`、`compress` 和 `pixel`。未知值解析为 `record`。面向操作者的本地工作流通常使用 `record`、`compress` 或 `pixel`。

`CAVEMAN_MODE` 可以为 `caveman start` 覆盖代理 YAML 模式。

### 代理环境变量

这些由代理进程本身读取，而不是特性配置。

| 变量 | 含义 |
| --- | --- |
| `CAVEMAN_CONFIG` | `caveman.yaml` 的路径 |
| `CAVEMAN_HOME` | 状态目录；默认 `~/.caveman` |
| `CAVEMAN_LISTEN` | 监听地址；覆盖 `listen` |
| `CAVEMAN_AUTH_TOKEN` | 入站共享令牌；用 `openssl rand -hex 32` 生成。任何非回环监听地址都需要它。至少 16 个字符，不含空白或控制字符。仅限环境变量；`caveman.yaml` 中的 `auth_token:` 键是启动错误，不是令牌 |
| `CAVEMAN_MODE` | 代理模式；覆盖 `mode` |
| `CAVE_UPSTREAM_PROXY` | 出站代理；覆盖 `upstream_proxy` |
| `CAVE_CA_BUNDLE` | 额外 PEM 根证书；覆盖 `ca_bundle` |
| `CAVE_SSRF_ALLOWLIST` | 允许的确切私有或回环上游主机 |

设置 `CAVEMAN_AUTH_TOKEN` 后，每个请求必须在 `x-cave-api-key` 或 `Authorization: Bearer` 中出示该令牌。代理在解析提供方凭据之前消费该头，因此令牌绝不会被转发上游。`/health/live`、`/health/ready` 和 `/metrics` 保持免认证。见[为团队部署代理](/caveman/deploy)。

### 提供方覆盖

提供方条目可以修改公开端点或区域信息，而不把密钥放进 YAML。

```yaml
providers:
  bedrock:
    region: eu-west-1
  azure_openai:
    base_url: https://example-resource.openai.azure.com

compat:
  local-model:
    base_url: http://127.0.0.1:11434/v1
    api_key_env: LOCAL_MODEL_API_KEY
  zai:
    base_url: https://api.z.ai/api/anthropic
    wire_dialect: anthropic
```

`wire_dialect` 声明该挂载的上游实际使用的线语法。留空（默认）在任何地方都保持共享的 OpenAI 形态。只有当上游在该挂载上以 Anthropic Messages 协议回答时才设置 `anthropic`。它改变两种行为，都只作用于 Anthropic Messages 路径的请求：

- 用量账目按 Anthropic 方言解析。这类端点报告的 `input_tokens` 不含缓存读取/写入，而 OpenAI 形态的矛盾检查会把它误读为每个缓存温热响应上的格式错误用量，导致 token 账目（以及随之而来的缓存状态和压缩资格）静默丢弃这些行。
- 压缩区遵循 Anthropic Messages 语法，它把实时/冻结边界建立在请求自身的 `cache_control` 断点上。OpenAI 语法只会把最新消息标为实时，让断点之后未缓存的尾部保持冻结，或改写提供方已经缓存的块。

路由、头和定价在任何方言下都保持该挂载的 OpenAI 兼容身份，同一挂载上的 OpenAI 协议路径保持 OpenAI 语法。

具名兼容挂载可以显式转发额外的提供方头：

```yaml
compat:
  tenant-relay:
    base_url: https://relay.example/tenant/v1
    api_key_env: RELAY_API_KEY
    forward_headers: [X-API-Tenant, CF-AIG-Authorization]
```

只有该挂载转发列出的头。标准提供方凭据、请求框架、cookie 和 Caveman 控制头不能这样配置。入站 `Connection` 字段点名的头留在该连接上。代理发布头名称而非值，连同其端点身份。当所需的配置头不在该契约中时，OpenClaw 和 Pi 让提供方保持直连。SDK 会话亲和头（`session_id`、`x-session-id`、`x-client-request-id`、`x-session-affinity`）作为标准端到端字段转发。

自托管的私有或回环上游需要显式的 `CAVE_SSRF_ALLOWLIST` 条目。见[安全与隐私](/caveman/security-and-privacy)。

### 企业网络：代理与 TLS 检查

提供方流量默认遵循标准的 `HTTPS_PROXY`、`HTTP_PROXY` 和 `NO_PROXY` 变量，与 curl、Python 和 Node 的行为相同。在只能通过企业代理访问互联网的主机上，无需额外配置。`upstream_proxy` 改变这一点：

```yaml
upstream_proxy: env                              # 默认
upstream_proxy: off                              # 始终直连提供方
upstream_proxy: http://proxy.corp.example:3128   # 仅提供方流量
upstream_proxy: http://user:pass@proxy.corp.example:3128
```

URL 为提供方请求固定一个代理（`http://`、`https://` 或 `socks5://`），而不导出会被被包装智能体的 shell 命令继承的进程级代理变量。两种模式下 `localhost`、回环地址和 `NO_PROXY` 匹配都直连，因此已加入白名单的本地模型服务器可以与企业代理并存。`CAVE_UPSTREAM_PROXY` 覆盖 YAML 值。

当为目标选择了代理时，Caveman 不自行解析该主机名；由代理解析，这正是它在完全没有出站 DNS 的网络上可用的原因。HTTPS 提供方通过 `CONNECT` 隧道穿过代理，因此普通正向代理永远看不到请求体或凭据。执行 TLS 检查（见下文）的代理会自己终止 TLS，确实能看到它们。接受连接但无响应的代理受 `CAVE_GATEWAY_RESPONSE_HEADER_TIMEOUT_MS`（默认 900,000 ms；`0` 禁用）约束，它只覆盖等待响应头，绝不截断运行中的流。代理地址本身不需要 `CAVE_SSRF_ALLOWLIST` 条目；使用代理时守卫仍检查什么，见[安全与隐私](/caveman/security-and-privacy)。

TLS 检查（Zscaler、Netskope 等）会呈现由公司根证书签名的提供方证书。把 `ca_bundle` 或 `CAVE_CA_BUNDLE` 指向 PEM 文件即可信任：

```yaml
ca_bundle: /etc/ssl/corp-root.pem
```

已经为其他工具链导出的包也会被拾取，因此为 curl、Python 或 Claude Code 配置好的环境无需改动：

| 变量 | 读取方 |
| --- | --- |
| `SSL_CERT_FILE` | OpenSSL、Linux 上的 Go |
| `REQUESTS_CA_BUNDLE` | Python `requests` |
| `NODE_EXTRA_CA_CERTS` | Node.js、Claude Code |

每个包都在系统存储之上增量添加，因此当包中只有私有根证书时，公共提供方仍能验证。缺失、损坏或截断的 `ca_bundle` 会导致启动失败，而不是被半信任。因这些原因无法加载的继承变量会被跳过并给出启动警告。

被包装的智能体通过回环与本地代理通信。如果智能体自身读取 `HTTPS_PROXY`（Claude Code 会），该跳转否则会被交给企业代理并超时。`caveman run` 和 `caveman native enable` 会自动把网关主机加入智能体的 `NO_PROXY`，追加到你已设置的内容之后，并保留你的变量拼写。只有在你不用 caveman 启动智能体时才需要自己设置。

## 提供方凭据

代理保留入站请求的凭据。当集成不发送凭据时，受支持的提供方可以使用其标准环境变量。常见示例包括：

```text
ANTHROPIC_API_KEY
OPENAI_API_KEY
GEMINI_API_KEY
AZURE_OPENAI_API_KEY
OPENCODE_API_KEY
```

Amazon Bedrock 支持其原生认证路径，包括 AWS 凭据和受支持的 bearer-token 配置。优先使用提供方原生的凭据发现，而不是把密钥复制进 shell 历史。

Bedrock 按 AWS 默认链顺序解析凭据：环境键（`AWS_BEARER_TOKEN_BEDROCK`，然后是 `AWS_ACCESS_KEY_ID` / `AWS_SECRET_ACCESS_KEY` / 可选 `AWS_SESSION_TOKEN`），然后是 web identity（`AWS_WEB_IDENTITY_TOKEN_FILE` + `AWS_ROLE_ARN`，IRSA 就是这样工作的），然后是容器凭据（ECS 任务角色、EKS Pod Identity），最后是 EC2 IMDSv2 实例配置文件。因此在 ECS、EKS 或 EC2 上，你只需把 `bedrock:InvokeModel*` 授予任务、Pod 或实例角色，完全不需要设置 AWS 密钥。

## 优先级总结

特性配置按默认值、全局文件、允许的项目覆盖层、环境覆盖的顺序解析。代理模式按默认值、YAML、`CAVEMAN_MODE` 的顺序解析。命令参数可以选择显式的会话模式，例如 `caveman wrap --off` 或 `--pixel`。

当解析失败或模式未知时，请求转换故障安全：运行时使用记录或原始字节行为，而不是猜测。
