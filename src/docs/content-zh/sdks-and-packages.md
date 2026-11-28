# Caveman SDK 与面向开发者的包

> 了解 Caveman 的 TypeScript、Python SDK、共享契约、提供方目录和基准工具。学习如何安装、构建并集成驱动本地压缩与中间件工作流的包。

Caveman 把开发者接口以独立包的形式分发，覆盖应用集成、schema、评估和框架适配器。本页说明这些包如何组合、各自覆盖什么，以及如何构建和测试它们。

## TypeScript 与 Python SDK

TypeScript SDK 位于 `packages/sdk/typescript`，Python SDK 位于 `packages/sdk/python`。两者实现同一组高层操作：

- 创建 Caveman 客户端
- 配置提供方调用
- 定义、延迟和搜索工具
- 压缩符合条件的上下文
- 由上下文片段组装请求
- 创建和消费上下文包
- 发出 trace 和 OpenTelemetry 数据
- 应用运行时策略

字段名与 `/sdk/v1/*` 请求契约在两种语言间保持一致。只有实现、schema 和测试在两边都对齐，契约变更才算完成。

安装 TypeScript SDK：

```bash
npm install @caveman-ai/sdk
```

安装 Python SDK：

```bash
pip install caveman-sdk
```

构建并测试 TypeScript 包：

```bash
pnpm --dir packages/sdk/typescript build
pnpm --dir packages/sdk/typescript test
```

测试 Python 包：

```bash
python -m pytest -q packages/sdk/python
```

> **注意：** 两个 SDK 都不会猜测未知模型的成本。未知定价保持为零，并明确标记为 `unpriced`。

## 共享契约

`packages/shared/contracts` 存放 JSON Schema 线格式契约。当前 schema 集覆盖：

- 适配器一致性与智能体运行回执
- 缓存守卫与规范 span
- Cave 构建与 Cave Plan
- 上下文中介表示
- 持续改进报告
- 评估用例与评分器注册表
- harness 事件与策略
- 实践（Practices）
- 转换能力与 trace

请通过包脚本生成和校验产物，不要单独编辑生成结果。

## 提供方目录

`shared/provider-catalog` 存放带日期的公开标价记录，以及用于本地估算的生成目录产物。不支持的模型返回零价格并附带 `unpriced` 标记。该目录不代表发票数据。

目录更新需要源日期、提供方单位语义、生成产物刷新和测试。标价小计与真实计费的关系见[账目与证据](/caveman/accounting-and-evidence)。

## 基准工具

`packages/subagent-tax` 在不向提供方发请求的情况下测量本地上下文与委派夹具。它的输出是针对确切夹具和反事实实现的基准证据，不是通用的节省声明。

## 包发布模型

注册表中的包通过带作用域的 workflow 输入独立发布，而原生二进制使用单独的签名流程。详情见 [`PACKAGE_RELEASES.md`](https://github.com/JuliusBrussee/caveman/blob/main/PACKAGE_RELEASES.md) 和[安装](/caveman/installation)。
