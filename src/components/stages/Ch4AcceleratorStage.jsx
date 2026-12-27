import { useState } from 'react';
import StepControls from '../StepControls.jsx';
import EnergyPowerWallStep from './ch4/EnergyPowerWallStep.jsx';
import MatrixVectorPipeStep from './ch4/MatrixVectorPipeStep.jsx';
import QuantHardwareStep from './ch4/QuantHardwareStep.jsx';
import MemoryLatencyPipeStep from './ch4/MemoryLatencyPipeStep.jsx';
import PackagingSelectionStep from './ch4/PackagingSelectionStep.jsx';

const STEPS = [
  {
    short: '能耗与功耗墙',
    title: '搬运 1 个数字耗的电够算 42 次！H100 为什么会被 700W 逼着降频？',
    desc: '用 7nm 能耗标尺拆解 Qwen3-8B 单步 0.534 J 焦耳账本，找到计算反超搬运的批大小 B≥33，并破除“TDP 高一定更费电”的直觉误区。',
  },
  {
    short: '矩阵核与木桶',
    title: '专用矩阵核为什么怕“打散”的 MoE？只翻倍算力为什么 0 提速？',
    desc: '亲眼看见 256 个专家各分 2 行时要硬补 14 行零（效率暴跌到 12.5%），并在 B200 FlashAttention-4 三单元管道里踩中木桶效应。',
  },
  {
    short: '低精度量化硬件',
    title: '4-bit 怎么既省带宽又别翻车？未融合反量化为何反涨 2.27 倍流量？',
    desc: '拆开 BF16 / FP8 / MXFP4 / INT4 的比特位和缩放因子开销，对比“先写回显存再算 (72.5 MiB)”与“寄存器随路反量化 (8.5 MiB)”。',
  },
  {
    short: '存储与异步流水',
    title: '带宽涨 78% 实测只快 4%？为什么双缓冲还会卡出 64-tick 红气泡？',
    desc: '用 Little 定律揭开 RTX 5090 并发不够的真相，手把手跑 1/2/3/4 槽异步流水甘特图，并看清 RTX PRO 6000 跨 SM 同步 7 ns → 1 μs 阶梯。',
  },
  {
    short: '封装互联与选型',
    title: '双 Die 芯片什么时候不能合二为一？定制 ASIC 到底要卖多少 Token 才回本？',
    desc: '对比 B200 与昇腾 910C 的 ρ 判据、NVLink 小包延迟拐点 V*=878.9 KiB、Groq SRAM 容量墙与 $4M 掩膜回本线，并收官 7 芯选型总表。',
  },
];

export default function Ch4AcceleratorStage({ onJumpChapter, onStepVisited }) {
  const [step, setStep] = useState(0);

  const shapes =
    step === 0
      ? [{ label: '42.3× 能耗差', tone: 'hot' }, { label: 'B ≥ 33 翻转', tone: 'q' }]
      : step === 1
        ? [{ label: 'η_shape = 12.5%', tone: 'hot' }, { label: 'FA4 1.00× 木桶', tone: 'v' }]
        : step === 2
          ? [{ label: 'MXFP4 = 8.5 MiB', tone: 'ok' }, { label: '融合 vs 72.5 MiB', tone: 'hot' }]
          : step === 3
            ? [{ label: 'N_o ≥ 7,000', tone: 'kv' }, { label: '3 槽零气泡', tone: 'ok' }]
            : [{ label: 'ρ = 0.17 · V* = 879 KiB', tone: 'v' }, { label: '7 芯总表', tone: 'ok' }];

  return (
    <StepControls
      steps={STEPS}
      stepIndex={step}
      onStepChange={setStep}
      shapes={shapes}
      locatorId="ch4"
      onJumpChapter={onJumpChapter}
      onStepVisited={onStepVisited}
    >
      {step === 0 && <EnergyPowerWallStep />}
      {step === 1 && <MatrixVectorPipeStep />}
      {step === 2 && <QuantHardwareStep />}
      {step === 3 && <MemoryLatencyPipeStep />}
      {step === 4 && <PackagingSelectionStep onJumpChapter={onJumpChapter} />}
    </StepControls>
  );
}
