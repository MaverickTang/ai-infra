/**
 * Verified benchmarks & pure calculators for Chapter 7: 数据中心网络 (Datacenter Network).
 * Every constant matches 《深入理解 AI Infra》 Ch 07 and is cross-checked by scripts/audit.mjs.
 */

export function calcClosScale({ radix = 64, portGBs = 50, oversub = 1 }) {
  const n2Tier = (radix * radix) / 2;
  const n3Tier = (radix ** 3) / 4;
  const switches2Tier = radix + radix / 2;
  const bisectionTBs = ((n2Tier / 2) * portGBs) / 1000;
  const effPerGpuGBs = portGBs / oversub;
  return { n2Tier, n3Tier, switches2Tier, bisectionTBs, effPerGpuGBs };
}

export const ALLREDUCE_16GPU_SCHEMES = [
  {
    id: 'flat_contig',
    name: '平面连续环 (1 网卡干活)',
    ms: 7.57,
    color: '#d4735e',
    detail: '30 步全被 2 条 50 GB/s 跨机边卡死，每台 7 张网卡全程围观。',
  },
  {
    id: 'flat_inter',
    name: '交错大环 (8 网卡全走慢边)',
    ms: 7.57,
    color: '#eab354',
    detail: '虽然 8 张网卡都动了，但全部 16 条边全变慢边，流量暴增 8× 一毫秒没省！',
  },
  {
    id: 'hier',
    name: '分层 AllReduce (提速 5.83×)',
    ms: 1.3,
    color: '#52d1a0',
    detail: '机内 7 步 NVLink (0.397 ms) → 跨机 8 轨并发 2 步 (0.505 ms) → 机内广播 (0.397 ms)。',
  },
  {
    id: 'pcie_counter',
    name: '反例 · 4 卡 PCIe 分层反而慢',
    ms: 15.7,
    color: '#b497f8',
    detail: '无 NVLink 时机内 PCIe 搬运高达 9.4 ms，分层 15.7 ms > 平面环 11.0 ms！',
  },
];

export const REMOTE_64B_STAGES = [
  { stage: '① 软件写 WQE', roce: 120, ubAsync: 60, ubLoad: 0, pcie: false },
  { stage: '② 敲门铃 Doorbell', roce: 150, ubAsync: 45, ubLoad: 0, pcie: true },
  { stage: '③ 网卡 DMA 读描述符', roce: 500, ubAsync: 0, ubLoad: 0, pcie: true },
  { stage: '④ 协议+光纤+交换机', roce: 452, ubAsync: 419, ubLoad: 319, pcie: false },
  { stage: '⑤ 远端 DMA 读 HBM', roce: 500, ubAsync: 100, ubLoad: 100, pcie: true },
  { stage: '⑥ 返回数据写本地 HBM', roce: 250, ubAsync: 60, ubLoad: 0, pcie: true },
  { stage: '⑦ 写 CQE 并轮询', roce: 250, ubAsync: 62, ubLoad: 0, pcie: true },
];

export const REMOTE_64B_TOTALS = {
  roce: REMOTE_64B_STAGES.reduce((a, b) => a + b.roce, 0), // 2222
  rocePcie: REMOTE_64B_STAGES.filter((s) => s.pcie).reduce((a, b) => a + b.roce, 0), // 1650
  ubAsync: REMOTE_64B_STAGES.reduce((a, b) => a + b.ubAsync, 0), // 746
  ubLoad: REMOTE_64B_STAGES.reduce((a, b) => a + b.ubLoad, 0), // 419
};

export function calcRemoteVsStage({ reuseCount = 5, sparseRatio = 0.1 }) {
  const directMs = 3.02 * sparseRatio * reuseCount;
  const stageMs = 3.07 + 0.046 * sparseRatio * reuseCount;
  const rStar = Math.ceil(3.07 / ((3.02 - 0.046) * sparseRatio));
  return {
    directMs,
    stageMs,
    rStar,
    winner: stageMs < directMs ? '先搬回本地 HBM' : '按需直接远程读',
  };
}

export function calcTripleThroughputWall({
  msgBytes = 256,
  slots = 391,
  rttUs = 2.0,
  bwGBs = 50,
  deltaNs = 18.6,
}) {
  const slotBwGBs = ((slots * msgBytes) / (rttUs * 1e-6)) / 1e9;
  const issueBwGBs = (msgBytes / (deltaNs * 1e-9)) / 1e9;
  const effBwGBs = Math.min(bwGBs, slotBwGBs, issueBwGBs);
  const minSlots = Math.ceil((bwGBs * 1e9 * rttUs * 1e-6) / msgBytes);
  const minMsgLineRate = Math.ceil(bwGBs * deltaNs);
  const bottleneck =
    effBwGBs === bwGBs ? '物理链路满速' : effBwGBs === issueBwGBs ? '发射率上限 (m/δ)' : '在途槽位上限 (N·m/T)';
  return { slotBwGBs, issueBwGBs, effBwGBs, minSlots, minMsgLineRate, bottleneck };
}

export function calcIncastBuffers({ sendersN = 64, portGBs = 50 }) {
  const netRateGBs = Math.max(0, sendersN - 2) * portGBs;
  const pfcHeadroomKB = (netRateGBs * 1e9 * 0.33e-6) / 1000;
  const dcqcnAloneMB = (netRateGBs * 1e9 * 20e-6) / 1e6;
  return { netRateGBs, pfcHeadroomKB, dcqcnAloneMB };
}

export function calcPacketSpray({ paths = 8, msgMiB = 8, portGBs = 50 }) {
  const msgBytes = msgMiB * 1024 * 1024;
  const singleUs = (msgBytes / (portGBs * 1e9)) * 1e6 + 1.0;
  const sprayUs = (msgBytes / (paths * portGBs * 1e9)) * 1e6 + paths;
  const speedup = singleUs / sprayUs;
  const ecmpPct = (1 / 3.53) * 100;
  return { singleUs, sprayUs, speedup, ecmpPct };
}

export const OVERLAP_SCENARIOS = [
  { id: 'ideal', name: '① 理想零通信', tReady: 17, tComm: 0, tComp: 20, tOpt: 2, color: '#63d48c', note: '理论最速下界 22.0 ms。' },
  { id: 'hier', name: '② 分层完美隐藏', tReady: 17, tComm: 1.3, tComp: 20, tOpt: 2, color: '#52d1a0', note: '18.3 ms < 20 ms，跨机通信 100% 隐藏！' },
  { id: 'flat', name: '③ 平面环暴露尾巴', tReady: 17, tComm: 7.6, tComp: 20, tOpt: 2, color: '#d4735e', note: '通信拖到 24.6 ms，暴露 4.6 ms（掉速 17.3%）。' },
  { id: 'straggler', name: '④ 慢卡降频', tReady: 19.5, tComm: 1.3, tComp: 20, tOpt: 2, color: '#eab354', note: '1 张卡迟到 2.5 ms，拖累全组多等 0.8 ms！' },
  { id: 'congest', name: '⑤ 共享网拥塞', tReady: 17, tComm: 6.3, tComp: 20, tOpt: 2, color: '#b497f8', note: '队列积压让分层通信劣化到 6.3 ms → 25.3 ms。' },
  { id: 'nobucket', name: '⑥ 未分桶晚发射', tReady: 20, tComm: 1.3, tComp: 20, tOpt: 2, color: '#7ab3f8', note: '等反向全算完才发，白白浪费 3 ms 重叠窗口。' },
];

export const TRAIN_1024_SCALING = [
  { snode: 8, supernodes: 128, fixedS: 0.621, tGradS: 0.318, totalS: 0.939, note: '128 台独立机，同步占 33.9%' },
  { snode: 64, supernodes: 16, fixedS: 0.621, tGradS: 0.069, totalS: 0.69, note: '吞吐直接 +36.1%！甜点规模' },
  { snode: 128, supernodes: 8, fixedS: 0.621, tGradS: 0.046, totalS: 0.667, note: '边际收益开始趋缓' },
  { snode: 256, supernodes: 4, fixedS: 0.621, tGradS: 0.035, totalS: 0.656, note: 'T_grad 仅占 5.3%，已被计算锁死' },
];

export function calcYoungDaly({ ckptMin = 1, mtbfMin = 1000, restartMin = 5, intervalMin = 45 }) {
  const iStarMin = Math.sqrt(2 * ckptMin * mtbfMin);
  const lossRatio = ckptMin / intervalMin + (intervalMin / 2 + restartMin) / mtbfMin;
  const effPct = Math.max(0, (1 - lossRatio) * 100);
  const optLoss = ckptMin / iStarMin + (iStarMin / 2 + restartMin) / mtbfMin;
  const optEffPct = Math.max(0, (1 - optLoss) * 100);
  return { iStarMin, lossPct: lossRatio * 100, effPct, optLossPct: optLoss * 100, optEffPct };
}

export const CH7_NETWORK_LEDGER = [
  { tech: 'Clos 胖树 & 多轨', problem: '跨机柜割集瓶颈', num: 'k=64 三层 65,536 卡；同轨 0 Spine 流量', tradeoff: '3:1 超售会让跨柜带宽跌至 16.7 GB/s' },
  { tech: '分层 AllReduce', problem: '平面环被慢速跨机卡死', num: '7.57 → 1.30 ms（快 5.83×）', tradeoff: '低配 PCIe 服务器反慢（15.7 > 11.0 ms）' },
  { tech: 'SHARP 在网归约', problem: '跨机节点数放大通信量', num: '32 机跨机 1.027 → 0.504 ms（砍半）', tradeoff: '需交换机芯片内置浮点加法器支持' },
  { tech: 'UB Load / Async', problem: 'PCIe 往返拖慢小消息', num: '2,222 → 419 ns（快 5.3×）', tradeoff: '须打破外设网卡边界，挂片上总线' },
  { tech: '三重吞吐墙优化', problem: '小包发射率 / Tag 卡死', num: '256 B: RoCE 13.76 vs UB 41.29 GB/s', tradeoff: 'PCIe Gen3 64 Tag 锁死 60.95 Mops/s' },
  { tech: 'PFC + DCQCN 协同', problem: 'Incast 拥塞打爆缓存', num: '64 路 PFC 仅需 1.023 MB vs DCQCN 62 MB', tradeoff: 'PFC 踩死久了易蔓延引发死锁' },
  { tech: '逐包喷洒 (Spraying)', problem: 'ECMP 哈希碰撞掉速', num: 'ECMP 跌至 28.3%；8 路喷洒快 5.8×', tradeoff: '接收端需约 1.39 MB 重排序缓存' },
  { tech: 'Young-Daly 存档', problem: '万卡故障重跑损耗', num: 'C=1m, MTBF=1000m → I* = 44.7 min', tradeoff: '太勤拖慢进度，太稀故障返工惨重' },
];
