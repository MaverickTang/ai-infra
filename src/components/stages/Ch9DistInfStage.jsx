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
    takeaway: '4×A100 专攻 Prefill + 4×H20 专攻 Decode 跑出 4.55 req/s（混布 3.02、反配跌至 2.22），MLA 把 KV 交接从 48.32 压到 23.03 ms。',
    title: '算力卡读长文、带宽卡逐字吐：8 卡异构 PD 怎么跑出 1.51×？',
    desc: '对比混布、直连与反配，并切换 GQA/MLA 与不同网络带宽看 KV 交接开销。',
    guide: '点击 4 种 PD 拓扑配比预设看 8 张卡槽位重排，再切换 GQA 与 MLA 对比交接延迟。',
  },
  {
    short: 'AF 分离与拐点',
    takeaway: '低复用专家（m=1）留给 CPU 就地算仅 1.46 ms（比走 PCIe 到 GPU 快 8.5×）；高复用跨过拐点 m*=72(AVX)/689(AMX) 再交回 GPU。',
    title: '权重放主存：低复用让 CPU 就地算快 8.5×，高复用为何交还 GPU？',
    desc: '拆解 Qwen3-235B 8 专家在不同 CPU 指令集和内存带宽下的交叉点 m*。',
    guide: '拖动每个专家收到的 token 数 m 跨过 m*，看当前最优执行端如何从 CPU 翻转到 GPU。',
  },
  {
    short: '大 EP Skew 均衡',
    takeaway: '同样 4× 热点专家，EP256 会把木桶放大到 4.0×（平均卡空转 75%）；复制热点专家机内 NVLink 3 批回本，跨机需 23 批。',
    title: '同样一个 4× 热点专家，为什么 EP256 会让平均卡空转 75%？',
    desc: '演练 EP8→EP256 热点放大与双微批流水，对比机内与跨机复制专家的回本批数。',
    guide: '拖动「最热专家倍率」观察 EP8 / EP32 / EP256 三条负载均衡柱的分化幅度。',
  },
  {
    short: '四级 KV 与预加载',
    takeaway: 'CachedAttention 提前预加载前 14 层（448 MiB）把 48.3 ms 主机内存读取藏进计算；SSD 1 DWPD 寿命红线只许 3.15% 准入率。',
    title: '48.3 ms 主机内存读取怎么 100% 藏进 30.9 ms 计算里？',
    desc: '搭起四级 KV 存储层次，核对预加载层数与 SSD 写寿命门禁。',
    guide: '先拖「预加载层数」到 14 层看总耗时压到 30.9 ms 地板，再拖「前缀命中率」缓解 SSD 写入压力。',
  },
  {
    short: '排空、迁移与总账',
    takeaway: '冷启动 10 秒积压 35 单，要求 60 秒排空需 μ≥4.20 req/s——唯有直连异构 PD（4.55 req/s，43.3 s 排空）达标！',
    title: '10 秒启动攒下 35 个积压：为何只有 μ≥4.20 才能在 60 秒排空？',
    desc: '模拟启动积压三角形与 41.1 GB 热迁移追赶，收官例 9.8 五方案总表。',
    guide: '先点「直连 PD / 分块混布 / 未分块」预设，再拖动服务率 μ 跨过 4.20 req/s 及格线。',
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
