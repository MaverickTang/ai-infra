/**
 * Verified benchmarks & pure calculators for Chapter 5: 算子与运行时 (Kernels & Runtime).
 * Every constant matches 《深入理解 AI Infra》 Ch 05 and is cross-checked by scripts/audit.mjs.
 */

export function calcSmOccupancy({
  threadsPerBlock = 256,
  regsPerThread = 128,
  smemKiB = 97,
  loadsPerWarp = 4,
}) {
  const maxBlocks = 32;
  const maxThreads = 2048;
  const maxRegs = 65536;
  const maxSmemKiB = 228;
  const hbmBwGBs = 3350;
  const numSms = 132;
  const latencyNs = 600;

  const byBlocks = maxBlocks;
  const byThreads = Math.floor(maxThreads / threadsPerBlock);
  const byRegs = Math.floor(maxRegs / (threadsPerBlock * regsPerThread));
  const bySmem = Math.floor(maxSmemKiB / smemKiB);

  const bSm = Math.max(0, Math.min(byBlocks, byThreads, byRegs, bySmem));
  const activeWarps = bSm * (threadsPerBlock / 32);
  const maxWarps = maxThreads / 32; // 64
  const occPct = (activeWarps / maxWarps) * 100;

  const rSmGBs = hbmBwGBs / numSms; // 25.38 GB/s
  const bNeedBytes = rSmGBs * 1e9 * (latencyNs * 1e-9); // 15,227 B
  const bHaveBytes = activeWarps * loadsPerWarp * 512; // 16 B/thread * 32 threads = 512 B/load
  const coverage = bHaveBytes / bNeedBytes;

  const limiters = [];
  if (byRegs === bSm) limiters.push('寄存器');
  if (bySmem === bSm) limiters.push('共享内存');
  if (byThreads === bSm) limiters.push('线程槽');
  if (byBlocks === bSm) limiters.push('块槽');

  return {
    byBlocks,
    byThreads,
    byRegs,
    bySmem,
    bSm,
    activeWarps,
    maxWarps,
    occPct,
    rSmGBs,
    bNeedBytes,
    bHaveBytes,
    coverage,
    limiters,
  };
}

export function calcGemmTiling({
  tileM = 64,
  tileN = 64,
  tileK = 32,
  M = 1024,
  K = 4096,
  N = 12288,
  smCapKB = 100,
}) {
  const sBytes = 2 * tileM * tileK + 2 * tileK * tileN + 4 * tileM * tileN;
  const sKiB = sBytes / 1024;
  const blocksPerSm = Math.floor((smCapKB * 1000) / sBytes);
  const aReads = N / tileN;
  const wReads = M / tileM;
  const vMiB = aReads * 8 + wReads * 96 + 24;
  const flops = 2 * M * K * N;
  const arithIntensity = flops / (vMiB * 1024 * 1024);
  return {
    tileM,
    tileN,
    tileK,
    sBytes,
    sKiB,
    blocksPerSm,
    aReads,
    wReads,
    vMiB,
    flopsG: flops / 1e9,
    arithIntensity,
  };
}

export function calcTileTradeoff(bwRatio128Over64 = 0.7) {
  const timeRatio = (1560 / 3096) / bwRatio128Over64;
  return {
    threshold: 1560 / 3096,
    timeRatio,
    win128: timeRatio < 1,
  };
}

/**
 * Shared Memory 32-Bank mapping for a 32x32 FP32 matrix (4 B/element = 1 Word).
 */
export function bankOf(mode, r, c) {
  if (mode === 'padding') return (33 * r + c) % 32;
  if (mode === 'swizzle') return (c ^ r) % 32;
  return (32 * r + c) % 32;
}

export function calcBankConflictStats(mode = 'naive', accessDir = 'col', fixedIdx = 0) {
  const counts = new Array(32).fill(0);
  for (let i = 0; i < 32; i++) {
    const r = accessDir === 'row' ? fixedIdx : i;
    const c = accessDir === 'row' ? i : fixedIdx;
    counts[bankOf(mode, r, c)] += 1;
  }
  const maxWays = Math.max(...counts);
  const extraSpacePct = mode === 'padding' ? (1 / 32) * 100 : 0;
  const aligned128 = mode !== 'padding';
  return { maxWays, rounds: maxWays, extraSpacePct, aligned128 };
}

export const SPLIT_K_COMPARE = [
  {
    id: 'nosplit',
    name: '不切分（1 行 1 任务）',
    tasks: 1024,
    bufKiB: 16,
    trafficMiB: 24.0,
    ulpDiff: 0,
    note: 'HBM 流量最少、数值完全确定，但并行任务少、单任务寄存器压力大。',
  },
  {
    id: 'split8',
    name: 'Split-8（每行切 8 段）',
    tasks: 8192,
    bufKiB: 2,
    trafficMiB: 32.1,
    ulpDiff: 166,
    note: '寄存器压力骤降 8×，但第 2 遍须重读原始输入；因浮点非结合律误差达 166 ULP！',
  },
];

export const SWIGLU_FUSION_MODES = [
  {
    id: 'unfused2',
    name: '未融合 2 核 (SiLU+Mul)',
    kernels: 2,
    trafficMiB: 120,
    peakMiB: 72,
    detail: '读 G(24) 写 T(24) + 读 T(24), U(24) 写 Z(24)',
    color: '#eab354',
    buffers: ['G (24)', 'U (24)', 'T (24)'],
  },
  {
    id: 'unfused3',
    name: '未融合 3 核 (+FP8 量化)',
    kernels: 3,
    trafficMiB: 156,
    peakMiB: 72,
    detail: '再多 1 个独立量化核：读 Z(24) 写 Z_q(12)',
    color: '#d4735e',
    buffers: ['G (24)', 'U (24)', 'T/Z (24)'],
  },
  {
    id: 'fused2',
    name: '融合 SwiGLU (1 核)',
    kernels: 1,
    trafficMiB: 72,
    peakMiB: 72,
    detail: '读 G(24), U(24) → 寄存器算完 → 写 Z(24)',
    color: '#7ab3f8',
    buffers: ['G (24)', 'U (24)', 'Z (24)'],
  },
  {
    id: 'fused3',
    name: '三合一融合 (+FP8 量化)',
    kernels: 1,
    trafficMiB: 60,
    peakMiB: 60,
    detail: '读 G(24), U(24) → 寄存器直接量化 → 写 Z_q(12)',
    color: '#52d1a0',
    buffers: ['G (24)', 'U (24)', 'Z_q (12)'],
  },
];

export function calcDoubleBuffer({ n = 4, tMemUs = 1.29, tCompUs = 0.28 }) {
  const tSerial = n * (tMemUs + tCompUs);
  const tPipe = tMemUs + (n - 1) * Math.max(tMemUs, tCompUs) + tCompUs;
  const saveUs = tSerial - tPipe;
  const savePct = (saveUs / tSerial) * 100;
  const speedup = tSerial / tPipe;
  return { tSerial, tPipe, saveUs, savePct, speedup };
}

export const ONLINE_SOFTMAX_BLOCKS = [
  { id: 0, label: 'KV 块 1', scores: [1.0, 2.0], values: [1.0, 3.0] },
  { id: 1, label: 'KV 块 2', scores: [4.0, 2.0], values: [2.0, 0.5] },
  { id: 2, label: 'KV 块 3', scores: [3.0, 5.0], values: [1.5, 4.0] },
];

export function calcOnlineSoftmaxTrace(numBlocks = 3) {
  let m = -Infinity;
  let l = 0;
  let u = 0;
  const trace = [];

  for (let i = 0; i < numBlocks; i++) {
    const blk = ONLINE_SOFTMAX_BLOCKS[i];
    const blkMax = Math.max(...blk.scores);
    const mNew = Math.max(m, blkMax);
    const r = m === -Infinity ? 0 : Math.exp(m - mNew);
    const ps = blk.scores.map((s) => Math.exp(s - mNew));
    const sumP = ps.reduce((a, b) => a + b, 0);
    const sumPV = ps.reduce((acc, p, idx) => acc + p * blk.values[idx], 0);
    const lNew = r * l + sumP;
    const uNew = r * u + sumPV;
    trace.push({
      blockIdx: i,
      label: blk.label,
      scores: blk.scores,
      values: blk.values,
      mOld: m,
      mNew,
      r,
      ps,
      lNew,
      uNew,
      outEst: uNew / lNew,
    });
    m = mNew;
    l = lNew;
    u = uNew;
  }

  // Exact offline ground truth across all 3 blocks
  const allS = ONLINE_SOFTMAX_BLOCKS.flatMap((b) => b.scores);
  const allV = ONLINE_SOFTMAX_BLOCKS.flatMap((b) => b.values);
  const gMax = Math.max(...allS);
  const gPs = allS.map((s) => Math.exp(s - gMax));
  const gL = gPs.reduce((a, b) => a + b, 0);
  const gU = gPs.reduce((acc, p, idx) => acc + p * allV[idx], 0);
  const offlineExact = gU / gL;
  const finalEst = trace[trace.length - 1].outEst;

  return { trace, finalEst, offlineExact, absError: Math.abs(finalEst - offlineExact) };
}

export function calcFlashAttnTiling({ b = 64, L = 8192, d = 128, smemBytes = 99 * 1024 }) {
  // Constraint: 780*a + 256*b + 4*a*b <= 101376 (when d=128)
  const coeffA = 6 * d + 12 + 4 * b; // 780 + 4b
  const coeffB = 2 * d * b; // 256b
  const aMax = Math.floor((smemBytes - coeffB) / coeffA);
  const a = b === 1 ? Math.min(128, aMax) : aMax;
  const qBlocks = Math.ceil(L / a);
  const kvScanMiB = 4; // K+V at 8192*128*2B each = 2+2 = 4 MiB
  const hbmMiB = qBlocks * kvScanMiB + 4; // + Q, O (2+2 MiB)
  const innerSteps = Math.ceil(L / b);
  const onlineUpdates = qBlocks * innerSteps;
  const smemUsed = coeffA * a + coeffB;
  return { aMax, a, qBlocks, kvScanMiB, hbmMiB, innerSteps, onlineUpdates, smemUsed, smemBytes };
}

export function calcHostGpuPipe({ steps = 100, tHostUs = 20, tGpuUs = 20 }) {
  const tSerialUs = steps * (tHostUs + tGpuUs);
  const tPipeUs = tHostUs + (steps - 1) * Math.max(tHostUs, tGpuUs) + tGpuUs;
  const bottleneck = tHostUs > tGpuUs ? 'Host-bound（CPU 派活太慢）' : tGpuUs > tHostUs ? 'Device-bound（GPU 在干活）' : '主从恰好平衡';
  return { tSerialUs, tPipeUs, bottleneck };
}

export function calcCudaGraphTradeoff({ msgMiB = 2, bwGBs = 1792, tGpuUs = 25, launchSaveUs = 15 }) {
  const tEagerUs = tGpuUs + launchSaveUs;
  const copyUs = ((2 * msgMiB * 1024 * 1024) / (bwGBs * 1e9)) * 1e6;
  const tGraphUs = tGpuUs + copyUs;
  const deltaUs = tEagerUs - tGraphUs;
  const xStarMiB = ((bwGBs * 1e9 * launchSaveUs * 1e-6) / 2) / (1024 * 1024);
  return { tEagerUs, copyUs, tGraphUs, deltaUs, worthIt: deltaUs > 0, xStarMiB };
}

export function calcDynamicShapeStrategies(r = 75) {
  const tGeneral = 100 + 17.0 * r;
  const tBucket = 400 + 12.4 * r;
  const tSpec = 900 + 6.8 * r;
  const rCross1 = (400 - 100) / (17.0 - 12.4); // 65.2
  const rCross2 = (900 - 400) / (12.4 - 6.8); // 89.3
  let best = '通用算子';
  if (tBucket <= tGeneral && tBucket <= tSpec) best = '分桶补齐 (Bucketing)';
  else if (tSpec < tGeneral && tSpec < tBucket) best = '精确特化 (Specialization)';
  return { tGeneral, tBucket, tSpec, rCross1, rCross2, best };
}

export const CH5_TECHNIQUE_LEDGER = [
  { tech: 'GEMM 分块 (Tiling)', bottleneck: 'HBM 重复读取', keyNum: '128² vs 32²: 1,560 vs 6,168 MiB', tradeoff: '块太大占 SMEM 会挤掉驻留并发块' },
  { tech: '低 Occupancy + 宽加载', bottleneck: '误以为必须 100% 占用', keyNum: '25% Occ 仍达 2.15× Little 覆盖', tradeoff: '靠 ILP / TMA 维持在途字节数' },
  { tech: 'XOR Swizzle', bottleneck: 'Shared Mem Bank 冲突', keyNum: '32 轮串行 → 1 轮，0% 额外空间', tradeoff: '需配合规则的 2D 异或地址变换' },
  { tech: 'Split-K / 行内切分', bottleneck: '并行度不足 / 寄存器爆表', keyNum: '8,192 任务，但漂移 166 ULP', tradeoff: '改变 Batch 易引发浮点对齐漂移' },
  { tech: '算子融合 (SwiGLU+FP8)', bottleneck: '中间张量落盘读写', keyNum: '156 → 60 MiB（−61.5% 流量）', tradeoff: '流量大减但峰值显存仅降 12 MiB' },
  { tech: '双缓冲异步流水', bottleneck: '搬运/计算串行等待', keyNum: '访存受限时 6.28 → 5.44 μs', tradeoff: '接近拐点 t_m≈t_c 才逼近 2× 提速' },
  { tech: 'FlashAttention', bottleneck: 'S/P 矩阵 O(N²) 流量爆炸', keyNum: '1,032 → 404 MiB（b=64, a=82）', tradeoff: 'b=1 虽省流量但更新暴涨 41×' },
  { tech: 'CUDA Graph & 分桶', bottleneck: 'Host-bound CPU 发射开销', keyNum: 'X* = 12.82 MiB；r = 65.2 / 89.3', tradeoff: '大输入 D2D 拷贝反而抵消收益' },
];
