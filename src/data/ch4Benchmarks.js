/**
 * Verified benchmarks & pure calculators for Chapter 4: 加速器架构 (Accelerators).
 * Every constant matches 《深入理解 AI Infra》 Ch 04 and is cross-checked by scripts/audit.mjs.
 */

export const ENERGY_LADDER_7NM = [
  {
    id: 'fma16',
    label: '16-bit 乘加 (FMA, 2 FLOPs)',
    place: '算术核心内',
    pjPerByte: null,
    pjPerBf16: 1.5,
    pjPerFlop: 0.75,
    ratio: 1.0,
    color: '#63d48c',
    note: '做一次乘加其实极省电（0.75 pJ/FLOP）',
  },
  {
    id: 'near_sram',
    label: '近端片上 SRAM 读写',
    place: '贴着核心（百 KB）',
    pjPerByte: 1.25,
    pjPerBf16: 2.5,
    pjPerFlop: null,
    ratio: 1.67,
    color: '#7ab3f8',
    note: '只比算一次贵一点点，分块复用就是为了多住这里',
  },
  {
    id: 'l2_sram',
    label: '全卡 L2 Cache 读写',
    place: '片上中转（数十 MB）',
    pjPerByte: 12.5,
    pjPerBf16: 25.0,
    pjPerFlop: null,
    ratio: 16.67,
    color: '#b497f8',
    note: '比近端 SRAM 贵 10 倍，全芯片 SM 共享',
  },
  {
    id: 'hbm2',
    label: '片外 HBM2 显存读取',
    place: '封装内堆栈（数十 GB）',
    pjPerByte: 31.76,
    pjPerBf16: 63.52,
    pjPerFlop: null,
    ratio: 42.35,
    color: '#d4735e',
    note: '每搬 1 个 BF16 数字的电够算 42 次乘加！',
  },
  {
    id: 'lpddr',
    label: '板载 LPDDR 内存读取',
    place: '主板走线（手机/笔电）',
    pjPerByte: 160.0,
    pjPerBf16: 320.0,
    pjPerFlop: null,
    ratio: 213.33,
    color: '#eab354',
    note: '距离更远电容更大，能耗比计算高 200 多倍',
  },
];

export const TDP_PRESETS = [
  { id: 'h100', name: 'H100 SXM', tdpW: 700, hbmBwGBs: 3350, peakTflops: 989.4, hbmPjPerByte: 31.76, flopPj: 0.75 },
  { id: 'b200', name: 'B200 SXM (参考)', tdpW: 1000, hbmBwGBs: 8000, peakTflops: 2250, hbmPjPerByte: 24.0, flopPj: 0.6 },
  { id: 'rtx5090', name: 'RTX 5090 (GDDR7)', tdpW: 575, hbmBwGBs: 1792, peakTflops: 209.5, hbmPjPerByte: 45.0, flopPj: 0.75 },
];

export const RTX_POWER_COMPARE = [
  { id: 'rtx4090', name: 'RTX 4090', powerW: 450, bwGBs: 1008, timeMs: 16.22, color: '#7ab3f8' },
  { id: 'rtx5090', name: 'RTX 5090', powerW: 575, bwGBs: 1792, timeMs: 9.12, color: '#52d1a0' },
];

/**
 * Qwen3-8B BF16 Decode energy ledger (SI GB: 15.137 GB weight, 1.208 GB KV at 8K, 19.97 GFLOPs/token).
 */
export function calcEnergyBreakdown({ batch = 1, kvLenK = 8, hbmPjPerByte = 31.76, flopPj = 0.75 }) {
  const wBytes = 15.137e9;
  const kvBytesPerTok = 1.208e9 * (kvLenK / 8);
  const flopsPerTok = 19.97e9;

  const jWeight = wBytes * hbmPjPerByte * 1e-12;
  const jKv = batch * kvBytesPerTok * hbmPjPerByte * 1e-12;
  const jCompute = batch * flopsPerTok * flopPj * 1e-12;
  const jTotal = jWeight + jKv + jCompute;
  const jPerTok = jTotal / batch;

  const bFlip = jWeight / (flopsPerTok * flopPj * 1e-12);
  return {
    jWeight,
    jKv,
    jCompute,
    jTotal,
    jPerTok,
    pctWeight: (jWeight / jTotal) * 100,
    pctKv: (jKv / jTotal) * 100,
    pctCompute: (jCompute / jTotal) * 100,
    bFlip,
    bFlipCeil: Math.ceil(bFlip),
  };
}

export function calcTdpBudget({
  tdpW = 700,
  hbmBwGBs = 3350,
  peakTflops = 989.4,
  hbmPjPerByte = 31.76,
  flopPj = 0.75,
}) {
  const hbmPowerW = hbmBwGBs * hbmPjPerByte * 1e-3; // GB/s * pJ/B = mW -> W
  const remComputeW = Math.max(0, tdpW - hbmPowerW);
  const budgetPjPerFlop = remComputeW / peakTflops; // W / (10^12 FLOP/s) = pJ/FLOP
  const ratio = budgetPjPerFlop / flopPj;
  const dvfsCubePct = Math.min(1, Math.cbrt(ratio)) * 100;
  const dvfsLinearPct = Math.min(1, ratio) * 100;
  return {
    hbmPowerW,
    remComputeW,
    budgetPjPerFlop,
    throttled: budgetPjPerFlop < flopPj,
    dvfsCubePct,
    dvfsLinearPct,
  };
}

export function calcEnergyPerStep({ powerW, timeMs }) {
  return powerW * (timeMs / 1000);
}

/**
 * MoE matrix tile padding efficiency:
 * totalDispatches rows distributed evenly across activeExperts, each rounded up to tileM.
 */
export function calcMoePadding({ totalDispatches = 512, activeExperts = 256, tileM = 16 }) {
  const rowsPerExpert = totalDispatches / activeExperts;
  const paddedRowsPerExpert = Math.ceil(rowsPerExpert / tileM) * tileM;
  const wastedRowsPerExpert = paddedRowsPerExpert - rowsPerExpert;
  const totalExecutedRows = activeExperts * paddedRowsPerExpert;
  const totalWastedRows = totalExecutedRows - totalDispatches;
  const etaPct = (totalDispatches / totalExecutedRows) * 100;
  return {
    rowsPerExpert,
    paddedRowsPerExpert,
    wastedRowsPerExpert,
    totalExecutedRows,
    totalWastedRows,
    etaPct,
  };
}

/**
 * B200 SM FlashAttention-4 (128x128, d_h=128) three-unit concurrent pipeline.
 */
export function calcFa4Pipeline({ matrixScale = 1, expScale = 1, smemScale = 1 }) {
  const baseMatrix = 1024;
  const baseExp = 1024;
  const baseSmem = 768;
  const tMatrix = baseMatrix / matrixScale;
  const tExp = baseExp / expScale;
  const tSmem = baseSmem / smemScale;
  const tau = Math.max(tMatrix, tExp, tSmem);
  const speedup = baseMatrix / tau;

  const atMax = [];
  if (tMatrix === tau) atMax.push('Tensor Core 矩阵核');
  if (tExp === tau) atMax.push('MUFU 超越函数 (exp)');
  if (tSmem === tau) atMax.push('SMEM 共享内存带宽');

  return { tMatrix, tExp, tSmem, tau, speedup, atMax };
}

export const QUANT_FORMATS = [
  {
    id: 'bf16',
    name: 'BF16（基准）',
    bits: 16,
    groupSize: 1,
    scaleBytes: 0,
    layout: [
      { label: '符号', bits: 1, color: '#eab354' },
      { label: '指数 (动态范围同 FP32)', bits: 8, color: '#7ab3f8' },
      { label: '尾数 (精度)', bits: 7, color: '#52d1a0' },
    ],
    note: '无需额外缩放因子，训练最稳；但每个权重占满 2 字节。',
  },
  {
    id: 'fp8',
    name: 'FP8 (E4M3)',
    bits: 8,
    groupSize: 128,
    scaleBytes: 2,
    layout: [
      { label: '符号', bits: 1, color: '#eab354' },
      { label: '指数', bits: 4, color: '#7ab3f8' },
      { label: '尾数', bits: 3, color: '#52d1a0' },
    ],
    note: 'Hopper 原生支持，配合每 128 元素组缩放（约 +1.6% 元数据），算力翻倍。',
  },
  {
    id: 'mxfp4',
    name: 'MXFP4 (g=32)',
    bits: 4,
    groupSize: 32,
    scaleBytes: 1,
    layout: [
      { label: '符号', bits: 1, color: '#eab354' },
      { label: '指数', bits: 2, color: '#7ab3f8' },
      { label: '尾数', bits: 1, color: '#52d1a0' },
    ],
    note: 'Blackwell 微缩放格式：每 32 个 4-bit 权重共享 1 字节指数缩放因子（+6.25% 开销）。',
  },
  {
    id: 'int4_g128',
    name: 'INT4 (g=128)',
    bits: 4,
    groupSize: 128,
    scaleBytes: 2,
    layout: [
      { label: '符号', bits: 1, color: '#eab354' },
      { label: '3-bit 均匀整数刻度', bits: 3, color: '#b497f8' },
    ],
    note: 'AWQ / GPTQ 常用格式：每 128 元素配 1 个 FP16 缩放因子，开销仅 +3.1%。',
  },
];

export function calcQuantTraffic({ dim = 4096, bits = 4, groupSize = 32, scaleBytes = 1, fused = true }) {
  const n = dim * dim;
  const bf16MiB = (n * 2) / (1024 * 1024);
  const dataMiB = (n * bits) / 8 / (1024 * 1024);
  const scaleMiB = groupSize > 0 && scaleBytes > 0 ? ((n / groupSize) * scaleBytes) / (1024 * 1024) : 0;
  const quantWeightMiB = dataMiB + scaleMiB;
  const scaleOverheadPct = dataMiB > 0 ? (scaleMiB / dataMiB) * 100 : 0;
  const pctOfBf16 = (quantWeightMiB / bf16MiB) * 100;
  const compressRatio = bf16MiB / quantWeightMiB;
  // Unfused: read quant weight + write BF16 + read BF16 back for GEMM
  const totalHbmMiB = fused ? quantWeightMiB : quantWeightMiB + bf16MiB + bf16MiB;
  return {
    n,
    bf16MiB,
    dataMiB,
    scaleMiB,
    quantWeightMiB,
    scaleOverheadPct,
    pctOfBf16,
    compressRatio,
    totalHbmMiB,
  };
}

/**
 * Little's Law for memory bandwidth:
 * R_eff <= min(R_peak, N_o * s / L)
 */
export function calcLittleLaw({ peakBwGBs = 1792, latencyNs = 500, txBytes = 128, inFlight = 4096 }) {
  const rawReq = (peakBwGBs * 1e9 * latencyNs * 1e-9) / txBytes;
  const requiredNo = Math.ceil(rawReq);
  const requiredKB = (requiredNo * txBytes) / 1000;
  const windowBwGBs = ((inFlight * txBytes) / (latencyNs * 1e-9)) / 1e9;
  const achievedBwGBs = Math.min(peakBwGBs, windowBwGBs);
  const utilPct = (achievedBwGBs / peakBwGBs) * 100;
  return { requiredNo, requiredKB, windowBwGBs, achievedBwGBs, utilPct, latencyBound: windowBwGBs < peakBwGBs };
}

/**
 * Exact discrete-event multi-slot asynchronous pipeline simulator.
 * Reproduces Ch4 §4.4.2 ticks exactly: tc=128 -> 1 slot 1280, 2 slots 768 (64 bubble), 3 slots 704 (0 bubble).
 */
export function calcMultiSlotPipeline({ numSlots = 2, tXfer = 64, tLat = 128, tCompute = 128, numBlocks = 4 }) {
  const tLatencyTotal = tXfer + tLat;
  const slotFreeAt = Array(numSlots).fill(0);
  let prevIssueEnd = 0;
  let prevCompEnd = 0;
  const blocks = [];
  let totalBubbleTicks = 0;

  for (let i = 0; i < numBlocks; i++) {
    let sIdx = 0;
    for (let s = 1; s < numSlots; s++) {
      if (slotFreeAt[s] < slotFreeAt[sIdx]) sIdx = s;
    }
    const issueStart = Math.max(prevIssueEnd, slotFreeAt[sIdx]);
    const issueEnd = issueStart + tXfer;
    const arriveAt = issueStart + tLatencyTotal;
    const compStart = Math.max(prevCompEnd, arriveAt);
    const bubbleTicks = i === 0 ? 0 : Math.max(0, compStart - prevCompEnd);
    totalBubbleTicks += bubbleTicks;
    const compEnd = compStart + tCompute;
    slotFreeAt[sIdx] = compEnd;
    prevIssueEnd = issueEnd;
    prevCompEnd = compEnd;
    blocks.push({ blockIdx: i, slotIdx: sIdx, issueStart, issueEnd, arriveAt, compStart, compEnd, bubbleTicks });
  }

  const minSlots = Math.ceil((tLatencyTotal + tCompute) / Math.max(tXfer, tCompute));
  const idealEnd = tLatencyTotal + numBlocks * Math.max(tXfer, tCompute);
  return { blocks, tLatencyTotal, totalTicks: prevCompEnd, idealEnd, totalBubbleTicks, minSlots };
}

export const CROSS_SM_SYNC_LADDER = [
  { id: 'block', label: '单 SM 内 __syncthreads()', scope: '1 个 SM 寄存器屏障', ns: 7, color: '#63d48c' },
  { id: 'cluster', label: '同 GPC Cluster 同步', scope: '局部互联 / DSMEM', ns: 131, color: '#7ab3f8' },
  { id: 'p2p_l2', label: '任意 2 个 SM 经 L2 交接', scope: '写数据 + fence + 读标志', ns: 366, color: '#b497f8' },
  { id: 'all_bar', label: '全卡 188 SM 纯全局屏障', scope: '原子计数 + 等最慢 SM', ns: 663, color: '#eab354' },
  { id: 'all_bcast', label: '全卡屏障 + 广播 8 KiB 激活', scope: '叠加 L2 Slice 热点排队', ns: 1004, color: '#d4735e' },
];

export const DUAL_DIE_PRESETS = [
  {
    id: 'b200',
    name: 'NVIDIA HGX B200',
    d2dLabel: 'NV-HBI 10 TB/s（双向）',
    d2dGBs: 10000,
    d2dUniGBs: 5000,
    localHbmGBs: 4000,
    weightGiB: 64,
    actCommMs: 0.05,
    verdict: '单统一设备无感编程（NV-HBI 比本地 HBM 还快）',
  },
  {
    id: 'ascend910c',
    name: '华为昇腾 910C',
    d2dLabel: 'D2D 单向 270 GB/s',
    d2dGBs: 270,
    d2dUniGBs: 270,
    localHbmGBs: 1600,
    weightGiB: 64,
    actCommMs: 0.25,
    verdict: '必须视为 2 个独立 Rank，权重不动、只传小激活',
  },
];

export function calcDualDie({ d2dGBs = 270, localHbmGBs = 1600, weightGiB = 64, actCommMs = 0.25 }) {
  const rho = d2dGBs / localHbmGBs;
  const halfBytes = (weightGiB / 2) * 1024 ** 3;
  const totalBytes = weightGiB * 1024 ** 3;
  const localReadMs = (halfBytes / (localHbmGBs * 1e9)) * 1e3;
  const remoteReadMs = (halfBytes / (Math.min(d2dGBs, localHbmGBs) * 1e9)) * 1e3;
  const localTpMs = localReadMs + actCommMs;
  const unifiedIdealMs = (totalBytes / (2 * localHbmGBs * 1e9)) * 1e3;
  const crossDiePenalty = remoteReadMs / localTpMs;
  return {
    rho,
    canUnify: rho >= 1,
    localReadMs,
    remoteReadMs,
    localTpMs,
    unifiedIdealMs,
    crossDiePenalty,
  };
}

export function calcAlphaBeta({ alphaUs = 2.0, bwGBs = 450, msgKiB = 8 }) {
  const vStarBytes = alphaUs * 1e-6 * bwGBs * 1e9;
  const vStarKiB = vStarBytes / 1024;
  const vStarRows4096 = vStarBytes / (4096 * 2);
  const tBwUs = ((msgKiB * 1024) / (bwGBs * 1e9)) * 1e6;
  const tTotalUs = alphaUs + tBwUs;
  const latSharePct = (alphaUs / tTotalUs) * 100;
  return {
    vStarBytes,
    vStarKiB,
    vStarRows4096,
    tLatUs: alphaUs,
    tBwUs,
    tTotalUs,
    latSharePct,
    isLatencyBound: msgKiB < vStarKiB,
  };
}

export const GROQ_SRAM_SCALING = [
  { id: 'w', label: '仅放静态权重 (15.14 GB)', extra: 72, total: 72, color: '#7ab3f8', note: '半张 4090 的 8B 模型就需要 72 颗大芯片！' },
  { id: 'kv1', label: '+ 1 路 8K KV (1.125 GiB)', extra: 6, total: 78, color: '#52d1a0', note: '单用户勉强可控' },
  { id: 'kv8_8k', label: '+ 8 路 8K KV (9 GiB)', extra: 42, total: 114, color: '#eab354', note: 'KV 开始逼近权重芯片数' },
  { id: 'kv8_32k', label: '+ 8 路 32K KV (36 GiB)', extra: 168, total: 240, color: '#d4735e', note: '光存 KV 就要 168 颗（是权重的 2.33×！）' },
];

export function calcAsicPayback({
  nreMillion = 4.0,
  savingsPerMTok = 0.1,
  tokPerSecPerServer = 10000,
  utilPct = 50,
  servers = 100,
}) {
  const breakevenTokens = (nreMillion * 1e6) / (savingsPerMTok / 1e6);
  const breakevenTrillion = breakevenTokens / 1e12;
  const perServerYearTokens = tokPerSecPerServer * (utilPct / 100) * 86400 * 365;
  const yearsAtServers = breakevenTokens / (servers * perServerYearTokens);
  const serversFor1Year = Math.ceil(breakevenTokens / perServerYearTokens);
  return {
    breakevenTrillion,
    perServerYearBillion: perServerYearTokens / 1e9,
    yearsAtServers,
    serversFor1Year,
  };
}

export const ACCELERATOR_COMPARE_TABLE = [
  { name: 'RTX 3090', cap: '24 GB', bw: '936 GB/s', peak: '71 T*', decode8b: '17.46 ms', prefill4k: '871 ms', fit235b: '否（差 103 GB）', good235: false },
  { name: 'RTX 4090', cap: '24 GB', bw: '1,008 GB/s', peak: '165 T*', decode8b: '16.22 ms', prefill4k: '375 ms', fit235b: '否（差 103 GB）', good235: false },
  { name: 'RTX 5090', cap: '32 GB', bw: '1,792 GB/s', peak: '209.5 T*', decode8b: '9.12 ms', prefill4k: '295 ms', fit235b: '否（差 95 GB）', good235: false },
  { name: 'A100 SXM', cap: '80 GB', bw: '2,039 GB/s', peak: '312 T', decode8b: '8.02 ms', prefill4k: '198 ms', fit235b: '否（差 47 GB）', good235: false },
  { name: 'H100 SXM', cap: '80 GB', bw: '3,350 GB/s', peak: '989 T', decode8b: '4.88 ms', prefill4k: '62.5 ms', fit235b: '否（需 2 卡）', good235: false },
  { name: 'H200 SXM', cap: '141 GB', bw: '4,800 GB/s', peak: '989 T', decode8b: '3.41 ms', prefill4k: '62.5 ms', fit235b: '是（2.85 ms）', good235: true },
  { name: 'M3 Ultra', cap: '512 GB', bw: '819 GB/s', peak: '~54 T', decode8b: '19.96 ms', prefill4k: '> 1,100 ms', fit235b: '是（16.7 ms*）', good235: true },
];

export const ARCH_FAMILY_LEDGER = [
  { family: 'NVIDIA GPU', core: 'SIMT + Tensor Core + TMEM', strength: '生态最成熟、TMA 卸载寻址、训推全能', tradeoff: 'HBM 容量/成本昂贵，小 batch 受限于 1 μs 全局同步' },
  { family: '华为昇腾', core: 'DaVinci AIC / AIV + MTE', strength: '910A 硬件 img2col；950 CV 直连省一半中转', tradeoff: '910C 双 Die ρ=0.17 需软件拆成 2 个 Rank' },
  { family: 'Apple 统一内存', core: 'SoC 共享 LPDDR (192–512 GB)', strength: '零 PCIe 拷贝；235B 4-bit MoE 跑赢 8B BF16', tradeoff: '带宽/算力低于数据中心卡，长 Prefill TTFT 慢' },
  { family: 'Google TPU', core: '256×256 脉动阵列 (Weight-Stationary)', strength: '无取指开销，权重驻留复用 256 次', tradeoff: 'm_t 太大，小 batch / 稀疏 MoE 易空转补零' },
  { family: 'Groq / Cerebras', core: '纯片上 SRAM（砍掉 HBM）', strength: '数十 TB/s 片上带宽，单用户短序列极速', tradeoff: '6T SRAM 密度低，8 路 32K KV 需 240 颗 Groq' },
  { family: 'Mask ROM 专用芯', core: '只读权重固化金属层 + HBM 专供 KV', strength: 'B=1 时 HBM 流量降 13.5×，并发升 4.5×', tradeoff: '零灵活性：需 40T token 才赚回 $4M 流片费' },
];
