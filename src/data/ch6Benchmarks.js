/**
 * Verified benchmarks & pure calculators for Chapter 6: 超节点 (Supernodes).
 * Every constant matches 《深入理解 AI Infra》 Ch 06 and is cross-checked by scripts/audit.mjs.
 */

export const SIX_PARALLELISMS = [
  {
    id: 'DP',
    name: '数据并行 (DP)',
    slice: '切 Batch 维度 B',
    comm: '仅反向同步梯度 / 推理零通信',
    ring: '最外层（跨节点 / 跨实例）',
    color: '#63d48c',
    note: '每份副本存完整权重，容错最好、扩展最简单。',
  },
  {
    id: 'TP',
    name: '张量并行 (TP)',
    slice: '切矩阵输出 N / 归约 K / 注意力头',
    comm: '每层 2 次 AllReduce',
    ring: '最内层（严格锁在 Scale-up 域内）',
    color: '#d4735e',
    note: '把单个大矩阵劈开，降延迟和单卡权重显存，但极怕跨机网卡延迟！',
  },
  {
    id: 'SP',
    name: '序列并行 (SP)',
    slice: '切 LayerNorm/残差 的序列维 S',
    comm: 'ReduceScatter + AllGather',
    ring: '紧贴 TP 同层嵌套',
    color: '#eab354',
    note: '借黄金恒等式 AllReduce ≡ RS + AG，一分通信量不多花就省掉重复激活显存。',
  },
  {
    id: 'CP',
    name: '上下文并行 (CP)',
    slice: '切 Attention 的长序列维 S',
    comm: 'Ring / KV 块交换',
    ring: '中间层（百万长文本）',
    color: '#7ab3f8',
    note: '开因果掩码时必须用 Zig-Zag 首尾配平，否则后半卡比前半卡多算 2.6×！',
  },
  {
    id: 'PP',
    name: '流水线并行 (PP)',
    slice: '按层数 L 纵向切分',
    comm: '点对点传激活（极少）',
    ring: '外层（可跨机）',
    color: '#b497f8',
    note: '通信最省，但微批次数 b 太少会产生气泡 (q−1)/(q+b−1)。',
  },
  {
    id: 'EP',
    name: '专家并行 (EP)',
    slice: '把 E 个 MoE 专家分散到各卡',
    comm: 'All-to-All 分发与回收',
    ring: '中间层（超节点内 64–128 卡）',
    color: '#52d1a0',
    note: '摊薄海量稀疏专家权重、腾出 HBM 装并发 KV，吞吐可暴涨 7.4×！',
  },
];

export function calcQwen235bTp(tp = 8) {
  const totalWeightGB = 470.2;
  const kv8kTotalGB = (8192 * 2 * 94 * 4 * 128 * 2) / 1e9; // 1.577 GB
  const workspaceGB = 2.15;
  const totalKvHeads = 4;

  const weightPerCardGB = tp === 8 ? 58.96 : totalWeightGB / tp;
  const kvHeadsPerCard = Math.max(1, totalKvHeads / tp); // >= 1 head replicated!
  const kvReplicated = tp > totalKvHeads;
  const kvPerCardGB = (kv8kTotalGB / totalKvHeads) * kvHeadsPerCard;
  const singleTotalGB = weightPerCardGB + kvPerCardGB + workspaceGB;
  const fitsH100 = singleTotalGB <= 80;
  const maxSessions8K = fitsH100 ? Math.floor((80 - weightPerCardGB - workspaceGB) / kvPerCardGB) : 0;

  return {
    tp,
    weightPerCardGB,
    kvHeadsPerCard,
    kvReplicated,
    kvPerCardGB,
    singleTotalGB,
    fitsH100,
    maxSessions8K,
  };
}

export function calcRingVsTree({ n = 8, msgKiB = 10, alphaUs = 0.822, bwGBs = 450 }) {
  const mBytes = msgKiB * 1024;
  const ringSteps = 2 * (n - 1);
  const ringLatUs = ringSteps * alphaUs;
  const ringBwUs = ((ringSteps / n) * (mBytes / (bwGBs * 1e9))) * 1e6;
  const ringUs = ringLatUs + ringBwUs;

  const treeSteps = 2 * Math.log2(n);
  const treeLatUs = treeSteps * alphaUs;
  const treeBwUs = (treeSteps * (mBytes / (bwGBs * 1e9))) * 1e6;
  const treeUs = treeLatUs + treeBwUs;

  const crossBytes =
    (alphaUs * 1e-6 * bwGBs * 1e9 * (ringSteps - treeSteps)) / (treeSteps - ringSteps / n);
  const crossKiB = crossBytes / 1024;

  return {
    ringLatUs,
    ringBwUs,
    ringUs,
    treeLatUs,
    treeBwUs,
    treeUs,
    winner: treeUs < ringUs ? 'Tree' : 'Ring',
    speedup: treeUs < ringUs ? ringUs / treeUs : treeUs / ringUs,
    crossKiB,
  };
}

export const TP_SCALING_32B = [
  { tp: 1, label: 'TP1', localMs: 29.35, commMs: 0, totalMs: 29.35, note: '98.3 GB > 80 GB 爆显存 (OOM)', oom: true, crossNode: false },
  { tp: 2, label: 'TP2', localMs: 14.68, commMs: 0.21, totalMs: 14.89, note: '机内 NVLink，通信仅占 1.4%', oom: false, crossNode: false },
  { tp: 4, label: 'TP4', localMs: 7.34, commMs: 0.63, totalMs: 7.97, note: '机内 NVLink，通信占 7.9%', oom: false, crossNode: false },
  { tp: 8, label: 'TP8 (甜点)', localMs: 3.67, commMs: 1.48, totalMs: 5.15, note: '单机 8 卡满配 NVLink 最快！', oom: false, crossNode: false },
  { tp: 16, label: 'TP16 (跨机!)', localMs: 1.83, commMs: 4.84, totalMs: 6.67, note: '跨机 50 GB/s 网卡，反比 TP8 慢 29.5%！', oom: false, crossNode: true },
];

export function calcCpCausalBalance(mode = 'contiguous') {
  // 8 sequence blocks (1..8); block r computes r key-value block pairs
  const gpu0 = mode === 'zigzag' ? [1, 2, 7, 8] : [1, 2, 3, 4];
  const gpu1 = mode === 'zigzag' ? [3, 4, 5, 6] : [5, 6, 7, 8];
  const work0 = gpu0.reduce((a, b) => a + b, 0);
  const work1 = gpu1.reduce((a, b) => a + b, 0);
  const ratio = Math.max(work0, work1) / Math.min(work0, work1);
  return { gpu0, gpu1, work0, work1, ratio };
}

export function calcPpBubble({ q = 4, b = 4 }) {
  const denom = q + b - 1;
  const utilPct = (b / denom) * 100;
  const bubblePct = ((q - 1) / denom) * 100;
  return { q, b, utilPct, bubblePct };
}

export function calcMoeExpectedExperts({ E = 128, k = 8, m = 16 }) {
  const expected = E * (1 - Math.pow(1 - k / E, m));
  const pct = (expected / E) * 100;
  return { E, k, m, expected, pct };
}

export function calcRackGpus({ rackPowerKW = 40, baseKW = 2, serverKW = 10.2, gpusPerServer = 8 }) {
  const servers = Math.max(0, Math.floor((rackPowerKW - baseKW) / serverKW));
  const gpus = servers * gpusPerServer;
  const cooling = rackPowerKW <= 45 ? '传统风冷' : rackPowerKW <= 90 ? '风液混冷' : '全液冷（支撑 NVL72 级短铜缆）';
  return { servers, gpus, cooling };
}

export function calcUbVsRoceState({ hosts = 192, ranksPerHost = 8 }) {
  const roceBytes = 512 * ranksPerHost * ranksPerHost * (hosts - 1) + 32 * ranksPerHost;
  const ubBytes = 52 * ranksPerHost + 56 * (hosts - 1);
  return {
    roceBytes,
    roceMiB: roceBytes / (1024 * 1024),
    ubBytes,
    ubKiB: ubBytes / 1024,
    ratio: roceBytes / ubBytes,
    fitsSram256: ubBytes <= 256 * 1024,
    roceOverflowsSram: roceBytes > 256 * 1024,
  };
}

export function calcMemPoolWindow({ u = 128, bwGBs = 50, latencyUs = 7.52, chunkB = 256 }) {
  const winBwGBs = ((u * chunkB) / (latencyUs * 1e-6)) / 1e9;
  const usableGBs = Math.min(bwGBs, winBwGBs);
  const pct = (usableGBs / bwGBs) * 100;
  const uMin = Math.ceil((bwGBs * 1e9 * latencyUs * 1e-6) / chunkB);
  return { usableGBs, pct, uMin };
}

export const INSTANCE_SPLIT_COMPARE = [
  {
    id: '4xTP2',
    name: '4 × TP2（4 个独立 2 卡实例）',
    latency: '119.1 ms（4 路全达标 ≤130 ms）',
    cost: '0.238 GPU·s / 会话',
    fault: '单卡坏只掉 25%（存活 75%）',
    ok: true,
    note: '在满足容量与 SLO 的前提下，TP 度数越小越好，省下来的卡扩 DP！',
  },
  {
    id: '1xTP8',
    name: '1 × TP8（1 个 8 卡大实例）',
    latency: '串行第 4 路 164.7 ms（超时违约！）',
    cost: '批处理 0.439 GPU·s（贵 84%）',
    fault: '单卡坏整台停服（存活 0%）',
    ok: false,
    note: '无脑合并大 TP 既拉高通信成本，又把故障半径放大到 100%。',
  },
];

export const V41_FLASH_SCALING = [
  { gpus: 8, weightGB: 71.0, freeKvGB: 6.2, sessions: 37, stepMs: 14.1, tpsPerGpu: 2632, note: '显存被 491.9 GB 稀疏权重塞满！' },
  { gpus: 64, weightGB: 17.2, freeKvGB: 56.3, sessions: 335, stepMs: 17.25, tpsPerGpu: 19420, note: '暴涨 7.38×！靠腾出显存装 9.1× 并发 KV' },
  { gpus: 128, weightGB: 13.4, freeKvGB: 60.1, sessions: 358, stepMs: 18.1, tpsPerGpu: 19779, note: '接近平顶，All-to-All 开始抬头' },
  { gpus: 256, weightGB: 11.4, freeKvGB: 62.1, sessions: 370, stepMs: 20.1, tpsPerGpu: 18408, note: '通信反噬，单卡吞吐开始倒退！' },
];
