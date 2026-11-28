# Caveman 架构：本地运行时与请求流

> 了解 Caveman 本地运行时的进程、存储和失败行为如何协同压缩上下文，同时保持提供方流量的正确性。

Caveman 的本地运行时是一组小进程，通过有文档记录的文件、stdio、回环 HTTP 和模型上下文协议（MCP）连接。每个进程掌管一个边界，因此失败时可以回退，而不是编造结果。本页说明请求路径、进程、存储布局、引擎边界、恢复路径和失败行为。

## 本地请求路径

代理是一次 base-URL 替换。智能体代码和提供方请求格式保持不变。提供方适配器匹配允许的路由，保留或解析凭据，检查请求体，应用已启用的转换，转发上游，解析用量，并写入本地行。

```mermaid
flowchart TD
    A["现有编码智能体或提供方 SDK"] -->|"提供方请求"| P["回环上的 caveman-proxy"]
    P --> R["提供方路由与凭据映射"]
    R --> E["Caveman Engine"]
    E --> C["CCR SQLite 存储"]
    E -->|"原始或可恢复转换"| R
    R --> U["所选模型提供方"]
    U -->|"响应与用量计数"| P
    P --> D["本地用量 SQLite 存储"]
    P --> A
    M["智能体内的 caveman-mcp"] -->|"检索句柄"| C
```

## 进程

| 进程 | 传输 | 职责 |
| --- | --- | --- |
| `caveman` | 终端 | 安装、配置、启动和检查 |
| `caveman-proxy` | 回环 HTTP | 提供方路由、转换、用量捕获、本地原生运行时 |
| `caveman-engine` | stdin/stdout CLI | 直接压缩、检测、恢复、TOON、Pixel 和 eval 命令 |
| `caveman-mcp` | 基于 stdio 的 MCP | 智能体内的五个引擎工具 |
| `cavemem` | CLI 或基于 stdio 的 MCP | 持久记忆与排序召回 |
| `caveman-browse` | 基于 stdio 的 MCP 加 Chrome DevTools Protocol | 无障碍快照与浏览器操作 |
| `caveman-shrink` | stdin/stdout CLI | 工具目录压缩与恢复 |

JavaScript CLI 通过显式的 `CAVEMAN_*_BIN` 覆盖、然后是 `PATH`、再是 `~/.caveman/bin` 定位二进制。缺失的二进制只会禁用它们驱动的命令。wrap 更严格：把智能体指向不存在的代理会破坏路由，因此交互式运行会提供直接启动，非交互调用方必须确保代理正在运行。

## 存储

默认本地状态位于 `~/.caveman` 下：

| 路径 | 内容 |
| --- | --- |
| `bin/` | 已验证的配套二进制 |
| `caveman.db` | 本地请求用量、前缀替换缓存、trial 和 learn 数据 |
| `ccr.db` | 确切恢复载荷和类型化工作记忆对象 |
| `caveman.yaml` | 代理模式；回环监听；提供方端点；优化器开关 |
| `receipts/` | 产生时的本地原生智能体运行回执 |

互联 CLI 状态使用 `~/.caveman-cloud`。凭据在可用时使用 macOS Keychain，并有仅属主可读的文件回退。配置存储指针和非密钥设置。删除和权限细节见[安全与隐私](/caveman/security-and-privacy)。

## 引擎边界

引擎暴露四个稳定操作：

- `Compress`：检测、路由、转换、计数并持久化恢复
- `Retrieve`：按句柄返回确切的原始字节
- `Detect`：确定性地对载荷分类
- `Stats`：聚合 CCR 存储的行

`Simulate` 运行相同的检测器和压缩器但不存储字节，然后报告真实压缩是否需要 CCR。它的估算不能授权实时转换。

压缩器是纯字节转换，不能访问网络、存储或 token 账目。引擎在每个压缩器周围提供这些控制。

## 恢复路径

非流式 API key 请求在受支持时可以使用代理侧处理。流式和订阅认证的智能体会话需要智能体侧的 MCP 恢复路径。在宣传该路径之前，CLI 会检查 `caveman-mcp` 是否存在并为所选智能体安装。

被转换的块会成为后续请求前缀的一部分。Caveman 存储确定性的原文到替换映射，使同一源块在后续回合产生相同的替换字节。替换缓存未命中或写入失败时返回原始字节。

## 智能体原生事件

受支持的宿主集成可以把生命周期事件发送到本地代理拥有的、仅用户可访问的 Unix socket 或 Windows 命名管道。原生运行时归一化事件、记录任务契约和决策，并可以把大型工具输出移入类型化 CCR 对象。

会话标记是本地关联数据。代理在提供方捕获和转发之前校验并移除它们。无效或含义不明的关联不会产生绑定。

## 失败行为

本地数据路径失败时优先保证提供方流量正确：

| 失败 | 行为 |
| --- | --- |
| 未知运行时模式 | 使用 `record` |
| 未知路由 | 返回 404 |
| 转换输入格式错误 | 转发原始请求体 |
| 转换输出没有更小 | 转发原始请求体 |
| CCR 不可用或已满 | 转发原始请求体；不发布句柄 |
| 不支持的提供方/模型转换 | 转发原始请求体 |
| 未知安全类别 | 不运行转换 |
| 缺少提供方价格 | 标记为无定价；不猜测 |
| 需要恢复 MCP 的路径缺少它 | 该路径保持不压缩 |
| 代理端口上有外部进程 | 不重启也不信任它 |

提供方错误仍以提供方错误到达调用方。转换失败不会变成合成的成功或客户端解析错误。

## 源码地图

- 引擎：[`engine/`](https://github.com/JuliusBrussee/caveman/blob/main/engine/)
- 本地代理与适配器：[`proxy/`](https://github.com/JuliusBrussee/caveman/blob/main/proxy/)
- CLI：[`packages/cli/`](https://github.com/JuliusBrussee/caveman/blob/main/packages/cli/)
- 恢复 MCP：[`mcp/`](https://github.com/JuliusBrussee/caveman/blob/main/mcp/)
- 记忆：[`mem/`](https://github.com/JuliusBrussee/caveman/blob/main/mem/)
- 浏览器：[`browse/`](https://github.com/JuliusBrussee/caveman/blob/main/browse/)
- 工具目录压缩器：[`shrink/`](https://github.com/JuliusBrussee/caveman/blob/main/shrink/)
- 智能体配置：[`agents/profiles/`](https://github.com/JuliusBrussee/caveman/blob/main/agents/profiles/)
- 公开 schema：[`packages/shared/contracts/`](https://github.com/JuliusBrussee/caveman/blob/main/packages/shared/contracts/)
