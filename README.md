# Mavericreate AI Infra — 零基础交互指南（12 章）

> 系统拆解 AI 基础设施的量化分析与系统设计，部署地址：[https://mavericreate.top/ai-infra/](https://mavericreate.top/ai-infra/)。

- 返回 AI 学科总门户：[mavericreate.top/ai/](https://mavericreate.top/ai/)
- 个人主页：[mavericreate.top](https://mavericreate.top/)
- 上游前置：[llm-explainer](https://mavericreate.top/llm-explainer/)（7 章）
- 参考原书：[bojieli/ai-infra-book《深入理解 AI Infra：量化分析与系统设计》](https://github.com/bojieli/ai-infra-book)

## 12 章交互课程目录

| 幕次 | 章节 | 核心主题 |
| --- | --- | --- |
| **Part 01 · 模型与负载** | `01` 初识 AI Infra | 容量预算、Roofline 拐点、双层硬件图解、Amdahl 定律与 RTX PRO 6000 校准 |
| **Part 01 · 模型与负载** | `02` 模型架构 | Qwen3-8B 算力拆账、KV Cache 967× 膨胀、五种架构对比与 MoE 路由 |
| **Part 01 · 模型与负载** | `03` 推理与训练负载 | 流体排队积压、Agent `GiB·s` 面积、VLM EC、训练 `6ND/18B` 与过度训练 `Q*` |
| **Part 02 · 芯片与集群** | `04` 加速器架构 | `42.3×` 能耗梯、MXFP4、Little 定律多槽流水、双裸片判据与 ASIC 回本 |
| **Part 02 · 芯片与集群** | `05` 算子与运行时 | SM 占用率、Bank 冲突 XOR Swizzle、算子融合、Online Softmax 与 CUDA Graph |
| **Part 02 · 芯片与集群** | `06` 超节点 | 六维嵌套并行、Ring/Tree AllReduce、Zig-Zag CP、UB 563× 状态压缩 |
| **Part 02 · 芯片与集群** | `07` 数据中心网络 | Clos 多轨拓扑、RDMA/UB 三重墙、PFC+DCQCN、Packet Spraying 与 Young-Daly |
| **Part 03 · 训推与部署** | `08` 推理优化 | 连续批处理/分块、PagedAttention、KV 压缩卸载、推测解码与 Goodput |
| **Part 03 · 训推与部署** | `09` 分布式推理 | 异构 PD 分离、AF CPU/GPU 拐点、大 EP Skew、四级 KV 预加载与排空选型 |
| **Part 03 · 训推与部署** | `10` 训练系统 | 临界 batch size、ZeRO/FSDP、卸载转换拐点、流水调度、容错抖动与 RL 异步 |
| **Part 03 · 训推与部署** | `11` 资源调度与运行环境 | 任务内存-时间面积、沙箱加载与预热、碎片整理、双交点路由与重试成本树 |
| **Part 03 · 训推与部署** | `12` 端边云协同 | 手机 LPDDR5X 下界、视觉特征膨胀、BBR+FEC、OFDM 空口与 20 轮端边云决选 |

## 工程与验收

- **离线 KaTeX + `FormulaFlow` 三积木**：全站公式均使用本地打包的 KaTeX 离线渲染，无外部字体依赖。
- **静态审计与构建**：

```bash
npm install
node scripts/audit.mjs
npm run build
npm run preview
```

## GitHub Pages 部署

仓库内置 `.github/workflows/deploy.yml` 与 `vite.config.js`（`base: './'`），在 **Settings → Pages** 选择 **GitHub Actions** 后推送到 `main` 即可自动部署至 `https://mavericreate.top/ai-infra/`。
