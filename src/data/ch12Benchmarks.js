// Chapter 12 exact numerical models matching 12-端边云协同.md

export function calcImageRetouch({
  upMbps = 20,
  downMbps = 100,
  rttS = 0.1,
  compS = 0.3,
  upMB = 30,
  downMB = 5,
} = {}) {
  const upTxS = (upMB * 8) / upMbps;
  const downTxS = (downMB * 8) / downMbps;
  const serialS = upTxS + rttS + compS + downTxS;
  const fastModelS = upTxS + rttS + compS / 10 + downTxS;
  const compressS = ((upMB / 2) * 8) / upMbps + rttS + compS + 0.15 + downTxS;
  const zeroGainMbps = ((upMB / 2) * 8) / 0.15; // 800 Mbit/s
  const upSharePct = (upTxS / serialS) * 100;

  return {
    upMbps,
    upTxS,
    downTxS,
    serialS,
    fastModelS,
    compressS,
    saveCompS: serialS - compressS,
    zeroGainMbps,
    upSharePct,
  };
}

export function calcAudioDrain({ bufMs = 60, playKbps = 256, recvKbps = 130 } = {}) {
  const drainS = (playKbps * (bufMs / 1000)) / Math.max(1, playKbps - recvKbps);
  return { bufMs, playKbps, recvKbps, drainS };
}

export const LOCAL_DEVICE_TIERS = [
  { id: 'phone-bf16', name: '旗舰手机 LPDDR5X (BF16)', bwGBs: 84.8, stepMs: 192.7, maxTps: 5.2, note: '四条 x16 10.6 Gbps 通道', color: '#d4735e' },
  { id: 'phone-q4', name: '旗舰手机 LPDDR5X (q4_0)', bwGBs: 84.8, stepMs: 64.4, maxTps: 15.5, note: '权重降至 4.26 GB + 1.21 GB KV', color: '#eab354' },
  { id: 'm3u', name: 'Mac M3 Ultra 统一内存 (BF16)', bwGBs: 819, stepMs: 19.96, maxTps: 50.1, note: '零 PCIe 拷贝，256/512 GB', color: '#7ab3f8' },
  { id: 'rtx', name: 'RTX PRO 6000 (BF16)', bwGBs: 1792, stepMs: 9.12, maxTps: 109.6, note: '96 GB 显存 · 实测约 25.83 ms', color: '#52d1a0' },
];

export const PHONE_RAM_TABLE = [
  { ram: '6 GB', remain: '约 −2.61 GB', note: '放不下 8B；可跑 3B q4 (~1.7 GB)', ok: false },
  { ram: '12 GB', remain: '约 3.39 GB', note: '2 条 8K 请求，或单条 2.3 万 token', ok: true },
  { ram: '16 GB', remain: '约 7.39 GB', note: '6 条 8K 请求，或单条 5.0 万 token', ok: true },
  { ram: '24 GB', remain: '约 15.39 GB', note: '12 条 8K 请求，或单条 10.4 万 token', ok: true },
];

// Step 2: Vision Encoder Split, Session Migration & Wi-Fi TP=2 Sync
export function calcEncoderSplit({
  upMbps = 6.4,
  imgMB = 0.8,
  ecMB = 8.192,
  tLocMs = 7.9,
  tRemMs = 1.3,
} = {}) {
  const imgTxS = (imgMB * 8) / upMbps;
  const ecTxS = (ecMB * 8) / upMbps;
  const remoteS = imgTxS + tRemMs / 1000;
  const localS = ecTxS + tLocMs / 1000;
  const deltaS = localS - remoteS;
  const txGapMs = (ecTxS - imgTxS) * 1000;

  return {
    upMbps,
    imgTxS,
    ecTxS,
    remoteS,
    localS,
    deltaS,
    txGapMs,
    winner: deltaS < 0 ? '端侧编码' : '远端编码',
  };
}

export function calcSessionMigration({
  stateMiB = 64,
  bwMbps = 80,
  restoreS = 1,
  dtS = 0.4,
  rounds = 20,
} = {}) {
  const xferS = (stateMiB * 1024 * 1024 * 8) / (bwMbps * 1e6);
  const prepM = xferS + restoreS;
  const netSaveS = rounds * dtS - prepM;
  const breakevenRounds = Math.ceil(prepM / dtS);
  return { stateMiB, bwMbps, restoreS, xferS, prepM, netSaveS, breakevenRounds, wins: netSaveS > 0 };
}

export function calcTpWifiSync({ layers = 36, alphaUs = 134 } = {}) {
  const starts = layers * 4; // 144 launches for TP=2 36 layers
  const totalMs = (starts * alphaUs) / 1000;
  return { layers, alphaUs, starts, totalMs };
}

// Step 3: WAN Loss Repair (Mathis vs BBR vs Adaptive FEC) & Queqiao Voice Case
const FEC_PRESETS = {
  14: { repairPkts: 63, overheadPct: 25.7, fecMs: 241, retxAvgS: 0.756, retxP99S: 1.24 },
  3.6: { repairPkts: 20, overheadPct: 8.2, fecMs: 239, retxAvgS: 0.56, retxP99S: 0.84 },
};

export function calcWanLossRepair({
  lossPct = 14,
  rttS = 0.2,
  kneeMbps = 333,
  fileBytes = 354640,
  mssBytes = 1448,
} = {}) {
  const p = lossPct / 100;
  const mathisMbps = ((mssBytes * 8) / (rttS * Math.sqrt(p))) / 1e6;
  const mathisTxS = (fileBytes * 8) / (mathisMbps * 1e6);
  const bbrEffMbps = kneeMbps * (1 - p);
  const bbrVsMathis = bbrEffMbps / mathisMbps;
  const serialBudgetMs = rttS * 1000 + 30 + ((fileBytes * 8) / (kneeMbps * 1e6)) * 1000;
  const fec = FEC_PRESETS[lossPct] || FEC_PRESETS[14];

  return {
    lossPct,
    mathisMbps,
    mathisTxS,
    bbrEffMbps,
    bbrVsMathis,
    serialBudgetMs,
    ...fec,
  };
}

export const QUEQIAO_BENCHMARKS = [
  { mode: '新建连接（冷路径）', directMs: 1185.3, queqiaoMs: 301.6, ratio: '3.93×', note: '握手+慢启动吃光时间', color: '#d4735e' },
  { mode: '保持连接并调优（热路径）', directMs: 240.9, queqiaoMs: 236.5, ratio: '1.02×', note: '仅差 4 ms（RTT 波动 8 ms 内）', color: '#52d1a0' },
];

// Step 4: Wireless OFDM Airtime, Dual-Path Split & Failure Domain
export function calcWifiAirtime({ exchanges = 30800, halfAck = false } = {}) {
  const dataUs = 302;
  const ackUs = 134;
  const fullS = (exchanges * (dataUs + ackUs)) / 1e6;
  const totalS = (exchanges * (dataUs + (halfAck ? ackUs / 2 : ackUs))) / 1e6;
  const savedS = fullS - totalS;
  return { exchanges, halfAck, fullS, totalS, savedS };
}

export function calcMultipathSplit({ sizeMB = 30, b1Mbps = 20, b2Mbps = 10, commonMbps = 24 } = {}) {
  const optX = b1Mbps / (b1Mbps + b2Mbps);
  const singleFastS = (sizeMB * 8) / b1Mbps;
  const indepS = (sizeMB * 8) / (b1Mbps + b2Mbps);
  const withCommonS = Math.max(indepS, (sizeMB * 8) / commonMbps);
  return { optX, b1MB: sizeMB * optX, b2MB: sizeMB * (1 - optX), singleFastS, indepS, withCommonS };
}

export function calcDualFailProb({ q = 0.02, p1 = 0.1, p2 = 0.05 } = {}) {
  const linksOnlyPct = p1 * p2 * 100;
  const pFailPct = (q + (1 - q) * p1 * p2) * 100;
  return { q, p1, p2, linksOnlyPct, pFailPct };
}

// Step 5: 20-Round End-Edge-Cloud Finale & 12-Chapter Synthesis
export function calcEdgeCloud20Rounds({
  cloudUpMbps = 6.4,
  realMult = 1,
  disconnectLostRounds = 0,
} = {}) {
  const wQ4GB = 15.1368192 * (18 / 64);
  const kv8kGB = 1.207959552;
  const stepQ4GB = wQ4GB + kv8kGB; // 5.465 GB

  const localS = 20 * (0.3 + (45 * stepQ4GB) / 84.8); // 64.0 s
  const nearModelRound = ((45 * stepQ4GB) / 1792) * realMult;
  const nearS = 0.27 + 20 * (0.3 + 0.02 + 6.4 / 80) + 20 * nearModelRound; // 11.0 s @ 1x

  const cloudModelRound = ((45 * stepQ4GB) / 3350) * realMult;
  const cloudFloorS = 0.14 + 20 * (0.3 + 0.20) + 20 * cloudModelRound; // 11.6 s @ 1x
  const cloudUpS = 128 / cloudUpMbps;
  const roundCloudS = 0.3 + cloudModelRound + 0.20 + 6.4 / cloudUpMbps;
  const disconnExtraS = disconnectLostRounds > 0 ? 1 + disconnectLostRounds * roundCloudS : 0;
  const cloudS = cloudFloorS + cloudUpS + disconnExtraS;

  const bMin45Mbps = 45 > cloudFloorS ? 128 / (45 - cloudFloorS) : Infinity;
  const tVar6_10 = 11.6 + 10 * (6.4 / 6) + 10 * (6.4 / 10); // 28.67 s
  const tConst8 = 11.6 + 20 * (6.4 / 8); // 27.60 s

  return {
    cloudUpMbps,
    realMult,
    disconnectLostRounds,
    localS,
    nearS,
    cloudFloorS,
    cloudUpS,
    cloudS,
    bMin45Mbps,
    tVar6_10,
    tConst8,
    localOk: localS <= 45,
    nearOk: nearS <= 45,
    cloudOk: cloudS <= 45,
  };
}

export const EX125_CONDITIONS = [
  { cond: '云上行 6.4 Mbit/s（基准）', res: '云 31.6s (1.12 kJ) · 边 11.0s (1.81 kJ)', choice: '选云端（两者达标，云能耗更低）', color: '#63d48c' },
  { cond: '云上行跌至 3.5 Mbit/s', res: '云 48.2 s ✗（低于门槛 3.83）', choice: '改用附近工作站（边缘）', color: '#eab354' },
  { cond: '云上行无限快（下界）', res: '云 ≥ 11.6 s > 边 11.0 s', choice: '更紧期限只能靠边缘（RTT 差）', color: '#7ab3f8' },
  { cond: '断连 1 次（保留前 9 轮）', res: '云 34.2 s ✓（重做 1 轮 + 1 s）', choice: '继续留在云端', color: '#52d1a0' },
  { cond: '断连 1 次（丢失 10 轮）', res: '云 48.3 s ✗（重做 10 轮 + 1 s）', choice: '必须持久化进度或切边缘', color: '#d4735e' },
];

export const ALL_12_CHAPTER_SYNTHESIS = [
  { ch: 'Ch 01–03', act: '模型与负载', law: 'Roofline 拐点 · KV 膨胀 · 6ND/18B', anchor: '70B B*=148 · Qwen3-8B KV=144 KiB/tok · 2min 积压 112K' },
  { ch: 'Ch 04–05', act: '芯片与算子', law: '能耗墙 · Little 定律 · Tiling/融合', anchor: '42.3× 能耗差 · 5090 N_o=7000 · Online Softmax 零误差' },
  { ch: 'Ch 06–07', act: '超节点与网络', law: '嵌套 BSP · Clos 多轨 · 无损流控', anchor: '跨机 TP16 反慢 · UB 563× · PFC 1.02MB vs DCQCN 62MB' },
  { ch: 'Ch 08–09', act: '推理与分布式', law: '分页共享 · 推测解码 · PD/AF 分离', anchor: '方案 D 9.02G/4.56s · 4A100+4H20=4.55/s · SSD ≤3.15%' },
  { ch: 'Ch 10–11', act: '训练与平台', law: 'ZeRO · 气泡/容错 · GiB·s 面积', anchor: '48×4090=24.6d · τ*=965s · 快速+重建 180G/21s' },
  { ch: 'Ch 12', act: '端边云协同', law: 'RTT 下界 · BBR+FEC · 断点恢复', anchor: 'Mathis 差 1850× · 云下界 11.6s · 断连保进度 34.2 vs 48.3s' },
];
