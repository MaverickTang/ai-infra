// Chapter 9 exact numerical models matching 09-分布式推理.md

export const CH9_CARDS = {
  a100: {
    id: 'a100',
    name: 'A100 80GB SXM',
    short: 'A100',
    effTflops: 156,
    effBwGBs: 1020,
    prefillTokS: 9566,
    decodeTokS: 580,
    color: '#7ab3f8',
    role: '算力强 · 擅长 Prefill',
  },
  h20: {
    id: 'h20',
    name: 'H20 SXM5 96GB',
    short: 'H20',
    effTflops: 74,
    effBwGBs: 2048,
    prefillTokS: 4538,
    decodeTokS: 1166,
    color: '#52d1a0',
    role: '带宽强 · 擅长 Decode',
  },
};

export const KV_FORMATS = {
  gqa: {
    id: 'gqa',
    label: 'Qwen3-8B GQA',
    short: 'GQA 1.125 GiB',
    bytes8k: 1207959552, // 1.125 GiB exact (8192 * 144 KiB)
    gib: 1.125,
    mib: 1152,
    kibPerTok: 144,
    color: '#eab354',
  },
  mla: {
    id: 'mla',
    label: '紧凑 MLA (DeepSeek-V3)',
    short: 'MLA 549 MiB',
    bytes8k: 575668224, // 61 * (512 + 64) * 2 * 8192 = 575,668,224 B
    gib: 575668224 / (1024 ** 3),
    mib: 549,
    kibPerTok: 68.625,
    color: '#b497f8',
  },
};

export const PD_WORKLOAD_PRESETS = [
  {
    id: 'base',
    label: '基准推理 (8K/1025)',
    newPrefillTok: 8192,
    decodeSteps: 1024,
    bestA100P: 4,
    bestH20P: 0,
    note: '4A100 P / 4H20 D 最优 (4.55 req/s)',
  },
  {
    id: 'prefixHit',
    label: '前缀命中 (6144)',
    newPrefillTok: 2048,
    decodeSteps: 1024,
    bestA100P: 2,
    bestH20P: 0,
    note: '2A100 P / 2A100+4H20 D 最优 (5.69 req/s)',
  },
  {
    id: 'shortOut',
    label: '短输出 (129 tok)',
    newPrefillTok: 8192,
    decodeSteps: 128,
    bestA100P: 4,
    bestH20P: 3,
    note: '4A100+3H20 P / 1H20 D 最优 (6.33 req/s)',
  },
];

export function calcPdCluster({
  a100P = 4,
  h20P = 0,
  totalA100 = 4,
  totalH20 = 4,
  newPrefillTok = 8192,
  decodeSteps = 1024,
  linkGBs = 25,
  kvFormat = 'gqa',
} = {}) {
  const tPA = newPrefillTok / CH9_CARDS.a100.prefillTokS;
  const tDA = decodeSteps / CH9_CARDS.a100.decodeTokS;
  const tPH = newPrefillTok / CH9_CARDS.h20.prefillTokS;
  const tDH = decodeSteps / CH9_CARDS.h20.decodeTokS;

  const coLocatedReqS = totalA100 / (tPA + tDA) + totalH20 / (tPH + tDH);
  const homo8A100ReqS = 8 / (tPA + tDA);
  const homo3P5DReqS = Math.min(3 / tPA, 5 / tDA);

  const a100D = totalA100 - a100P;
  const h20D = totalH20 - h20P;

  const muP = a100P / tPA + h20P / tPH;
  const muD = a100D / tDA + h20D / tDH;

  const fmt = KV_FORMATS[kvFormat] || KV_FORMATS.gqa;
  const kvBytes = fmt.bytes8k;
  const alphaMs = 0.005; // 5 us startup
  const tHandoffMs = (kvBytes / (linkGBs * 1e9)) * 1000 + alphaMs;
  const muLink = (linkGBs * 1e9) / kvBytes;
  const muSystem = Math.min(muP, muD, muLink);

  let bottleneck = 'D';
  if (muP <= muD && muP <= muLink) bottleneck = 'P';
  else if (muLink <= muP && muLink <= muD) bottleneck = 'Link';

  return {
    tPA,
    tDA,
    tPH,
    tDH,
    a100P,
    a100D,
    h20P,
    h20D,
    coLocatedReqS,
    homo8A100ReqS,
    homo3P5DReqS,
    muP,
    muD,
    muLink,
    muSystem,
    tHandoffMs,
    kvMiB: fmt.mib,
    kvGiB: fmt.gib,
    bottleneck,
    speedupVsColoc: muSystem / coLocatedReqS,
  };
}

// Step 2: AF Disaggregation (CPU vs GPU MoE Expert Locality, Example 9.3)
const EXPERT_P_E = 3 * 4096 * 1536; // 18,874,368 params
const EXPERT_W_E = 36 * 1024 * 1024; // 36 MiB BF16 = 37,748,736 B
const EXPERT_H = 4096;
const EXPERT_B = 2; // BF16 bytes
const ALPHA_AF_S = 5e-6;
const GPU_A100_40G_TFLOPS = 156;
const GPU_A100_40G_BW_GBS = 778;

export function calcAfLocality({
  m = 1,
  cpuKernel = 'avx512',
  dramGBs = 220,
  linkGBs = 25,
  numExperts = 8,
} = {}) {
  const cCpu = cpuKernel === 'amx' ? 21.3e12 : 1.8e12;
  const cGpu = GPU_A100_40G_TFLOPS * 1e12;
  const bD = dramGBs * 1e9;
  const bH = GPU_A100_40G_BW_GBS * 1e9;
  const bL = linkGBs * 1e9;

  const flops1 = 2 * m * EXPERT_P_E;
  const cpuLink1 = 2 * ALPHA_AF_S + (2 * m * EXPERT_H * EXPERT_B) / bL;
  const cpuComp1 = flops1 / cCpu;
  const cpuMem1 = EXPERT_W_E / bD;
  const tCpu1 = cpuLink1 + Math.max(cpuComp1, cpuMem1);

  const gpuLink1 = ALPHA_AF_S + EXPERT_W_E / bL;
  const gpuComp1 = flops1 / cGpu;
  const gpuMem1 = EXPERT_W_E / bH;
  const tGpu1 = gpuLink1 + Math.max(gpuComp1, gpuMem1);

  // Find exact integer crossover m where T_G(m) < T_C(m)
  let crossoverM = null;
  for (let cand = 1; cand <= 4096; cand += 1) {
    const f = 2 * cand * EXPERT_P_E;
    const tc = 2 * ALPHA_AF_S + (2 * cand * EXPERT_H * EXPERT_B) / bL + Math.max(f / cCpu, EXPERT_W_E / bD);
    const tg = ALPHA_AF_S + EXPERT_W_E / bL + Math.max(f / cGpu, EXPERT_W_E / bH);
    if (tg < tc) {
      crossoverM = cand;
      break;
    }
  }

  return {
    m,
    cpuKernel,
    dramGBs,
    linkGBs,
    numExperts,
    tCpuMs: tCpu1 * numExperts * 1000,
    tGpuMs: tGpu1 * numExperts * 1000,
    cpuLinkMs: cpuLink1 * numExperts * 1000,
    cpuCompMs: cpuComp1 * numExperts * 1000,
    cpuMemMs: cpuMem1 * numExperts * 1000,
    gpuLinkMs: gpuLink1 * numExperts * 1000,
    gpuExecMs: Math.max(gpuComp1, gpuMem1) * numExperts * 1000,
    cpuBound: cpuComp1 >= cpuMem1 ? 'compute' : 'memory',
    winner: tCpu1 <= tGpu1 ? 'cpu' : 'gpu',
    mIsoCpu: cCpu / bD, // where 2mP_e/C_C = 2P_e/B_D
    crossoverM,
    flopsG: (flops1 * numExperts) / 1e9,
  };
}

export function calcMoeBatchSpread({ M = 64, E = 128, K = 8, dramGBs = 220 } = {}) {
  const expertMiB = 36;
  const expertBytes = expertMiB * 1024 * 1024;
  const dispatches = M * K;
  const flopsG = (dispatches * 2 * EXPERT_P_E) / 1e9;
  const expectedU = E * (1 - (1 - K / E) ** M);

  const uniformBytes = E * expertBytes;
  const randomBytes = expectedU * expertBytes;
  const concentratedBytes = K * expertBytes;

  return {
    dispatches,
    flopsG,
    expectedU,
    uniformGiB: uniformBytes / (1024 ** 3),
    uniformMs: (uniformBytes / (dramGBs * 1e9)) * 1000,
    randomGiB: randomBytes / (1024 ** 3),
    randomMs: (randomBytes / (dramGBs * 1e9)) * 1000,
    concentratedMiB: concentratedBytes / (1024 ** 2),
    concentratedMs: (concentratedBytes / (dramGBs * 1e9)) * 1000,
    readRatio: uniformBytes / concentratedBytes,
  };
}

// Step 3: Large-EP Skew, Micro-batch Pipeline & Replica Payback
export const EP_RANDOM_BASELINE = {
  8: 1.04,
  32: 1.15,
  64: 1.24,
  256: 1.52,
};

export function calcEpSkew({ ep = 32, hotMult = 4, n = 1024, k = 8, E = 256 } = {}) {
  const total = n * k; // 8192 dispatches
  const idealExp = total / E; // 32 rows per expert
  const perCardExp = E / ep;
  const hotExpRows = Math.min(total, hotMult * idealExp);
  const otherExpRows = (total - hotExpRows) / (E - 1);
  const hotCardRows = hotExpRows + (perCardExp - 1) * otherExpRows;
  const idealCardRows = total / ep;
  const moeLb = hotCardRows / idealCardRows;
  const idlePctAvg = (1 - 1 / moeLb) * 100;

  return {
    ep,
    hotMult,
    perCardExp,
    hotExpRows,
    hotCardRows,
    idealCardRows,
    moeLb,
    extraPct: (moeLb - 1) * 100,
    idlePctAvg,
    randomBaseline: EP_RANDOM_BASELINE[ep] || 1.2,
  };
}

export const EP_PIPELINE_EX95 = [
  { id: 'balanced', label: '均衡 4 组', dispatchMs: 0.336, gemmMs: 0.156, combineMs: 0.336, totalMs: 0.827, color: '#7ab3f8', note: '0.336 + 0.156 + 0.336 ms' },
  { id: 'hotspot', label: '2.5× 热点', dispatchMs: 0.840, gemmMs: 0.390, combineMs: 0.840, totalMs: 2.068, color: '#d4735e', note: '最忙组拖垮整层同步屏障' },
  { id: 'pipe2', label: '双微批流水', dispatchMs: 0.290, gemmMs: 0.156, combineMs: 0.290, totalMs: 0.581, color: '#52d1a0', note: '通信与计算重叠（需避开 49% HBM 争用）' },
];

export function calcReplicaPayback({
  bwGBs = 450,
  copies = 7,
  expertMiB = 36,
  alphaUs = 5,
  savePerBatchMs = 402784256 / 1675 / 1e6, // exact book value ~0.2404682 ms
} = {}) {
  const totalBytes = copies * expertMiB * 1024 * 1024; // 252 MiB
  const xferMs = (totalBytes / (bwGBs * 1e9)) * 1000;
  const prepMs = xferMs + copies * (alphaUs / 1000);
  const paybackBatches = Math.ceil(prepMs / savePerBatchMs);

  return {
    bwGBs,
    copies,
    totalMiB: copies * expertMiB,
    xferMs,
    prepMs,
    savePerBatchMs,
    paybackBatches,
  };
}

export const V41_PROD_CONFIG = [
  { stage: 'Prefill 池', ep: 'EP2–8', reason: '每专家分到海量 token，算力主导，选显存放得下的最小 EP 省跨卡流量', redundant: '4 份/卡', window: '统计 100 步 / 重排 1,000 步', lb: '1.045–1.074', color: '#7ab3f8' },
  { stage: 'Decode 池', ep: 'EP64–128', reason: '每步只出 1 词，读权重主导，把 EP 拉到硬件极限砍小每卡权重', redundant: '1 份/卡', window: '统计 1,000 步 / 重排 10,000 步', lb: '1.090', color: '#52d1a0' },
];

// Step 4: 4-Tier KV Storage, Preloading & SSD Endurance (DGX A100)
export const KV_TIERS_DGX_A100 = [
  { id: 'hbm', name: 'HBM 显存', capLabel: '≤ 63.6 GB', capGB: 63.6, path: '已在 GPU 上', readMs: 0, retainSec: 45, retainLabel: '45 s', color: '#63d48c' },
  { id: 'dram', name: '主机内存', capLabel: '256 GiB', capGB: 274.88, path: 'PCIe 4.0 x16 (25 GB/s)', readMs: 48.3, retainSec: 195, retainLabel: '195 s', color: '#7ab3f8' },
  { id: 'ssd', name: '本地 NVMe SSD', capLabel: '3.84 TB', capGB: 3840, path: '顺序读 (7.1 GB/s)', readMs: 170, retainSec: 2722, retainLabel: '45 min', color: '#eab354' },
  { id: 'remote', name: '远端存储池', capLabel: '按节点扩展', capGB: 99999, path: '网卡 25 GB/s → PCIe', readMs: 96.6, retainSec: 99999, retainLabel: '无限池', color: '#b497f8' },
];

export const RECOMPUTE_8K_MS = 856;

export function calcKvTierNeeds({
  reuseIntervalSec = 600,
  kvRateGBs = 1.41,
  linkGBs = 25,
  reuseCountK = 1,
} = {}) {
  const reqGB = kvRateGBs * reuseIntervalSec;
  const kvBytes = 1.125 * 1024 ** 3;
  const tReadMs = (kvBytes / (linkGBs * 1e9)) * 1000;
  const tWriteMs = tReadMs;
  const fetchTotalMs = tWriteMs + reuseCountK * tReadMs;
  const recomputeTotalMs = reuseCountK * RECOMPUTE_8K_MS;
  const netSaveMs = recomputeTotalMs - fetchTotalMs;
  const minTier = reqGB <= 63.6 ? 'HBM' : reqGB <= 274.88 ? '主机内存' : reqGB <= 3840 ? '本地 SSD' : '远端存储池';
  const bMinGBs = kvRateGBs; // exact equivalence: V/B = V/r => B = r

  return {
    reuseIntervalSec,
    reqGB,
    minTier,
    tReadMs,
    tWriteMs,
    fetchTotalMs,
    recomputeTotalMs,
    netSaveMs,
    worthSaving: netSaveMs > 0,
    bMinGBs,
  };
}

export function calcLayerPreload({
  preloadLayers = 14,
  newTokens = 256,
  linkGBs = 25,
  layers = 36,
  layerMiB = 32,
} = {}) {
  const tReadLayerMs = ((layerMiB * 1024 * 1024) / (linkGBs * 1e9)) * 1000; // ~1.342 ms @ 25 GB/s
  const tCompTotalMs = 30.86 * (newTokens / 256); // 30.86 ms @ 256 tokens
  const tCompLayerMs = tCompTotalMs / layers; // ~0.857 ms
  const serialMs = layers * tReadLayerMs + tCompTotalMs;

  let gpuCursor = 0;
  const trace = [];
  for (let i = 0; i < layers; i += 1) {
    const readDone = i < preloadLayers ? 0 : (i - preloadLayers + 1) * tReadLayerMs;
    const compStart = Math.max(gpuCursor, readDone);
    const compEnd = compStart + tCompLayerMs;
    trace.push({ layer: i, readDone, compStart, compEnd, stalled: readDone > gpuCursor + 1e-6 });
    gpuCursor = compEnd;
  }

  let minPreloadLayers = layers;
  for (let p = 0; p <= layers; p += 1) {
    let cur = 0;
    for (let i = 0; i < layers; i += 1) {
      const rd = i < p ? 0 : (i - p + 1) * tReadLayerMs;
      cur = Math.max(cur, rd) + tCompLayerMs;
    }
    if (cur <= tCompTotalMs + 0.05) {
      minPreloadLayers = p;
      break;
    }
  }

  return {
    preloadLayers,
    preloadMiB: preloadLayers * layerMiB,
    tReadLayerMs,
    tCompLayerMs,
    tCompTotalMs,
    serialMs,
    totalMs: gpuCursor,
    hiddenMs: serialMs - gpuCursor,
    minPreloadLayers,
    minBufferMiB: minPreloadLayers * layerMiB,
    fullyHidden: gpuCursor <= tCompTotalMs + 0.05,
    trace,
  };
}

export function calcSsdEndurance({
  kvRateGBs = 1.41,
  ssdCapTB = 3.84,
  dwpd = 1.0,
  prefixHitPct = 0,
} = {}) {
  const effRateGBs = kvRateGBs * (1 - prefixHitPct / 100);
  const budgetMBs = (ssdCapTB * 1e12 * dwpd) / 86400 / 1e6; // 44.44 MB/s
  const overloadX = (effRateGBs * 1000) / budgetMBs;
  const admitPct = Math.min(100, (budgetMBs / (effRateGBs * 1000)) * 100);
  const burnMonths = 60 / overloadX;

  return {
    effRateGBs,
    budgetMBs,
    overloadX,
    admitPct,
    burnMonths,
  };
}

// Step 5: Startup Backlog Drain, Live Migration & Example 9.8 Finale
export function calcStartupDrain({
  lambda = 3.5,
  startupSec = 10,
  mu = 4.55,
  deadlineSec = 60,
} = {}) {
  const backlogAtReady = lambda * startupSec;
  const netRate = mu - lambda;
  const diverges = netRate <= 0;
  const drainSec = diverges ? Infinity : backlogAtReady / netRate;
  const totalSec = diverges ? Infinity : startupSec + drainSec;
  const meetsDeadline = !diverges && totalSec <= deadlineSec;
  const minMuForDeadline = lambda + backlogAtReady / Math.max(1, deadlineSec - startupSec);

  return {
    lambda,
    startupSec,
    mu,
    deadlineSec,
    backlogAtReady,
    netRate,
    diverges,
    drainSec,
    totalSec,
    meetsDeadline,
    minMuForDeadline,
  };
}

export function calcLiveMigration({
  kvGB = 41.1,
  growthGBs = 0.172,
  linkGBs = 25,
  setupSec = 9.0,
} = {}) {
  const netBw = linkGBs - growthGBs;
  const catchupSec = netBw > 0 ? kvGB / netBw : Infinity;
  return {
    kvGB,
    growthGBs,
    linkGBs,
    setupSec,
    catchupSec,
    totalReconfigSec: setupSec + catchupSec,
  };
}

export const EX98_CONFIGS = [
  { id: 'coloc', name: '8 完整副本 (4A100+4H20)', mu: '3.02', kvXfer: '0 ms', linkLoad: '0 GB/s', drain: '永久发散 ✗', reuseNote: '无复用也无法扛住 3.5 req/s', ok: false, color: '#8c8a85' },
  { id: 'pd-gqa', name: '直连 PD (GQA 1.125 GiB)', mu: '4.55', kvXfer: '48.3 ms', linkLoad: '4.23 GB/s', drain: '43.3 s ✓', reuseNote: '无复用最优；若后续需复用需另建池', ok: true, color: '#63d48c' },
  { id: 'pool-gqa', name: 'PD + 共享池 (GQA)', mu: '4.55', kvXfer: '96.6 ms', linkLoad: '8.46 GB/s', drain: '43.3 s ✓', reuseNote: '无复用双倍占网；复用 1 次净省 760 ms', ok: true, color: '#7ab3f8' },
  { id: 'pd-mla', name: '直连 PD (紧凑 MLA 549 MiB)', mu: '4.55', kvXfer: '23.0 ms', linkLoad: '2.01 GB/s', drain: '43.3 s ✓', reuseNote: '交接与带宽减半，链路天花板翻倍', ok: true, color: '#b497f8' },
  { id: 'pool-mla', name: 'PD + 共享池 (紧凑 MLA)', mu: '4.55', kvXfer: '46.1 ms', linkLoad: '4.03 GB/s', drain: '43.3 s ✓', reuseNote: '14.5 对/s 上限，兼顾复用与低带宽', ok: true, color: '#52d1a0' },
];

export const CH9_DECISION_LEDGER = [
  { topic: '异构 PD 分离', metric: '4A100 P + 4H20 D', result: '4.55 req/s', gain: '较混布 1.51×', tip: '反过来配会跌到 2.22 req/s' },
  { topic: '负载漂移调配比', metric: '前缀命中 / 短输出', result: '2P+6D / 7P+1D', gain: '5.69 / 6.33 req/s', tip: 'P/D 配比必须随输入输出比动态调整' },
  { topic: 'MLA 压缩交接', metric: '8K 状态 1.125 GiB → 549 MiB', result: '48.3 → 23.0 ms', gain: '带宽省 52%', tip: 'PD 链路上限翻倍，每步需 +2.05 GFLOPs' },
  { topic: 'AF CPU/GPU 拐点', metric: 'Qwen3-235B 8 专家', result: 'm*=72 / 689', gain: 'm=1 快 8.5×', tip: 'AVX-512 与 AMX 彻底改变分工边界' },
  { topic: '大 EP Skew 放大', metric: '4× 热点专家 (E=256)', result: 'EP8 +8% → EP256 4×', gain: '均值卡空转 75%', tip: 'V4.1 Prefill 用 EP2–8，Decode 用 EP64–128' },
  { topic: '热点副本回本', metric: '7×36 MiB = 252 MiB', result: 'NVLink 0.622 ms', gain: '3 批 vs 跨机 23 批', tip: '先查单卡余量，再看拷贝能否快速摊薄' },
  { topic: 'CachedAttention 预加载', metric: '前 14 层 (448 MiB)', result: '79.2 → 30.9 ms', gain: '100% 掩盖读取', tip: 'SSD 1 DWPD 仅 44.4 MB/s，准入 ≤ 3.15%' },
  { topic: '启动排空 & 热迁移', metric: '35 积压 · 60 s 期限', result: 'μ ≥ 4.20 req/s', gain: 'PD 43.3 s 过线', tip: 'TP 切换软件准备 9 s 远大于 1.66 s 追赶' },
];
