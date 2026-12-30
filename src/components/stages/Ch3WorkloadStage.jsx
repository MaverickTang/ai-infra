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
    takeaway: '闲时算力存不住！同样平均 4 req/s，9:1→1:9 偏斜扎堆仍会积压 112,792 步、排空多等 20.17 秒。',
    title: '加上时间轴：为什么平均算力够用，高峰期还是堵到崩溃？',
    desc: '复刻原书 2 分钟真实算例，直观区分首字延迟 TTFT、字间延迟 TPOT 与尾部 p95 排队积压。',
    guide: '拖动「时间偏斜度」从 50% 拉到 90%，看第 1 分钟空闲区与第 2 分钟红色积压三角如何迅速放大。',
  },
  {
    short: 'Agent 与成本',
    takeaway: '并行调工具能把 KV 显存占坑面积省下 37.5%；单价降 10 倍若导致 Token 膨胀与重试，总成本反而涨 25%。',
    title: '多轮 Agent：前缀缓存、工具占坑面积（GiB·s）与杰文斯悖论',
    desc: '看懂串行 vs 并行调工具的显存驻留面积、Jevons 悖论，以及 Jev 靠“不解码”快 75 倍的秘密。',
    guide: '先拖工具 B 耗时看并行绿色省下的面积，再调单价倍率观察成功单成本何时突破 1.00× 红线。',
  },
  {
    short: '多模态负载',
    takeaway: '1 张 0.8 MB 原图进 Qwen3-VL 会变成 7.81 MiB 视觉特征与 56.25 MiB KV——膨胀整整 70 倍！',
    title: '图片、语音与生图：同一张图怎么膨胀 70 倍？DiT 和聊天有啥不同？',
    desc: '拆解 Qwen3-VL 的 E→P→D 三段流水，对比原地多步去噪的 DiT 与双尺度语音 Codec。',
    guide: '先切换分辨率与拖动「图片张数」滑块看 Patch 切块与 KV 体积飙升，再切换 E/P/D 三段对比。',
  },
  {
    short: '训练与 RL',
    takeaway: '全参训练要算 6ND（推理的 3 倍）并常驻 18 B/参（推理的 9 倍，8B 静态即 147.43 GB）；RL 废稿还会让 Rollout 翻倍。',
    title: '训练为什么是推理的 3 倍算力、9 倍显存？RL 又是啥混合怪兽？',
    desc: '从 Y=XW 推出前向 + dX + dW 与 Adam 静态状态，并用保留率滑块看废稿如何拖慢 GRPO。',
    guide: '先看三趟计算拆账与 18 B/参显存条，再拖动「有效样本保留率 a」看有效 Rollout 吞吐折损。',
  },
  {
    short: '生命周期经济学',
    takeaway: '只要累计调用跨过盈亏平衡点 Q* = ΔC₀ ÷ Δc，多花训练费换更小更快的模型（如 Qwen3-8B）反而更省总账。',
    title: '为什么 Qwen3-8B 要过度训练 225 倍？全生命周期账本与收官总表',
    desc: '找到盈亏平衡调用量 Q*，顺手把 GPU 小时换算成日历天数，完成第一幕「模型与负载」收官。',
    guide: '拖动「累计调用 Q」滑块穿过黄色拐点 Q*，观察方案 B 绿线如何反超方案 A 红线。',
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
