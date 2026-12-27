/**
 * Verified model architecture benchmarks for Chapter 2 (模型架构).
 * Strictly aligned with 《深入理解 AI Infra》 Ch2 & user's 02第二章.md.
 *
 * Unit convention:
 * - Decimal SI: 1 GB = 10^9 B, 1 TFLOP = 10^12 FLOPs, 1 GFLOP = 10^9 FLOPs.
 * - Binary IEC: 1 KiB = 1024 B, 1 MiB = 1024^2 B, 1 GiB = 1024^3 B.
 */

export const GB = 1e9;
export const KiB = 1024;
export const MiB = 1024 ** 2;
export const GiB = 1024 ** 3;

export const QWEN3_8B_LAYER = {
  layers: 36,
  d: 4096,
  dff: 12288,
  nq: 32,
  nkv: 8,
  dh: 128,
  vocab: 151936,
  wQ: 4096 * 4096, // 16,777,216
  wK: 4096 * 1024, // 4,194,304
  wV: 4096 * 1024, // 4,194,304
  wO: 4096 * 4096, // 16,777,216
  attnProj: 41_943_040,
  ffnGateUpDown: 3 * 4096 * 12288, // 150,994,944
  normPerLayer: 2 * 4096, // 8,192
  perLayerLin: 41_943_040 + 150_994_944, // 192,937,984
  embed: 151936 * 4096, // 622,329,856
  kvKiBPerTok: 144, // 2 * 36 * 8 * 128 * 2 / 1024 = 144 KiB
  decodeWeightReadGB: 15.14,
  exactWeightBytes: 16_381_470_720, // BF16 total bytes from §2.6.2 (36*192,946,176 + 2*622,329,856 + 4096)*2
  ffnSharePct: (150_994_944 / (41_943_040 + 150_994_944)) * 100, // 78.26%
};

export function calcQwen8bForward({ B = 1, P = 8192, S = 0, mOut = 1 }) {
  const m = B * P;
  const nPair = B * (P * S + (P * (P + 1)) / 2);
  const fLinear = QWEN3_8B_LAYER.layers * 2 * m * QWEN3_8B_LAYER.perLayerLin + 2 * mOut * QWEN3_8B_LAYER.embed;
  const fAttn = QWEN3_8B_LAYER.layers * 4 * QWEN3_8B_LAYER.nq * QWEN3_8B_LAYER.dh * nPair;
  const fTotal = fLinear + fAttn;
  return {
    m,
    nPair,
    fLinear,
    fAttn,
    fTotal,
    fLinearT: fLinear / 1e12,
    fAttnT: fAttn / 1e12,
    fTotalT: fTotal / 1e12,
    fTotalG: fTotal / 1e9,
    attnSharePct: fTotal > 0 ? (fAttn / fTotal) * 100 : 0,
  };
}

export function calcKvCumulative({ H = 8192, G = 1025, batch = 1, cKvKiB = 144, weightReadGB = 15.14 }) {
  const nd = Math.max(0, G - 1);
  const cBytes = cKvKiB * KiB;
  const kvSingleReqBytes = (H + nd) * cBytes;
  const finalKvGiB = (kvSingleReqBytes * batch) / GiB;
  const finalKvGB = (kvSingleReqBytes * batch) / GB;
  const cumReadBytes = cBytes * (nd * H + (nd * (nd - 1)) / 2) * batch;
  const cumReadGiB = cumReadBytes / GiB;
  const amplifyRatio = finalKvGiB > 0 ? cumReadGiB / finalKvGiB : 0;
  const turningBatchKvGtW = H > 0 ? (weightReadGB * GB) / (H * cBytes) : 0;
  const stepKvReadGB = (batch * H * cBytes) / GB;
  return {
    nd,
    finalKvGiB,
    finalKvGB,
    cumReadGiB,
    amplifyRatio,
    turningBatchKvGtW,
    stepKvReadGB,
  };
}

export const STATE_ARCHITECTURES = [
  {
    id: 'mha',
    label: '标准 MHA（32 头全存）',
    model: '假设 Qwen3-8B 不共享 KV',
    fixedMiB: 0,
    bytesPerTok: 36 * 2 * 32 * 128 * 2, // 589,824 B = 576 KiB
    color: '#d4735e',
    note: '每个 Q 头都独占 1 份 K 和 1 份 V，8K 就要占 4,608 MiB（4.5 GiB）。',
  },
  {
    id: 'gqa',
    label: 'GQA 分组共享（4:1）',
    model: 'Qwen3-8B（32Q / 8KV）',
    fixedMiB: 0,
    bytesPerTok: 144 * KiB, // 147,456 B = 144 KiB
    color: '#eab354',
    note: '4 个 Q 头共享 1 组 K/V，容量砍成 1/4（但 QKᵀ/AV 交互计算量一分没少！）。',
  },
  {
    id: 'kimiK3',
    label: 'KDA 定长 + 紧凑 MLA',
    model: 'Kimi K3（69 KDA + 24 MLA）',
    fixedMiB: 433.4, // 414 MiB KDA + ~19.4 MiB local/conv buffer -> matches book ledger 649.4 MiB @8K & 27.42 GiB @1M
    bytesPerTok: 24 * 1152, // 27,648 B/tok (512 latent + 64 rope, BF16)
    color: '#b497f8',
    note: '69 层 KDA 固定 414 MiB（另加 ~19 MiB 缓冲），24 层 MLA 每词仅 27 KiB（比展开存 KV 小 53×！）。',
  },
  {
    id: 'qwen36',
    label: '线性递推 + 全注意力混搭',
    model: 'Qwen3.6（30 线性 + 10 全注意）',
    fixedMiB: 61.875,
    bytesPerTok: 20 * KiB, // 20,480 B/tok
    color: '#52d1a0',
    note: '固定状态 61.875 MiB + 每词 20 KiB。短于 H*=3,168 时固定项占大头，越长越省！',
  },
  {
    id: 'v41Flash',
    label: 'CED + 跨层共享 + CSA2',
    model: 'DeepSeek V4.1 Flash（4 层全局 KV）',
    fixedMiB: 5.0, // 参考精度固定/局部窗口项，与总表 30.1 MiB @8K & 3.14 GiB @1M 严格对齐
    bytesPerTok: 3208, // 参考精度平均增量；生产环境 FP4 格式全局仅 890 B/tok（8K 全局仅 6.95 MiB）
    color: '#4fd1c5',
    note: '40 层只有 4 层独立存全局 KV（参考精度 1M 为 3.14 GiB）；生产环境 FP4 格式全局增量可再压至 890 B/tok。',
  },
];

export function calcStateMiB(arch, H) {
  return arch.fixedMiB + (arch.bytesPerTok * H) / MiB;
}

export const QWEN36_MOE = {
  layers: 40,
  d: 2048,
  f: 512,
  E: 256,
  kTop: 8,
  Ne: 3 * 2048 * 512, // 3,145,728
  bW: 2,
  MeMiB: (3 * 2048 * 512 * 2) / MiB, // 6 MiB per expert
  totalParamsB: 34.66,
  activeParamsB: 3,
};

export function calcMoeRouting({ B = 64, U = 8 }) {
  const { layers, Ne, kTop, MeMiB, E } = QWEN36_MOE;
  const clampedU = Math.max(kTop, Math.min(E, Math.round(U)));
  const dispatches = B * kTop;
  const avgRowsPerExpert = dispatches / clampedU;
  const fLayerGflops = (2 * Ne * dispatches) / 1e9;
  const rLayerMiB = clampedU * MeMiB;
  const rTotalGiB = (layers * rLayerMiB) / 1024;
  const minRLayerMiB = kTop * MeMiB;
  const readAmplify = rLayerMiB / minRLayerMiB;
  return {
    clampedU,
    dispatches,
    avgRowsPerExpert,
    fLayerGflops,
    rLayerMiB,
    rTotalGiB,
    readAmplify,
  };
}

export const CONCURRENCY_PRESETS = [
  {
    id: '4090-qwen8b',
    label: '4090 · Qwen3-8B BF16（8K）',
    capGB: 24,
    weightGB: QWEN3_8B_LAYER.exactWeightBytes / GB, // 16.38147072 GB
    workspaceGiB: 2,
    kvKiBPerTok: 144,
    ctx: 8192,
    note: '原书例题：扣掉 16.38 GB 权重与 2 GiB 工作区后剩 5.095 GiB，8K 下刚好塞 4 条。',
  },
  {
    id: 'h100-70b-int8',
    label: 'H100 · 70B 8-bit（8K）',
    capGB: 80,
    weightGB: 73.726,
    workspaceGiB: 2,
    kvKiBPerTok: 320,
    ctx: 8192,
    note: '8-bit 权重占 73.73 GB，只剩 4.13 GB，单卡最多服务 1 条 8K 请求。',
  },
  {
    id: 'h100-70b-int4',
    label: 'H100 · 70B 4-bit（8K）',
    capGB: 80,
    weightGB: 39.5,
    workspaceGiB: 2,
    kvKiBPerTok: 320,
    ctx: 8192,
    note: '压到 4-bit（39.50 GB，含保留层与 scale）后剩 38.35 GB，并发暴涨到 14 条！',
  },
  {
    id: 'a6000-70b-int4-32k',
    label: '48G 卡 · 70B 4-bit（32K）',
    capGB: 48,
    weightGB: 39.5,
    workspaceGiB: 2,
    kvKiBPerTok: 320,
    ctx: 32768,
    note: '32K 下单条 KV 高达 10 GiB（10.74 GB），剩余 6.35 GB 连 1 条都塞不下（0 条）。',
  },
];

export function calcMaxConcurrency({ capGB, weightGB, workspaceGiB, kvKiBPerTok, ctx }) {
  const capBytes = capGB * GB;
  const weightBytes = weightGB * GB;
  const wsBytes = workspaceGiB * GiB;
  const freeBytes = capBytes - weightBytes - wsBytes;
  const kvReqBytes = ctx * kvKiBPerTok * KiB;
  const bMax = freeBytes >= 0 ? Math.floor(freeBytes / kvReqBytes) : 0;
  return {
    freeBytes,
    freeGB: freeBytes / GB,
    freeGiB: freeBytes / GiB,
    kvReqGB: kvReqBytes / GB,
    kvReqGiB: kvReqBytes / GiB,
    rawRatio: kvReqBytes > 0 ? freeBytes / kvReqBytes : 0,
    bMax,
  };
}

export function calcMaxParams({ capGB, workspaceGiB, batch, kvKiBPerTok, ctx, bW }) {
  const capBytes = capGB * GB;
  const wsBytes = workspaceGiB * GiB;
  const kvAllBytes = batch * ctx * kvKiBPerTok * KiB;
  const weightBudgetBytes = capBytes - wsBytes - kvAllBytes;
  const nMaxB = weightBudgetBytes > 0 ? weightBudgetBytes / bW / 1e9 : 0;
  return {
    weightBudgetGB: weightBudgetBytes / GB,
    kvAllGB: kvAllBytes / GB,
    kvAllGiB: kvAllBytes / GiB,
    nMaxB,
  };
}

export const FIVE_MODEL_LEDGER = [
  {
    name: 'Qwen3-8B',
    type: '稠密基线',
    params: '8.19B',
    layersD: 'L=36, d=4096',
    attn: '36× GQA (32Q/8KV)',
    moe: '全稠密 SwiGLU (f=12288)',
    bf16GB: '16.38 GB',
    prefill8K: '133.59 T',
    dec8K: '19.97 G',
    dec1M: '633.61 G',
    state8K: '1.125 GiB',
    state1M: '144.0 GiB',
  },
  {
    name: 'Qwen3.6-35B-A3B',
    type: '线性混搭 + 小 MoE',
    params: '34.66B (激活 ~3B)',
    layersD: 'L=40, d=2048',
    attn: '30 线性 + 10 全注意',
    moe: '256 选 8 (f=512) + 共享',
    bf16GB: '69.32 GB',
    prefill8K: '52.09 T',
    dec8K: '7.33 G',
    dec1M: '177.79 G',
    state8K: '221.9 MiB',
    state1M: '20.06 GiB',
  },
  {
    name: 'DeepSeek V4-Flash',
    type: '窗口 + 压缩索引 MoE',
    params: '284.33B',
    layersD: 'L=43, d=4096',
    attn: '2 SWA + 21 CSA + 20 HCA',
    moe: '256 选 6 (f=2048) + 共享',
    bf16GB: '568.66 GB',
    prefill8K: '231.13 T',
    dec8K: '29.54 G',
    dec1M: '140.34 G',
    state8K: '70.8 MiB',
    state1M: '6.74 GiB',
  },
  {
    name: 'DeepSeek V4.1 Flash',
    type: 'CED + 跨层共享 + Engram',
    params: '551.57B + 196.93B 查表',
    layersD: 'L=40 (20+20), d=5120',
    attn: '2 SWA + 38 CSA2 (4 层全局)',
    moe: '384 选 6 (f=2304) + 共享',
    bf16GB: '1,496.99 GB',
    prefill8K: '143.95 T',
    dec8K: '35.92 G',
    dec1M: '57.49 G',
    state8K: '30.1 MiB',
    state1M: '3.14 GiB',
  },
  {
    name: 'Kimi K3',
    type: '超大潜空间 MoE + KDA',
    params: '2.78T (2,780B)',
    layersD: 'L=93, d=7168',
    attn: '69 KDA + 24 紧凑 MLA',
    moe: '潜空间 896 选 16 + 共享',
    bf16GB: '5,558.97 GB',
    prefill8K: '1,863.46 T',
    dec8K: '249.44 G',
    dec1M: '5,465.40 G',
    state8K: '649.4 MiB',
    state1M: '27.42 GiB',
  },
];

export const CH2_MYTHS = [
  {
    myth: '模型参数越多，每个 Token 的计算量就一定越大。',
    truth: '总参数决定显存容量；MoE 的激活专家数、隐藏维度和注意力方式才决定单步计算量（35B 的 Qwen3.6 单步计算量不到 8B 的一半！）。',
  },
  {
    myth: 'GQA 把 KV 显存降到 1/4，注意力交互计算量也会降到 1/4。',
    truth: 'GQA 只共享 K 和 V 的存储；32 个查询头 Q 依然各自独立算点积和加权输出，所以 QKᵀ 和 AV 计算量按 n_Q 算，一分没少。',
  },
  {
    myth: '线性注意力状态大小固定，所以搬运开销可以忽略。',
    truth: '固定递推矩阵（如 Kimi K3 的 414 MiB KDA）每步 Decode 仍要一读一写（828 MiB），短上下文时反而是显著的固定带宽负担。',
  },
  {
    myth: '只挑 top-512 块做注意力，长文本总工作量就完全封顶了。',
    truth: '主注意力读取封顶了，但压缩投影要对每个新词持续跑，Full 层的索引器打分扫描仍会随全局历史长度增长。',
  },
];
