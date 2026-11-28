# 本地代理与提供方：路由、模式与认证

> 为 Anthropic、OpenAI、Gemini、Bedrock、Azure 及兼容提供方配置 Caveman 本地代理。覆盖路由、模式、流式、凭据和端点安全。

本地代理在回环地址上提供与提供方兼容的 HTTP 路由，应用配置的本地转换，把请求转发到提供方端点，并记录本地用量。默认情况下它是单操作者开发工具，没有入站认证。设置 `CAVEMAN_AUTH_TOKEN` 会把它变成共享的、受令牌门控的服务，可以绑定到回环之外。见[为团队部署代理](/caveman/deploy)。

启动它：

```bash
caveman start
```

默认地址为 `127.0.0.1:8787`。

## 请求路径

```mermaid
sequenceDiagram
    participant A as 智能体 SDK
    participant P as 本地代理
    participant E as 引擎
    participant U as 提供方
    A->>P: 提供方兼容请求
    P->>E: 检查或转换符合条件的上下文
    E-->>P: 原始或紧凑的请求数据
    P->>U: 带提供方凭据转发请求
    U-->>P: 提供方响应与用量
    P-->>A: 提供方兼容响应
```

提供方凭据从入站请求保留。只有在集成不发送凭据时才应用受支持的环境回退。

原生 SSE、Gemini 流式 JSON 数组和 AWS EventStream 响应会按到达原样转发。HTTP 错误状态、响应头和正文字节保持原样。HTTP 200 流内部的提供方错误事件在线上仍是 HTTP 200，这是头已发送后的要求；本地请求记录携带 `provider_stream_error`。错误检测只存储该代码，不存储提供方的错误消息。完整的计费用量仍与成功生成区分，带错误的调用不声称节省。

协议回归测试使用本地 HTTP 服务器和 [Anthropic SDK](https://github.com/anthropics/anthropic-sdk-python/blob/main/src/anthropic/_streaming.py)、[OpenAI SDK](https://github.com/openai/openai-python/blob/main/src/openai/_streaming.py)、[Google SDK](https://github.com/googleapis/python-genai/blob/main/google/genai/_api_client.py) 与 [Botocore EventStream 解析器](https://github.com/boto/botocore/blob/develop/botocore/eventstream.py) 接受的线格式信封。它检查上游完成前的首事件投递、确切字节、最终用量、HTTP 错误和流错误。AWS Converse 帧形态也用 Botocore 1.43.89 检查过。这是本地协议证据；它不认证每个提供方端点、模型、权益或真实账户。

## 路由

### Anthropic

```text
/anthropic/v1/messages
/anthropic/v1/messages/count_tokens
/v1/messages
```

### OpenAI

```text
/openai/v1/chat/completions
/openai/v1/responses
/openai/v1/responses/input_tokens
/openai/v1/embeddings
/v1/chat/completions
/v1/responses
/v1/responses/input_tokens
/v1/embeddings
```

### Google Gemini

```text
/gemini/v1beta/models/{model}:generateContent
/gemini/v1beta/models/{model}:streamGenerateContent
/gemini/v1beta/models/{model}:countTokens
```

这三种方法都接受 `v1beta` 和稳定的 `v1`。在配置使用它们的地方，也接受等价的裸 Gemini 路径。见 [Google 的 API 版本](https://ai.google.dev/gemini-api/docs/api-versions)。

### Amazon Bedrock

```text
/bedrock/model/{model}/invoke
/bedrock/model/{model}/invoke-with-response-stream
/bedrock/model/{model}/converse
/bedrock/model/{model}/converse-stream
/bedrock/model/{model}/count-tokens
```

可选的 Mantle 兼容路由：

```text
/bedrock/anthropic/v1/messages
```

Runtime 和 Mantle 上 Bedrock 的 OpenAI 兼容 Chat Completions 与 Responses API 是独立协议，本 Bedrock 挂载不实现它们。`/bedrock/openai/v1/...` 或 `/bedrock/v1/...` 下的路径在转发前返回 404。启用 Anthropic Mantle 路由不会启用它们。AWS 和 OpenAI SDK 区分它们的端点根和 IAM 签名服务；见 [AWS 端点对比](https://docs.aws.amazon.com/bedrock/latest/userguide/endpoints.html)和 [OpenAI Bedrock 提供方](https://github.com/openai/openai-python/blob/main/bedrock.md)。

### Azure OpenAI 与 Vertex AI

Azure 在配置 base URL 后挂载于 `/azure/...` 下。Vertex 挂载于 `/vertex/v1/projects/...` 下，支持适配器实现的公开 Google 与 Anthropic 发布方路由形式。两者都是可选项，因为端点和身份配置因安装而异。

Vertex Express 也接受 Google 无项目的 `/vertex/v1/publishers/google/models/{model}:generateContent` 路由，以及对应的 `:streamGenerateContent` 和 `:countTokens` 方法。调用方 API 密钥使用 Google 原生头；查询密钥会归一化到该头。凭据冲突和现有 OAuth 路径见[提供方认证](#提供方认证)。

Vertex 的 Google 发布方路由也接受 `:countTokens`。Token 计数请求在所有代理模式下都保留其请求和响应字节；计数不会被记为已生成的模型用量或支出。这些路由遵循 [OpenAI SDK](https://github.com/openai/openai-python/blob/main/src/openai/resources/responses/input_tokens.py)、[AWS Runtime 参考](https://docs.aws.amazon.com/bedrock/latest/APIReference/API_runtime_CountTokens.html)和 [Vertex REST 参考](https://docs.cloud.google.com/vertex-ai/generative-ai/docs/reference/rest/v1/projects.locations.publishers.models/countTokens)。

### OpenAI 兼容提供方

具名兼容挂载使用：

```text
/compat/{name}/...
```

每个挂载声明 `base_url` 和一个包含其凭据的环境变量名。兼容指 HTTP 形态，不保证支持每个提供方扩展。

有一个内置挂载。代理注册 `/compat/opencode-go/`，上游为 `https://opencode.ai/zen/go`，凭据变量为 `OPENCODE_API_KEY`。`caveman.yaml` 中名为 `opencode-go` 的 `compat` 条目会替换内置挂载，并可设置其他端点。

Pi 和本地 OpenClaw 包装器会把它宿主 SDK 会发送的完整请求 URL 与运行中代理会转发的 URL 比较。协议、主机、端口、租户路径和 API 版本必须匹配。具名挂载使用宿主原始的提供方名；原生路由使用监听器发布的原生端点。未知或带凭据的 base URL 保持直连并给出提示。同主机路径不匹配不是已验证的路由。

代理在其运行状态文件中发布无凭据的端点身份，并在本地健康路由返回其实例身份。包装器在信任该文件之前要求该实时身份，因此过期的进程记录加无关监听器无法打开路由闸门。没有端点或身份证明的旧代理会让这些宿主配置保持直连。现有 OpenClaw 提供方身份、模型目录、回退设置和认证配置仍归 OpenClaw 所有。现有托管 OpenClaw 配置保持直连，直到网关能建立同样的端点证明；全新的托管设置仍使用其配置的 Caveman 网关。

端点相等是必要的，但不覆盖宿主派生的载荷策略。Pi 保留受支持的公开兼容默认值；原生 OpenAI Chat 缓存策略和未解析的端点特定归属仍可能需要直接传输。OpenClaw 2026.8.2 让 OpenAI Chat、原生 Responses 和原生 Anthropic 路由保持直连，因为其公开配置覆盖层无法保留全部私有缓存、重放、归属和流校验决策。受支持的自定义路由还需要兼容的传输设置和头。包装器会在代理压缩关闭时报告；让宿主以直接传输保持可用，并不声称其流量被压缩。见[兼容性审计](https://github.com/JuliusBrussee/caveman/blob/main/docs/technical/provider-compatibility-audit.md)和 [Pi 扩展契约](https://github.com/JuliusBrussee/caveman/blob/main/packages/pi-extension/README.md)。

指向回环中继（litellm、ollama、llama.cpp）的挂载也需要 `CAVE_SSRF_ALLOWLIST` 条目；见[安全与隐私](/caveman/security-and-privacy)。

```yaml
compat:
  myprovider:
    base_url: http://127.0.0.1:4000
    api_key_env: MYPROVIDER_API_KEY
```

一个具名挂载可以从同一上游提供两种线协议。凭据头跟随请求路径。对 `/compat/{name}/v1/messages`（Anthropic 协议）的请求在 `x-api-key` 中携带密钥。其他每个路径都在 `Authorization: Bearer` 中携带密钥。真实的入站 Bearer 令牌在每个路径上都保留自己的头。OpenCode Go 在其 Anthropic 路径上拒绝 Bearer 头，因此这条规则对 `anthropic-messages` 模型是必要的。

路径只自行决定头。如果上游以 Anthropic Messages 协议回答，还要在挂载上声明 `wire_dialect: anthropic`，否则其用量块会按 OpenAI 缓存语义解析，每个缓存温热响应都会被记录为格式错误用量，从而把该请求从 token 账目和压缩资格中丢弃。见[配置](/caveman/configuration)。

## 模式

| 模式 | 请求行为 |
| --- | --- |
| `record` | 原样转发模型可见字节 |
| `compress` | 应用符合条件的引擎转换并带恢复 |
| `pixel` | 允许配置的文本转图片上下文传输 |
| `recommend` | 产生本地建议，不做主动转换 |
| `shadow` | 评估符合条件的改动但不提供它们 |
| `canary` | 对选定流量应用配置的实验行为 |
| `active` | 应用已启用的优化器行为 |

未知模式变为 `record`。标准本地 CLI 工作流暴露 record、compress 和 pixel；其他模式支持受控评估路径。

## 流式

代理保留提供方流式协议和状态行为。请求转换在上游派发前完成；流式响应保持流式。

## 提供方认证

独立代理转发调用方选择的凭据。当调用方不发送凭据时，其环境提供回退。这对持久监听器很重要：代理环境中的 API 密钥不能替换另一个客户端选择的密钥。

| 提供方 | 调用方认证 | 环境回退 |
| --- | --- | --- |
| Anthropic | `x-api-key` 或 `Authorization: Bearer` | `ANTHROPIC_API_KEY`，以 `x-api-key` 发送 |
| OpenAI | `Authorization: Bearer` | `OPENAI_API_KEY` |
| Gemini Developer API | `x-goog-api-key`、`key` 或 `$key` 查询参数；Bearer 请求还需 `x-goog-user-project` | `GEMINI_API_KEY`，然后 `GOOGLE_API_KEY` |
| Azure OpenAI | `api-key` 或 `Authorization: Bearer` | `AZURE_OPENAI_API_KEY`，以 `api-key` 发送 |
| Bedrock | Bearer API 密钥，或按下文重新签名的 SDK SigV4 请求 | `AWS_BEARER_TOKEN_BEDROCK`，否则使用 AWS 访问密钥环境变量 |
| Vertex AI | `Authorization: Bearer` 加当前 Google 访问令牌，或 Express 模式的 `x-goog-api-key` / `key` / `$key` | 无；调用方提供凭据 |
| 具名 OpenAI 兼容上游 | Bearer，或受支持的 Anthropic Messages 挂载使用 `x-api-key` | 该挂载的 `api_key_env` |

Gemini、Vertex 和 Azure 会在旧式 `x-api-key` 别名之前选择其原生 API 密钥头。该别名在其他提供方路由上仍受支持。同时存在时，显式 API 密钥头优先于 `Authorization`。原生 `api-key` 头只对 Azure 考虑，原生 `x-goog-api-key` 头只对 Gemini 和 Vertex 考虑。两者都不能提供无关提供方的凭据。

Gemini URL 密钥会被解码到 `x-goog-api-key` 并从上游 URL 中移除。其他查询参数保留原始字节和顺序。原生头中的不同密钥，或重复的 `key`/`$key` 参数，返回 HTTP 400，代码为 `cave_provider_credentials_conflict`，既不把任一密钥发送给 Google，也不添加环境密钥。当调用方显式提供 OAuth bearer 和 URL 密钥时，两个调用方输入都保留；不添加环境密钥。该归一化遵循 Google 等价的 [API 密钥系统参数](https://docs.cloud.google.com/apis/docs/system-parameters)和[推荐的 API 密钥头](https://docs.cloud.google.com/docs/authentication/api-keys-use)。

Vertex Express 使用相同的 Google API 密钥归一化，包括冲突拒绝和其他查询字节保留。它不会从 Gemini 环境借用密钥。Express 密钥与显式 OAuth bearer 组合返回 HTTP 400；确切的合成 `Bearer no-key-required` 标记可以被提供的 API 密钥取代。这符合 Google SDK 分离的 API 密钥和 OAuth 凭据模式。现有 Vertex OAuth、配额项目和流量类型头保持完好。见 Google 的 [Express 模式示例](https://docs.cloud.google.com/vertex-ai/generative-ai/docs/samples/googlegenaisdk-vertexai-express-mode)和 [SDK 凭据选择](https://github.com/googleapis/python-genai/blob/main/google/genai/_api_client.py)。

Azure 为 Microsoft Entra 令牌保留显式提供的 Bearer 方案，也为 OpenAI v1 SDK 的 Bearer API 密钥流程保留。密钥字节是不透明的：以 `eyJ` 开头的密钥不会被自动重新标记为令牌。确切的合成 `Bearer no-key-required` 标记仍表示请求配置的回退；它不会发送给 Azure。这些映射遵循 [Microsoft 认证参考](https://learn.microsoft.com/en-us/azure/foundry/openai/latest)、[OpenAI Azure SDK](https://github.com/openai/openai-python/blob/main/src/openai/lib/azure.py)和 [OpenAI 客户端的 Bearer 头](https://github.com/openai/openai-python/blob/main/src/openai/_client.py)。Gemini 原生头遵循 [Google SDK](https://github.com/googleapis/python-genai/blob/main/google/genai/_api_client.py)。

### AWS SDK 签名

AWS SigV4 签名覆盖请求的 authority、路径、头和正文。修改 base URL 或添加缓存标记会使该签名失效。因此代理为最终上游请求创建新签名；它绝不会把入站 `AWS4-HMAC-SHA256` 头放进 Bearer 令牌。见 [AWS 签名文档](https://docs.aws.amazon.com/IAM/latest/UserGuide/create-signed-request.html)和 [AWS SDK 的签名代码](https://github.com/boto/botocore/blob/develop/botocore/auth.py)。

对于用 IAM 凭据签名的 SDK 请求，代理进程需要匹配的 `AWS_ACCESS_KEY_ID` 和 `AWS_SECRET_ACCESS_KEY`。临时凭据还需要匹配的 `AWS_SESSION_TOKEN`。配置的 Bedrock 区域必须与请求的签名区域一致。这些变量在请求时读取。配置的 `AWS_BEARER_TOKEN_BEDROCK` 不会覆盖入站 IAM 请求。

例如，让 SDK 指向 Bedrock 挂载，同时在两个进程中保持相同区域和 IAM 身份：

```python
import boto3

client = boto3.client(
    "bedrock-runtime",
    region_name="us-east-1",
    endpoint_url="http://127.0.0.1:8787/bedrock",
)
```

缺失或冲突的签名配置会在请求到达 AWS 之前返回 HTTP 400，代码为 `cave_bedrock_sigv4_configuration`。消息点名要修复的配置，不包含任何凭据值。本地代理检查调用方请求的身份和区域；它不把旧签名认证为 IAM 安全边界。

代理目前从这些环境变量读取 IAM 签名凭据。它本身不加载 AWS profile、不调用 SSO、不担任角色，也不刷新提供方凭据链。使用这些机制的 SDK 必须也把当前凭据提供给代理。或者，在受支持的 API 密钥路由上使用 [Bedrock bearer API 密钥](https://docs.aws.amazon.com/bedrock/latest/userguide/api-keys-use.html)。

### 验证范围

认证回归测试用捕获传输演练完整的独立请求流水线。它们覆盖调用方与环境优先级、提供方隔离、Azure Bearer 与不透明 API 密钥、IAM 与临时 AWS 凭据、转换后载荷签名，以及对未解析签名身份的拒绝。Gemini 案例覆盖查询/头冲突和 URL 凭据移除。本地 HTTP 服务器还检查 Bedrock 压缩请求字节、编码头和签名。这些测试不发起付费提供方调用，也不认证每个提供方端点、模型、区域或账户权益。

## 凭据

API 密钥留在 YAML 之外。Anthropic、OpenAI、Gemini 和 Azure 使用其具名环境变量；Bedrock 使用受支持的 AWS 或 bearer-token 身份路径。

绝不要记录授权头。本地遥测应存储用量和有界元数据，而不是原始密钥。

## 端点安全

除非设置了 `CAVEMAN_AUTH_TOKEN`，代理拒绝非回环监听地址。设置该令牌后，每个请求必须在 `x-cave-api-key` 或 `Authorization: Bearer` 中出示它；代理在解析提供方凭据之前消费该头，因此它绝不会到达提供方。健康与指标端点保持免认证。出站服务器端请求伪造防护检查配置的端点和重定向。私有、链路本地和回环上游被阻止，除非在自托管设置中显式加入 `CAVE_SSRF_ALLOWLIST`；链路本地和元数据地址没有白名单例外。

在允许本地模型端点之前，见[安全与隐私](/caveman/security-and-privacy)。

## 定价与用量

提供方目录提供带日期的公开标价。未知提供方或模型价格解析为零并带 `unpriced` 标记，而不是猜测成本。提供方报告的 token 计数与引擎估算保持区分。

显示的提供方成本是标价小计，不是提供方发票。见[账目与证据](/caveman/accounting-and-evidence)。

## 故障排查

- `404` 通常意味着智能体使用了错误的提供方挂载或裸路由。
- 认证失败应在入站头和提供方凭据来源处检查，不要打印密钥值。
- 被阻止的自定义 base URL 通常需要精确的 `CAVE_SSRF_ALLOWLIST` 条目。
- 当模式为 record，或转换未通过解析、大小、策略或恢复闸门时，上下文不变是有效结果。
- 要比较行为，在记录模式下重复请求，并比较提供方请求和响应类别，而不是带密钥的原始日志。
