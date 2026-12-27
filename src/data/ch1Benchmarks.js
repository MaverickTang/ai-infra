/**
 * Verified hardware & model benchmarks for Chapter 1 (初识 AI Infra).
 * Strictly aligned with 《深入理解 AI Infra》 Ch1 & user's 01前言与第一章.md.
 *
 * Unit convention:
 * - Hardware capacity (M_cap) & bandwidth (β) use decimal SI units: 1 GB = 10^9 B, 1 TB/s = 10^12 B/s.
 * - Tensor/KV allocations use binary IEC units: 1 KiB = 1024 B, 1 MiB = 1024^2 B, 1 GiB = 1024^3 B.
 * - Every calculation converts to raw Bytes first before dividing by 10^9 (GB) or 1024^3 (GiB).
 */

export const GB = 1e9;
export const TB = 1e12;
export const KiB = 1024;
export const MiB = 1024 ** 2;
export const GiB = 1024 ** 3;

export const GPUS = {
  h100: {
    id: 'h100',
    name: 'H100 SXM',
    short: 'H100 SXM',
    arch: 'Hopper',
    tier: '数据中心主力',
    capGB: 80,
    bwGBs: 3350, // 3.35 TB/s
    piTflops: 989.4, // BF16 dense, FP32 accumulate
    piNote: 'BF16 稠密峰值（FP32 累加）',
    tone: '#d4735e',
  },
  rtxPro6000: {
    id: 'rtxPro6000',
    name: 'RTX PRO 6000 Blackwell',
    short: 'RTX PRO 6000',
    arch: 'Blackwell',
    tier: '工作站旗舰',
    capGB: 96,
    bwGBs: 1792, // 1.792 TB/s
    piTflops: 503.8,
    piNote: 'BF16 稠密峰值',
    tone: '#4fd1c5',
  },
  a100: {
    id: 'a100',
    name: 'A100 80GB SXM',
    short: 'A100 80GB',
    arch: 'Ampere',
    tier: '上代数据中心',
    capGB: 80,
    bwGBs: 2039, // 2.039 TB/s
    piTflops: 312.0,
    piNote: 'BF16 稠密峰值',
    tone: '#eab354',
  },
  rtx4090: {
    id: 'rtx4090',
    name: 'RTX 4090',
    short: 'RTX 4090',
    arch: 'Ada',
    tier: '消费级旗舰',
    capGB: 24,
    bwGBs: 1008, // 1.008 TB/s
    piTflops: 165.2,
    piNote: 'BF16（FP32 累加，默认）',
    tone: '#7ab3f8',
  },
};

export const GPU_ORDER = ['h100', 'rtxPro6000', 'a100', 'rtx4090'];

export const PRECISIONS = {
  bf16: {
    id: 'bf16',
    label: 'BF16（2 B/参数）',
    short: 'BF16',
    bytesPerParam: 2,
    desc: '每个权重 16 位（2 字节），大模型默认无损精度',
  },
  int8: {
    id: 'int8',
    label: '8-bit 分组（≈1 B/参数）',
    short: '8-bit 分组',
    bytesPerParam: 1,
    desc: '主体 1 字节 + 每 128 权重共享 1 个 BF16 缩放因子（+1.5625%）及少数 BF16 保留层',
  },
  int4: {
    id: 'int4',
    label: '4-bit 分组（≈0.5 B/参数）',
    short: '4-bit 分组',
    bytesPerParam: 0.5,
    desc: '主体 0.5 字节 + 分组缩放因子与 BF16 词表/Norm 保留层（体积比纯 4-bit 略大）',
  },
};

export const PRECISION_ORDER = ['bf16', 'int8', 'int4'];

// Exact Qwen3-8B architecture parameters (matching Ch1 & Ch2 notes)
const QWEN3_8B_CFG = {
  layers: 36,
  d: 4096,
  dff: 12288,
  nq: 32,
  nkv: 8,
  dh: 128,
  vocab: 151936,
};

const qwenAttnPerLayer =
  QWEN3_8B_CFG.d * (QWEN3_8B_CFG.nq * QWEN3_8B_CFG.dh) * 2 +
  QWEN3_8B_CFG.d * (QWEN3_8B_CFG.nkv * QWEN3_8B_CFG.dh) * 2;
const qwenFfnPerLayer = 3 * QWEN3_8B_CFG.d * QWEN3_8B_CFG.dff;
const qwenNormPerLayer = 2 * QWEN3_8B_CFG.d;
const qwenEmbed = QWEN3_8B_CFG.vocab * QWEN3_8B_CFG.d;
const qwenLmHead = QWEN3_8B_CFG.vocab * QWEN3_8B_CFG.d;
const qwenExactParams =
  qwenEmbed + qwenLmHead + QWEN3_8B_CFG.layers * (qwenAttnPerLayer + qwenFfnPerLayer + qwenNormPerLayer) + QWEN3_8B_CFG.d;
const qwenMatmulParams = QWEN3_8B_CFG.layers * (qwenAttnPerLayer + qwenFfnPerLayer) + qwenLmHead;

export const QWEN3_8B_EXACT = {
  ...QWEN3_8B_CFG,
  attnPerLayer: qwenAttnPerLayer,
  ffnPerLayer: qwenFfnPerLayer,
  normPerLayer: qwenNormPerLayer,
  embed: qwenEmbed,
  lmHead: qwenLmHead,
  exactParams: qwenExactParams,
  matmulParams: qwenMatmulParams,
  // Quantized exact byte estimate: linear layers get group-128 BF16 scale, embed/head/norm stay BF16
  int8Bytes:
    QWEN3_8B_CFG.layers * (qwenAttnPerLayer + qwenFfnPerLayer) * (1 + 2 / 128) +
    (qwenEmbed + qwenLmHead + QWEN3_8B_CFG.layers * qwenNormPerLayer + QWEN3_8B_CFG.d) * 2,
  int4Bytes:
    QWEN3_8B_CFG.layers * (qwenAttnPerLayer + qwenFfnPerLayer) * (0.5 + 2 / 128) +
    (qwenEmbed + qwenLmHead + QWEN3_8B_CFG.layers * qwenNormPerLayer + QWEN3_8B_CFG.d) * 2,
};

export const MODELS = {
  llama70b: {
    id: 'llama70b',
    name: 'DeepSeek-R1-Distill-Llama-70B',
    short: 'Llama-70B',
    exactParams: 70_553_706_496,
    approxParams: 70e9,
    weightGB: {
      bf16: (70_553_706_496 * 2) / GB, // 141.107 GB
      int8: 73.73, // exact book figure (1B/param + group-128 BF16 scales + BF16 preserved layers)
      int4: 38.49, // 70.55B * (0.5 + 2/128) + preserved embed/head/norm estimate
    },
    // Weight bytes read per Decode step (for Ch1 hand-calc, book uses 70 GB approx on 8-bit)
    decodeWeightReadGB: {
      bf16: (70_553_706_496 * 2) / GB,
      int8: 73.73,
      int4: 38.49,
    },
    kvKiBPerTok: 320, // BF16 KV cache per token
    defaultWorkspaceGiB: 2, // 2 GiB ≈ 2.15 GB
    defaultCtx: 8192,
    note: '贯穿第 1 章主算例：BF16 占 141.11 GB，分组 8-bit 占 73.73 GB（含缩放因子与 BF16 保留层）。',
  },
  qwen8b: {
    id: 'qwen8b',
    name: 'Qwen3-8B',
    short: 'Qwen3-8B',
    exactParams: qwenExactParams,
    approxParams: 8.19e9,
    weightGB: {
      bf16: (qwenExactParams * 2) / GB, // 16.38 GB
      int8: QWEN3_8B_EXACT.int8Bytes / GB, // ≈ 9.60 GB
      int4: QWEN3_8B_EXACT.int4Bytes / GB, // ≈ 6.13 GB
    },
    decodeWeightReadGB: {
      bf16: (qwenMatmulParams * 2) / GB, // 15.14 GB (excluding embed lookup)
      int8: (qwenMatmulParams * (1 + 2 / 128)) / GB,
      int4: (qwenMatmulParams * (0.5 + 2 / 128)) / GB,
    },
    kvKiBPerTok: 144, // 2 * 36 * 8 * 128 * 2 / 1024 = 144 KiB
    defaultWorkspaceGiB: 1, // 1 GiB ≈ 1.07 GB
    defaultCtx: 2048,
    note: '贯穿第 1–3 章基准模型：BF16 总权重 16.38 GB，参与 Decode 矩阵乘的权重 15.14 GB。',
  },
};

export const MODEL_ORDER = ['llama70b', 'qwen8b'];

export const QWEN8B_REAL_MEASUREMENTS = {
  gpuId: 'rtxPro6000',
  modelId: 'qwen8b',
  ctx: 2048,
  weightReadGB: 15.14,
  kvReadGB: 0.302,
  totalReadGB: 15.442,
  lowerBoundMs: 8.62,
  onionStages: [
    {
      id: 'raw',
      label: '原始实测（vLLM eager + 逐步打日志）',
      tpotMs: 26.53,
      mbuPct: (8.62 / 26.53) * 100, // 32.5%
      deltaNote: '初始起点：距离物理下界 8.62 ms 差了 3.08×',
      tone: '#d4735e',
    },
    {
      id: 'nolog',
      label: '① 关掉客户端逐步打印日志',
      tpotMs: 12.1,
      mbuPct: (8.62 / 12.1) * 100, // 71.2%
      deltaNote: '立刻砍掉 14.43 ms（原来一半以上时间被日志阻塞！）',
      tone: '#eab354',
    },
    {
      id: 'gpu',
      label: '② 剥离 CPU 发射调度（纯 GPU 执行）',
      tpotMs: 10.7,
      mbuPct: (8.62 / 10.7) * 100, // 80.6%
      deltaNote: '再砍掉 1.40 ms（剩余 ~2.08 ms 来自非矩阵算子与采样漏项）',
      tone: '#63d48c',
    },
  ],
  batchTable: [
    { b: 1, throughput: 37.31, tpotMs: 26.53, speedup: 1.0, tpotRatio: 1.0 },
    { b: 4, throughput: 141.73, tpotMs: 26.97, speedup: 3.8, tpotRatio: 1.02 },
    { b: 16, throughput: 479.33, tpotMs: 29.3, speedup: 12.85, tpotRatio: 1.1 },
    { b: 64, throughput: 1164.94, tpotMs: 40.48, speedup: 31.22, tpotRatio: 1.53 },
  ],
  summaryRows: [
    { item: '完整 BF16 权重 M_W', value: '16.38 GB', bound: '—（启动时加载常驻）' },
    { item: '单 Token 全模型 KV 容量', value: '144 KiB', bound: '—（36 层 × 8 KV 头 × 128 维 × 2B × 2）' },
    { item: '2048 Token KV 容量', value: '0.302 GB（288 MiB）', bound: '—（按 1000 进制为 0.302 GB）' },
    { item: '2048 Token Prefill 计算量', value: '29.69 TFLOPs', bound: 'T_compute ≥ 58.9 ms' },
    { item: '1 步 Decode 计算量', value: '16.34 GFLOPs', bound: 'T_compute ≥ 0.0324 ms' },
    { item: '1 步 Decode 权重 + 旧 KV 读取', value: '15.442 GB', bound: 'T_memory ≥ 8.62 ms（267× 计算耗时！）' },
  ],
};

export const AMDAHL_PRESETS = [
  {
    id: 'disk',
    label: '磁盘寻道 vs CPU',
    f: 1 / 201,
    s: 2,
    note: '20 次寻道 200 ms + CPU 1 ms。把 CPU 提速 2× 只快 0.25%；把寻道减半却直接省 100 ms！',
  },
  {
    id: 'bigcorp',
    label: '大厂写代码（f=25%）',
    f: 0.25,
    s: 5,
    note: '审批沟通占 75% 时间，即使 AI 让写代码快 5×，总交付最多也只快 1.25×（100h → 80h）。',
  },
  {
    id: 'startup',
    label: '小团队写代码（f=75%）',
    f: 0.75,
    s: 5,
    note: '写代码占 75% 时间，同样的 5× AI 工具就能让总交付快 2.50×（100h → 40h）。',
  },
  {
    id: 'decode70b',
    label: '70B Decode 提算力',
    f: 0.1415 / (20.9 + 0.1415),
    s: 2,
    note: '矩阵计算只占 0.67% 的耗时，把算力翻倍对单用户 Decode 几乎零感知！',
  },
];

export const BROKEN_ASSUMPTIONS = [
  { old: '通用处理器能以合理代价完成主要计算', targetCh: 'ch4', targetLabel: '第 4、5 章 · 微架构与算子' },
  { old: '一个模型可以完整放进一张加速卡', targetCh: 'ch6', targetLabel: '第 6 章 · 超节点与多卡并行' },
  { old: '机房网络流量相互独立，靠运气复用', targetCh: 'ch7', targetLabel: '第 7 章 · 数据中心网络流控' },
  { old: 'Decode 每读遍权重只算少量词，靠加粗算力就行', targetCh: 'ch8', targetLabel: '第 8 章 · 批处理、KV 与推测解码' },
  { old: '上下文状态很小，可以随手丢弃重算', targetCh: 'ch9', targetLabel: '第 9 章 · PD 分离与多级 KV' },
  { old: '集群硬件故障是低频偶发事件', targetCh: 'ch10', targetLabel: '第 10 章 · 异步存档与容错' },
  { old: '容器里的程序相互独立，由租户定节奏', targetCh: 'ch11', targetLabel: '第 11 章 · 微虚拟机快照与调度' },
  { old: '把计算都集中到云端总能更快', targetCh: 'ch12', targetLabel: '第 12 章 · 端边云协同' },
];

/* ==============================
   Pure math helpers (zero magic)
   ============================== */

export function gbToGib(gb) {
  return (gb * GB) / GiB;
}

export function gibToGb(gib) {
  return (gib * GiB) / GB;
}

/**
 * Total VRAM capacity budget in decimal GB (comparing against M_cap * gpuCount).
 */
export function calcCapacity({ modelId, precisionId, gpuId, gpuCount = 1, ctx = 8192, batch = 1, workspaceGiB }) {
  const model = MODELS[modelId];
  const gpu = GPUS[gpuId];
  const wGB = model.weightGB[precisionId];
  const kvBytesPerReq = ctx * model.kvKiBPerTok * KiB;
  const kvTotalBytes = kvBytesPerReq * batch;
  const kvGB = kvTotalBytes / GB;
  const kvGiB = kvTotalBytes / GiB;
  const wsGiB = workspaceGiB ?? model.defaultWorkspaceGiB;
  const wsGB = gibToGb(wsGiB);

  const totalGB = wGB + kvGB + wsGB;
  const capTotalGB = gpu.capGB * gpuCount;
  const perCardCapGB = gpu.capGB;
  const perCardTotalGB = totalGB / gpuCount;
  const headroomGB = capTotalGB - totalGB;
  const fits = totalGB <= capTotalGB;

  return {
    wGB,
    kvPerReqGB: kvBytesPerReq / GB,
    kvPerReqGiB: kvBytesPerReq / GiB,
    kvGB,
    kvGiB,
    wsGiB,
    wsGB,
    totalGB,
    capTotalGB,
    perCardCapGB,
    perCardTotalGB,
    headroomGB,
    fits,
    utilizationPct: (totalGB / capTotalGB) * 100,
  };
}

/**
 * First-principles time lower bounds for a Decode step (with optional KV reads).
 */
export function calcTimeBounds({
  params,
  bytesPerParam,
  weightReadGB,
  kvReadGB = 0,
  batch = 1,
  bwGBs,
  piTflops,
  overlap = true,
}) {
  const totalReadGB = weightReadGB + kvReadGB;
  const flopsG = (2 * batch * params) / 1e9; // GFLOPs
  const tMemMs = (totalReadGB / bwGBs) * 1000;
  const tCompMs = (flopsG / (piTflops * 1000)) * 1000; // piTflops * 1000 = GFLOP/s
  const tStepMs = overlap ? Math.max(tMemMs, tCompMs) : tMemMs + tCompMs;
  const bottleneck = tMemMs >= tCompMs ? 'memory' : 'compute';
  const ratio = tMemMs > 0 && tCompMs > 0 ? Math.max(tMemMs, tCompMs) / Math.min(tMemMs, tCompMs) : 1;
  const arithmeticIntensity = totalReadGB > 0 ? flopsG / totalReadGB : 0; // FLOPs / Byte
  const ridgePoint = (piTflops * 1000) / bwGBs; // FLOPs / Byte
  const turningBatch = (bytesPerParam * piTflops * 1000) / (2 * bwGBs);
  const achievedTflops = tStepMs > 0 ? flopsG / tStepMs : 0; // GFLOP/ms == TFLOP/s
  const mfuPct = (achievedTflops / piTflops) * 100;
  const mbuPct = tStepMs > 0 ? ((totalReadGB / (tStepMs / 1000)) / bwGBs) * 100 : 0;
  const systemTps = tStepMs > 0 ? (batch * 1000) / tStepMs : 0;
  const amortizedMs = batch > 0 ? tStepMs / batch : tStepMs;

  return {
    totalReadGB,
    flopsG,
    tMemMs,
    tCompMs,
    tStepMs,
    bottleneck,
    ratio,
    arithmeticIntensity,
    ridgePoint,
    turningBatch,
    achievedTflops,
    mfuPct,
    mbuPct,
    systemTps,
    amortizedMs,
  };
}

export function calcAmdahl(f, s) {
  const denom = 1 - f + f / s;
  const speedup = 1 / denom;
  const maxSpeedup = f >= 1 ? Infinity : 1 / (1 - f);
  return { speedup, maxSpeedup, savedPct: (1 - denom) * 100 };
}
