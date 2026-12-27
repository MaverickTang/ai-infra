import { useState } from 'react';
import StepControls from '../StepControls.jsx';
import PdDisaggRatioStep from './ch9/PdDisaggRatioStep.jsx';
import AfCpuGpuStep from './ch9/AfCpuGpuStep.jsx';
import EpSkewReplicaStep from './ch9/EpSkewReplicaStep.jsx';
import KvTierPreloadStep from './ch9/KvTierPreloadStep.jsx';
import StartupMigrateFinaleStep from './ch9/StartupMigrateFinaleStep.jsx';

const STEPS = [
  {
    short: 'PD 分离与配比',
    title: '算力卡读长文、带宽卡逐字吐：8 卡异构 PD 怎么跑出 1.51×？',
    desc: '对比 4×A100 + 4×H20 混布（3.02）、正确分工（4.55）与反配崩溃（2.22），再看 GQA/MLA 交接与前缀/短输出负载漂移。',
  },
  {
    short: 'AF 分离与拐点',
    title: '权重放主存：低复用让 CPU 就地算快 8.5×，高复用为何交还 GPU？',
    desc: '拆解 Qwen3-235B 8 专家在 AVX-512 vs AMX、同插槽 220 vs 跨插槽 125 GB/s 下的交点 m=72/689，以及 16× 集中读取差。',
  },
  {
    short: '大 EP Skew 均衡',
    title: '同样一个 4× 热点专家，为什么 EP256 会让平均卡空转 75%？',
    desc: '演练 EP8→EP256 热点放大与双微批流水，算出机内 NVLink 副本 3 批回本 vs 跨机 23 批，对比 V4.1 生产部署。',
  },
  {
    short: '四级 KV 与预加载',
    title: '48.3 ms 主机内存读取怎么 100% 藏进 30.9 ms 计算里？',
    desc: '搭起 DGX A100 四级 KV 层次，推导 C≥rT、CachedAttention 前 14 层预加载（448 MiB），以及 SSD 1 DWPD 的 3.15% 准入红线。',
  },
  {
    short: '排空、迁移与总账',
    title: '10 秒启动攒下 35 个积压：为何只有 μ≥4.20 才能在 60 秒排空？',
    desc: '互动模拟启动积压三角形与 41.1 GB 热迁移追赶，收官例 9.8 五方案总表与第 9 章八项架构决策账本。',
  },
];

export default function Ch9DistInfStage({ onJumpChapter, onStepVisited }) {
  const [step, setStep] = useState(0);

  const shapes =
    step === 0
      ? [{ label: '3.02 → 4.55 req/s', tone: 'ok' }, { label: '48.3 vs 23.0 ms', tone: 'v' }]
      : step === 1
        ? [{ label: 'm* = 72 / 689', tone: 'q' }, { label: 'm=1 快 8.5×', tone: 'ok' }]
        : step === 2
          ? [{ label: 'EP256 → 4.0×', tone: 'hot' }, { label: '3 批 vs 23 批', tone: 'kv' }]
          : step === 3
            ? [{ label: '14 层 · 448 MiB', tone: 'v' }, { label: 'SSD 准入 3.15%', tone: 'hot' }]
            : [{ label: 'μ ≥ 4.20 req/s', tone: 'ok' }, { label: 'PD 43.3 s ✓', tone: 'kv' }];

  return (
    <StepControls
      steps={STEPS}
      stepIndex={step}
      onStepChange={setStep}
      shapes={shapes}
      locatorId="ch9"
      onJumpChapter={onJumpChapter}
      onStepVisited={onStepVisited}
    >
      {step === 0 && <PdDisaggRatioStep />}
      {step === 1 && <AfCpuGpuStep />}
      {step === 2 && <EpSkewReplicaStep />}
      {step === 3 && <KvTierPreloadStep />}
      {step === 4 && <StartupMigrateFinaleStep onJumpChapter={onJumpChapter} />}
    </StepControls>
  );
}
