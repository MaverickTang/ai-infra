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
    takeaway: 'BF16 Adam 全参训练静态状态高达 16 B/参（8B 即 131 GB）；扩卡到 1,536 受梯度噪声限制，弱扩上限仅 1.64×。',
    title: '推理只要 16.4 GB，训练为何暴涨到 131 GB？扩卡到 1536 为啥只快 1.64×？',
    desc: '拆解五份训练状态与 FP16/BF16/FP8 精度差异，再用 B_noise 划清弱扩展与强扩展边界。',
    guide: '先对照 BF16/FP16 状态条，再看 1,536 卡下弱扩展 12.1d 与强扩展 0.8d 的差距。',
  },
  {
    short: 'ZeRO 分片与卸载',
    takeaway: 'ZeRO-3 把 8 卡常驻从 122.1 砍到 15.3 GiB（8×），但仍要留 10 GiB 缓冲；卸载转换带宽拐点为 B*=147.3 GB/s。',
    title: 'ZeRO-3 把常驻砍掉 8×，为何峰值只降 23%？梯度该在 CPU 还是 GPU 转？',
    desc: '演练 ZeRO-0/1/2/3 与 22 GiB 4090 显存线、选择性重计算，以及 CPU/GPU 转换拐点。',
    guide: '依次点击 ZeRO-0→3 和分片卡数 d 预设看 4 卡积木如何切分，再对照 22 GiB 红线。',
  },
  {
    short: '流水线与负载不均',
    takeaway: 'p=4, m=8 时 1F1B 利用率仅 72.7%；两条总长 8,192 的序列切成 7168+1024 会让注意力计算量暴涨 +56.2%。',
    title: '1F1B 省了 62% 显存却慢 3%！MoE 丢弃与不等长注意力有多烧算力？',
    desc: '对比填满排空 / 1F1B / 交错式 / ZB-H1 / DualPipe 五种调度，演示 MoE 容量因子与不等长惩罚。',
    guide: '先拖 micro-batch 数 m 看利用率攀升，再拖序列切分滑块看平方级注意力配对如何膨胀。',
  },
  {
    short: '容错保存与抖动',
    takeaway: '1,024 卡每 7.9 小时挂一次，Young-Daly 最优周期 τ*=965 s；万分之一主机抖动到 8,192 卡会传染 55.92% 同步步！',
    title: '1024 卡 7.9 小时挂一次！多久存一次档最省？万分之一抖动咋传染一半同步？',
    desc: '对比异步写入带宽、Young-Daly 最优周期与主机抖动指数放大效应。',
    guide: '拖动保存间隔 τ 滑块滑到 U 型谷底 965 s，核对不同周期的丢失+写入总损耗占比。',
  },
  {
    short: 'RL 闭环与终局选型',
    takeaway: '30 天训完 100B 选 48 张 RTX 4090（24.6 天达标，32 卡需 34.3 天超时）；异步 RL 样本保留率需 ≥73.3% 才跑赢同步。',
    title: '32 vs 48 张 4090 谁能 30 天训完 100B？RL 切换顺序怎么省掉 24 GiB？',
    desc: '演练 RL 三阶段木桶、切换顺序省显存与异步保留率，收官 32/48 卡与 1T B200 总账。',
    guide: '先拖异步保留率 q 跨过 73.3% 及格线，再切 32/48 卡与 MFU 预设看 30 天进度条。',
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
