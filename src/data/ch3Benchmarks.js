/**
 * Verified workload & training benchmarks for Chapter 3 (推理与训练负载).
 * Strictly aligned with 《深入理解 AI Infra》 Ch3 & user's 03第三章.md.
 */

export const KiB = 1024;
export const MiB = 1024 ** 2;
export const GiB = 1024 ** 3;
export const GB = 1e9;

/* ==============================
   1. Fluid Queue (2-min Qwen3-8B @ 2x RTX PRO 6000)
   ============================== */
export const QUEUE_BASELINE = {
  nd1: 255, // Long-input: P1=8192, G1=256 -> 255 decode steps
  nd2: 2047, // Long-output: P2=1024, G2=2048 -> 2047 decode steps
  h1Bar: 8192 + (255 - 1) / 2, // 8319
  h2Bar: 1024 + (2047 - 1) / 2, // 2047
  lambdaTotal: 4, // req/s
  muBook: 5591.33, // 2 cards x RTX PRO 6000 (B=64/card, 1792 GB/s)
};

export function calcFluidQueue({ skewPct = 90 }) {
  const p = Math.max(0.5, Math.min(0.95, skewPct / 100));
  const { nd1, nd2, h1Bar, h2Bar, lambdaTotal, muBook } = QUEUE_BASELINE;
  const hBar = (nd1 * h1Bar + nd2 * h2Bar) / (nd1 + nd2); // 2741.77
  const rKvGB = (64 * hBar * 144 * KiB) / GB; // 25.88 GB
  const rStepGB = 15.14 + rKvGB; // 41.02 GB
  const tStepMs = (rStepGB / 1792) * 1000; // 22.89 ms

  // Minute 1: p long-input + (1-p) long-output; Minute 2: reversed
  const aMin1 = lambdaTotal * (p * nd1 + (1 - p) * nd2);
  const aMin2 = lambdaTotal * ((1 - p) * nd1 + p * nd2);

  const wastedMin1Steps = Math.max(0, (muBook - aMin1) * 60);
  const netBacklogRate = Math.max(0, aMin2 - muBook);
  const backlog120 = netBacklogRate * 60;
  const drainSec = muBook > 0 ? backlog120 / muBook : 0;

  return {
    p,
    hBar,
    rKvGB,
    rStepGB,
    tStepMs,
    mu: muBook,
    aMin1,
    aMin2,
    wastedMin1Steps,
    netBacklogRate,
    backlog120,
    drainSec,
    overloaded: aMin2 > muBook,
  };
}

/* ==============================
   2. Agent Critical Path, Memory-Time Integral & Cost
   ============================== */
export function calcAgentPath({ tInf1 = 2, tA = 6, tB = 10, tInf2 = 3, kvGiB = 1 }) {
  const tSerial = tInf1 + tA + tB + tInf2;
  const waitSerial = tA + tB;
  const areaSerial = kvGiB * waitSerial;

  const waitParallel = Math.max(tA, tB);
  const tParallel = tInf1 + waitParallel + tInf2;
  const areaParallel = kvGiB * waitParallel;

  const savedSec = tSerial - tParallel;
  const savedAreaPct = areaSerial > 0 ? ((areaSerial - areaParallel) / areaSerial) * 100 : 0;
  return {
    tSerial,
    waitSerial,
    areaSerial,
    tParallel,
    waitParallel,
    areaParallel,
    savedSec,
    savedAreaPct,
  };
}

export function calcSuccessCost({ priceScale = 0.1, tokenScale = 20, pOld = 0.5, pNew = 0.8 }) {
  const attemptCostRatio = priceScale * tokenScale;
  const successRatio = pOld > 0 ? pNew / pOld : 1;
  const effectiveCostRatio = successRatio > 0 ? attemptCostRatio / successRatio : Infinity;
  return {
    attemptCostRatio,
    successRatio,
    effectiveCostRatio,
    cheaper: effectiveCostRatio < 1,
  };
}

export const JEV_BENCHMARK = {
  llmSec: 8.566,
  llmCost: 0.01388,
  jevSec: 0.114,
  jevCost: 0.000081,
  speedup: 8.566 / 0.114, // ~75.1x
  costCut: 0.01388 / 0.000081, // ~171.4x
  eStarPct: (0.000081 / 0.01388) * 100, // 0.58%
};

/* ==============================
   3. Multimodal VLM / DiT / Codec
   ============================== */
export function calcVlmStates({
  imgCount = 1,
  res = 640,
  textToks = 0,
  patch = 16,
  merge = 2,
  dv = 2560,
  stacks = 4,
  cKvKiB = 144,
}) {
  const gridSide = res / patch;
  const basePatches = gridSide * gridSide;
  const nvPerImg = basePatches / (merge * merge);
  const nvTotal = imgCount * nvPerImg;
  const rawImgMB = imgCount * 0.8 * (res / 640) ** 2;
  const ecBytes = nvTotal * stacks * dv * 2;
  const ecMiB = ecBytes / MiB;
  const kvVisMiB = (nvTotal * cKvKiB) / 1024;
  const kvTxtMiB = (textToks * cKvKiB) / 1024;
  const kvTotalMiB = kvVisMiB + kvTxtMiB;
  const kvVsEc = ecMiB > 0 ? kvVisMiB / ecMiB : 0;
  const kvVsRaw = rawImgMB > 0 ? (kvVisMiB * MiB) / (rawImgMB * 1e6) : 0;
  return {
    basePatches,
    nvPerImg,
    nvTotal,
    rawImgMB,
    ecMiB,
    kvVisMiB,
    kvTxtMiB,
    kvTotalMiB,
    kvVsEc,
    kvVsRaw,
  };
}

export const DIT_BENCHMARK = {
  nv: 4096,
  steps: 50,
  cfgBranches: 2,
  fStepTflops: 78.3,
  totalTflops: 50 * 2 * 78.3, // 7,830 TFLOPs
};

/* ==============================
   4. Training (6ND & 18 B/param) + RL (GRPO)
   ============================== */
export function calcTrainingFootprint({ paramsB = 8.190726144, seqLen = 8192, fp32Grad = true }) {
  const bytesPerParam = fp32Grad ? 18 : 16;
  const parts = [
    { id: 'w', label: 'BF16 权重 W', bytes: 2, color: '#eab354' },
    { id: 'g', label: fp32Grad ? 'FP32 梯度 g' : 'BF16 梯度 g', bytes: fp32Grad ? 4 : 2, color: '#d4735e' },
    { id: 'master', label: 'FP32 主权重', bytes: 4, color: '#7ab3f8' },
    { id: 'm', label: 'Adam 一阶矩 m', bytes: 4, color: '#b497f8' },
    { id: 'v', label: 'Adam 二阶矩 v', bytes: 4, color: '#4fd1c5' },
  ];
  const inferGB = paramsB * 2;
  const staticGB = paramsB * bytesPerParam;
  const flops6ND_T = (6 * paramsB * 1e9 * seqLen) / 1e12;
  return {
    bytesPerParam,
    parts,
    inferGB,
    staticGB,
    ratio: staticGB / inferGB,
    flops6ND_T,
  };
}

export function calcRlRollout({ nKeep = 128, acceptRate = 0.5 }) {
  const safeA = Math.max(0.1, Math.min(1, acceptRate));
  const nGenerate = nKeep / safeA;
  const waste = nGenerate - nKeep;
  return {
    nKeep,
    acceptRate: safeA,
    nGenerate,
    waste,
    amplify: 1 / safeA,
  };
}

/* ==============================
   5. Scaling Law Lifecycle & GPU Hours
   ============================== */
export function calcLifecycleBreakEven({ extraTrainM = 4.0, savePer1MCalls = 80, totalCallsB = 100 }) {
  // extraTrainM: extra training cost in million $ (Scheme B - Scheme A)
  // savePer1MCalls: savings per 1M calls in $ (c_A - c_B) * 1e6
  // At Q (billion calls), total savings in million $ = Q * 1000 * savePer1MCalls / 1e6 = Q * savePer1MCalls / 1000
  const savePerBillionM = savePer1MCalls / 1000;
  const qStarB = savePerBillionM > 0 ? extraTrainM / savePerBillionM : Infinity;
  const baseTrainA = 2.0; // illustrative baseline Scheme A training cost ($M)
  const costA1M = 120; // $/1M calls for larger Scheme A
  const costB1M = Math.max(5, costA1M - savePer1MCalls);
  const totalAM = baseTrainA + (totalCallsB * costA1M) / 1000;
  const totalBM = baseTrainA + extraTrainM + (totalCallsB * costB1M) / 1000;
  return {
    baseTrainA,
    costA1M,
    costB1M,
    qStarB,
    totalAM,
    totalBM,
    bWins: totalCallsB > qStarB,
  };
}

export function calcGpuCalendar({ gpuHoursM = 1.0, numGpus = 1000 }) {
  const totalHours = gpuHoursM * 1e6;
  const hours = totalHours / Math.max(1, numGpus);
  const days = hours / 24;
  return { hours, days };
}

export const WORKLOAD_SUMMARY_TABLE = [
  {
    kind: '常规文本推理',
    pattern: '1×Prefill + G−1×Decode',
    bottleneck: 'Prefill 卡算力 · Decode 卡带宽',
    stateLife: '单轮结束即释放',
    keyMetric: 'TTFT / TPOT / p95',
    example: '偏斜洪峰可积压 112,792 步',
  },
  {
    kind: '多轮 Agent',
    pattern: '长前缀追加 + 工具等待',
    bottleneck: '关键路径 + 显存占坑面积',
    stateLife: '跨工具等待驻留 HBM',
    keyMetric: 'GiB·s · C_success=c/p',
    example: '并行工具省 37.5% 占坑面积',
  },
  {
    kind: '多模态 VLM / DiT',
    pattern: 'VLM: E→P→D · DiT: 多步全图',
    bottleneck: 'VLM KV 膨胀 · DiT 算力密集',
    stateLife: 'EC 可跨序复用，KV 娇贵',
    keyMetric: 'n_v · M_EC · F_total',
    example: '单图 0.8MB→KV 56.25 MiB',
  },
  {
    kind: '全参预训练 / 微调',
    pattern: '前向 + dX + dW（保存 X）',
    bottleneck: '算力与静态显存双爆',
    stateLife: '18B/参数常驻 + 激活跨层',
    keyMetric: 'F≈6ND · 18 B/参数',
    example: '8B 静态训练状态 147.43 GB',
  },
  {
    kind: '强化学习 (RL/GRPO)',
    pattern: 'Rollout + 打分 + 更新 + 同步',
    bottleneck: 'Rollout 占 60%~80% 耗时',
    stateLife: '推理/训练双态切换',
    keyMetric: 'n_gen = n_keep / a',
    example: '保留率减半→生成量翻倍',
  },
];
