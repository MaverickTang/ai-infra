import { useState } from 'react';
import StepControls from '../StepControls.jsx';
import QueueBurstStep from './ch3/QueueBurstStep.jsx';
import AgentWorkloadStep from './ch3/AgentWorkloadStep.jsx';
import MultimodalWorkloadStep from './ch3/MultimodalWorkloadStep.jsx';
import TrainingRlStep from './ch3/TrainingRlStep.jsx';
import ScalingEconomicsStep from './ch3/ScalingEconomicsStep.jsx';

const STEPS = [
  {
    short: '排队与突发',
    title: '加上时间轴：为什么平均算力够用，高峰期还是堵到崩溃？',
    desc: '复刻原书 2 分钟真实算例：同样的每秒 4 个请求，偏斜扎堆让第 1 分钟算力白白蒸发，第 2 分钟队列积压 112,792 步、排空还要多等 20 秒。',
  },
  {
    short: 'Agent 与成本',
    title: '多轮 Agent：前缀缓存、工具占坑面积（GiB·s）与杰文斯悖论',
    desc: '看懂串行 vs 并行调工具差多少显存驻留面积、为什么“单价降 10 倍”最终反而可能更贵，以及 Jev 靠“不解码”快 75 倍的秘密。',
  },
  {
    short: '多模态负载',
    title: '图片、语音与生图：同一张图怎么膨胀 70 倍？DiT 和聊天有啥不同？',
    desc: '拆解 Qwen3-VL 的 E→P→D 三段流水（0.8 MB 原图 → 7.81 MiB EC → 56.25 MiB KV），并对比原地多步去噪的 DiT 与双尺度语音 Codec。',
  },
  {
    short: '训练与 RL',
    title: '训练为什么是推理的 3 倍算力、9 倍显存？RL 又是啥混合怪兽？',
    desc: '从 Y=XW 推出前向 + dX + dW（6ND）和 Adam 18 字节/参数，再用 GRPO 保留率滑块看废稿怎样让 Rollout 工作量直接翻倍。',
  },
  {
    short: '生命周期经济学',
    title: '为什么 Qwen3-8B 要过度训练 225 倍？全生命周期账本与收官总表',
    desc: '拖动额外训练费与单次推理省钱，找到盈亏平衡调用量 Q* = ΔC_0 ÷ Δc，顺手算清 GPU 小时怎么换算成天数，收官第一幕！',
  },
];

export default function Ch3WorkloadStage({ onJumpChapter, onStepVisited }) {
  const [step, setStep] = useState(0);

  const shapes =
    step === 0
      ? [{ label: 'TTFT / TPOT / p95', tone: 'q' }, { label: '积压 112,792 步', tone: 'hot' }]
      : step === 1
        ? [{ label: 'GiB·s 占坑面积', tone: 'kv' }, { label: 'C_success = c/p', tone: 'v' }]
        : step === 2
          ? [{ label: 'E → P → D', tone: 'w' }, { label: '膨胀 70×', tone: 'hot' }]
          : step === 3
            ? [{ label: '6ND · 18B/参数', tone: 'hot' }, { label: 'RL Rollout', tone: 'v' }]
            : [{ label: 'Q* = ΔC₀/Δc', tone: 'ok' }, { label: '第一幕收官', tone: 'kv' }];

  return (
    <StepControls
      steps={STEPS}
      stepIndex={step}
      onStepChange={setStep}
      shapes={shapes}
      locatorId="ch3"
      onJumpChapter={onJumpChapter}
      onStepVisited={onStepVisited}
    >
      {step === 0 && <QueueBurstStep />}
      {step === 1 && <AgentWorkloadStep />}
      {step === 2 && <MultimodalWorkloadStep />}
      {step === 3 && <TrainingRlStep />}
      {step === 4 && <ScalingEconomicsStep onJumpChapter={onJumpChapter} />}
    </StepControls>
  );
}
