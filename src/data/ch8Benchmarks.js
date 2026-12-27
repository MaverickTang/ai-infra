/**
 * Verified benchmarks & pure calculators for Chapter 8: 推理优化 (Inference Optimization).
 * Grounded in 《深入理解 AI Infra》 manuscripts/08-推理优化.md (RTX PRO 6000 32 GiB instance,
 * 12 GiB KV budget, 16x 8K requests sharing 6144 prefix, 7s deadline).
 */

export const DW_QWEN8B_BYTES = 15136811008; // ~14.097 GiB
export const KV_PER_TOK_BYTES = 144 * 1024; // 147,456 B

export function calcBatchAmortization({ batch = 16, ctx = 2048 }) {
  const weightPerTokGiB = DW_QWEN8B_BYTES / batch / 1024 ** 3;
  const kvPerTokGiB = (ctx * KV_PER_TOK_BYTES) / 1024 ** 3;
  const totalPerTokGiB = weightPerTokGiB + kvPerTokGiB;
  const bKv = Math.ceil(DW_QWEN8B_BYTES / (ctx * KV_PER_TOK_BYTES));
  return { weightPerTokGiB, kvPerTokGiB, totalPerTokGiB, bKv };
}

export const SCHEDULING_POLICIES = [
  { id: 'static', name: '固定批处理 (Static)', totalMs: 870, maxItlMs: 26, color: '#8c8a85', note: '等整组结束才接新请求，输出平滑但空槽浪费严重。' },
  { id: 'continuous', name: '连续批处理 (Continuous)', totalMs: 766, maxItlMs: 376, color: '#d4735e', note: '总时间省 12%，但 r2 的 8K Prefill 把 r0 输出卡顿放大 14×！' },
  { id: 'chunked', name: '分块预填充 (Chunked 2048)', totalMs: 844, maxItlMs: 133, color: '#52d1a0', note: 'Decode 优先 + 每块 2048，把最大输出间隔砍回 133 ms。' },
];

export function calcChunkPairs({ c = 512, h = 7680 }) {
  const rect = c * h;
  const tri = (c * (c + 1)) / 2;
  return { rect, tri, total: rect + tri };
}

export const PAGED_SCENARIOS = [
  { id: 'reserve', name: '整段预留 (max=16)', allocated: 64, used: 42, wasted: 22, color: '#d4735e', note: '每条按上限 16 预留，尾段白占 22 槽。' },
  { id: 'paged', name: '分页分配 (p=4)', allocated: 52, used: 42, wasted: 10, color: '#eab354', note: 'A=12, B=16, C=8, D=16，浪费减半到 10 槽！' },
  { id: 'shared', name: '分页 + 前缀共享', allocated: 44, used: 34, wasted: 10, color: '#52d1a0', note: 'A/B 共用前 2 块（8 token），总分配再降 8 槽！' },
];

export function calcPrefixCapacity({ batch = 16, kvBudgetGiB = 12 }) {
  const kvBudgetMiB = kvBudgetGiB * 1024;
  const indepMiB = batch * 1188;
  const sharedMiB = 864 + batch * 324;
  const maxIndep = Math.floor(kvBudgetMiB / 1188);
  const maxShared = Math.floor((kvBudgetMiB - 864) / 324);
  return {
    indepMiB,
    indepGiB: indepMiB / 1024,
    sharedMiB,
    sharedGiB: sharedMiB / 1024,
    maxIndep,
    maxShared,
    indepFits: indepMiB <= kvBudgetMiB,
    sharedFits: sharedMiB <= kvBudgetMiB,
  };
}

export const KV_QUANT_FORMATS = [
  { id: 'bf16', name: 'BF16（基准）', bytesPer32: 64, dataBytes: 64, scaleBytes: 0, bitsAvg: 16.0, kv8kMiB: 1152, req16GiB: 18.56, color: '#7ab3f8' },
  { id: 'q8_0', name: 'q8_0（每32值+2B scale）', bytesPer32: 34, dataBytes: 32, scaleBytes: 2, bitsAvg: 8.5, kv8kMiB: 612, req16GiB: 9.86, color: '#52d1a0' },
  { id: 'q4_0', name: 'q4_0（每32值+2B scale）', bytesPer32: 18, dataBytes: 16, scaleBytes: 2, bitsAvg: 4.5, kv8kMiB: 324, req16GiB: 5.22, color: '#eab354' },
];

export function calcKvQuantNetSave({ dequantMs = 0.2, bwTBps = 1.16, savedMiB = 540 }) {
  const readSaveMs = ((savedMiB * 1024 * 1024) / (bwTBps * 1e12)) * 1e3;
  const netSaveMs = readSaveMs - dequantMs;
  return { readSaveMs, netSaveMs, faster: netSaveMs > 0 };
}

export function calcOffloadCost({ linkGBs = 64, doubleBuf = true }) {
  const offloadMiB = 9 * 288; // 2,592 MiB
  const bufMiB = doubleBuf ? 576 : 288;
  const netFreedMiB = offloadMiB - bufMiB;
  const stepMs = ((offloadMiB * 1024 * 1024) / (linkGBs * 1e9)) * 1e3;
  const total255S = (stepMs * 255) / 1000;
  const minDecompGBs = linkGBs / (1 - 0.25);
  return { offloadMiB, bufMiB, netFreedMiB, stepMs, total255S, minDecompGBs };
}

export function calcSpeculativeDecode({ acceptProb = 0.75, draftMs = 0.1, verifyMs = 26.26 }) {
  const a = acceptProb;
  const eN = 1 + a + a ** 2 + a ** 3 + a ** 4;
  const msPerTok = (verifyMs + draftMs) / eN;
  const maxDraftMs = verifyMs * (eN - 1);
  return { eN, msPerTok, maxDraftMs, speedup: verifyMs / msPerTok };
}

export function getDsparkTable() {
  const probs = [0.98, 0.95, 0.88, 0.72, 0.5];
  let prod = 1;
  let sumN = 1;
  return probs.map((p, idx) => {
    prod *= p;
    sumN += prod;
    const k = idx + 1;
    const tUs = 200 + 40 * k;
    return { k, a: p, eN: sumN, tUs, ratePerMs: (sumN / tUs) * 1000 };
  });
}

export const GOODPUT_RATES = [
  { rate: '1 req/s', completed: 0.9, goodput: 0.9, energyJ: 615.0, note: '低负载：几乎全部按时正确完成' },
  { rate: '4 req/s', completed: 2.33, goodput: 1.02, energyJ: 652.0, note: '最佳甜蜜点：连续批处理吞吐拉满' },
  { rate: '16 req/s', completed: 2.38, goodput: 0.6, energyJ: 1083.7, note: '过载！Goodput 暴跌 41%，单合格能耗 +66%' },
];

export const FINALE_CONFIGS = [
  { id: 'A', name: 'A · BF16 独立上下文', memGiB: 18.56, timeS: 14.9, time16S: 7.78, gpuSec: null, status: '爆显存 (OOM)', color: '#8c8a85', ok: false },
  { id: 'B', name: 'B · BF16 共享前缀', memGiB: 5.91, timeS: 9.01, time16S: 2.45, gpuSec: null, status: '超时 (> 7s)', color: '#eab354', ok: false },
  { id: 'C', name: 'C · q8_0 独立上下文', memGiB: 9.86, timeS: 14.55, time16S: 7.76, gpuSec: null, status: '超时 (> 7s)', color: '#d4735e', ok: false },
  { id: 'D', name: 'D · 共享前缀 + DFlash 推测', memGiB: 9.02, timeS: 4.56, time16S: 2.37, gpuSec: 0.285, status: '唯一可行 ✓', color: '#52d1a0', ok: true },
];

export const RTX_PRO_6000_EFFICIENCY = [
  { batch: 1, readGB: '15.44 GB', lbMs: '8.62 ms', measMs: '26.26 ms', mbu: '33%', mfu: '62%' },
  { batch: 4, readGB: '16.34 GB', lbMs: '9.12 ms', measMs: '26.62 ms', mbu: '34%', mfu: '61%' },
  { batch: 16, readGB: '19.97 GB', lbMs: '11.14 ms', measMs: '27.44 ms', mbu: '41%', mfu: '61%' },
  { batch: 64, readGB: '34.46 GB', lbMs: '19.23 ms', measMs: '29.63 ms', mbu: '65%', mfu: '58%' },
];
