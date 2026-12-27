// Chapter 11 exact numerical models matching 11-资源调度与运行环境.md

export const HOST_M5D = {
  cpuCores: 48,
  memGiB: 358, // 384 GB decimal ≈ 358 GiB
};

export function calcPlatformDemand({
  modelS = 9,
  rebuild = false,
  arrivalRate = 10,
  rounds = 3,
  toolS = 1,
  prepS = 2,
  prepCpu = 0.1,
  vmGiB = 2,
} = {}) {
  const taskS = rounds * (modelS + toolS);
  const envAreaGiBS = rebuild ? rounds * (prepS + toolS) * vmGiB : taskS * vmGiB;
  const memGiB = arrivalRate * envAreaGiBS;
  const cpuCores = arrivalRate * rounds * (toolS + (rebuild ? prepCpu : 0));
  const modelConc = arrivalRate * rounds * modelS;
  const slotsPerRep = modelS <= 6 ? 16 : 32;
  const reqReps = Math.ceil(modelConc / slotsPerRep);

  const b200SecPerCall = (4 * modelS) / slotsPerRep;
  const modelCost1kUsd = 1000 * rounds * b200SecPerCall * (6.79 / 3600);
  const cpuCost1kUsd = 1000 * rounds * (toolS + (rebuild ? prepCpu : 0)) * 0.000014;
  const memCost1kUsd = 1000 * envAreaGiBS * 0.0000045;
  const total1kUsd = modelCost1kUsd + cpuCost1kUsd + memCost1kUsd;
  const perOnTimePass1kUsd = total1kUsd / 0.95;

  const meetsMem = memGiB <= HOST_M5D.memGiB;
  const meetsCpu = cpuCores <= HOST_M5D.cpuCores;
  const meetsDeadline = taskS <= 24;

  return {
    modelS,
    rebuild,
    taskS,
    envAreaGiBS,
    memGiB,
    memPct: (memGiB / HOST_M5D.memGiB) * 100,
    cpuCores,
    cpuPct: (cpuCores / HOST_M5D.cpuCores) * 100,
    modelConc,
    modelConcPct: (modelConc / 320) * 100,
    slotsPerRep,
    reqReps,
    modelCost1kUsd,
    cpuCost1kUsd,
    memCost1kUsd,
    total1kUsd,
    perOnTimePass1kUsd,
    meetsMem,
    meetsCpu,
    meetsDeadline,
    feasible: meetsMem && meetsCpu && meetsDeadline,
  };
}

// Step 2: Sandbox Loading, Pause vs Preemption & SpecBox Prewarm
export const ENV_LOADING_MODES = [
  { id: 'full', name: '完整复制模板', perEnvMiB: 2052, total100GiB: 200.4, note: '2 GiB 模板 + 4 MiB 管理', color: '#d4735e' },
  { id: 'ondemand', name: '按需加载访问页', perEnvMiB: 516, total100GiB: 50.4, note: '仅取用到的 512 MiB', color: '#eab354' },
  { id: 'cow', name: '共享只读 + 脏页', perEnvMiB: 132, total100GiB: 12.9, note: '仅存 128 MiB 修改页（省 150+ GiB）', color: '#52d1a0' },
  { id: 'hot', name: '共享 + 256M 热点', perEnvMiB: 388, total100GiB: 37.9, note: '留热页换更少远端缺页', color: '#7ab3f8' },
];

export function calcPrewarm({ P = 2, h = 0.75, L = 2, vmGiB = 2 } = {}) {
  const expWaitS = P - h * Math.min(P, L);
  const idleMemGiBS = h * vmGiB * Math.max(0, L - P);
  return { P, h, L, expWaitS, idleMemGiBS };
}

export function calcPauseVsPreempt({ gapS = 9, vmGiB = 2 } = {}) {
  const saveS = 4 * vmGiB; // E2B ~4s per GiB
  const restoreS = 1;
  const busyS = saveS + restoreS;
  const freeS = Math.max(0, gapS - busyS);
  const freeRatio = busyS > 0 ? freeS / busyS : 0;
  return { gapS, saveS, restoreS, busyS, freeS, freeRatio };
}

// Step 3: Fragmentation, Bursty Queue, Rollout Egress & Conditional Remaining Time
export const PLACEMENT_OPTIONS = [
  { id: 'move', name: '迁移 8 核整理节点 1', waitS: 4, runS: 20, totalS: 24, note: '提前 8 秒完成 ✓', color: '#63d48c' },
  { id: 'wait', name: '原地等待原任务结束', waitS: 12, runS: 20, totalS: 32, note: '干等 12 秒', color: '#eab354' },
  { id: 'spread', name: '跨节点强行分散跑', waitS: 1, runS: 32, totalS: 33, note: '跨节点慢导致最晚完成', color: '#d4735e' },
];

export function calcRolloutEgress({
  instances = 6,
  weightGB = 16.38147072, // Qwen3-8B BF16 exact decimal GB
  txGbps = 200,
  rxGbps = 50,
} = {}) {
  const singleS = weightGB / (rxGbps / 8); // 2.62 s
  const sharedS = (instances * weightGB) / (txGbps / 8); // 3.93 s at 6
  const totalS = Math.max(singleS, sharedS);
  return {
    instances,
    totalGB: instances * weightGB,
    singleS,
    sharedS,
    totalS,
    bottleneck: sharedS > singleS ? '发送方 200G 出口' : '接收方 50G 网卡',
  };
}

export function calcConditionalRemain({ elapsedS = 10 } = {}) {
  const naiveRemain = Math.max(0, 10.9 - elapsedS);
  const trueRemain = elapsedS < 1 ? 10.9 - elapsedS : Math.max(0, 100 - elapsedS);
  return { elapsedS, naiveRemain, trueRemain };
}

// Step 4: Thinking Budget, Prefix Cache, Routing & Purchase Breakeven
export function calcThinkingCost({ thinkTok = 1000, retryRate = 0 } = {}) {
  const baseUsd = (10000 * 2 + (thinkTok + 200) * 10) / 1e6;
  const effUsd = baseUsd + retryRate * 0.032;
  const saveVs1000Pct = ((0.032 - effUsd) / 0.032) * 100;
  return { thinkTok, baseUsd, effUsd, saveVs1000Pct };
}

export function calcPrefix10Rounds({ rounds = 10 } = {}) {
  const noCacheUsd = rounds * ((10000 * 2) / 1e6);
  const withCacheUsd =
    (8000 * 2.5 + 2000 * 2) / 1e6 + Math.max(0, rounds - 1) * ((8000 * 0.2 + 2000 * 2) / 1e6);
  const savePct = ((noCacheUsd - withCacheUsd) / noCacheUsd) * 100;
  return { rounds, noCacheUsd, withCacheUsd, savePct };
}

export function calcModelRouting({ hitPct = 80 } = {}) {
  const h = hitPct / 100;
  const cA = 0.0129 / 0.8; // Haiku 4.5 ($0.016125/pass)
  const cB = (0.0088 * h + 0.0430 * (1 - h)) / 0.98; // Sonnet 5
  const hCostCrossPct = ((0.0430 - 0.98 * cA) / (0.0430 - 0.0088)) * 100; // 79.5%
  const onTimeBPct = 0.98 * h * 100;
  const hDeadlinePct = (0.9 / 0.98) * 100; // 91.8%

  return {
    hitPct,
    cA,
    cB,
    cheaper: cB < cA ? 'Sonnet 5 (B)' : 'Haiku 4.5 (A)',
    hCostCrossPct,
    onTimeBPct,
    hDeadlinePct,
    meets90: onTimeBPct >= 90,
  };
}

export function calcPurchaseBreakeven({ tasksM = 2.41 } = {}) {
  const fixedUsd = 4 * 720 * 6.79; // 19,555.2
  const perTaskUsd = (3 * 1.125 * 8.64) / 3600; // 0.0081
  const capTasksM = (32 * 2592000) / 27 / 1e6; // 3.072M
  const crossTasksM = fixedUsd / perTaskUsd / 1e6; // 2.414M
  const crossUtilPct = (crossTasksM / capTasksM) * 100; // 78.6%
  const serverlessUsd = tasksM * 1e6 * perTaskUsd;

  return {
    tasksM,
    fixedUsd,
    perTaskUsd,
    capTasksM,
    crossTasksM,
    crossUtilPct,
    serverlessUsd,
    winner: serverlessUsd > fixedUsd ? '预留 B200 Pod' : '按量 Serverless',
  };
}

// Step 5: Retry Tree, Rebuild vs Keep, Ex 11-9 Finale
export const RETRY_BRANCHES = [
  { id: 'b1', path: '首次成功', prob: 0.80000, cost: 0.010, timeS: 10, pass: true },
  { id: 'b2', path: '首次 → 修复成功', prob: 0.07200, cost: 0.016, timeS: 14, pass: true },
  { id: 'b3', path: '首次 → 修复 → 升级成功', prob: 0.04704, cost: 0.046, timeS: 22, pass: true },
  { id: 'b4', path: '首次 → 修复 → 升级失败', prob: 0.00096, cost: 0.046, timeS: 22, pass: false },
  { id: 'b5', path: '首次 → 升级成功', prob: 0.07840, cost: 0.040, timeS: 18, pass: true },
  { id: 'b6', path: '首次 → 升级失败', prob: 0.00160, cost: 0.040, timeS: 18, pass: false },
];

export function calcRetryTree({ deadlineS = 20 } = {}) {
  const expCostUsd = RETRY_BRANCHES.reduce((acc, b) => acc + b.prob * b.cost, 0);
  const passProb = RETRY_BRANCHES.filter((b) => b.pass).reduce((acc, b) => acc + b.prob, 0);
  const onTimeProb = RETRY_BRANCHES.filter((b) => b.pass && b.timeS <= deadlineS).reduce((acc, b) => acc + b.prob, 0);
  return {
    deadlineS,
    expCostUsd,
    passPct: passProb * 100,
    onTimePct: onTimeProb * 100,
    costPerPassUsd: expCostUsd / passProb,
    costPerOnTimeUsd: onTimeProb > 0 ? expCostUsd / onTimeProb : Infinity,
  };
}

export function calcRebuildVsKeep({ gapS = 6 } = {}) {
  const keepUsd = 2 * gapS * 0.0000045;
  const rebuildUsd = 2 * 2 * 0.0000045 + 0.1 * 0.000014; // 0.0000194
  const gStarS = rebuildUsd / (2 * 0.0000045); // 2.1556 s
  return { gapS, keepUsd, rebuildUsd, gStarS, winner: gapS > gStarS ? '每轮重建' : '始终驻留' };
}

export const EX119_SCHEMES = [
  { name: '普通服务 (9s) + 始终驻留', time: '30 s', cpu: '3.0', memAvg: '600 GiB ✗', cost1k: '6.68 美元', onTime: '0% ✗', ok: false, color: '#8c8a85' },
  { name: '普通服务 (9s) + 每轮重建', time: '30 s', cpu: '3.3', memAvg: '180 GiB ✓', cost1k: '6.49 美元', onTime: '0% ✗', ok: false, color: '#eab354' },
  { name: '快速服务 (6s) + 始终驻留', time: '21 s', cpu: '3.0', memAvg: '420 GiB ✗', cost1k: '8.72 美元', onTime: '95% ✓', ok: false, color: '#7ab3f8' },
  { name: '快速服务 (6s) + 每轮重建 ★', time: '21 s', cpu: '3.3', memAvg: '180 GiB ✓', cost1k: '8.61 美元', onTime: '95% ✓', ok: true, color: '#63d48c' },
];

export const CH11_DECISION_LEDGER = [
  { topic: '内存-时间面积', metric: '2 GiB × 30s vs 18 GiB·s', result: '600 → 180 GiB', tip: 'CPU 仅占 30/48 核，卡死的是等待期内存' },
  { topic: '只读共享与按需加载', metric: '100 份 2 GiB 模板', result: '200.4 → 12.9 GiB', tip: 'virtio-pmem DAX 省 40% 峰值内存' },
  { topic: '暂停 vs 抢占恢复', metric: '2 GiB (保存 8s + 恢复 1s)', result: '9s 零省 / 2h 800×', tip: '短间隔重建，长抢占暂停落盘' },
  { topic: 'SpecBox 预热', metric: 'P=2s, h=0.75, L=2s', result: 'E[W]=2.0 → 0.5 s', tip: '过早提前 3s 净增 1.5 GiB·s 空闲内存' },
  { topic: '碎片整理与 SMT 隔离', metric: '迁移 8 核 / core sched', result: '24s vs 32s / +45→17%', tip: 'Agent 循环移到不可抢占 CPU 节点' },
  { topic: 'Rollout 分发与长尾', metric: '6×16.38 GB @200G', result: '3.93 s / 剩余 90 s', tip: 'DistRS 用条件剩余期望 E[S−e|S>e]' },
  { topic: '路由与采购交点', metric: 'Sonnet vs Haiku / Pod', result: 'h*=79.5% / 91.8%', tip: '4×B200 预留交点 241 万项 (78.6%)' },
  { topic: '重试树与重建临界', metric: '例 11-8 / G*', result: '95.04% · G*=2.16 s', tip: '模型费占 98%，重建主赢在容量达标' },
];
