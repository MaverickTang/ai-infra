import { useState } from 'react';
import StepControls from '../StepControls.jsx';
import TilingOccupancyStep from './ch5/TilingOccupancyStep.jsx';
import BankConflictSplitStep from './ch5/BankConflictSplitStep.jsx';
import FusionDoubleBufStep from './ch5/FusionDoubleBufStep.jsx';
import FlashAttnOnlineStep from './ch5/FlashAttnOnlineStep.jsx';
import RuntimeGraphStep from './ch5/RuntimeGraphStep.jsx';

const STEPS = [
  {
    short: '分块与占用率',
    title: '占用率只有 25% 反而跑满显存？GEMM 分块到底该切多大？',
    desc: '用 H100 单 SM 四维木桶和 Little 定律打破“必须 100% Occupancy”的迷信，再对比 32²/64²/128² 分块的 HBM 流量与并发博弈。',
  },
  {
    short: 'Bank 冲突与切分',
    title: '32 个线程为什么会挤进同一个柜台？XOR 异或怎么零成本解堵？',
    desc: '可视化 32-Bank 共享内存按列访问 32 轮串行堵车现场，对比 Padding (+3.125%) 与 XOR Swizzle (0 浪费)，并看清 Split-8 的 166 ULP 漂移。',
  },
  {
    short: '融合与双缓冲',
    title: '算子融合省了 61.5% 流量，为什么显存峰值只降了 12 MiB？',
    desc: '用 SwiGLU + FP8 三合一融合把“时间累加的流量”和“空间并存的峰值”彻底分家，再拉滑块验证双缓冲何时才逼近 2× 加速。',
  },
  {
    short: 'FlashAttention',
    title: '不用看完全篇就能算 Softmax？Online 递推与 99KB 分块寻优',
    desc: '拆解标准 Attention 的 1,024 MiB 中间矩阵灾难，亲手点开 3 个 KV 块验证 Online Softmax 0 误差，再看懂为什么不能把 b 压到 1。',
  },
  {
    short: '运行时与 Graph',
    title: 'GPU 算力提速 400% 总时间只省 0.74%？CUDA Graph 什么时候反变慢？',
    desc: '揭穿 Host-bound 伪瓶颈、算出 CUDA Graph 拷贝抵消点 12.82 MiB 和分桶交叉点 r=65.2/89.3，收官第 5 章 8 大技巧总表。',
  },
];

export default function Ch5KernelStage({ onJumpChapter, onStepVisited }) {
  const [step, setStep] = useState(0);

  const shapes =
    step === 0
      ? [{ label: '25% Occ · 2.15×', tone: 'ok' }, { label: 'V = 1,560 MiB', tone: 'q' }]
      : step === 1
        ? [{ label: '32→1 轮无冲突', tone: 'ok' }, { label: '166 ULP 漂移', tone: 'hot' }]
        : step === 2
          ? [{ label: '流量 −61.5%', tone: 'ok' }, { label: '峰值 −12 MiB', tone: 'v' }]
          : step === 3
            ? [{ label: '1,032 → 404 MiB', tone: 'ok' }, { label: 'b=1 暴涨 41×', tone: 'hot' }]
            : [{ label: 'X* = 12.82 MiB', tone: 'kv' }, { label: '8 招速查表', tone: 'ok' }];

  return (
    <StepControls
      steps={STEPS}
      stepIndex={step}
      onStepChange={setStep}
      shapes={shapes}
      locatorId="ch5"
      onJumpChapter={onJumpChapter}
      onStepVisited={onStepVisited}
    >
      {step === 0 && <TilingOccupancyStep />}
      {step === 1 && <BankConflictSplitStep />}
      {step === 2 && <FusionDoubleBufStep />}
      {step === 3 && <FlashAttnOnlineStep />}
      {step === 4 && <RuntimeGraphStep onJumpChapter={onJumpChapter} />}
    </StepControls>
  );
}
