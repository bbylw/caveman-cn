
# Local Proxy and Providers: Routing, Modes, and Authentication

> Configure Caveman's local proxy for Anthropic, OpenAI, Gemini, Bedrock, Azure, and compatible providers. Covers routes, modes, streaming, credentials, and endpoint security.

Local proxy presents provider-compatible HTTP routes on loopback, applies configured local transforms, forwards requests to provider endpoints, and records local usage. By default it is a single-operator developer tool with no inbound authentication. Setting `CAVEMAN_AUTH_TOKEN` turns it into a shared, token-gated service that may bind beyond loopback. See [Deploy the proxy for a team](/caveman/deploy).

Start it with:

```bash
caveman start
```

Default address is `127.0.0.1:8787`.

## Request path

```mermaid
sequenceDiagram
    participant A as Agent SDK
    participant P as Local proxy
    participant E as Engine
    participant U as Provider
    A->>P: Provider-compatible request
    P->>E: Inspect or transform eligible context
    E-->>P: Original or compact request data
    P->>U: Forward request with provider credential
    U-->>P: Provider response and usage
    P-->>A: Provider-compatible response
```

Provider credentials are preserved from inbound requests. Supported environment fallbacks apply only when an integration does not send a credential.

Native SSE, Gemini streamed JSON arrays, and AWS EventStream responses are forwarded as they arrive. HTTP error status, response headers, and body bytes are preserved. Provider error events inside an HTTP 200 stream remain HTTP 200 on the wire, as required after the headers have been sent; the local request record carries `provider_stream_error`. Error detection stores only that code, not the provider's error message. Complete billed usage remains distinct from successful generation, and an error-bearing call claims no savings.

The protocol regression uses local HTTP servers and the wire envelopes accepted by the [Anthropic SDK](https://github.com/anthropics/anthropic-sdk-python/blob/main/src/anthropic/_streaming.py), [OpenAI SDK](https://github.com/openai/openai-python/blob/main/src/openai/_streaming.py), [Google SDK](https://github.com/googleapis/python-genai/blob/main/google/genai/_api_client.py), and [Botocore EventStream parser](https://github.com/boto/botocore/blob/develop/botocore/eventstream.py). It checks first-event delivery before upstream completion, exact bytes, final usage, HTTP errors, and stream errors. AWS Converse frame shapes were also checked with Botocore 1.43.89. This is local protocol evidence; it does not certify every provider endpoint, model, entitlement, or live account.

## Routes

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

Both `v1beta` and stable `v1` are accepted for these three methods. Equivalent bare Gemini paths are also accepted where profile configuration uses them. See [Google's API versions](https://ai.google.dev/gemini-api/docs/api-versions).

### Amazon Bedrock

```text
/bedrock/model/{model}/invoke
/bedrock/model/{model}/invoke-with-response-stream
/bedrock/model/{model}/converse
/bedrock/model/{model}/converse-stream
/bedrock/model/{model}/count-tokens
```

Optional Mantle compatibility route:

```text
/bedrock/anthropic/v1/messages
```

Bedrock's OpenAI-compatible Chat Completions and Responses APIs on Runtime and Mantle are separate protocols and are not implemented by this Bedrock mount. Paths under `/bedrock/openai/v1/...` or `/bedrock/v1/...` return 404 before forwarding. Enabling the Anthropic Mantle route does not enable them. AWS and the OpenAI SDK distinguish their endpoint roots and IAM signing services; see the [AWS endpoint comparison](https://docs.aws.amazon.com/bedrock/latest/userguide/endpoints.html) and [OpenAI Bedrock provider](https://github.com/openai/openai-python/blob/main/bedrock.md).

### Azure OpenAI and Vertex AI

Azure mounts under `/azure/...` after its base URL is configured. Vertex mounts under `/vertex/v1/projects/...` and supports public Google and Anthropic publisher route forms implemented by adapter. Both are opt-in because endpoint and identity configuration are installation-specific.

Vertex Express also accepts Google's projectless `/vertex/v1/publishers/google/models/{model}:generateContent` route and the corresponding `:streamGenerateContent` and `:countTokens` methods. Caller API keys use Google's native header; query keys normalize to that header. See [Provider authentication](#provider-authentication) for credential conflicts and the existing OAuth path.

Vertex's Google publisher routes also accept `:countTokens`. Token-count requests retain their request and response bytes in every proxy mode; counts are not recorded as generated model usage or spend. These routes follow the [OpenAI SDK](https://github.com/openai/openai-python/blob/main/src/openai/resources/responses/input_tokens.py), [AWS Runtime reference](https://docs.aws.amazon.com/bedrock/latest/APIReference/API_runtime_CountTokens.html), and [Vertex REST reference](https://docs.cloud.google.com/vertex-ai/generative-ai/docs/reference/rest/v1/projects.locations.publishers.models/countTokens).

### OpenAI-compatible providers

Named compatibility mounts use:

```text
/compat/{name}/...
```

Each mount declares `base_url` and an environment-variable name containing its credential. Compatibility means HTTP shape, not guaranteed support for every provider extension.

One mount is built in. The proxy registers `/compat/opencode-go/` with the upstream `https://opencode.ai/zen/go` and the credential variable `OPENCODE_API_KEY`. A `compat` entry with the name `opencode-go` in `caveman.yaml` replaces the built-in mount and can set another endpoint.

Pi and local OpenClaw wrappers compare the full request URL their host SDK would send with the URL the running proxy would forward. Scheme, host, port, tenant path, and API version must match. Named mounts use the host's original provider name; native routes use the listener's published native endpoint. Unknown or credential-bearing base URLs remain direct with a notice. A same-host path mismatch is not a verified route.

The proxy publishes credential-free endpoint identities in its run-state file and returns its instance identity on the local health route. Wrappers require that live identity before trusting the file, so a stale process record plus an unrelated listener cannot open the routing gate. Older proxies without endpoint or identity proof leave these host configurations direct. Existing OpenClaw provider identities, model catalogs, fallback settings, and auth profiles remain owned by OpenClaw. Existing managed OpenClaw configurations stay direct until the gateway can establish the same endpoint proof; fresh managed setup still uses its configured Caveman gateway.

Endpoint equality is necessary but does not cover host-derived payload policy. Pi preserves supported public compatibility defaults; native OpenAI Chat cache policy and unresolved endpoint-specific attribution can still require direct transport. OpenClaw 2026.8.2 keeps OpenAI Chat, native Responses and native Anthropic routes direct because its public config overlay cannot preserve all private cache, replay, attribution and stream-validation decisions. Supported custom routes also require compatible transport settings and headers. The wrapper reports when proxy compression is off; keeping a host operational on direct transport is not a claim that its traffic was compressed. See the [compatibility audit](https://github.com/JuliusBrussee/caveman/blob/main/docs/technical/provider-compatibility-audit.md) and [Pi extension contract](https://github.com/JuliusBrussee/caveman/blob/main/packages/pi-extension/README.md).

A mount pointing at a loopback relay (litellm, ollama, llama.cpp) also needs a `CAVE_SSRF_ALLOWLIST` entry; see [Security and privacy](/caveman/security-and-privacy).

```yaml
compat:
  myprovider:
    base_url: http://127.0.0.1:4000
    api_key_env: MYPROVIDER_API_KEY
```

A named mount can serve two wire protocols from one upstream. The credential header follows the request path. A request to `/compat/{name}/v1/messages` (Anthropic protocol) carries the key in `x-api-key`. Every other path carries the key in `Authorization: Bearer`. A real inbound Bearer token keeps its header on every path. OpenCode Go rejects a Bearer header on its Anthropic path, so this rule is necessary for the `anthropic-messages` models.

The header is the only thing the path decides on its own. If the upstream answers the Anthropic Messages protocol, also declare `wire_dialect: anthropic` on the mount, or its usage blocks are parsed with OpenAI cache semantics and every cache-warm response is recorded as malformed usage, which drops the request from token accounting and from compression eligibility. See [Configuration](/caveman/configuration).

## Modes

| Mode | Request behavior |
| --- | --- |
| `record` | Forward model-visible bytes unchanged |
| `compress` | Apply eligible Engine transforms with recovery |
| `pixel` | Allow configured text-to-image context transport |
| `recommend` | Produce local recommendations without active transform |
| `shadow` | Evaluate eligible changes without serving them |
| `canary` | Apply configured experimental behavior to selected traffic |
| `active` | Apply enabled optimizer behavior |

Unknown mode becomes `record`. Standard local CLI workflows expose record, compress, and pixel; other modes support controlled evaluation paths.

## Streaming

Proxy preserves provider streaming protocols and status behavior. Request transforms finish before upstream dispatch; streaming response stays streaming.

## Provider authentication

The standalone proxy forwards the credential selected by the caller. Its environment supplies a fallback when the caller does not send a credential. This matters for a persistent listener: an API key in the proxy's environment must not replace the key chosen by a different client.

| Provider | Caller authentication | Environment fallback |
| --- | --- | --- |
| Anthropic | `x-api-key` or `Authorization: Bearer` | `ANTHROPIC_API_KEY`, sent as `x-api-key` |
| OpenAI | `Authorization: Bearer` | `OPENAI_API_KEY` |
| Gemini Developer API | `x-goog-api-key`, `key` or `$key` query parameter; Bearer requests also supply `x-goog-user-project` | `GEMINI_API_KEY`, then `GOOGLE_API_KEY` |
| Azure OpenAI | `api-key` or `Authorization: Bearer` | `AZURE_OPENAI_API_KEY`, sent as `api-key` |
| Bedrock | Bearer API key or an SDK SigV4 request re-signed as described below | `AWS_BEARER_TOKEN_BEDROCK`, otherwise the AWS access-key environment variables |
| Vertex AI | `Authorization: Bearer` with a current Google access token, or Express-mode `x-goog-api-key` / `key` / `$key` | None; the caller supplies the credential |
| Named OpenAI-compatible upstream | Bearer, or `x-api-key` for supported Anthropic Messages mounts | The exact mount's `api_key_env` |

Gemini, Vertex, and Azure select their native API-key header before the legacy `x-api-key` alias. That alias remains supported on other provider routes. Explicit API-key headers take precedence over `Authorization` when both are present. A native `api-key` header is considered only for Azure, and a native `x-goog-api-key` header only for Gemini and Vertex. Neither can supply an unrelated provider's credential.

Gemini URL keys are decoded into `x-goog-api-key` and removed from the upstream URL. Other query parameters retain their original bytes and order. Different keys in the native header or repeated `key`/`$key` parameters return HTTP 400 with code `cave_provider_credentials_conflict`, without sending either key to Google or adding an environment key. When a caller explicitly supplies an OAuth bearer and a URL key, both caller inputs are retained; no environment key is added. This normalization follows Google's equivalent [API-key system parameters](https://docs.cloud.google.com/apis/docs/system-parameters) and [recommended API-key header](https://docs.cloud.google.com/docs/authentication/api-keys-use).

Vertex Express uses the same Google API-key normalization, including conflict rejection and preservation of other query bytes. It does not borrow a key from the Gemini environment. An Express key combined with an explicit OAuth bearer returns HTTP 400; the exact synthetic `Bearer no-key-required` marker can be displaced by a supplied API key. This matches the Google SDK's separate API-key and OAuth credential modes. Existing Vertex OAuth, quota-project and traffic-type headers remain intact. See Google's [Express-mode sample](https://docs.cloud.google.com/vertex-ai/generative-ai/docs/samples/googlegenaisdk-vertexai-express-mode) and [SDK credential selection](https://github.com/googleapis/python-genai/blob/main/google/genai/_api_client.py).

Azure preserves an explicitly supplied Bearer scheme for Microsoft Entra tokens and the OpenAI v1 SDK's Bearer API-key flow. Key bytes are opaque: a key starting with `eyJ` is not automatically relabelled as a token. The exact synthetic `Bearer no-key-required` marker remains a request for the configured fallback; it is not sent to Azure. These mappings follow [Microsoft's authentication reference](https://learn.microsoft.com/en-us/azure/foundry/openai/latest), [the OpenAI Azure SDK](https://github.com/openai/openai-python/blob/main/src/openai/lib/azure.py), and [the OpenAI client's Bearer header](https://github.com/openai/openai-python/blob/main/src/openai/_client.py). Gemini's native header follows [Google's SDK](https://github.com/googleapis/python-genai/blob/main/google/genai/_api_client.py).

### AWS SDK signing

An AWS SigV4 signature covers the request's authority, path, headers and body. Changing the base URL or adding a cache marker invalidates that signature. The proxy therefore creates a new signature for the final upstream request; it never puts an incoming `AWS4-HMAC-SHA256` header inside a Bearer token. See [AWS signing documentation](https://docs.aws.amazon.com/IAM/latest/UserGuide/create-signed-request.html) and [the AWS SDK's signing code](https://github.com/boto/botocore/blob/develop/botocore/auth.py).

For an SDK request signed with IAM credentials, the proxy process needs matching `AWS_ACCESS_KEY_ID` and `AWS_SECRET_ACCESS_KEY`. Temporary credentials also need the matching `AWS_SESSION_TOKEN`. The configured Bedrock region must match the request's signing region. These variables are read at request time. A configured `AWS_BEARER_TOKEN_BEDROCK` does not override an incoming IAM request.

For example, point the SDK at the Bedrock mount while keeping the same region and IAM identity in both processes:

```python
import boto3

client = boto3.client(
    "bedrock-runtime",
    region_name="us-east-1",
    endpoint_url="http://127.0.0.1:8787/bedrock",
)
```

Missing or conflicting signing configuration returns HTTP 400 with code `cave_bedrock_sigv4_configuration` before the request reaches AWS. The message names the configuration to fix and includes no credential values. The local proxy checks the caller's requested identity and region; it does not authenticate the old signature as an IAM security boundary.

The proxy currently reads IAM signing credentials from those environment variables. It does not itself load AWS profiles, invoke SSO, assume roles, or refresh a provider credential chain. An SDK using those mechanisms must make its current credentials available to the proxy as well. Alternatively use a [Bedrock bearer API key](https://docs.aws.amazon.com/bedrock/latest/userguide/api-keys-use.html) on a supported API-key route.

### Verification scope

The authentication regressions exercise the full standalone request pipeline with a capture transport. They cover caller-versus-environment precedence, provider isolation, Azure Bearer and opaque API keys, IAM and temporary AWS credentials, post-transform payload signing, and rejection of unresolved signing identities. Gemini cases cover query/header conflicts and removal of URL credentials. A local HTTP server also checks Bedrock compressed request bytes, encoding headers and signing. These tests do not make paid provider calls or certify every provider endpoint, model, region or account entitlement.

## Credentials

API keys stay outside YAML. Anthropic, OpenAI, Gemini, and Azure use their named environment variables; Bedrock uses supported AWS or bearer-token identity paths.

Never log authorization headers. Local telemetry should store usage and bounded metadata, not raw secrets.

## Endpoint security

Proxy rejects a non-loopback listen address unless `CAVEMAN_AUTH_TOKEN` is set. With that token every request must present it in `x-cave-api-key` or `Authorization: Bearer`; the proxy consumes the header before resolving a provider credential, so it never reaches a provider. Health and metrics endpoints stay unauthenticated. Outbound Server-Side Request Forgery protection checks configured endpoints and redirects. Private, link-local, and loopback upstreams are blocked unless explicitly included in `CAVE_SSRF_ALLOWLIST` for a self-hosted setup; link-local and metadata addresses have no allowlist escape.

See [Security and privacy](/caveman/security-and-privacy) before allowing a local model endpoint.

## Pricing and usage

Provider catalog supplies dated public list prices. Unknown provider or model prices resolve to zero with an `unpriced` marker rather than a guessed cost. Provider-reported token counts remain distinct from Engine estimates.

Displayed provider cost is a list-price subtotal, not a provider invoice. See [Accounting and evidence](/caveman/accounting-and-evidence).

## Troubleshooting

- A `404` often means the agent uses the wrong provider mount or bare route.
- Authentication failures should be checked at the inbound header and provider credential source without printing secret values.
- A blocked custom base URL usually needs a precise `CAVE_SSRF_ALLOWLIST` entry.
- Unexpected unchanged context is valid when mode is record or a transform fails parse, size, policy, or recovery gates.
- For behavior comparison, repeat the request in record mode and compare provider request and response classes, not secret-bearing raw logs.
