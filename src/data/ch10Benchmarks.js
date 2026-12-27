// Chapter 10 exact numerical models matching 10-训练系统.md

export const QWEN8B_N = 8190735360;
export const TASK_TOKENS = 1e11; // 100B tokens
export const GLOBAL_BATCH_TOKS = 384 * 8192; // 3,145,728 tokens/step
export const TOTAL_STEPS = Math.ceil(TASK_TOKENS / GLOBAL_BATCH_TOKS); // 31,790
export const BUDGET_25D_STEP_S = (25 * 86400) / TOTAL_STEPS; // 67.95 s
export const F_TOTAL_FLOPS = 5.27e21;

export const TRAINING_STATES_QWEN8B = [
  { id: 'w', label: 'BF16 模型权重', bytesPerParam: 2, gb: 16.4, when: '前向与反向矩阵运算', color: '#7ab3f8' },
  { id: 'g', label: 'BF16 梯度', bytesPerParam: 2, gb: 16.4, when: '反向传播产生，更新时使用', color: '#52d1a0' },
  { id: 'm', label: 'FP32 主权重', bytesPerParam: 4, gb: 32.8, when: '保存新参数，再转 BF16', color: '#eab354' },
  { id: 'm1', label: 'Adam 一阶矩', bytesPerParam: 4, gb: 32.8, when: '跨步保留梯度方向历史', color: '#b497f8' },
  { id: 'm2', label: 'Adam 二阶矩', bytesPerParam: 4, gb: 32.8, when: '跨步保留梯度平方历史', color: '#d4735e' },
];

export const PRECISION_FORMATS = [
  { id: 'fp16', name: 'FP16', bytes: '2 B', readGB: '16.4 GB', scale: '全局损失缩放 (8–32K)', risk: '梯度下溢 / 缩放溢出', color: '#d4735e' },
  { id: 'bf16', name: 'BF16', bytes: '2 B', readGB: '16.4 GB', scale: '无需（同 FP32 指数）', risk: '尾数短，靠 FP32 累加', color: '#7ab3f8' },
  { id: 'fp8', name: 'FP8 (E4M3) 副本', bytes: '1.0002 B', readGB: '8.2 GB', scale: '1×128 / 128×128 分块', risk: '仅减操作数副本，状态仍 16 B', color: '#52d1a0' },
];

export function calcCriticalBatchScaling({ cards = 48, bNoiseM = 2 } = {}) {
  const bNoise = bNoiseM * 1e6;
  const sMin = TOTAL_STEPS / (1 + bNoise / GLOBAL_BATCH_TOKS);
  const eMinB = (sMin * bNoise) / 1e9;
  const weakMaxSpeedup = TOTAL_STEPS / sMin;

  const weakBatch = GLOBAL_BATCH_TOKS * (cards / 48);
  const weakSteps = sMin * (1 + bNoise / weakBatch);
  const weakDays = (weakSteps * 52.8) / 86400;

  const strongStepS = 52.2 * (48 / cards) + 0.58;
  const strongDays = (TOTAL_STEPS * strongStepS) / 86400;
  const strongWaitPct = (0.58 / strongStepS) * 100;

  return {
    cards,
    bNoiseM,
    sMin,
    eMinB,
    weakMaxSpeedup,
    weakBatch,
    weakSteps,
    weakDays,
    strongStepS,
    strongDays,
    strongWaitPct,
  };
}

export function calcZeroMemory({
  stage = 3,
  d = 8,
  actBufGiB = 10,
  fp32Grad = false,
  capGiB = 22,
} = {}) {
  const wB = 2;
  const gradB = fp32Grad ? 4 : 2;
  const optB = 12; // FP32 master 4 + Adam m 4 + v 4
  let perParamB = wB + gradB + optB;
  if (stage === 1) perParamB = wB + gradB + optB / d;
  else if (stage === 2) perParamB = wB + (gradB + optB) / d;
  else if (stage === 3) perParamB = (wB + gradB + optB) / d;

  const persistentGiB = (perParamB * QWEN8B_N) / (1024 ** 3);
  const totalGiB = persistentGiB + actBufGiB;
  const marginGiB = capGiB - totalGiB;

  return {
    stage,
    d,
    perParamB,
    persistentGiB,
    actBufGiB,
    totalGiB,
    marginGiB,
    fits: totalGiB <= capGiB,
  };
}

export function calcOffloadCast({
  linkGBs = 32,
  gMiB = 96,
  cCpuGBs = 307.2,
  cGpuGBs = 1008,
} = {}) {
  const gBytes = gMiB * 1024 * 1024;
  const tCpuMs = (gBytes / (linkGBs * 1e9) + (3 * gBytes) / (cCpuGBs * 1e9)) * 1000;
  const tGpuMs = ((3 * gBytes) / (cGpuGBs * 1e9) + (2 * gBytes) / (linkGBs * 1e9)) * 1000;
  const bStarGBs = 1 / (3 * (1 / cCpuGBs - 1 / cGpuGBs)); // 147.3 GB/s

  return {
    linkGBs,
    gMiB,
    tCpuMs,
    tGpuMs,
    bStarGBs,
    winner: tCpuMs <= tGpuMs ? 'cpu' : 'gpu',
    gpuPeakMiB: 3 * gMiB, // 288 MiB
    cpuPathGpuMiB: gMiB, // 96 MiB
  };
}

// Step 3: Pipeline schedules, MoE Capacity Factor & Unequal Attention
export const PP_SCHEDULES_M8 = [
  { id: 'gpipe', name: '填满排空 (GPipe)', finishMs: 337, idleMs: 96, peakMiB: 2448, method: '无（基准）', cost: '激活驻留最高', color: '#8c8a85' },
  { id: '1f1b', name: '1F1B', finishMs: 347, idleMs: 106, peakMiB: 921, method: '提前反向释放激活', cost: '交错依赖慢约 3%', color: '#63d48c' },
  { id: 'interleaved', name: '交错式 1F1B (v=2)', finishMs: 298, idleMs: 57, peakMiB: 1329, method: '每卡层块拆成 v 段', cost: '前向消息 24→56 次', color: '#7ab3f8' },
  { id: 'zbh1', name: '零气泡 ZB-H1', finishMs: 283, idleMs: 42, peakMiB: 1226, method: 'dW 延后填入空隙', cost: '后段激活多留 3 批', color: '#eab354' },
  { id: 'dualpipe', name: 'DualPipe', finishMs: 306, idleMs: 65, peakMiB: 1612, method: '两端相向注入', cost: '每卡存两份参数', color: '#b497f8' },
];

export function calcPipelineBubble({ p = 4, m = 8, v = 1 } = {}) {
  const utilPct = (m / (m + (p - 1) / v)) * 100;
  const bubbleSharePct = ((p - 1) / (v * m + p - 1)) * 100;
  return { p, m, v, utilPct, bubbleSharePct };
}

export function calcMoeCapacity({ c = 1.25, E = 128, k = 8, tokens = 8192 } = {}) {
  const totalDispatches = tokens * k; // 65,536
  const avgRows = totalDispatches / E; // 512
  const cap = Math.floor(c * avgRows);
  const half = E / 2;
  const hotRows = avgRows * 1.5; // 768
  const coldRows = avgRows * 0.5; // 256

  const dropped = half * Math.max(0, hotRows - cap);
  const pad = half * Math.max(0, cap - hotRows) + half * Math.max(0, cap - coldRows);
  const totalExec = E * cap;

  return {
    c,
    cap,
    dropped,
    dropPct: (dropped / totalDispatches) * 100,
    pad,
    padPct: totalExec > 0 ? (pad / totalExec) * 100 : 0,
    totalExec,
  };
}

export function calcUnequalAttention({ s1 = 7168, total = 8192 } = {}) {
  const s2 = total - s1;
  const pairFn = (s) => (s * (s + 1)) / 2;
  const pairs = pairFn(s1) + pairFn(s2);
  const eqPairs = 2 * pairFn(total / 2);
  const extraPct = ((pairs / eqPairs) - 1) * 100;

  return { s1, s2, pairs, eqPairs, extraPct };
}

// Step 4: Checkpoint Interval, Async Recovery & Host Jitter
export const ASYNC_CKPT_SCENARIOS = [
  { id: 'slow', label: 'Good 档 7 GB/s', bwGBs: 7, uploadS: 16, commit1: 36.5, commit2: 56.5, failAt: 50, restoreAt: 20, redoS: 30, color: '#d4735e' },
  { id: 'fast', label: 'Better 档 20 GB/s', bwGBs: 20, uploadS: 5.6, commit1: 26.1, commit2: 46.1, failAt: 50, restoreAt: 40, redoS: 10, color: '#52d1a0' },
];

export const STRAGGLER_TABLE = [
  { gpus: 8, zScore: 1.42, s2: 54.3, s5: 56.5 },
  { gpus: 48, zScore: 2.23, s2: 55.1, s5: 58.6 },
  { gpus: 1024, zScore: 3.25, s2: 56.2, s5: 61.3 },
];

export function calcCheckpointInterval({
  gpus = 1024,
  tauSec = 900,
  saveBwGBs = 7,
  ckptBytes = 114670295040,
  recoverSec = 120,
  spikeDays = 0,
} = {}) {
  const lamHw = gpus / (1024 * 7.9 * 3600);
  const lamSpike = spikeDays > 0 ? 1 / (spikeDays * 86400) : 0;
  const lamTotal = lamHw + lamSpike;
  const cSave = ckptBytes / (saveBwGBs * 1e9); // 16.38 s @ 7 GB/s
  const tauStarSec = Math.sqrt((2 * cSave) / lamTotal);

  const savePct = (cSave / tauSec) * 100;
  const redoPct = ((lamTotal * tauSec) / 2) * 100;
  const recoverPct = lamTotal * recoverSec * 100;
  const totalPct = savePct + redoPct + recoverPct;

  return {
    gpus,
    tauSec,
    cSave,
    tauStarSec,
    savePct,
    redoPct,
    recoverPct,
    totalPct,
    mtbfHours: 1 / (lamHw * 3600),
  };
}

export function calcHostJitter({ gpus = 8192, pSingle = 1e-4 } = {}) {
  const affectedPct = (1 - (1 - pSingle) ** gpus) * 100;
  const pMaxFor1Pct = 1 - 0.99 ** (1 / gpus);
  return { gpus, pSingle, affectedPct, pMaxFor1Pct };
}

// Step 5: RL Feedback Loop, 32 vs 48 Card Design Finale & 1T Scale
export function calcRlPipeline({ rGen = 12, rVer = 6, rLearn = 8, keepQ = 0.75 } = {}) {
  const upstream = Math.min(rGen, rVer);
  const afterFilter = keepQ * upstream;
  const rEff = Math.min(rLearn, afterFilter);
  let bottleneck = '验证阶段';
  if (rLearn <= afterFilter) bottleneck = '学习端';
  else if (rGen < rVer) bottleneck = '生成端';
  return { rGen, rVer, rLearn, keepQ, afterFilter, rEff, bottleneck };
}

export function calcRlAsyncCycle({ tGen = 40, tLearn = 16, tSync = 4, keepQ = 0.8 } = {}) {
  const syncCycle = tGen + tLearn + tSync; // 60 s
  const asyncCycle = Math.max(tGen, tLearn) + tSync; // 44 s
  const qMinPct = (asyncCycle / syncCycle) * 100; // 73.3%
  const gainPct = ((keepQ / asyncCycle) / (1 / syncCycle) - 1) * 100;
  return { syncCycle, asyncCycle, qMinPct, keepQ, gainPct, wins: gainPct > 0 };
}

export function calcDesignCase({
  gpus = 48,
  mfuPct = 40,
  prefetch = true,
  sharedNic = false,
  inputWaitS = 0.5,
} = {}) {
  const is48 = gpus === 48;
  const comp40 = is48 ? 52.2 : 78.3;
  const linkBase = is48 ? 12.0 : 17.9;
  const overhead = is48 ? 0.0108 : 0.0102;
  const memUsedGiB = is48 ? 12.5 : 13.8;

  const compS = comp40 * (40 / mfuPct);
  const linkFullS = sharedNic ? (is48 ? 15.4 : 22.8) : linkBase;
  const commWaitS = prefetch ? 0.08 : linkFullS;
  const stepS = compS + commWaitS + inputWaitS;
  const baseDays = (TOTAL_STEPS * stepS) / 86400;
  const finishDays = 5 + baseDays * (1 + overhead);
  const maxStepS = (25 * 86400) / (TOTAL_STEPS * (1 + overhead));

  return {
    gpus,
    mfuPct,
    prefetch,
    sharedNic,
    memUsedGiB,
    compS,
    linkFullS,
    commWaitS,
    inputWaitS,
    stepS,
    baseDays,
    overheadPct: overhead * 100,
    finishDays,
    maxStepS,
    marginDays: 30 - finishDays,
    meets30d: finishDays <= 30,
  };
}

export function calcScale1T({ paramsT = 1, tokensT = 20, mfuPct = 40, gpus = 16384 } = {}) {
  const flops = 6 * paramsT * 1e12 * tokensT * 1e12;
  const specs = [
    { id: 'a100', name: 'A100 80G', pflops: 312, color: '#7ab3f8' },
    { id: 'h100', name: 'H100 SXM', pflops: 989.4, color: '#eab354' },
    { id: 'b200', name: 'B200', pflops: 2250, color: '#52d1a0' },
  ];
  return specs.map((s) => {
    const days = flops / (gpus * s.pflops * 1e12 * (mfuPct / 100)) / 86400;
    const reqGpus90d = Math.ceil(flops / (90 * 86400 * s.pflops * 1e12 * (mfuPct / 100)));
    return { ...s, days, reqGpus90d, meets90d: days <= 90 };
  });
}

export const DESIGN_32_VS_48_ROWS = [
  { item: '八卡主机数 / 微批累积', c32: '4 台 · 12 次/卡', c48: '6 台 · 8 次/卡' },
  { item: 'ZeRO-3 预计峰值 / 可用显存', c32: '13.8 / 22 GiB', c48: '12.5 / 22 GiB' },
  { item: '每步单卡计算 (40% 效率)', c32: '78.3 s', c48: '52.2 s' },
  { item: '每步链路总量 / 暴露等待', c32: '17.9 s / 0.08 s', c48: '12.0 s / 0.08 s' },
  { item: '每步总耗时（含 0.5 s 输入）', c32: '78.9 s', c48: '52.8 s' },
  { item: 'Checkpoint + 故障恢复开销', c32: '1.02%', c48: '1.08%' },
  { item: '基础训练 / 含 5 天预留总工期', c32: '29.0 d / 34.3 d ✗', c48: '19.4 d / 24.6 d ✓' },
];

export const CH10_DECISION_LEDGER = [
  { topic: '临界 batch size', metric: 'B_noise = 2M tok', result: '上限 1.64×', tip: '1536 卡弱扩 12.1 d vs 强扩 0.8 d' },
  { topic: '训练状态容量', metric: 'Qwen3-8B BF16 Adam', result: '16 B/参 (131.1 GB)', tip: '8× 推理权重，常驻先于激活' },
  { topic: 'ZeRO / FSDP', metric: 'd=8 → 32 → 48', result: '15.3 → 3.8 → 2.5 GiB', tip: '峰值还须加缓冲，非直接减半' },
  { topic: '卸载梯度转换', metric: '96 MiB BF16→FP32', result: 'B* = 147.3 GB/s', tip: 'PCIe 在 CPU 转，C2C 在 GPU 转' },
  { topic: '流水线调度', metric: '4 阶段 8 微批', result: 'ZB-H1 283 ms', tip: '1F1B 最省显存 (921M) 却慢 3%' },
  { topic: 'MoE 容量因子', metric: 'E=128, 1.5× 热', result: 'c=1.5 零丢弃', tip: '代价是 33.3% 补零浪费' },
  { topic: '保存周期 & 抖动', metric: '1024 卡 / 8192 卡', result: 'τ*=965 s / P=55.9%', tip: '绑定核+核隔离压低单机 p' },
  { topic: 'RL 异步与切换', metric: 'q*=73.3% · 40+16+4s', result: '峰值 83.3→59.3 GiB', tip: '先载权重→释训练→再分 KV' },
];
