import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import katex from 'katex';
import {
  GPUS,
  MODELS,
  QWEN3_8B_EXACT,
  calcAmdahl,
  calcCapacity,
  calcTimeBounds,
} from '../src/data/ch1Benchmarks.js';
import {
  QWEN3_8B_LAYER,
  calcKvCumulative,
  calcMaxConcurrency,
  calcMaxParams,
  calcMoeRouting,
  calcQwen8bForward,
} from '../src/data/ch2Benchmarks.js';
import {
  JEV_BENCHMARK,
  calcAgentPath,
  calcFluidQueue,
  calcGpuCalendar,
  calcSuccessCost,
  calcTrainingFootprint,
  calcVlmStates,
} from '../src/data/ch3Benchmarks.js';
import {
  calcAlphaBeta,
  calcAsicPayback,
  calcDualDie,
  calcEnergyBreakdown,
  calcEnergyPerStep,
  calcFa4Pipeline,
  calcLittleLaw,
  calcMoePadding,
  calcMultiSlotPipeline,
  calcQuantTraffic,
  calcTdpBudget,
} from '../src/data/ch4Benchmarks.js';
import {
  calcBankConflictStats,
  calcCudaGraphTradeoff,
  calcDoubleBuffer,
  calcDynamicShapeStrategies,
  calcFlashAttnTiling,
  calcGemmTiling,
  calcHostGpuPipe,
  calcOnlineSoftmaxTrace,
  calcSmOccupancy,
} from '../src/data/ch5Benchmarks.js';
import {
  V41_FLASH_SCALING,
  calcCpCausalBalance,
  calcMemPoolWindow,
  calcMoeExpectedExperts,
  calcPpBubble,
  calcQwen235bTp,
  calcRackGpus,
  calcRingVsTree,
  calcUbVsRoceState,
} from '../src/data/ch6Benchmarks.js';
import {
  REMOTE_64B_TOTALS,
  calcClosScale,
  calcIncastBuffers,
  calcPacketSpray,
  calcRemoteVsStage,
  calcTripleThroughputWall,
  calcYoungDaly,
} from '../src/data/ch7Benchmarks.js';
import {
  calcBatchAmortization,
  calcChunkPairs,
  calcKvQuantNetSave,
  calcOffloadCost,
  calcPrefixCapacity,
  calcSpeculativeDecode,
  getDsparkTable,
} from '../src/data/ch8Benchmarks.js';
import {
  calcAfLocality,
  calcEpSkew,
  calcLayerPreload,
  calcLiveMigration,
  calcPdCluster,
  calcReplicaPayback,
  calcSsdEndurance,
  calcStartupDrain,
} from '../src/data/ch9Benchmarks.js';
import {
  calcCheckpointInterval,
  calcCriticalBatchScaling,
  calcDesignCase,
  calcHostJitter,
  calcMoeCapacity,
  calcOffloadCast,
  calcPipelineBubble,
  calcRlAsyncCycle,
  calcScale1T,
  calcUnequalAttention,
  calcZeroMemory,
} from '../src/data/ch10Benchmarks.js';
import {
  calcConditionalRemain,
  calcModelRouting,
  calcPlatformDemand,
  calcPrefix10Rounds,
  calcPrewarm,
  calcPurchaseBreakeven,
  calcRebuildVsKeep,
  calcRetryTree,
  calcRolloutEgress,
  calcThinkingCost,
} from '../src/data/ch11Benchmarks.js';
import {
  calcAudioDrain,
  calcDualFailProb,
  calcEdgeCloud20Rounds,
  calcEncoderSplit,
  calcImageRetouch,
  calcMultipathSplit,
  calcSessionMigration,
  calcTpWifiSync,
  calcWanLossRepair,
  calcWifiAirtime,
} from '../src/data/ch12Benchmarks.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const srcDir = path.join(rootDir, 'src');

function walk(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, out);
    else if (/\.(js|jsx)$/.test(entry.name)) out.push(full);
  }
  return out;
}

const files = walk(srcDir);
let errors = 0;
let checkedLatex = 0;

function fail(msg) {
  console.error('✗', msg);
  errors += 1;
}

for (const file of files) {
  const rel = path.relative(rootDir, file);
  const content = fs.readFileSync(file, 'utf8');

  // 1. Check no legacy .math-formula or <details className="math-deep-dive">
  if (/math-formula/.test(content)) fail(`${rel}: found legacy .math-formula`);
  if (/<details[^>]*math-deep-dive/.test(content)) fail(`${rel}: found legacy <details className="math-deep-dive">`);

  // 2. Check no HeteroSpec references
  if (/heterospec/i.test(content)) fail(`${rel}: found forbidden HeteroSpec reference`);

  // 3. Extract String.raw`...` templates and verify single-backslash commands + KaTeX parse
  const rawRe = /String\.raw`([\s\S]*?)`/g;
  let m;
  while ((m = rawRe.exec(content)) !== null) {
    const expr = m[1];
    // Detect accidental double-backslash commands like \\text, \\frac, \\times (ignoring line breaks followed by space/newline/&/alpha text after \\)
    const badDouble = expr.match(/\\\\(text|frac|dfrac|mathrm|operatorname|max|min|le|ge|approx|times|cdot|left|right|begin|end|sum|sqrt|alpha|beta|Pi|Delta|;)/);
    if (badDouble) {
      fail(`${rel}: accidental double backslash command "${badDouble[0]}" in String.raw\`${expr.slice(0, 60)}...\``);
    }
    try {
      katex.renderToString(expr, { displayMode: true, throwOnError: true, strict: 'ignore' });
      checkedLatex += 1;
    } catch (err) {
      fail(`${rel}: KaTeX parse error in "${expr}" -> ${err.message}`);
    }
  }

  // 3b. Gate 1: forbid legacy FormulaBridge props (fromLabel/toLabel/reason/tone)
  const bridgeRe = /<FormulaBridge\b[\s\S]*?>/g;
  let bm;
  while ((bm = bridgeRe.exec(content)) !== null) {
    const tag = bm[0];
    const badProp = tag.match(/\b(fromLabel|toLabel|reason|tone)\s*=/);
    if (badProp) {
      const ln = content.slice(0, bm.index).split('\n').length;
      fail(`${rel}:${ln}: <FormulaBridge> uses forbidden legacy prop "${badProp[1]}=" (use from/to/children)`);
    }
  }

  // 3c. Gate 2: forbid legacy FormulaDetailFold label= prop (must use title=)
  const foldRe = /<FormulaDetailFold\b[\s\S]*?>/g;
  let fm;
  while ((fm = foldRe.exec(content)) !== null) {
    if (/\blabel\s*=/.test(fm[0])) {
      const ln = content.slice(0, fm.index).split('\n').length;
      fail(`${rel}:${ln}: <FormulaDetailFold> uses forbidden prop "label=" (use title=)`);
    }
  }

  // 3d. Gate 3: forbid bare <> Fragment inside .map(...) callback
  const mapFragRe = /\.map\s*\(\s*(?:\([^)]*\)|[A-Za-z_$][\w$]*)\s*=>\s*(?:\(\s*<>|<>|\{[\s\S]{0,400}?return\s*\(?\s*<>)/g;
  let mm;
  while ((mm = mapFragRe.exec(content)) !== null) {
    const ln = content.slice(0, mm.index).split('\n').length;
    fail(`${rel}:${ln}: bare <> Fragment inside .map() callback (use <Fragment key={...}>)`);
  }

  // 3e. Gate 4: forbid raw LaTeX source leakage outside String.raw`...`
  const stripped = content.replace(/String\.raw`[\s\S]*?`/g, (s) => s.replace(/[^\n]/g, ' '));
  const leakRe = /_\{\x27|\\frac\{|\\mathrm\{/g;
  let lm;
  while ((lm = leakRe.exec(stripped)) !== null) {
    const ln = stripped.slice(0, lm.index).split('\n').length;
    fail(`${rel}:${ln}: possible raw LaTeX source leakage "${lm[0]}" outside String.raw`);
  }

  // 3f. Gate 5: forbid wide single-line display KaTeX (>45 chars without aligned/cases/array)
  const texRe = /\btex=\{\s*String\.raw`([\s\S]*?)`\s*\}/g;
  let tm;
  while ((tm = texRe.exec(content)) !== null) {
    const expr = tm[1];
    const cleanLen = expr.replace(/\s+/g, '').length;
    if (cleanLen > 45 && !/\\begin\{(aligned|cases|array)\}/.test(expr)) {
      const ln = content.slice(0, tm.index).split('\n').length;
      fail(`${rel}:${ln}: wide single-line display KaTeX (${cleanLen} chars without aligned/cases/array): ${expr.trim().slice(0, 60)}`);
    }
    // 3i. Gate 8b: forbid excessively wide individual aligned lines (>120 non-space chars)
    if (/\\begin\{aligned\}/.test(expr)) {
      for (const seg of expr.split('\\\\')) {
        const lineLen = seg.replace(/\\begin\{[^}]+\}|\\end\{[^}]+\}|\s+/g, '').length;
        if (lineLen > 120) {
          const ln = content.slice(0, tm.index).split('\n').length;
          fail(`${rel}:${ln}: aligned KaTeX line too wide (${lineLen} chars > 120): ${seg.trim().slice(0, 60)}`);
        }
      }
    }
  }

  // 3j. Gate 8a: validate literal tex="..." / tex='...' props via KaTeX throwOnError
  const litTexRe = /\btex=["']([^"']+)["']/g;
  let ltm;
  while ((ltm = litTexRe.exec(content)) !== null) {
    const expr = ltm[1];
    try {
      katex.renderToString(expr, { displayMode: false, throwOnError: true, strict: 'ignore' });
      checkedLatex += 1;
    } catch (err) {
      const ln = content.slice(0, ltm.index).split('\n').length;
      fail(`${rel}:${ln}: literal tex KaTeX parse error in "${expr}" -> ${err.message}`);
    }
  }
}

// 3g. Gate 6: StepControls must NOT contain legacy slideshow autoplay toolbar
const stepCtrlSrc = fs.readFileSync(path.join(srcDir, 'components/StepControls.jsx'), 'utf8');
for (const forbidden of ['自动播放', '0.5×', 'setInterval', 'slowMode']) {
  if (stepCtrlSrc.includes(forbidden)) {
    fail(`src/components/StepControls.jsx: found forbidden slideshow code "${forbidden}"`);
  }
}

// 3h. Gate 7: Verify AI Agent nav link, cross-tab storage sync, MiniInfraMap, and map modal
const siteContentSrc = fs.readFileSync(path.join(srcDir, 'data/siteContent.js'), 'utf8');
if (!siteContentSrc.includes('https://mavericreate.top/ai-agent/')) {
  fail('src/data/siteContent.js: missing AI Agent URL https://mavericreate.top/ai-agent/');
}
const appSrc = fs.readFileSync(path.join(srcDir, 'App.jsx'), 'utf8');
if (!appSrc.includes('agentUrl')) fail('src/App.jsx: missing SITE_META.agentUrl link');
if (!appSrc.includes("'storage'") || !appSrc.includes('COMPLETED_STORAGE_KEY')) {
  fail('src/App.jsx: missing cross-tab localStorage storage event sync');
}
if (!appSrc.includes('MiniHardwareDualMap')) fail('src/App.jsx: missing sidebar MiniHardwareDualMap');
if (!appSrc.includes('HardwareLensContext')) fail('src/App.jsx: missing HardwareLensContext provider');
if (!appSrc.includes('map-modal-backdrop')) fail('src/App.jsx: missing centered map-modal-backdrop modal');
const anchorSrc = fs.readFileSync(path.join(srcDir, 'components/SystemModelAnchor.jsx'), 'utf8');
if (!anchorSrc.includes('LlmFlowMiniDiagram')) fail('src/components/SystemModelAnchor.jsx: missing LlmFlowMiniDiagram visual algorithm track');
const sysModelSrc = fs.readFileSync(path.join(srcDir, 'data/systemModelData.js'), 'utf8');
const llmNodesCount = (sysModelSrc.match(/llmNodes:/g) || []).length;
if (llmNodesCount < 73) fail(`src/data/systemModelData.js: expected >=73 llmNodes definitions (12 base + 61 steps), found ${llmNodesCount}`);

// 4. Numerical verification against Chapter 1 exact book numbers
const capBf16 = calcCapacity({ modelId: 'llama70b', precisionId: 'bf16', gpuId: 'h100', gpuCount: 1, ctx: 8192, batch: 1 });
const capInt8 = calcCapacity({ modelId: 'llama70b', precisionId: 'int8', gpuId: 'h100', gpuCount: 1, ctx: 8192, batch: 1 });
const tb70b = calcTimeBounds({
  params: 70e9,
  bytesPerParam: 1,
  weightReadGB: 70,
  bwGBs: GPUS.h100.bwGBs,
  piTflops: GPUS.h100.piTflops,
  overlap: true,
});
const qwenReadGB = MODELS.qwen8b.decodeWeightReadGB.bf16 + (2048 * MODELS.qwen8b.kvKiBPerTok * 1024) / 1e9;
const qwenLbMs = (qwenReadGB / GPUS.rtxPro6000.bwGBs) * 1000;
const amdahlStartup = calcAmdahl(0.75, 5);

const qwenPrefill8K = calcQwen8bForward({ B: 1, P: 8192, S: 0, mOut: 1 });
const qwenDecode8K = calcQwen8bForward({ B: 1, P: 1, S: 8192, mOut: 1 });
const kvCum = calcKvCumulative({ H: 8192, G: 1025, batch: 1, cKvKiB: 144, weightReadGB: 15.14 });
const moeLow = calcMoeRouting({ B: 64, U: 8 });
const moeHigh = calcMoeRouting({ B: 64, U: 256 });
const bMax4090 = calcMaxConcurrency({ capGB: 24, weightGB: QWEN3_8B_LAYER.exactWeightBytes / 1e9, workspaceGiB: 2, kvKiBPerTok: 144, ctx: 8192 });
const bMax70bInt4 = calcMaxConcurrency({ capGB: 80, weightGB: 39.5, workspaceGiB: 2, kvKiBPerTok: 320, ctx: 8192 });
const rev4090 = calcMaxParams({ capGB: 24, workspaceGiB: 2, batch: 4, kvKiBPerTok: 144, ctx: 8192, bW: 2 });

const q3Queue = calcFluidQueue({ skewPct: 90 });
const q3Agent = calcAgentPath({ tInf1: 2, tA: 6, tB: 10, tInf2: 3, kvGiB: 1 });
const q3Cost = calcSuccessCost({ priceScale: 0.1, tokenScale: 20, pOld: 0.5, pNew: 0.8 });
const q3Vlm1 = calcVlmStates({ imgCount: 1, res: 640, textToks: 0 });
const q3Vlm4 = calcVlmStates({ imgCount: 4, res: 640, textToks: 400 });
const q3Train = calcTrainingFootprint({ paramsB: 8.190726144, seqLen: 8192, fp32Grad: true });
const q3Cal = calcGpuCalendar({ gpuHoursM: 1.0, numGpus: 1000 });

const q4Energy = calcEnergyBreakdown({ batch: 1, kvLenK: 8 });
const q4Tdp = calcTdpBudget({ tdpW: 700, hbmBwGBs: 3350, peakTflops: 989.4, hbmPjPerByte: 31.76, flopPj: 0.75 });
const q4E4090 = calcEnergyPerStep({ powerW: 450, timeMs: 16.22 });
const q4E5090 = calcEnergyPerStep({ powerW: 575, timeMs: 9.12 });
const q4SavePct = ((q4E4090 - q4E5090) / q4E4090) * 100;
const q4Moe = calcMoePadding({ totalDispatches: 512, activeExperts: 256, tileM: 16 });
const q4Fa4Base = calcFa4Pipeline({ matrixScale: 1, expScale: 1, smemScale: 1 });
const q4Fa4Mat2 = calcFa4Pipeline({ matrixScale: 2, expScale: 1, smemScale: 1 });
const q4Fa4Both2 = calcFa4Pipeline({ matrixScale: 2, expScale: 2, smemScale: 1 });
const q4Mxfp4Fused = calcQuantTraffic({ dim: 4096, bits: 4, groupSize: 32, scaleBytes: 1, fused: true });
const q4Mxfp4Unfused = calcQuantTraffic({ dim: 4096, bits: 4, groupSize: 32, scaleBytes: 1, fused: false });
const q4L4090 = calcLittleLaw({ peakBwGBs: 1008, latencyNs: 500, txBytes: 128, inFlight: 4096 });
const q4L5090 = calcLittleLaw({ peakBwGBs: 1792, latencyNs: 500, txBytes: 128, inFlight: 4096 });
const q4Slot1 = calcMultiSlotPipeline({ numSlots: 1, tXfer: 64, tLat: 128, tCompute: 128, numBlocks: 4 });
const q4Slot2 = calcMultiSlotPipeline({ numSlots: 2, tXfer: 64, tLat: 128, tCompute: 128, numBlocks: 4 });
const q4Slot3 = calcMultiSlotPipeline({ numSlots: 3, tXfer: 64, tLat: 128, tCompute: 128, numBlocks: 4 });
const q4SlotFast = calcMultiSlotPipeline({ numSlots: 4, tXfer: 64, tLat: 128, tCompute: 64, numBlocks: 4 });
const q4Die910c = calcDualDie({ d2dGBs: 270, localHbmGBs: 1600, weightGiB: 64, actCommMs: 0.25 });
const q4Nvlink = calcAlphaBeta({ alphaUs: 2.0, bwGBs: 450, msgKiB: 8 });
const q4Asic = calcAsicPayback({ nreMillion: 4.0, savingsPerMTok: 0.1, tokPerSecPerServer: 10000, utilPct: 50, servers: 100 });

const q5Occ = calcSmOccupancy({});
const q5T32 = calcGemmTiling({ tileM: 32, tileN: 32 });
const q5T64 = calcGemmTiling({ tileM: 64, tileN: 64 });
const q5T128 = calcGemmTiling({ tileM: 128, tileN: 128 });
const q5BankNaiveCol = calcBankConflictStats('naive', 'col', 0);
const q5BankSwizCol = calcBankConflictStats('swizzle', 'col', 0);
const q5Db = calcDoubleBuffer({ n: 4, tMemUs: 1.29, tCompUs: 0.28 });
const q5Online = calcOnlineSoftmaxTrace(3);
const q5Fa64 = calcFlashAttnTiling({ b: 64 });
const q5Fa1 = calcFlashAttnTiling({ b: 1 });
const q5Host = calcHostGpuPipe({ steps: 100, tHostUs: 20, tGpuUs: 20 });
const q5HostFast = calcHostGpuPipe({ steps: 100, tHostUs: 20, tGpuUs: 5 });
const q5Cg2 = calcCudaGraphTradeoff({ msgMiB: 2 });
const q5Cg16 = calcCudaGraphTradeoff({ msgMiB: 16 });
const q5Dyn = calcDynamicShapeStrategies(75);

const q6Qwen8 = calcQwen235bTp(8);
const q6Rv10 = calcRingVsTree({ n: 8, msgKiB: 10 });
const q6CpBad = calcCpCausalBalance('contiguous');
const q6CpZig = calcCpCausalBalance('zigzag');
const q6Pp4 = calcPpBubble({ q: 4, b: 4 });
const q6Pp16 = calcPpBubble({ q: 4, b: 16 });
const q6Moe16 = calcMoeExpectedExperts({ E: 128, k: 8, m: 16 });
const q6Moe64 = calcMoeExpectedExperts({ E: 128, k: 8, m: 64 });
const q6Rack40 = calcRackGpus({ rackPowerKW: 40 });
const q6Ub = calcUbVsRoceState({ hosts: 192, ranksPerHost: 8 });
const q6Pool = calcMemPoolWindow({ u: 128 });
const q6V41Gain = V41_FLASH_SCALING[1].tpsPerGpu / V41_FLASH_SCALING[0].tpsPerGpu;

const q7Clos = calcClosScale({ radix: 64, portGBs: 50, oversub: 3 });
const q7Rs = calcRemoteVsStage({ reuseCount: 5, sparseRatio: 0.1 });
const q7WallRoce = calcTripleThroughputWall({ msgBytes: 256, slots: 391, rttUs: 2.0, bwGBs: 50, deltaNs: 18.6 });
const q7WallUb = calcTripleThroughputWall({ msgBytes: 256, slots: 391, rttUs: 2.0, bwGBs: 50, deltaNs: 6.2 });
const q7Incast = calcIncastBuffers({ sendersN: 64, portGBs: 50 });
const q7Spray = calcPacketSpray({ paths: 8, msgMiB: 8, portGBs: 50 });
const q7Yd = calcYoungDaly({ ckptMin: 1, mtbfMin: 1000, restartMin: 5, intervalMin: 45 });

const q8Am2k = calcBatchAmortization({ batch: 64, ctx: 2048 });
const q8Am8k = calcBatchAmortization({ batch: 16, ctx: 8192 });
const q8Pair0 = calcChunkPairs({ c: 512, h: 0 });
const q8PairEnd = calcChunkPairs({ c: 512, h: 7680 });
const q8Pref = calcPrefixCapacity({ batch: 16, kvBudgetGiB: 12 });
const q8KvNet = calcKvQuantNetSave({ dequantMs: 0.2, bwTBps: 1.16, savedMiB: 540 });
const q8OffPcie = calcOffloadCost({ linkGBs: 64, doubleBuf: true });
const q8OffC2c = calcOffloadCost({ linkGBs: 450, doubleBuf: true });
const q8SpecB = calcSpeculativeDecode({ acceptProb: 0.75, draftMs: 0.1, verifyMs: 26.26 });
const q8Dspark = getDsparkTable();

const q9PdBase = calcPdCluster({ a100P: 4, h20P: 0, kvFormat: 'gqa', linkGBs: 25 });
const q9PdSwap = calcPdCluster({ a100P: 0, h20P: 4, kvFormat: 'gqa', linkGBs: 25 });
const q9PdMla = calcPdCluster({ a100P: 4, h20P: 0, kvFormat: 'mla', linkGBs: 25 });
const q9PdPrefix = calcPdCluster({ a100P: 2, h20P: 0, newPrefillTok: 2048, decodeSteps: 1024 });
const q9PdShort = calcPdCluster({ a100P: 4, h20P: 3, newPrefillTok: 8192, decodeSteps: 128 });
const q9AfAvx = calcAfLocality({ m: 1, cpuKernel: 'avx512', dramGBs: 220 });
const q9AfAmx = calcAfLocality({ m: 128, cpuKernel: 'amx', dramGBs: 220 });
const q9Ep8 = calcEpSkew({ ep: 8, hotMult: 4 });
const q9Ep32 = calcEpSkew({ ep: 32, hotMult: 4 });
const q9Ep256 = calcEpSkew({ ep: 256, hotMult: 4 });
const q9PayNv = calcReplicaPayback({ bwGBs: 450 });
const q9PayNet = calcReplicaPayback({ bwGBs: 50 });
const q9Pre0 = calcLayerPreload({ preloadLayers: 0, newTokens: 256, linkGBs: 25 });
const q9Pre14 = calcLayerPreload({ preloadLayers: 14, newTokens: 256, linkGBs: 25 });
const q9Ssd = calcSsdEndurance({ prefixHitPct: 0 });
const q9DrainPd = calcStartupDrain({ lambda: 3.5, startupSec: 10, mu: 4.55, deadlineSec: 60 });
const q9DrainChunk = calcStartupDrain({ lambda: 3.5, startupSec: 10, mu: 4.17, deadlineSec: 60 });
const q9Mig25 = calcLiveMigration({ linkGBs: 25 });
const q9Mig6 = calcLiveMigration({ linkGBs: 6.25 });

const q10Scale1536 = calcCriticalBatchScaling({ cards: 1536, bNoiseM: 2 });
const q10Z0 = calcZeroMemory({ stage: 0, d: 8, actBufGiB: 0 });
const q10Z1 = calcZeroMemory({ stage: 1, d: 8, actBufGiB: 0 });
const q10Z2 = calcZeroMemory({ stage: 2, d: 8, actBufGiB: 0 });
const q10Z3 = calcZeroMemory({ stage: 3, d: 8, actBufGiB: 0 });
const q10Cast32 = calcOffloadCast({ linkGBs: 32 });
const q10Cast450 = calcOffloadCast({ linkGBs: 450 });
const q10Pp = calcPipelineBubble({ p: 4, m: 8, v: 1 });
const q10Moe15 = calcMoeCapacity({ c: 1.5 });
const q10Attn = calcUnequalAttention({ s1: 7168, total: 8192 });
const q10Ck300 = calcCheckpointInterval({ gpus: 1024, tauSec: 300 });
const q10Ck900 = calcCheckpointInterval({ gpus: 1024, tauSec: 900 });
const q10Ck1800 = calcCheckpointInterval({ gpus: 1024, tauSec: 1800 });
const q10Jit512 = calcHostJitter({ gpus: 512 });
const q10Jit8192 = calcHostJitter({ gpus: 8192 });
const q10Rl80 = calcRlAsyncCycle({ keepQ: 0.8 });
const q10Rl70 = calcRlAsyncCycle({ keepQ: 0.7 });
const q10D32 = calcDesignCase({ gpus: 32 });
const q10D48 = calcDesignCase({ gpus: 48 });
const q10B200_40 = calcScale1T({ mfuPct: 40 })[2];
const q10B200_50 = calcScale1T({ mfuPct: 50 })[2];

const q11Base9Res = calcPlatformDemand({ modelS: 9, rebuild: false });
const q11Fast6Reb = calcPlatformDemand({ modelS: 6, rebuild: true });
const q11Pre2 = calcPrewarm({ P: 2, h: 0.75, L: 2 });
const q11Pre3 = calcPrewarm({ P: 2, h: 0.75, L: 3 });
const q11Eg6 = calcRolloutEgress({ instances: 6 });
const q11Rem10 = calcConditionalRemain({ elapsedS: 10 });
const q11Think = calcThinkingCost({ thinkTok: 100 });
const q11Pref = calcPrefix10Rounds({ rounds: 10 });
const q11Route = calcModelRouting({ hitPct: 50 });
const q11Pur = calcPurchaseBreakeven({ tasksM: 2.41 });
const q11Retry = calcRetryTree({ deadlineS: 20 });
const q11Rvk = calcRebuildVsKeep({ gapS: 6 });

const q12Img = calcImageRetouch({ upMbps: 20 });
const q12Aud60 = calcAudioDrain({ bufMs: 60 });
const q12EncWan = calcEncoderSplit({ upMbps: 6.4 });
const q12EncCx7 = calcEncoderSplit({ upMbps: 400000 });
const q12Mig1 = calcSessionMigration({ restoreS: 1, rounds: 20 });
const q12Mig2 = calcSessionMigration({ restoreS: 2, rounds: 20 });
const q12TpWifi = calcTpWifiSync({ alphaUs: 134 });
const q12Wan14 = calcWanLossRepair({ lossPct: 14 });
const q12Wifi = calcWifiAirtime({ halfAck: true });
const q12Mp = calcMultipathSplit({ sizeMB: 30, b1Mbps: 20, b2Mbps: 10, commonMbps: 24 });
const q12Fail = calcDualFailProb({ q: 0.02, p1: 0.1, p2: 0.05 });
const q12EcBase = calcEdgeCloud20Rounds({ cloudUpMbps: 6.4, realMult: 1, disconnectLostRounds: 0 });
const q12Ec1 = calcEdgeCloud20Rounds({ cloudUpMbps: 6.4, realMult: 1, disconnectLostRounds: 1 });
const q12Ec10 = calcEdgeCloud20Rounds({ cloudUpMbps: 6.4, realMult: 1, disconnectLostRounds: 10 });

const checks = [
  ['Llama-70B BF16 weights ≈ 141.11 GB', Math.abs(capBf16.wGB - 141.11) < 0.01, capBf16.wGB.toFixed(2)],
  ['Llama-70B BF16 OOM on 1xH100', capBf16.fits === false, String(capBf16.fits)],
  ['Llama-70B 8-bit total ≈ 78.56 GB', Math.abs(capInt8.totalGB - 78.56) < 0.02, capInt8.totalGB.toFixed(2)],
  ['Llama-70B 8-bit fits on 1xH100', capInt8.fits === true, String(capInt8.fits)],
  ['70B@H100 T_mem ≈ 20.90 ms', Math.abs(tb70b.tMemMs - 20.9) < 0.02, tb70b.tMemMs.toFixed(2)],
  ['70B@H100 T_comp ≈ 0.1415 ms', Math.abs(tb70b.tCompMs - 0.1415) < 0.002, tb70b.tCompMs.toFixed(4)],
  ['70B@H100 ratio ≈ 148x', Math.abs(tb70b.ratio - 147.7) < 0.5, tb70b.ratio.toFixed(1)],
  ['70B@H100 B* ≈ 148', Math.abs(tb70b.turningBatch - 147.7) < 0.5, tb70b.turningBatch.toFixed(1)],
  ['Qwen3-8B exact params = 8,190,726,144', QWEN3_8B_EXACT.exactParams === 8190726144, String(QWEN3_8B_EXACT.exactParams)],
  ['Qwen3-8B KV/tok = 144 KiB', MODELS.qwen8b.kvKiBPerTok === 144, String(MODELS.qwen8b.kvKiBPerTok)],
  ['Qwen3-8B Decode LB ≈ 8.62 ms', Math.abs(qwenLbMs - 8.62) < 0.02, qwenLbMs.toFixed(2)],
  ['Amdahl(0.75, 5) = 2.50x', Math.abs(amdahlStartup.speedup - 2.5) < 0.001, amdahlStartup.speedup.toFixed(2)],
  ['Ch2 Qwen3-8B FFN share ≈ 78.3%', Math.abs(QWEN3_8B_LAYER.ffnSharePct - 78.26) < 0.1, QWEN3_8B_LAYER.ffnSharePct.toFixed(1)],
  ['Ch2 Qwen3-8B 8K Prefill ≈ 133.59 TFLOPs', Math.abs(qwenPrefill8K.fTotalT - 133.59) < 0.05, qwenPrefill8K.fTotalT.toFixed(2)],
  ['Ch2 Qwen3-8B 8K Decode ≈ 19.97 GFLOPs', Math.abs(qwenDecode8K.fTotalG - 19.97) < 0.05, qwenDecode8K.fTotalG.toFixed(2)],
  ['Ch2 KV cumulative read ≈ 1224 GiB', Math.abs(kvCum.cumReadGiB - 1223.9) < 1.0, kvCum.cumReadGiB.toFixed(1)],
  ['Ch2 MoE U=256/U=8 read ratio = 32x', moeHigh.rLayerMiB / moeLow.rLayerMiB === 32, String(moeHigh.rLayerMiB / moeLow.rLayerMiB)],
  ['Ch2 4090 Qwen3-8B 8K B_max = 4', bMax4090.bMax === 4, String(bMax4090.bMax)],
  ['Ch2 H100 70B 4-bit 8K B_max = 14', bMax70bInt4.bMax === 14, String(bMax70bInt4.bMax)],
  ['Ch2 4090 reverse N_max ≈ 8.51B', Math.abs(rev4090.nMaxB - 8.51) < 0.05, rev4090.nMaxB.toFixed(2)],
  ['Ch3 Queue H_bar ≈ 2741.77', Math.abs(q3Queue.hBar - 2741.77) < 0.05, q3Queue.hBar.toFixed(2)],
  ['Ch3 Queue backlog ≈ 112,792 steps', Math.abs(q3Queue.backlog120 - 112792) < 5, String(Math.round(q3Queue.backlog120))],
  ['Ch3 Queue drain ≈ 20.17 s', Math.abs(q3Queue.drainSec - 20.17) < 0.05, q3Queue.drainSec.toFixed(2)],
  ['Ch3 Agent parallel area saved = 37.5%', Math.abs(q3Agent.savedAreaPct - 37.5) < 0.05, q3Agent.savedAreaPct.toFixed(1)],
  ['Ch3 Jevons effective cost = 1.25x', Math.abs(q3Cost.effectiveCostRatio - 1.25) < 0.01, q3Cost.effectiveCostRatio.toFixed(2)],
  ['Ch3 Jev cascade e* ≈ 0.58%', Math.abs(JEV_BENCHMARK.eStarPct - 0.58) < 0.01, JEV_BENCHMARK.eStarPct.toFixed(2)],
  ['Ch3 VLM 1-img EC = 7.8125 MiB', Math.abs(q3Vlm1.ecMiB - 7.8125) < 0.001, q3Vlm1.ecMiB.toFixed(4)],
  ['Ch3 VLM 4-img+400txt KV = 281.25 MiB', Math.abs(q3Vlm4.kvTotalMiB - 281.25) < 0.01, q3Vlm4.kvTotalMiB.toFixed(2)],
  ['Ch3 Training 8B static = 147.43 GB', Math.abs(q3Train.staticGB - 147.43) < 0.05, q3Train.staticGB.toFixed(2)],
  ['Ch3 Training 8B 6ND = 402.59 TFLOPs', Math.abs(q3Train.flops6ND_T - 402.59) < 0.05, q3Train.flops6ND_T.toFixed(2)],
  ['Ch3 GPU 1M h / 1000 GPUs = 41.7 days', Math.abs(q3Cal.days - 41.67) < 0.1, q3Cal.days.toFixed(1)],
  ['Ch4 Energy Qwen3-8B weight = 0.481 J', Math.abs(q4Energy.jWeight - 0.481) < 0.002, q4Energy.jWeight.toFixed(3)],
  ['Ch4 Energy Qwen3-8B total = 0.534 J', Math.abs(q4Energy.jTotal - 0.534) < 0.002, q4Energy.jTotal.toFixed(3)],
  ['Ch4 Energy flip batch B_E* = 33', q4Energy.bFlipCeil === 33, String(q4Energy.bFlipCeil)],
  ['Ch4 H100 HBM power = 106.4 W', Math.abs(q4Tdp.hbmPowerW - 106.4) < 0.2, q4Tdp.hbmPowerW.toFixed(1)],
  ['Ch4 H100 compute budget ≈ 0.60 pJ/FLOP', Math.abs(q4Tdp.budgetPjPerFlop - 0.6) < 0.01, q4Tdp.budgetPjPerFlop.toFixed(2)],
  ['Ch4 RTX 5090 saves ≈ 28.2% J/step vs 4090', Math.abs(q4SavePct - 28.2) < 0.3, q4SavePct.toFixed(1)],
  ['Ch4 MoE 256-expert padding η = 12.5%', Math.abs(q4Moe.etaPct - 12.5) < 0.1, q4Moe.etaPct.toFixed(1)],
  ['Ch4 FA4 base=1024, mat2=1024 (1.00x), both2=768', q4Fa4Base.tau === 1024 && q4Fa4Mat2.tau === 1024 && q4Fa4Both2.tau === 768, `${q4Fa4Base.tau}/${q4Fa4Mat2.tau}/${q4Fa4Both2.tau}`],
  ['Ch4 MXFP4 fused = 8.5 MiB, unfused = 72.5 MiB', q4Mxfp4Fused.totalHbmMiB === 8.5 && q4Mxfp4Unfused.totalHbmMiB === 72.5, `${q4Mxfp4Fused.totalHbmMiB}/${q4Mxfp4Unfused.totalHbmMiB}`],
  ['Ch4 Little Law N_o 4090=3938, 5090=7000', q4L4090.requiredNo === 3938 && q4L5090.requiredNo === 7000, `${q4L4090.requiredNo}/${q4L5090.requiredNo}`],
  ['Ch4 Little Law 5090 @4096 = 1048.6 GB/s', Math.abs(q4L5090.achievedBwGBs - 1048.6) < 0.2, q4L5090.achievedBwGBs.toFixed(1)],
  ['Ch4 Multi-slot tc=128 -> 1280/768/704', q4Slot1.totalTicks === 1280 && q4Slot2.totalTicks === 768 && q4Slot3.totalTicks === 704 && q4Slot2.totalBubbleTicks === 64, `${q4Slot1.totalTicks}/${q4Slot2.totalTicks}/${q4Slot3.totalTicks}`],
  ['Ch4 Multi-slot tc=64 -> minSlots=4, 0 bubble', q4SlotFast.minSlots === 4 && q4SlotFast.totalBubbleTicks === 0, `${q4SlotFast.minSlots}/${q4SlotFast.totalBubbleTicks}`],
  ['Ch4 Dual-Die 910C ρ=0.17, 127.3 vs 21.75 ms', Math.abs(q4Die910c.rho - 0.16875) < 0.01 && Math.abs(q4Die910c.remoteReadMs - 127.3) < 0.2 && Math.abs(q4Die910c.localTpMs - 21.72) < 0.1, `${q4Die910c.rho.toFixed(2)}/${q4Die910c.remoteReadMs.toFixed(1)}/${q4Die910c.localTpMs.toFixed(2)}`],
  ['Ch4 H100 NVLink V* = 878.9 KiB', Math.abs(q4Nvlink.vStarKiB - 878.9) < 0.2, q4Nvlink.vStarKiB.toFixed(1)],
  ['Ch4 ASIC 40T tok, 2.54 yrs @100, 254/yr', Math.abs(q4Asic.breakevenTrillion - 40) < 0.1 && Math.abs(q4Asic.yearsAtServers - 2.54) < 0.02 && q4Asic.serversFor1Year === 254, `${q4Asic.breakevenTrillion.toFixed(1)}/${q4Asic.yearsAtServers.toFixed(2)}/${q4Asic.serversFor1Year}`],
  ['Ch5 H100 SM Occ=25%, Little coverage=2.15x', q5Occ.bSm === 2 && q5Occ.occPct === 25 && Math.abs(q5Occ.coverage - 2.15) < 0.02, `${q5Occ.bSm}/${q5Occ.occPct}%/${q5Occ.coverage.toFixed(2)}x`],
  ['Ch5 GEMM tiling 6168/3096/1560 MiB', q5T32.vMiB === 6168 && q5T64.vMiB === 3096 && q5T128.vMiB === 1560, `${q5T32.vMiB}/${q5T64.vMiB}/${q5T128.vMiB}`],
  ['Ch5 Bank conflict naive col=32, swizzle col=1', q5BankNaiveCol.maxWays === 32 && q5BankSwizCol.maxWays === 1, `${q5BankNaiveCol.maxWays}/${q5BankSwizCol.maxWays}`],
  ['Ch5 Double buffer 6.28 -> 5.44 us', Math.abs(q5Db.tSerial - 6.28) < 0.01 && Math.abs(q5Db.tPipe - 5.44) < 0.01, `${q5Db.tSerial.toFixed(2)}/${q5Db.tPipe.toFixed(2)}`],
  ['Ch5 Online Softmax exact error < 1e-6', q5Online.absError < 1e-6, q5Online.absError.toExponential(1)],
  ['Ch5 FlashAttn b=64 -> a=82, 404 MiB, 12800', q5Fa64.a === 82 && q5Fa64.hbmMiB === 404 && q5Fa64.onlineUpdates === 12800, `${q5Fa64.a}/${q5Fa64.hbmMiB}/${q5Fa64.onlineUpdates}`],
  ['Ch5 FlashAttn b=1 -> a=128, 260 MiB, 524288', q5Fa1.a === 128 && q5Fa1.hbmMiB === 260 && q5Fa1.onlineUpdates === 524288, `${q5Fa1.a}/${q5Fa1.hbmMiB}/${q5Fa1.onlineUpdates}`],
  ['Ch5 Host-bound 4000/2020/2005 us', q5Host.tSerialUs === 4000 && q5Host.tPipeUs === 2020 && q5HostFast.tPipeUs === 2005, `${q5Host.tSerialUs}/${q5Host.tPipeUs}/${q5HostFast.tPipeUs}`],
  ['Ch5 CUDA Graph X*=12.82, 27.34 / 43.72 us', Math.abs(q5Cg2.xStarMiB - 12.82) < 0.02 && Math.abs(q5Cg2.tGraphUs - 27.34) < 0.02 && Math.abs(q5Cg16.tGraphUs - 43.72) < 0.02, `${q5Cg2.xStarMiB.toFixed(2)}/${q5Cg2.tGraphUs.toFixed(2)}/${q5Cg16.tGraphUs.toFixed(2)}`],
  ['Ch5 Dynamic shape cross r=65.2 / 89.3', Math.abs(q5Dyn.rCross1 - 65.2) < 0.1 && Math.abs(q5Dyn.rCross2 - 89.3) < 0.1, `${q5Dyn.rCross1.toFixed(1)}/${q5Dyn.rCross2.toFixed(1)}`],
  ['Ch6 Qwen235B TP8 = 61.50 GB, 47 sessions', Math.abs(q6Qwen8.singleTotalGB - 61.5) < 0.05 && q6Qwen8.maxSessions8K === 47, `${q6Qwen8.singleTotalGB.toFixed(2)}/${q6Qwen8.maxSessions8K}`],
  ['Ch6 Ring vs Tree 10 KiB = 11.55/5.07 us, cross=680 KiB', Math.abs(q6Rv10.ringUs - 11.55) < 0.02 && Math.abs(q6Rv10.treeUs - 5.07) < 0.02 && Math.abs(q6Rv10.crossKiB - 680) < 1.0, `${q6Rv10.ringUs.toFixed(2)}/${q6Rv10.treeUs.toFixed(2)}/${q6Rv10.crossKiB.toFixed(1)}`],
  ['Ch6 CP contiguous 10:26 (2.6x), zigzag 18:18 (1.0x)', q6CpBad.work0 === 10 && q6CpBad.work1 === 26 && q6CpZig.work0 === 18 && q6CpZig.work1 === 18, `${q6CpBad.work0}:${q6CpBad.work1}/${q6CpZig.work0}:${q6CpZig.work1}`],
  ['Ch6 PP util q=4 b=4 -> 57.1%, b=16 -> 84.2%', Math.abs(q6Pp4.utilPct - 57.1) < 0.2 && Math.abs(q6Pp16.utilPct - 84.2) < 0.2, `${q6Pp4.utilPct.toFixed(1)}%/${q6Pp16.utilPct.toFixed(1)}%`],
  ['Ch6 MoE E[active] m=16 -> 82.4, m=64 -> 125.9', Math.abs(q6Moe16.expected - 82.4) < 0.1 && Math.abs(q6Moe64.expected - 125.9) < 0.1, `${q6Moe16.expected.toFixed(1)}/${q6Moe64.expected.toFixed(1)}`],
  ['Ch6 Rack 40 kW = 24 GPUs', q6Rack40.gpus === 24, String(q6Rack40.gpus)],
  ['Ch6 UB vs RoCE = 5.97 MiB / 10.85 KiB / 563x', Math.abs(q6Ub.roceMiB - 5.97) < 0.05 && Math.abs(q6Ub.ubKiB - 10.85) < 0.05 && Math.round(q6Ub.ratio) === 563, `${q6Ub.roceMiB.toFixed(2)}/${q6Ub.ubKiB.toFixed(2)}/${Math.round(q6Ub.ratio)}x`],
  ['Ch6 MemPool u=128 -> 4.36 GB/s, uMin=1469', Math.abs(q6Pool.usableGBs - 4.36) < 0.02 && q6Pool.uMin === 1469, `${q6Pool.usableGBs.toFixed(2)}/${q6Pool.uMin}`],
  ['Ch6 V4.1 Flash 64/8 gain = 7.38x', Math.abs(q6V41Gain - 7.38) < 0.02, `${q6V41Gain.toFixed(2)}x`],
  ['Ch7 Clos k=64 -> 2048 / 65536 / 3:1=16.7', q7Clos.n2Tier === 2048 && q7Clos.n3Tier === 65536 && Math.abs(q7Clos.effPerGpuGBs - 16.67) < 0.1, `${q7Clos.n2Tier}/${q7Clos.n3Tier}/${q7Clos.effPerGpuGBs.toFixed(1)}`],
  ['Ch7 64B remote read = 2222 / 746 / 419 ns', REMOTE_64B_TOTALS.roce === 2222 && REMOTE_64B_TOTALS.ubAsync === 746 && REMOTE_64B_TOTALS.ubLoad === 419, `${REMOTE_64B_TOTALS.roce}/${REMOTE_64B_TOTALS.ubAsync}/${REMOTE_64B_TOTALS.ubLoad}`],
  ['Ch7 Sparse 10% KV stage crossover r* = 11', q7Rs.rStar === 11, String(q7Rs.rStar)],
  ['Ch7 Triple wall 256B: RoCE 13.76 vs UB 41.29 GB/s', Math.abs(q7WallRoce.effBwGBs - 13.76) < 0.05 && Math.abs(q7WallUb.effBwGBs - 41.29) < 0.05 && q7WallRoce.minSlots === 391, `${q7WallRoce.effBwGBs.toFixed(2)}/${q7WallUb.effBwGBs.toFixed(2)}/${q7WallRoce.minSlots}`],
  ['Ch7 Incast 64-way PFC=1.023 MB vs DCQCN=62 MB', Math.abs(q7Incast.pfcHeadroomKB - 1023) < 2 && Math.abs(q7Incast.dcqcnAloneMB - 62) < 0.2, `${(q7Incast.pfcHeadroomKB / 1000).toFixed(3)}/${q7Incast.dcqcnAloneMB.toFixed(1)}`],
  ['Ch7 Spray 8-path 168.8 -> 29.0 us (5.8x), ECMP=28.3%', Math.abs(q7Spray.singleUs - 168.8) < 0.2 && Math.abs(q7Spray.sprayUs - 29.0) < 0.2 && Math.abs(q7Spray.ecmpPct - 28.3) < 0.1, `${q7Spray.singleUs.toFixed(1)}/${q7Spray.sprayUs.toFixed(1)}/${q7Spray.ecmpPct.toFixed(1)}%`],
  ['Ch7 Young-Daly C=1, MTBF=1000 -> I* = 44.7 min', Math.abs(q7Yd.iStarMin - 44.72) < 0.1, q7Yd.iStarMin.toFixed(1)],
  ['Ch8 b_KV 2K=51, 8K=13', q8Am2k.bKv === 51 && q8Am8k.bKv === 13, `${q8Am2k.bKv}/${q8Am8k.bKv}`],
  ['Ch8 Chunked pairs 131328 -> 4063488', q8Pair0.total === 131328 && q8PairEnd.total === 4063488, `${q8Pair0.total}/${q8PairEnd.total}`],
  ['Ch8 Prefix 16x8K: 18.56 -> 5.91 GiB, max 10 -> 35', Math.abs(q8Pref.indepGiB - 18.56) < 0.02 && Math.abs(q8Pref.sharedGiB - 5.91) < 0.02 && q8Pref.maxIndep === 10 && q8Pref.maxShared === 35, `${q8Pref.indepGiB.toFixed(2)}/${q8Pref.sharedGiB.toFixed(2)}/${q8Pref.maxIndep}/${q8Pref.maxShared}`],
  ['Ch8 q8_0 net save (dequant=0.2) = +0.288 ms', Math.abs(q8KvNet.netSaveMs - 0.288) < 0.01, q8KvNet.netSaveMs.toFixed(3)],
  ['Ch8 Offload 2592 MiB: PCIe=42.5 ms, C2C=6.0 ms', Math.abs(q8OffPcie.stepMs - 42.5) < 0.2 && Math.abs(q8OffC2c.stepMs - 6.0) < 0.2, `${q8OffPcie.stepMs.toFixed(1)}/${q8OffC2c.stepMs.toFixed(1)}`],
  ['Ch8 Speculative a=0.75: E[N]=3.05, 8.64 ms/tok', Math.abs(q8SpecB.eN - 3.05) < 0.02 && Math.abs(q8SpecB.msPerTok - 8.64) < 0.02, `${q8SpecB.eN.toFixed(2)}/${q8SpecB.msPerTok.toFixed(2)}`],
  ['Ch8 DSpark optimal k=4 (12.000 tok/ms)', Math.abs(q8Dspark[3].ratePerMs - 12.0) < 0.01 && q8Dspark[3].ratePerMs > q8Dspark[4].ratePerMs, q8Dspark[3].ratePerMs.toFixed(3)],
  ['Ch9 PD coloc=3.02, direct=4.55, swap=2.22', Math.abs(q9PdBase.coLocatedReqS - 3.02) < 0.01 && Math.abs(q9PdBase.muSystem - 4.55) < 0.01 && Math.abs(q9PdSwap.muSystem - 2.22) < 0.01, `${q9PdBase.coLocatedReqS.toFixed(2)}/${q9PdBase.muSystem.toFixed(2)}/${q9PdSwap.muSystem.toFixed(2)}`],
  ['Ch9 KV handoff @25 GB/s: GQA=48.32, MLA=23.03 ms', Math.abs(q9PdBase.tHandoffMs - 48.32) < 0.02 && Math.abs(q9PdMla.tHandoffMs - 23.03) < 0.02, `${q9PdBase.tHandoffMs.toFixed(2)}/${q9PdMla.tHandoffMs.toFixed(2)}`],
  ['Ch9 Workload shift: prefix=5.69, short=6.33 req/s', Math.abs(q9PdPrefix.muSystem - 5.69) < 0.02 && Math.abs(q9PdShort.muSystem - 6.33) < 0.02, `${q9PdPrefix.muSystem.toFixed(2)}/${q9PdShort.muSystem.toFixed(2)}`],
  ['Ch9 AF crossover: AVX-512=72, AMX=689; m=1 CPU=1.46 vs GPU=12.51', q9AfAvx.crossoverM === 72 && q9AfAmx.crossoverM === 689 && Math.abs(q9AfAvx.tCpuMs - 1.46) < 0.03 && Math.abs(q9AfAvx.tGpuMs - 12.51) < 0.1, `${q9AfAvx.crossoverM}/${q9AfAmx.crossoverM}/${q9AfAvx.tCpuMs.toFixed(2)}/${q9AfAvx.tGpuMs.toFixed(2)}`],
  ['Ch9 EP skew 4x: EP8=1.082, EP32=1.365, EP256=4.000', Math.abs(q9Ep8.moeLb - 1.082) < 0.002 && Math.abs(q9Ep32.moeLb - 1.365) < 0.002 && Math.abs(q9Ep256.moeLb - 4.0) < 0.002, `${q9Ep8.moeLb.toFixed(3)}/${q9Ep32.moeLb.toFixed(3)}/${q9Ep256.moeLb.toFixed(3)}`],
  ['Ch9 Replica payback: NVLink 0.622->3, CX-7 5.32->23', Math.abs(q9PayNv.prepMs - 0.622) < 0.005 && q9PayNv.paybackBatches === 3 && Math.abs(q9PayNet.prepMs - 5.32) < 0.01 && q9PayNet.paybackBatches === 23, `${q9PayNv.prepMs.toFixed(3)}->${q9PayNv.paybackBatches}/${q9PayNet.prepMs.toFixed(3)}->${q9PayNet.paybackBatches}`],
  ['Ch9 Layer preload: 0L=49.2, 14L(448M)=30.9 ms', Math.abs(q9Pre0.totalMs - 49.18) < 0.2 && Math.abs(q9Pre14.totalMs - 30.86) < 0.1 && q9Pre14.preloadMiB === 448, `${q9Pre0.totalMs.toFixed(1)}/${q9Pre14.totalMs.toFixed(1)}`],
  ['Ch9 SSD 1 DWPD: 44.44 MB/s, 31.7x, 3.15% admit', Math.abs(q9Ssd.budgetMBs - 44.44) < 0.05 && Math.abs(q9Ssd.overloadX - 31.72) < 0.1 && Math.abs(q9Ssd.admitPct - 3.15) < 0.05, `${q9Ssd.budgetMBs.toFixed(2)}/${q9Ssd.overloadX.toFixed(1)}x/${q9Ssd.admitPct.toFixed(2)}%`],
  ['Ch9 Drain PD=43.3s, Chunk=62.2s, minMu=4.20; Mig=1.66/6.76s', Math.abs(q9DrainPd.totalSec - 43.3) < 0.2 && Math.abs(q9DrainChunk.totalSec - 62.2) < 0.2 && Math.abs(q9DrainPd.minMuForDeadline - 4.2) < 0.01 && Math.abs(q9Mig25.catchupSec - 1.66) < 0.02 && Math.abs(q9Mig6.catchupSec - 6.76) < 0.02, `${q9DrainPd.totalSec.toFixed(1)}/${q9DrainChunk.totalSec.toFixed(1)}/${q9Mig25.catchupSec.toFixed(2)}/${q9Mig6.catchupSec.toFixed(2)}`],
  ['Ch10 Scaling: S_min=19434, 1.64x, 1536 weak=12.1d vs strong=0.8d', Math.abs(q10Scale1536.sMin - 19434) < 5 && Math.abs(q10Scale1536.weakMaxSpeedup - 1.64) < 0.02 && Math.abs(q10Scale1536.weakDays - 12.1) < 0.2 && Math.abs(q10Scale1536.strongDays - 0.8) < 0.1, `${Math.round(q10Scale1536.sMin)}/${q10Scale1536.weakMaxSpeedup.toFixed(2)}x/${q10Scale1536.weakDays.toFixed(1)}/${q10Scale1536.strongDays.toFixed(1)}`],
  ['Ch10 ZeRO d=8 GiB: 122.1/42.0/28.6/15.3', Math.abs(q10Z0.persistentGiB - 122.1) < 0.2 && Math.abs(q10Z1.persistentGiB - 42.0) < 0.2 && Math.abs(q10Z2.persistentGiB - 28.6) < 0.2 && Math.abs(q10Z3.persistentGiB - 15.3) < 0.2, `${q10Z0.persistentGiB.toFixed(1)}/${q10Z1.persistentGiB.toFixed(1)}/${q10Z2.persistentGiB.toFixed(1)}/${q10Z3.persistentGiB.toFixed(1)}`],
  ['Ch10 Offload cast B*=147.3, 32G=4.13/6.59, 450G=1.21/0.75', Math.abs(q10Cast32.bStarGBs - 147.3) < 0.3 && Math.abs(q10Cast32.tCpuMs - 4.13) < 0.02 && Math.abs(q10Cast32.tGpuMs - 6.59) < 0.02 && Math.abs(q10Cast450.tCpuMs - 1.21) < 0.02 && Math.abs(q10Cast450.tGpuMs - 0.75) < 0.02, `${q10Cast32.bStarGBs.toFixed(1)}/${q10Cast32.tCpuMs.toFixed(2)}/${q10Cast32.tGpuMs.toFixed(2)}/${q10Cast450.tCpuMs.toFixed(2)}/${q10Cast450.tGpuMs.toFixed(2)}`],
  ['Ch10 PP u=72.7% & MoE c=1.5 drop=0%, pad=33.3%', Math.abs(q10Pp.utilPct - 72.7) < 0.2 && q10Moe15.dropPct === 0 && Math.abs(q10Moe15.padPct - 33.3) < 0.2, `${q10Pp.utilPct.toFixed(1)}%/${q10Moe15.dropPct}%/${q10Moe15.padPct.toFixed(1)}%`],
  ['Ch10 Unequal attn 7168+1024 = +56.2%', Math.abs(q10Attn.extraPct - 56.2) < 0.2, `+${q10Attn.extraPct.toFixed(1)}%`],
  ['Ch10 Ckpt tau*=965.3s & L=6.41/3.82/4.50%', Math.abs(q10Ck900.tauStarSec - 965.3) < 1.0 && Math.abs(q10Ck300.totalPct - 6.41) < 0.05 && Math.abs(q10Ck900.totalPct - 3.82) < 0.05 && Math.abs(q10Ck1800.totalPct - 4.5) < 0.05, `${q10Ck900.tauStarSec.toFixed(1)}/${q10Ck300.totalPct.toFixed(2)}/${q10Ck900.totalPct.toFixed(2)}/${q10Ck1800.totalPct.toFixed(2)}`],
  ['Ch10 Host jitter 512=4.99%, 8192=55.92%', Math.abs(q10Jit512.affectedPct - 4.99) < 0.02 && Math.abs(q10Jit8192.affectedPct - 55.92) < 0.05, `${q10Jit512.affectedPct.toFixed(2)}%/${q10Jit8192.affectedPct.toFixed(2)}%`],
  ['Ch10 RL async q*=73.3%, q=0.8=+9.1%, q=0.7=-4.5%', Math.abs(q10Rl80.qMinPct - 73.3) < 0.2 && Math.abs(q10Rl80.gainPct - 9.1) < 0.2 && Math.abs(q10Rl70.gainPct + 4.5) < 0.2, `${q10Rl80.qMinPct.toFixed(1)}%/${q10Rl80.gainPct.toFixed(1)}%/${q10Rl70.gainPct.toFixed(1)}%`],
  ['Ch10 Finish 32=34.3d, 48=24.6d & B200 1T=94.2/75.4d', Math.abs(q10D32.finishDays - 34.3) < 0.2 && Math.abs(q10D48.finishDays - 24.6) < 0.2 && Math.abs(q10B200_40.days - 94.2) < 0.2 && Math.abs(q10B200_50.days - 75.4) < 0.2, `${q10D32.finishDays.toFixed(1)}/${q10D48.finishDays.toFixed(1)}/${q10B200_40.days.toFixed(1)}/${q10B200_50.days.toFixed(1)}`],
  ['Ch11 Platform 9s res=600G/30s vs 6s reb=180G/21s/$8.61', q11Base9Res.memGiB === 600 && q11Base9Res.taskS === 30 && q11Fast6Reb.memGiB === 180 && q11Fast6Reb.taskS === 21 && Math.abs(q11Fast6Reb.total1kUsd - 8.61) < 0.02, `${q11Base9Res.memGiB}/${q11Fast6Reb.memGiB}/$${q11Fast6Reb.total1kUsd.toFixed(2)}`],
  ['Ch11 Prewarm P=2 h=0.75: L=2 E[W]=0.5, L=3 idle=1.5', Math.abs(q11Pre2.expWaitS - 0.5) < 0.01 && Math.abs(q11Pre3.idleMemGiBS - 1.5) < 0.01, `${q11Pre2.expWaitS}/${q11Pre3.idleMemGiBS}`],
  ['Ch11 Rollout 6 inst: single=2.62s, shared=3.93s', Math.abs(q11Eg6.singleS - 2.62) < 0.02 && Math.abs(q11Eg6.sharedS - 3.93) < 0.02, `${q11Eg6.singleS.toFixed(2)}/${q11Eg6.sharedS.toFixed(2)}`],
  ['Ch11 DistRS elapsed=10s -> naive=0.9s, true=90.0s', Math.abs(q11Rem10.naiveRemain - 0.9) < 0.01 && Math.abs(q11Rem10.trueRemain - 90) < 0.01, `${q11Rem10.naiveRemain.toFixed(1)}/${q11Rem10.trueRemain.toFixed(1)}`],
  ['Ch11 Think save=28.1% & Prefix 10r=$0.0744', Math.abs(q11Think.saveVs1000Pct - 28.1) < 0.2 && Math.abs(q11Pref.withCacheUsd - 0.0744) < 0.0002, `${q11Think.saveVs1000Pct.toFixed(1)}%/$${q11Pref.withCacheUsd.toFixed(4)}`],
  ['Ch11 Routing h*=79.5% & 91.8% deadline', Math.abs(q11Route.hCostCrossPct - 79.5) < 0.2 && Math.abs(q11Route.hDeadlinePct - 91.8) < 0.2, `${q11Route.hCostCrossPct.toFixed(1)}%/${q11Route.hDeadlinePct.toFixed(1)}%`],
  ['Ch11 Purchase cross=2.41M / 78.6%', Math.abs(q11Pur.crossTasksM - 2.41) < 0.02 && Math.abs(q11Pur.crossUtilPct - 78.6) < 0.2, `${q11Pur.crossTasksM.toFixed(2)}M/${q11Pur.crossUtilPct.toFixed(1)}%`],
  ['Ch11 Retry 99.74%/95.04%/$0.0153 & G*=2.16s', Math.abs(q11Retry.passPct - 99.74) < 0.02 && Math.abs(q11Retry.onTimePct - 95.04) < 0.02 && Math.abs(q11Retry.costPerOnTimeUsd - 0.0153) < 0.0002 && Math.abs(q11Rvk.gStarS - 2.16) < 0.02, `${q11Retry.passPct.toFixed(2)}%/${q11Retry.onTimePct.toFixed(2)}%/$${q11Retry.costPerOnTimeUsd.toFixed(4)}/${q11Rvk.gStarS.toFixed(2)}s`],
  ['Ch12 Image 12.80/12.53/6.95s, zero=800 & audio=0.122s', Math.abs(q12Img.serialS - 12.8) < 0.02 && Math.abs(q12Img.fastModelS - 12.53) < 0.02 && Math.abs(q12Img.compressS - 6.95) < 0.02 && q12Img.zeroGainMbps === 800 && Math.abs(q12Aud60.drainS - 0.122) < 0.002, `${q12Img.serialS.toFixed(2)}/${q12Img.compressS.toFixed(2)}/${q12Aud60.drainS.toFixed(3)}`],
  ['Ch12 Encoder WAN 10.24 vs 1.00s, CX7 gap=0.15ms', Math.abs(q12EncWan.ecTxS - 10.24) < 0.02 && Math.abs(q12EncWan.imgTxS - 1.0) < 0.01 && Math.abs(q12EncCx7.txGapMs - 0.148) < 0.02, `${q12EncWan.ecTxS.toFixed(2)}/${q12EncWan.imgTxS.toFixed(2)}/${q12EncCx7.txGapMs.toFixed(2)}ms`],
  ['Ch12 Migration M=7.71s -> N*=20/22 & TP2 WiFi=19.3ms', Math.abs(q12Mig1.prepM - 7.71) < 0.02 && q12Mig1.breakevenRounds === 20 && q12Mig2.breakevenRounds === 22 && Math.abs(q12TpWifi.totalMs - 19.3) < 0.1, `${q12Mig1.prepM.toFixed(2)}/${q12Mig1.breakevenRounds}/${q12Mig2.breakevenRounds}/${q12TpWifi.totalMs.toFixed(1)}`],
  ['Ch12 WAN 14%: Mathis=0.155 Mb/s (18.3s) vs BBR=286.4 Mb/s', Math.abs(q12Wan14.mathisMbps - 0.155) < 0.005 && Math.abs(q12Wan14.mathisTxS - 18.3) < 0.2 && Math.abs(q12Wan14.bbrEffMbps - 286.4) < 0.2, `${q12Wan14.mathisMbps.toFixed(3)}/${q12Wan14.mathisTxS.toFixed(1)}s/${q12Wan14.bbrEffMbps.toFixed(1)}`],
  ['Ch12 WiFi 13.43s save 2.06s, Split 8/10s, pFail=2.49%', Math.abs(q12Wifi.fullS - 13.43) < 0.02 && Math.abs(q12Wifi.savedS - 2.06) < 0.02 && q12Mp.indepS === 8 && q12Mp.withCommonS === 10 && Math.abs(q12Fail.pFailPct - 2.49) < 0.02, `${q12Wifi.fullS.toFixed(2)}/-${q12Wifi.savedS.toFixed(2)}/${q12Mp.indepS}/${q12Mp.withCommonS}/${q12Fail.pFailPct.toFixed(2)}%`],
  ['Ch12 20r Local=64.0, Near=11.0, Cloud=31.6, floor=11.6, bMin=3.83', Math.abs(q12EcBase.localS - 64.0) < 0.2 && Math.abs(q12EcBase.nearS - 11.0) < 0.2 && Math.abs(q12EcBase.cloudS - 31.6) < 0.2 && Math.abs(q12EcBase.cloudFloorS - 11.6) < 0.2 && Math.abs(q12EcBase.bMin45Mbps - 3.83) < 0.03, `${q12EcBase.localS.toFixed(1)}/${q12EcBase.nearS.toFixed(1)}/${q12EcBase.cloudS.toFixed(1)}/${q12EcBase.bMin45Mbps.toFixed(2)}`],
  ['Ch12 Disconnect 1r=34.2s vs 10r=48.3s', Math.abs(q12Ec1.cloudS - 34.2) < 0.2 && Math.abs(q12Ec10.cloudS - 48.3) < 0.2, `${q12Ec1.cloudS.toFixed(1)}/${q12Ec10.cloudS.toFixed(1)}`],
];

console.log(`Scanned ${files.length} source files, verified ${checkedLatex} KaTeX String.raw expressions.`);
for (const [label, ok, actual] of checks) {
  if (ok) console.log(`✓ ${label} (actual: ${actual})`);
  else fail(`${label} (actual: ${actual})`);
}

if (errors > 0) {
  console.error(`\nAudit failed with ${errors} error(s).`);
  process.exit(1);
}
console.log('\n✓ All static & math audits passed!');
