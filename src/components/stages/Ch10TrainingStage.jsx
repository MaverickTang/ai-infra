import { useState } from 'react';
import StepControls from '../StepControls.jsx';
import StatePrecisionScaleStep from './ch10/StatePrecisionScaleStep.jsx';
import ZeroRecomputeOffloadStep from './ch10/ZeroRecomputeOffloadStep.jsx';
import PipelineMoeOverlapStep from './ch10/PipelineMoeOverlapStep.jsx';
import CheckpointStragglerStep from './ch10/CheckpointStragglerStep.jsx';
import RlAndDeadlineFinaleStep from './ch10/RlAndDeadlineFinaleStep.jsx';

const STEPS = [
  {
    short: '状态与扩缩边界',
    title: '推理只要 16.4 GB，训练为何暴涨到 131 GB？扩卡到 1536 为啥只快 1.64×？',
    desc: '拆解 Qwen3-8B BF16 Adam 五份训练状态与 FP16/BF16/FP8 缩放差异，再用梯度噪声尺度 B_noise 划清弱扩展与强扩展。',
  },
  {
    short: 'ZeRO 分片与卸载',
    title: 'ZeRO-3 把常驻砍掉 8×，为何峰值只降 23%？梯度该在 CPU 还是 GPU 转？',
    desc: '交互推演 ZeRO-0/1/2/3 与 22 GiB 4090 显存曲线、选择性重计算 135→45 MiB，以及卸载转换带宽拐点 B* = 147.3 GB/s。',
  },
  {
    short: '流水线与负载不均',
    title: '1F1B 省了 62% 显存却慢 3%！MoE 丢弃与不等长注意力有多烧算力？',
    desc: '横向对比填满排空 / 1F1B / 交错式 / ZB-H1 / DualPipe 五种调度，演练容量因子 c 与 7168+1024 注意力暴涨 +56.2%。',
  },
  {
    short: '容错保存与抖动',
    title: '1024 卡 7.9 小时挂一次！多久存一次档最省？万分之一抖动咋传染一半同步？',
    desc: '对比异步写入 7 vs 20 GB/s（重做 30→10s）、Young-Daly 最优周期 τ*=965 s、主机抖动 4.99%→55.92% 与 MiMo 停机账单。',
  },
  {
    short: 'RL 闭环与终局选型',
    title: '32 vs 48 张 4090 谁能 30 天训完 100B？RL 切换顺序怎么省掉 24 GiB？',
    desc: '演练 RL 三阶段木桶、共享 H100 切换顺序（83.3→59.3 GiB）、异步保留率 q*=73.3%，收官 32/48 卡与 1T B200 总账。',
  },
];

export default function Ch10TrainingStage({ onJumpChapter, onStepVisited }) {
  const [step, setStep] = useState(0);

  const shapes =
    step === 0
      ? [{ label: '16 B/参 · 131 GB', tone: 'hot' }, { label: '弱扩上限 1.64×', tone: 'q' }]
      : step === 1
        ? [{ label: '122 → 15.3 GiB', tone: 'ok' }, { label: 'B* = 147.3 GB/s', tone: 'v' }]
        : step === 2
          ? [{ label: 'ZB-H1 283 ms', tone: 'ok' }, { label: '不等长 +56.2%', tone: 'hot' }]
          : step === 3
            ? [{ label: 'τ* = 965 s', tone: 'kv' }, { label: '抖动 55.9%', tone: 'hot' }]
            : [{ label: '48 卡 24.6 天 ✓', tone: 'ok' }, { label: 'q* = 73.3%', tone: 'v' }];

  return (
    <StepControls
      steps={STEPS}
      stepIndex={step}
      onStepChange={setStep}
      shapes={shapes}
      locatorId="ch10"
      onJumpChapter={onJumpChapter}
      onStepVisited={onStepVisited}
    >
      {step === 0 && <StatePrecisionScaleStep />}
      {step === 1 && <ZeroRecomputeOffloadStep />}
      {step === 2 && <PipelineMoeOverlapStep />}
      {step === 3 && <CheckpointStragglerStep />}
      {step === 4 && <RlAndDeadlineFinaleStep onJumpChapter={onJumpChapter} />}
    </StepControls>
  );
}
