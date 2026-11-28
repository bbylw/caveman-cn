# 在 VPC 与云中为团队部署 Caveman 代理

> 把 caveman-proxy 二进制作为团队共享服务部署到 Docker、Kubernetes、ECS、Cloud Run 或 Fly.io。覆盖认证、TLS、身份、中间件拓扑与生产加固。

在笔记本上运行的同一个 `caveman-proxy` 二进制也可以作为私有网络内的一个共享服务运行。每个开发者把 `CAVE_GATEWAY_URL` 指向它，而不是 `127.0.0.1:8787`。提供方密钥留在服务器上，不在笔记本上。

## 与笔记本代理的区别

|  | 笔记本（`caveman start`） | 共享服务 |
| --- | --- | --- |
| 监听 | `127.0.0.1:8787` | 通过 `CAVEMAN_LISTEN` 或 `listen:` 监听 `0.0.0.0:8787` |
| 入站认证 | 无 | `CAVEMAN_AUTH_TOKEN`，或[中间件身份](#身份) |
| 提供方凭据 | 开发者的环境变量或入站头 | 服务器的环境变量，或 AWS 角色 |
| 状态 | `~/.caveman` | 挂载到 `CAVEMAN_HOME` 的卷 |

服务器从自己的环境读取 `ANTHROPIC_API_KEY`、`OPENAI_API_KEY`、`GEMINI_API_KEY` 和 `AWS_BEARER_TOKEN_BEDROCK`。对 Bedrock，它也可以使用 AWS 默认凭据链，因此 ECS 任务角色、EKS Pod 角色或 EC2 实例配置文件完全不需要密钥。

入站凭据是开关。有了 `CAVEMAN_AUTH_TOKEN`，或任何[中间件身份](#身份)来源（令牌映射、OIDC 或 TLS 客户端 CA），代理就接受非回环监听地址；没有它们时，非回环地址在启动时被拒绝，和以前完全一致。提供方路由只接受 `CAVEMAN_AUTH_TOKEN`，因此没有它的服务只提供中间件，不提供别的。令牌至少 16 个字符，无空白或控制字符，仅限环境变量——`caveman.yaml` 中的 `auth_token:` 键会在启动时被拒绝，而不是被忽略。

生成它，不要手打——好记的令牌就是可猜的令牌：

```bash
openssl rand -hex 32
```

之后每个请求都必须携带它，放在任一请求头中：

```text
x-cave-api-key: <token>
Authorization: Bearer <token>
```

代理在解析提供方凭据之前消费（删除）该头，因此共享令牌绝不会被转发给提供方。只有请求头会被清理：绝不要把令牌放进 URL 查询字符串。携带自身真实提供方凭据（`x-api-key`、Google 的密钥头，或不是该令牌的 bearer）的请求仍然优先，和笔记本上完全一致。

`/health/live` 和 `/health/ready` 保持免认证，以便负载均衡器探测；`/metrics` 也是，除非设置了 `CAVEMAN_METRICS_TOKEN`。启动日志报告 `inbound_auth: token`。

## 单个容器

```bash
docker run -d --name caveman-proxy \
  -p 8787:8787 \
  -v caveman-data:/data \
  -e CAVEMAN_AUTH_TOKEN="$(openssl rand -hex 32)" \
  -e ANTHROPIC_API_KEY=<anthropic-key> \
  ghcr.io/juliusbrussee/caveman-proxy:bin-v2.0.0
```

镜像设置 `CAVEMAN_HOME=/data` 和 `CAVEMAN_LISTEN=0.0.0.0:8787`，以非 root uid 65532 运行，并暴露 8787。它由签名的 `bin-v*` 发布工作流以多架构（amd64、arm64）发布；生产环境请按摘要固定，`ghcr.io/juliusbrussee/caveman-proxy:bin-vX.Y.Z@sha256:<digest>`（用 `docker buildx imagetools inspect <image>` 查找摘要），绝不用 `:latest`。

镜像构建时不带 cgo，因此其代码压缩器只处理 Go 源码：工具结果中的 TypeScript、JavaScript、Python 和其他代码原样通过。`caveman-proxy` 发布二进制携带完整压缩器。

`bin-v1.1.7` 是第一个发布镜像的标签；下文的中间件身份、TLS 监听器和 Postgres 存储需要 `bin-v2.0.0` 或更新版本，本文所有示例都使用它。`deploy/` 中的 Kubernetes 和 ECS 清单按摘要固定签名的 `bin-v2.0.0` 镜像。要自己构建，在仓库根运行 `docker build -t caveman-proxy .`。

命名卷会继承正确所有者。**绑定**挂载不会——请把宿主目录 `chown` 给 `65532`，否则代理无法创建其 SQLite 存储。

检查它，然后发送一个已认证请求：

```bash
curl -s http://localhost:8787/health/ready
```

```bash
curl -s http://localhost:8787/v1/messages \
  -H 'x-cave-api-key: <token>' \
  -H 'anthropic-version: 2023-06-01' \
  -H 'content-type: application/json' \
  -d '{"model":"claude-sonnet-4-5","max_tokens":64,"messages":[{"role":"user","content":"hi"}]}'
```

## Docker Compose

`deploy/docker-compose.yml` 是现成文件。它从 `deploy/.env` 读取配置：

```bash
cat > deploy/.env <<EOF
CAVEMAN_AUTH_TOKEN=$(openssl rand -hex 32)
ANTHROPIC_API_KEY=<anthropic-key>
EOF
docker compose -f deploy/docker-compose.yml up -d
```

`postgres` profile 会增加一个 Postgres 容器，并把中间件存储放在那里，而不是 `/data` 下的 SQLite。向 `deploy/.env` 加两行并用该 profile 启动：

```bash
PW=$(openssl rand -hex 24)
cat >> deploy/.env <<EOF
CAVEMAN_POSTGRES_PASSWORD=$PW
CAVEMAN_MIDDLEWARE_DATABASE_URL=postgres://caveman:$PW@postgres:5432/caveman?sslmode=disable
EOF
docker compose -f deploy/docker-compose.yml --profile postgres up -d
```

`sslmode=disable` 可接受，仅仅因为数据库只在 compose 网络上可达（其端口未发布）。任何其他数据库都需要 `sslmode=verify-full`。

## AWS ECS Fargate

`deploy/aws-ecs-task-definition.json` 是起始任务定义。替换每个 `REPLACE_*` 占位符，然后：

```bash
aws ecs register-task-definition \
  --cli-input-json file://deploy/aws-ecs-task-definition.json
```

- 给**任务角色** `bedrock:InvokeModel` 和 `bedrock:InvokeModelWithResponseStream` 权限，不设置 AWS 密钥。代理会从容器凭据端点获取该角色。
- 把 `CAVEMAN_AUTH_TOKEN` 放进 Secrets Manager 或 SSM，并从任务定义的 `secrets` 块引用，而不是 `environment`。用 `openssl rand -hex 32` 生成；已提交的任务定义不携带令牌值，只有一个带 `REPLACE_` 标记的 ARN，在你替换之前 `register-task-definition` 会失败。
- 中间件存储位于 RDS for PostgreSQL，从 `secrets` 引用：`CAVEMAN_MIDDLEWARE_DATABASE_URL`（带 `sslmode=verify-full`）、`CAVE_POSTGRES_CA_CERT`（[RDS CA 包](https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/UsingWithRDS.SSL.html) PEM，因为镜像只信任公共根）和 `CAVEMAN_MIDDLEWARE_ENCRYPTION_KEY`（`openssl rand -base64 32`）。
- `/data` 是任务存储，不是 EFS。它保存代理自己的花费行、恢复存储和日志，记录模式的代理路由不需要保留这些。**为什么不用 EFS：** 共享 EFS 卷上的代理 SQLite 文件在每次滚动部署时会被两个任务同时写入，而 SQLite 的 WAL 不跨主机工作。中间件放在 RDS 后，磁盘上没有共享内容，服务可以运行多个任务并用默认滚动设置部署。
- 如果你确实需要持久花费历史，就保留一个任务在 EFS 上，并把**服务**的 `deploymentConfiguration` 设为 `maximumPercent: 100`、`minimumHealthyPercent: 0`（旧任务在新任务启动前停止），`desiredCount` 为 1。此时部署会有短暂中断。
- **TLS 一路到任务。** 中间件请求携带工具结果，因此不得以明文穿过负载均衡器。任务定义运行代理自己的 TLS 监听器。一个短命的 `tls-files` 容器（busybox，按摘要固定）从 Secrets Manager 把证书和密钥写入任务本地卷，模式 0400、属主 uid 65532，成功之后代理才启动。把 PEM 文件存为两个 secret，然后替换其 `REPLACE_` ARN：
  ```bash
  aws secretsmanager create-secret --name caveman-proxy/tls-cert --secret-string file://tls.crt
  aws secretsmanager create-secret --name caveman-proxy/tls-key --secret-string file://tls.key
  ```
  ALB 不验证目标证书，因此私有 CA 或自签名证书可用。其目标组必须与任务以 HTTPS 通信，健康检查也包括：
  ```bash
  aws elbv2 create-target-group --name caveman-proxy --target-type ip \
    --protocol HTTPS --port 8787 --vpc-id <vpc-id> \
    --health-check-protocol HTTPS --health-check-path /health/ready
  ```
  ALB 自己的监听器也是 HTTPS，使用 ACM 证书。证书在任务启动时读取；要轮换，更新 secret 并强制新部署。
- 把 ALB 目标组健康检查指向 8787 端口上的 `/health/ready`。
- 在私有子网中运行服务。ALB 是开发者唯一能到达的监听器。
- 如果提供方流量通过带私有 DNS 的 VPC 端点离开，提供方主机名会解析为私有地址并被 SSRF 守卫阻止。允许该确切主机名：`CAVE_SSRF_ALLOWLIST=bedrock-runtime.<region>.amazonaws.com`。

## Kubernetes

`deploy/kubernetes.yaml` 包含一个 Secret、一个 PVC、单副本 Deployment、一个 Service 和一个 NetworkPolicy。要多个副本，请改用 `deploy/kubernetes-ha.yaml`（见[高可用](#高可用)）。

Secret 故意不携带 `CAVEMAN_AUTH_TOKEN` 或 `CAVEMAN_METRICS_TOKEN`：一个长到看起来像占位符的占位符，也长到足以通过校验并充当真实令牌。先创建它们，再应用文件——apply 会在令牌旁添加提供方密钥，而不动令牌：

```bash
kubectl create secret generic caveman-proxy -n <namespace> \
  --from-literal=CAVEMAN_AUTH_TOKEN="$(openssl rand -hex 32)" \
  --from-literal=CAVEMAN_METRICS_TOKEN="$(openssl rand -hex 32)"
```

NetworkPolicy 只允许带 `caveman-client: "true"` 标签的 Pod（也给 Prometheus 加标签），并只允许代理访问 DNS 和 HTTPS。EKS Pod Identity 还需要到 `169.254.170.23/32` 端口 80 的出口。

替换 Secret 中剩余的 `REPLACE_...` 提供方密钥，然后：

```bash
kubectl apply -n <namespace> -f deploy/kubernetes.yaml
```

Pod 以 uid 65532 和 `fsGroup: 65532` 运行，使 PVC 可写，探测 8787 上的 `/health/live` 和 `/health/ready`，并保持 `replicas: 1` 与 `strategy: Recreate`：ReadWriteOnce 卷上的 SQLite 只能有一个写入者，滚动更新会在同一数据库上启动新 Pod。PVC 为 5 Gi（见[容量规划](#容量规划)）。代理路由以 `record` 模式运行，中间件以 `compress` 模式运行（`CAVEMAN_MIDDLEWARE_MODE`）。见[状态与扩展](#状态与扩展)。

EKS 上的 Bedrock：不设置 AWS 密钥，给 ServiceAccount 角色：IRSA 注解 `eks.amazonaws.com/role-arn: arn:aws:iam::<account-id>:role/<role-name>`，或 EKS Pod Identity 关联。

## Google Cloud Run

```bash
openssl rand -hex 32 | gcloud secrets create caveman-token --data-file=-
gcloud run deploy caveman-proxy \
  --image ghcr.io/juliusbrussee/caveman-proxy:bin-v2.0.0 \
  --port 8787 --ingress internal --allow-unauthenticated --max-instances 1 \
  --set-secrets CAVEMAN_AUTH_TOKEN=caveman-token:latest,ANTHROPIC_API_KEY=anthropic-key:latest
```

`--allow-unauthenticated` 关闭 Cloud Run 自己的 IAM 检查：智能体用 `CAVEMAN_AUTH_TOKEN` 认证，而不是 Google 身份令牌。`--ingress internal` 把可达范围限制在你的 VPC。`--max-instances 1` 保持单一 SQLite 写入者。Cloud Run 的文件系统不持久：除非挂载卷，花费历史和恢复原文不会跨 revision 存活。对框架中间件，要么把 `CAVEMAN_MIDDLEWARE_DATABASE_URL` 设为 Cloud SQL for PostgreSQL（这也会解除中间件流量的一实例限制），要么设置 `CAVEMAN_MIDDLEWARE_EPHEMERAL=true`，使它不声称自己无法兑现的持久恢复。

## Fly.io

```bash
fly launch --image ghcr.io/juliusbrussee/caveman-proxy:bin-v2.0.0 \
  --internal-port 8787 --no-deploy
fly volumes create caveman_data --size 5
fly secrets set CAVEMAN_AUTH_TOKEN="$(openssl rand -hex 32)" ANTHROPIC_API_KEY=<anthropic-key>
fly deploy
```

部署前把挂载加入 `fly.toml`：

```toml
[[mounts]]
  source = "caveman_data"
  destination = "/data"
```

## 让开发者指向它

两个变量，然后照常运行命令：

```bash
export CAVE_GATEWAY_URL=http://caveman.internal:8787
export CAVE_API_KEY=<token>

caveman wrap claude      # 或：caveman claude
```

任何非回环的 `CAVE_GATEWAY_URL` 都会让 CLI 进入托管模式：它把 `CAVE_API_KEY` 注入被包装的智能体（对 Claude Code 是 `ANTHROPIC_AUTH_TOKEN`，即 `Authorization: Bearer <token>`），且不启动本地代理。

SDK 直接连接它：

```python Python
from openai import OpenAI
client = OpenAI(
    base_url="http://caveman.internal:8787/openai/v1",
    api_key="<token>",              # 以 Authorization: Bearer 传输
)
```

```typescript TypeScript
import Anthropic from "@anthropic-ai/sdk";
const client = new Anthropic({
  baseURL: "http://caveman.internal:8787",
  apiKey: "no-key-required",        // 使用服务器的 ANTHROPIC_API_KEY
  defaultHeaders: { "x-cave-api-key": "<token>" },
});
```

对任何无法添加自定义头的 OpenAI 协议客户端，仅 `Authorization: Bearer <token>` 就足够。如果你希望请求计入自己的账户而不是服务器的账户，请发送你自己的提供方密钥。

## 私有端点与出口

- `CAVE_SSRF_ALLOWLIST` 接受**确切**主机名或 `host:port`，逗号分隔。私有或回环上游在出现在其中之前被阻止；错误消息会点名要添加的条目。链路本地和云元数据地址在所有模式下都保持阻止，没有白名单例外。
- `CAVE_UPSTREAM_PROXY`（或 `caveman.yaml` 中的 `upstream_proxy:`）让提供方流量走出口代理。`env` 是默认值，遵循 `HTTPS_PROXY`/`NO_PROXY`。
- 当 TLS 检查代理重签提供方证书时，`CAVE_CA_BUNDLE`（或 `ca_bundle:`）添加私有根。

见 [/caveman/configuration](/caveman/configuration) 和 [/caveman/security-and-privacy](/caveman/security-and-privacy)。

## 状态与扩展

代理自身的状态是 `CAVEMAN_HOME` 下的 SQLite：花费记录、恢复存储和前缀缓存。**每个卷一个写入者。** 每个卷运行一个副本，或给每个团队自己的实例和卷。不要在共享卷后面水平扩展。如果你在一个地址后面运行多个实例，请把每个客户端一致地路由到其中一个实例，这样会话的恢复句柄保持可达。

框架中间件的存储是分开的，可以移到 Postgres，从而为中间件流量解除该限制；见[框架中间件](#框架中间件)。

`CAVEMAN_MODE=record` 是默认值，始终是字节安全的直通。`compress` 是节省模式。

## 框架中间件

同一个二进制服务 SDK 和中间件适配器调用的框架中间件 API（`/caveman/v1/middleware/*`）。它在应用自己的请求内压缩工具结果，并存储精确原文，以便模型取回。协议规范见 [middleware-protocol.md](https://github.com/JuliusBrussee/caveman/blob/main/docs/technical/middleware-protocol.md)。

`CAVEMAN_MIDDLEWARE_MODE`（或 `middleware.mode`）独立于代理路由设置其模式；未设置时跟随 `CAVEMAN_MODE`。随附的清单让代理路由运行在 `record`，中间件运行在 `compress`。

### 拓扑

| 拓扑 | 中间件存储 | 副本 | 需要亲和性 | 清单 |
| --- | --- | --- | --- | --- |
| 本地（`caveman start`） | `~/.caveman` 中的 SQLite | 1 | 不适用 | 无 |
| 单一共享服务 | 卷上的 SQLite | 恰好 1，`Recreate` | 无（一个副本） | `deploy/kubernetes.yaml`、compose |
| 每应用 Pod sidecar | Postgres，每应用一个 schema | 每 Pod 一个 | 无 | [下文配方](#sidecar) |
| 高可用 | Postgres | 2 个或更多，滚动更新 | 无 | `deploy/kubernetes-ha.yaml`、ECS 模板 |

**亲和性契约。** 使用 Postgres 时，任何副本都服务任何会话的任何请求：一个副本签发的句柄可以在任何其他副本上检索、继续和删除，因此普通轮询 Service 或负载均衡器是正确的。使用 SQLite 时只有一个副本，所以问题不存在。绝不要让两个副本指向同一个 SQLite 文件。

**持久性。** 当存储能在重启后存活时，capabilities 报告 `persistent: true`。卷上的 SQLite 和 Postgres 都如此。如果你在不具备该特性的存储上运行 SQLite（`emptyDir`、无卷的容器、Cloud Run 的文件系统），请设置 `CAVEMAN_MIDDLEWARE_EPHEMERAL=true`：运行时随后报告 `persistent: false` 且不压缩任何内容，因为重启中丢失的原文无法恢复。

### 高可用

`deploy/kubernetes-ha.yaml` 在 Service 后面运行两个副本，使用滚动更新（`maxUnavailable: 0`）、PodDisruptionBudget、NetworkPolicy、TLS 监听器、令牌映射身份和加密密钥，在 `RuntimeDefault` seccomp 配置下，secret 文件模式 0440（只能通过 `fsGroup` 读取）。其头部列出要先创建的四个 Secret；文件本身不携带 secret，因此 Pod 会等到 Secret 存在。它唯一的占位符是镜像摘要。

`CAVEMAN_MIDDLEWARE_DATABASE_URL` 选择 Postgres。它只从环境读取，因为它携带密码；`caveman.yaml` 中的 `middleware.database_url:` 键会在启动时被拒绝。连接走与 Caveman 其余部分相同的加固连接池。使用 `postgres://<user>:<password>@<host>:5432/<db>?sslmode=verify-full`：设置了 `CAVE_POSTGRES_CA_CERT` 或 `CAVE_POSTGRES_CA_CERT_FILE` 时（空值视为未设置）用其验证服务器证书，否则用系统根，这仅对由公共 CA 签名的数据库足够。使用 `CAVE_ENV=prod`（`deploy/kubernetes-ha.yaml` 如此设置）时只接受 `sslmode=verify-full`。没有它时，非回环主机上的数据库仍必须指明模式：缺少 `sslmode`（或 `prefer`/`allow`）会被拒绝，`disable`、`require` 或 `verify-ca` 只作为你显式的退出选项被接受，用于私有网络或 TLS sidecar。回环主机和 unix socket 接受任何模式。启动时无法到达 Postgres 的副本会退出（并重启），而不是在就绪探针后面提供错误。运行中的副本失去 Postgres 时，只要其提供方路由仍可服务就保持就绪（就绪正文说 `"middleware":"degraded"`，中间件路由返回错误）；只有没有 `CAVEMAN_AUTH_TOKEN`、仅提供中间件的副本会离开 Service。见[健康与指标](#健康与指标)。

表在连接的 schema 中创建（`search_path` 的第一项，可以在 URL 中设置：`...?search_path=caveman`）。迁移在启动时于咨询锁下运行，因此同时启动的副本会依次迁移，且迁移是幂等的。数据库角色首次启动需要该 schema 的 `CREATE`，之后只需普通读写：发现 schema 处于当前版本的副本不运行 DDL。升级到中间件 schema 版本更新的发布时，首次启动会迁移，因此那次启动再次需要 `CREATE`。要么在发布期间授予、之后撤销，要么在发布前用有 `CREATE` 的角色（例如 schema 所有者）启动一次新版本的单个副本。使用只读写角色时，新副本启动失败并重启；旧副本在 `maxUnavailable: 0` 下继续服务。

升级到中间件 schema 版本 3 时会在运行期间暂停对存储的写入：它最多等待 2 秒让在途写入完成，然后重新计数准入计数器。如果活跃写入者拖住它，副本会回滚并重试最多 60 秒，然后启动失败。

支持：PostgreSQL 14 或更高（在 17 上测试）。

多个副本保证：

- **每会话一个写入者。** 对一个会话的写入（优化、删除、回执）通过每会话咨询锁在副本间串行化，每个写入者在取得锁后重新读取，和 SQLite 的单写入者完全一样。并发首回合只发布一个替换；与删除竞争的回合绝不会复活已删除的会话。不同会话并行写入。
- **一个清扫者。** 过期清扫一次只在一个副本上运行，并跳过另一个事务正在写入或续期的会话；被跳过的行等到下一轮。
- **准入限制在副本间是近似的。** 每个副本检查已提交总量，因此同时准入的副本可能按在途量超出 `max_rows` / `max_bytes` / 每主体配额。`quota_requests_per_minute` 按副本计数：N 个副本最多准入 N 倍限制。
- **时钟。** 过期使用每个副本的时钟。让副本走 NTP；偏移会按偏移量移动过期时间。
- 数据库通过中止一个事务解决的锁冲突（死锁、序列化失败）返回 `409 identity_conflict`，客户端会重试。

连接池：每个副本同时最多运行 `queue_depth + retrieve_queue_depth`（默认 32）个中间件事务，外加清扫。池默认取 4 与 CPU 数的较大者；在 URL 中设置 `pool_max_conns`（例如 `&pool_max_conns=16`），并保持副本数 × `pool_max_conns` 低于服务器的 `max_connections`。在事务模式的 PgBouncer 后面，添加 `&default_query_exec_mode=exec`（咨询锁是事务作用域的，在那里可用）。

### Sidecar

每应用 Pod 一个运行时，让中间件调用留在回环上。一个应用的所有 Pod 共享一个 Postgres schema；给每个应用自己的 schema 和数据库角色，这样应用无法读取彼此的数据，即使每个 sidecar 都是开放的回环监听器：

```sql
CREATE ROLE caveman_billing LOGIN PASSWORD '<password>';
CREATE SCHEMA billing AUTHORIZATION caveman_billing;
```

加入应用的 Pod spec（Kubernetes 1.29+ 原生 sidecar；更旧的集群请将其设为普通容器）：

```yaml
initContainers:
  - name: caveman-middleware
    image: ghcr.io/juliusbrussee/caveman-proxy:bin-v2.0.0
    restartPolicy: Always
    env:
      # 仅回环：应用可达，其他都不可达。
      - name: CAVEMAN_LISTEN
        value: 127.0.0.1:8787
      - name: CAVEMAN_MODE
        value: record
      - name: CAVEMAN_MIDDLEWARE_MODE
        value: compress
      - name: CAVEMAN_MIDDLEWARE_DATABASE_URL # ...?sslmode=verify-full&search_path=billing
        valueFrom:
          secretKeyRef: {name: billing-caveman, key: database-url}
      - name: CAVEMAN_MIDDLEWARE_ENCRYPTION_KEY
        valueFrom:
          secretKeyRef: {name: billing-caveman, key: encryption-key}
    volumeMounts:
      - name: caveman-data
        mountPath: /data
    securityContext:
      runAsNonRoot: true
      runAsUser: 65532
      readOnlyRootFilesystem: true
      allowPrivilegeEscalation: false
      capabilities:
        drop: ["ALL"]
    resources:
      requests: {cpu: 100m, memory: 128Mi}
      limits: {cpu: "1", memory: 512Mi}
volumes:
  - name: caveman-data
    emptyDir: {}
```

应用把 SDK 指向 `http://127.0.0.1:8787`。kubelet 无法探测回环监听器，因此 sidecar 没有探针；在它应答之前，SDK 会把请求未压缩地直通。

### 身份

每个中间件路由都会认证，包括 `capabilities`，服务器仅凭凭据决定调用者是谁。调用者的**主体**拥有它创建的每个会话：其他主体访问其句柄会得到 `404 not_found`，即使命名空间和会话名相同。其允许的**命名空间**在每条路由上检查，包括 `sessions/delete` 和 `retrieve`，任何其他命名空间中的作用域在读取任何内容之前得到 `403 forbidden_namespace`。

四种来源，按此顺序检查：

1. **共享令牌**（`CAVEMAN_AUTH_TOKEN`）：主体 `single_operator`，所有命名空间。现有部署行为完全不变。
2. **令牌映射**（`CAVEMAN_MIDDLEWARE_TOKEN_MAP_FILE` 或 `middleware.token_map_file`）：令牌的 SHA-256 哈希映射到主体。
3. **OIDC / JWT bearer**（`middleware.oidc`）。
4. **客户端证书**（mTLS），当 [TLS 监听器](#tls)有 `CAVEMAN_TLS_CLIENT_CA_FILE` 时。

存在 bearer（`Authorization: Bearer`，或静态令牌的 `x-cave-api-key`）时由它决定；否则由经验证的客户端证书决定；否则请求得到 `401`。四种都未配置时，回环监听器像以往一样把每个调用者当作 `single_operator`。配置四种中的任何一种都使非回环监听器合法。

**主体名携带其来源。** 名称逐字节比较，不做大小写折叠，任何来源都不能产生另一个来源的名称。因此，拼出令牌主体名称的 JWT subject 或证书仍是不同主体，有自己的会话：

| 来源 | 主体名 | 示例 |
| --- | --- | --- |
| 共享令牌 | `single_operator` |  |
| 令牌映射 | 条目的 `name` | `team-a` |
| OIDC | `oidc:<issuer>#<claim>`，`issuer` 与配置完全一致 | `oidc:https://login.example.com/#svc-a` |
| 证书，URI SAN | `mtls:uri:<第一个 URI SAN，按签发值>` | `mtls:uri:spiffe://example.org/ns/ci/sa/agent` |
| 证书，DNS SAN | `mtls:dns:<第一个 DNS SAN>`（没有 URI SAN 时） | `mtls:dns:agent.internal` |
| 证书，CN | `mtls:cn:<subject CN>`，仅在 `CAVEMAN_TLS_CLIENT_CN_FALLBACK=true` 时 | `mtls:cn:build-agent` |

**令牌映射。** YAML（JSON 也可解析）。只存储哈希；未知键是错误。

```yaml
principals:
  - name: team-a
    # 通配：* 匹配任意字符序列，包含 /。缺省：无命名空间。
    namespaces: ["team-a", "team-a/*"]
    # 每个令牌的 sha256，十六进制。轮换期间可有两个条目。
    token_sha256:
      - 3f79bb7b435b05321651daefd374cdc681dc06faa65e374e38337b88ca046dea
    # 可选的运行时级值覆盖；0 或缺省保持原值。
    quota:
      rows: 200000
      bytes: 134217728
      requests_per_minute: 1200
  # OIDC 或证书主体，用其来源前缀命名：
  # 只允许 namespaces 和 quota，绝不允许 token_sha256。
  - name: "mtls:uri:spiffe://example.org/ns/ci/sa/agent"
    namespaces: ["ci/*"]
  - name: "oidc:https://login.example.com/#svc-a"
    namespaces: ["svc-a/*"]
```

名为 `oidc:...` 或 `mtls:...` 但列出 `token_sha256`，或前缀格式错误（`mtls:` 后必须是 `uri:`、`dns:` 或 `cn:`；`oidc:` 需要 `<issuer>#<claim>`）的条目会导致加载失败。没有前缀且没有 `token_sha256` 的条目不匹配任何调用者，并在加载时记录警告。

创建令牌及其哈希：

```bash
TOKEN=$(openssl rand -hex 32)
printf %s "$TOKEN" | sha256sum
```

**无中断轮换：** 把新哈希加在旧哈希旁，分发新令牌，然后删除旧哈希。文件变化时重新读取（每 10 秒检查），并在 `SIGHUP` 时立即读取。在 Kubernetes 上，代理只有在 kubelet 刷新挂载卷之后才会看到 Secret 编辑，这取决于其同步周期和缓存 TTL：通常 1-2 分钟，`SIGHUP` 无法加速。要立即撤销令牌，编辑 Secret 后重启 Pod（`kubectl rollout restart deployment/caveman-proxy-ha`）；新 Pod 挂载当前版本。无法再解析的文件会被记录并忽略：上一个映射继续生效，**包括你打算撤销的令牌**。它每 10 秒重试一次，并计入 `caveman_identity_reload_failures_total`；请对该计数器告警（见[健康与指标](#健康与指标)）。

**OIDC。** 在 `caveman.yaml` 中，或作为 `CAVEMAN_MIDDLEWARE_OIDC_<KEY>` 变量（`ALGORITHMS` 逗号分隔）：

```yaml
middleware:
  oidc:
    issuer: https://login.example.com/
    audience: caveman-middleware
    jwks_url: https://login.example.com/.well-known/jwks.json  # 仅 https
    algorithms: [RS256, ES256]       # 默认两者；不接受其他
    clock_skew_seconds: 60           # 默认 60
    principal_claim: sub             # 默认 sub
    namespaces_claim: caveman_namespaces  # 可选：数组或空格分隔字符串
```

令牌必须携带 `kid`、`exp`、精确的 `iss`，以及 `aud` 中的 audience。`alg: none`、HMAC 算法、未知 `crit` 头，以及类型与头部算法不匹配的密钥都会被拒绝。小于 2048 位的 RSA 密钥被忽略。密钥集缓存一小时；带未知 `kid` 的令牌触发一次重新获取，最多每 10 秒一次，获取失败保留旧密钥。重新获取绝不阻塞 `kid` 已知的令牌，并发的未知 `kid` 共享一次获取。`jwks_url` 重定向到非 https 会被拒绝。issuer 不得包含 `#`。没有 `namespaces_claim`（或令牌缺少该 claim）时，命名空间和配额来自名为 `oidc:<issuer>#<claim>` 的令牌映射条目。

**mTLS。** 使用 `CAVEMAN_TLS_CLIENT_CA_FILE` 时，能对该 CA 验证的客户端证书从第一个 URI SAN 命名主体，否则从第一个 DNS SAN（见上表）。subject CN 只在 `CAVEMAN_TLS_CLIENT_CN_FALLBACK=true`（`tls.client_cn_fallback`）时计入；默认关闭，因为 CN 是自由文本，许多 CA 填得漫不经心。命名空间和配额来自该名称的令牌映射条目；没有条目时主体不能使用任何命名空间。没有证书的客户端仍可连接并使用 bearer。

字面为 `single_operator` 的 JWT subject 或证书名会被拒绝。令牌映射可以定义 `single_operator`，把共享令牌的会话移到可轮换令牌后面。

**提供方路由不变。** 令牌映射、OIDC 和 mTLS 只适用于中间件路由。提供方路由（`/v1/messages`、`/openai/...`）只接受 `CAVEMAN_AUTH_TOKEN`，因为那里的调用者花的是服务器的提供方密钥，即操作者的共享权限。没有 `CAVEMAN_AUTH_TOKEN` 的非回环监听器上，提供方路由拒绝每个请求，因此仅由令牌映射认证的副本只提供中间件，不提供别的。

配置了令牌映射、OIDC 或 mTLS 时，capabilities 文档报告 `trust_mode: resolver`，否则为 `single_operator`。

**审计。** 每个中间件请求写一行 JSON 日志，包含路由、状态、错误码、主体、认证方式（`auth`：`open`、`token`、`token_map`、`oidc`、`mtls`）、作用域和句柄的截断哈希、大小和延迟。绝不包含内容、凭据或原始作用域值。

### 静态加密

`CAVEMAN_MIDDLEWARE_ENCRYPTION_KEY`（逗号分隔）或 `CAVEMAN_MIDDLEWARE_ENCRYPTION_KEY_FILE`（每行一个）持有 base64 32 字节密钥；用 `openssl rand -base64 32` 生成。原文用第一个密钥以 AES-256-GCM 密封，绑定到其会话，任何列出的密钥都可打开。没有密钥时，原文依赖文件或数据库权限。无法解析的密钥会停止启动，而不是存储明文。密钥在启动时读取。

多副本轮换需要三次发布，确保没有副本遇到它不持有的密钥：

1. 在各处把新密钥加在**第二位**。每个副本现在都能打开它；所有副本仍用旧密钥密封。
2. 把新密钥移到**第一位**。新原文用它密封。
3. 经过 `max_retention_seconds`（默认 7 天）后，不再有旧密钥密封的原文；删除旧密钥。

把密钥与数据库分开备份。恢复的数据库没有密钥时，对每个密封原文返回 `recovery_unavailable`。

向已存有明文原文的存储添加密钥：配置密钥后，那些原文被拒绝（`recovery_unavailable`，计入 `caveman_middleware_plaintext_originals_total{outcome="refused"}`）。设置 `middleware.allow_plaintext_originals: true`（`CAVEMAN_MIDDLEWARE_ALLOW_PLAINTEXT_ORIGINALS=true`）使它们保持可读，然后在添加密钥后经过 `max_retention_seconds` 再移除该设置。

### 保留

| 键（`middleware.*`，或 `CAVEMAN_MIDDLEWARE_<KEY>`） | 默认 | 含义 |
| --- | --- | --- |
| `retention_seconds` | 86400 | 会话在最后一次使用后存活这么久 |
| `max_retention_seconds` | 604800 | 从创建起的硬上限，无论使用情况 |

过期或删除的会话在下一轮清扫（每分钟）时丢失原文、替换文本、计划和回执。仅元数据的墓碑再保留 7 天，因此对会话的新回合得到 `410 expired` 或 `410 deleted`，而不是静默重新开始，之后被移除。`sessions/delete` 立即删除会话原文并报告 `originals_deleted: true`；其句柄在这 7 天内返回 `410 deleted`。

### 容量规划

| 设置 | 默认 | 覆盖 |
| --- | --- | --- |
| `max_bytes` | 576 MiB | 中间件存储准入的载荷：原文、替换、清单、计划、回执 |
| `max_rows` | 1,000,000 | 中间件存储准入的行 |
| `quota_bytes` / `quota_rows` | 有令牌映射、OIDC 或 mTLS 时为 `max_bytes` / `max_rows` 的四分之一；单一共享令牌时为无 | 同上，按主体；令牌映射可按主体覆盖 |
| `principal_in_flight` | 有令牌映射、OIDC 或 mTLS 时为各队列的一半；单一共享令牌时无界 | 一个主体在每个请求队列（`queue_depth`、`retrieve_queue_depth`）中可占的槽位；其他请求等待自己的槽位 |

达到限制时，优化以 `capacity` 决策应答（请求未压缩直通），而存储原文的检索继续工作。存储在 `/metrics` 中报告用量。

对**卷上的 SQLite**，请为两个有上限的存储加上无上限部分规划：576 MiB 中间件载荷、代理恢复存储（512 MiB，`CAVEMAN_CCR_MAX_BYTES`）、SQLite 索引、空闲页和预写日志、花费数据库（每个代理请求一行元数据，从无上限）以及 32 MiB 轮换的 `proxy.log`。`deploy/kubernetes.yaml` 申请 5 Gi；随上限一起提高，并在卷超过 80% 时告警。

对 **Postgres**，中间件表最多持有 `max_bytes` 载荷，加上索引和 autovacuum 之间的膨胀；请至少配置 `max_bytes` 的两倍。每个副本的 `/data` 随后只保存代理自身状态（HA 清单中 `sizeLimit: 2Gi`）。

### 备份与恢复

- **SQLite：** 缩容到零（或停止容器），从卷复制 `caveman.db`（以及存在时的 `caveman.db-wal`），或做卷快照，然后重新扩容。镜像没有 shell 或 `sqlite3`，因此请从挂载该卷的辅助 Pod 复制。
- **Postgres：** 使用你数据库的备份（schema 的 `pg_dump` 或托管快照）。恢复会把会话回滚到备份时点：之后创建的会话消失，其句柄返回 `404`。
- 两种方式都要单独备份加密密钥（见上）。

### TLS

设置 `CAVEMAN_TLS_CERT_FILE` 和 `CAVEMAN_TLS_KEY_FILE`（或 `caveman.yaml` 中的 `tls.cert_file` / `tls.key_file`），监听器即使用 TLS 1.2 或更高，TLS 1.2 中只启用前向保密 AEAD 密码套件。文件变化时重新读取（每 10 秒检查）并在 `SIGHUP` 时读取，因此续期证书无需重启即生效；无法再加载的文件会被记录，当前证书保留。`CAVEMAN_TLS_CLIENT_CA_FILE` 增加客户端证书验证（见[身份](#身份)）。客户端证书在每个请求上都对当前生效的客户端 CA 检查，而不仅在握手时，因此替换 CA 文件会在旧 CA 下建立的 keep-alive 连接的下一个请求时切断它们（`401`）。

没有这些时，代理使用明文 HTTP：在它前面的负载均衡器、ingress 或服务网格终止 TLS，并让监听器留在私有网络内。探针可以对 TLS 监听器使用 `scheme: HTTPS`；kubelet 不验证证书。

## 健康与指标

| 路径 | 用途 |
| --- | --- |
| `GET /health/live` | 进程存活 |
| `GET /health/ready` | 可服务。正文的 `middleware` 为 `ok`、`unavailable`（无运行时）或 `degraded`（存储无法写入——SQLite：写事务；Postgres：主库可达且可写）。degraded 中间件只在不提供其他服务的监听器上返回 `503`（非回环、无 `CAVEMAN_AUTH_TOKEN`，因此提供方路由拒绝每个请求）；否则就绪保持 `200`，使数据库故障不会连带拖垮提供方推理 |
| `GET /metrics` | Prometheus 文本；设置 `CAVEMAN_METRICS_TOKEN` 时受其门控 |
| `POST /caveman/keepalive` | 旧 CLI 的空操作信标；不改变任何内容 |

健康路径免认证。`/metrics` 也是，除非设置了 `CAVEMAN_METRICS_TOKEN`：那时需要 `Authorization: Bearer <token>`。不要公开暴露其中任何一个。在回环监听器上，`/health/live` 还携带本地 CLI 用来匹配运行状态文件的 `X-Caveman-Instance` 头；共享监听器不发布该头，它在任何情况下都不认证入站请求。

指标：`cave_proxy_inflight_requests`、`cave_proxy_unauthorized_total`，以及中间件的 `caveman_middleware_requests_total`（路由、状态、代码）、`caveman_middleware_decisions_total`、`caveman_middleware_request_duration_seconds`、`caveman_middleware_unauthorized_total`、`caveman_middleware_queue_depth` / `_capacity`，以及 `caveman_middleware_store_rows` / `_bytes` / `_limit`。使用令牌映射或 TLS 监听器时，`caveman_identity_reload_failures_total{source}` 统计失败的重新加载，`caveman_identity_reload_last_success_timestamp_seconds{source}` 是当前生效配置的加载时间（进程启动或最后一次成功重载）；`source` 为 `token_map` 或 `tls`。

失败的重载保留上一个令牌映射，因此无法解析的撤销会让被撤销的令牌继续工作。坏文件每 10 秒重试，因此直到文件修复计数器持续上升。请对其分页告警：

```yaml
- alert: CavemanIdentityReloadFailing
  expr: increase(caveman_identity_reload_failures_total[5m]) > 0
- alert: CavemanTokenRotationNotApplied   # 在时间 T 轮换之后
  expr: caveman_identity_reload_last_success_timestamp_seconds{source="token_map"} < <T>
```

每个被拒绝的请求都会增加 `cave_proxy_unauthorized_total` 并写一条 `inbound token rejected` 警告，包含请求路径和调用方主机——绝不包含出示的令牌。请对该计数器告警：这是有人在猜凭据的唯一信号。也请对 `caveman_middleware_requests_total` 中的 `code="forbidden_namespace"` 告警：有主体在请求另一个团队的会话。

## 本版本的限制

- 订阅和 OAuth 登录（Claude Pro/Max、ChatGPT）无法通过令牌认证的共享代理工作：wrap 会把共享令牌发送到 OAuth bearer 应在的位置。共享代理是 BYOK / API 密钥路径，或 Bedrock 角色路径。
- 不支持托管 Gemini CLI 路由——CLI 无法同时发送独立的 Caveman 凭据和上游凭据，`caveman wrap gemini` 会拒绝。
- 在 `compress` 模式下，服务器上不要设置 `CAVEMAN_RECOVERY`：恢复随后由代理自己的检索循环提供，它只对 API 密钥流量、非流式请求、受支持路由运行——其他一切原样转发。本地 `caveman wrap` 安装的 MCP 恢复工具读取本地存储，无法访问远程存储。

## 迁移说明

**主体名现在携带其来源**（运行时 `bin-v2.0.0`）。此前，JWT subject 或证书名与令牌映射主体共享一个命名空间，因此 `CN=team-a` 的证书或 `sub=team-a` 的 JWT 可以访问令牌映射主体 `team-a` 的会话。现在 OIDC 和证书主体命名为 `oidc:<issuer>#<claim>` 和 `mtls:{uri,dns,cn}:<name>`（见[身份](#身份)）。如果你运行带 OIDC 或 mTLS 的预发布构建，请在升级前修改令牌映射：

1. 重命名每个配置 OIDC 或证书主体的条目：
   | 之前 | 之后 |
   | --- | --- |
   | `name: spiffe://example.org/ns/ci/sa/agent`（URI SAN） | `name: "mtls:uri:spiffe://example.org/ns/ci/sa/agent"` |
   | `name: agent.internal`（DNS SAN） | `name: "mtls:dns:agent.internal"` |
   | `name: build-agent`（subject CN） | `name: "mtls:cn:build-agent"`，并设置 `CAVEMAN_TLS_CLIENT_CN_FALLBACK=true` |
   | `name: svc-a`（JWT `sub`） | `name: "oidc:<middleware.oidc.issuer>#svc-a"`，例如 `"oidc:https://login.example.com/#svc-a"` |

   请给名称加引号，并逐字节使用配置的 issuer，包括末尾斜杠。
2. 从这些重命名条目中移除任何 `token_sha256`；现在存在它会导致加载失败。需要相同命名空间的令牌持有者获得自己无前缀的条目。
3. URI SAN 仅大小写不同的证书（例如 `SPIFFE://`）不再匹配该条目；名称逐字节比较。
4. 升级前由 OIDC 或证书主体创建的会话属于旧名称。它们返回 `404` 并按正常保留过期；不会被迁移。

忘记重命名的条目会 fail closed：其调用者得到 `403 forbidden_namespace`，加载日志记录 `token map principal has no token_sha256 and matches no caller` 及该条目名称。

**清单。** `deploy/kubernetes.yaml` 现在有 NetworkPolicy：给客户端 Pod（和 Prometheus）加 `caveman-client: "true"` 标签，并把 `CAVEMAN_METRICS_TOKEN` 加入 `caveman-proxy` Secret。ECS 任务定义现在与任务之间使用 TLS：创建 `caveman-proxy/tls-cert` 和 `caveman-proxy/tls-key` secret，并把 ALB 目标组切换为 HTTPS（见 [AWS ECS Fargate](#aws-ecs-fargate)）。

## 检查清单

1. `CAVEMAN_AUTH_TOKEN` 用 `openssl rand -hex 32` 生成，从 secret 存储设置，16+ 字符，不在 YAML 中；或使用每团队一个主体的令牌映射。
2. 监听器位于私有网络内，使用 TLS 监听器或在它前面终止 TLS。
3. 提供方密钥在服务器上，或使用完全无密钥的 AWS 角色。
4. `/data` 在 uid 65532 拥有的持久卷上，或中间件存储在 Postgres 中。
5. 每个 SQLite 卷一个副本；Postgres 可任意数量。
6. 健康检查指向 `/health/ready`；`/metrics` 由 `CAVEMAN_METRICS_TOKEN` 门控或不可公开访问。
7. 只为实际使用的私有端点添加 `CAVE_SSRF_ALLOWLIST` 条目。
8. 中间件原文的加密密钥，与数据分开备份。
9. 镜像按摘要固定到 `bin-v*` 发布（中间件身份、TLS 和 Postgres 存储需要 `bin-v2.0.0` 或更新），不用 `:latest`。
10. 对 `caveman_identity_reload_failures_total` 设置告警。
