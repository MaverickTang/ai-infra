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
    takeaway: '搬运 1 个 BF16 数字的耗电够算 42 次乘加——单用户推理 90% 的电都烧在搬权重上，TDP 功耗墙还不允许算力和带宽同时跑满。',
    title: '搬运 1 个数字耗的电够算 42 次！H100 为什么会被 700W 逼着降频？',
    desc: '用 7nm 能耗标尺拆解 Qwen3-8B 单步 0.534 J 焦耳账本，找到计算反超搬运的批大小 B≥33，并破除“TDP 高一定更费电”的直觉误区。',
    guide: '先看上方阶梯图里 HBM2 (63.5 pJ) 与乘加 (1.5 pJ) 的 42.3× 差距，再拖动「并发批大小 B」滑块跨过 B=33，看绿色计算段如何反超红色权重搬运段。',
  },
  {
    short: '矩阵核与木桶',
    takeaway: '专用矩阵核只吃固定大块，MoE 打散后被迫补零（效率跌至 12.5%）；三单元并行时单把矩阵核翻倍只会得 1.00× 零提速。',
    title: '专用矩阵核为什么怕“打散”的 MoE？只翻倍算力为什么 0 提速？',
    desc: '亲眼看见 256 个专家各分 2 行时要硬补 14 行零（效率暴跌到 12.5%），并在 B200 FlashAttention-4 三单元管道里踩中木桶效应。',
    guide: '先拖动「不重复专家数」看绿色有效行如何被红色虚线补零吞掉；再在实验 B 里只把 Tensor Core 点到 2×，确认总周期仍卡在 1,024 周期。',
  },
  {
    short: '低精度量化硬件',
    takeaway: '低精度量化只有配合片上随路反量化（8.5 MiB）才省带宽；若写成先还原写回显存再算，总流量反暴涨到 72.5 MiB。',
    title: '4-bit 怎么既省带宽又别翻车？未融合反量化为何反涨 2.27 倍流量？',
    desc: '拆开 BF16 / FP8 / MXFP4 / INT4 的比特位和缩放因子开销，对比“先写回显存再算 (72.5 MiB)”与“寄存器随路反量化 (8.5 MiB)”。',
    guide: '先切实验 A 对比各格式的分组缩放开销，再在实验 A2 拖离群值并点「拆成两组」看正常值如何免于塌缩，最后切换融合/未融合对照 HBM 箭头。',
  },
  {
    short: '存储与异步流水',
    takeaway: '带宽涨 78% 若在途请求不够（N_o < 7,000）实测只快 4%；片上仅 2 槽双缓冲仍会卡出 64-tick 红气泡，3 槽才零气泡。',
    title: '带宽涨 78% 实测只快 4%？为什么双缓冲还会卡出 64-tick 红气泡？',
    desc: '用 Little 定律揭开 RTX 5090 并发不够的真相，手把手跑 1/2/3/4 槽异步流水甘特图，并看清 RTX PRO 6000 跨 SM 同步 7 ns → 1 μs 阶梯。',
    guide: '先拖动「在途读请求 N_o」从 4,096 拉到 7,000，看 5090 吞吐条如何吃满；再到实验 B 依次切换 1/2/3/4 槽，观察红色虚线等待气泡何时消失。',
  },
  {
    short: '封装互联与选型',
    takeaway: '双 Die 互连弱于本地 HBM（ρ≪1）就不能硬合体；NVLink 小包低于 878.9 KiB 全在等启动；定制 ASIC 要先卖够 40T token 才回本。',
    title: '双 Die 芯片什么时候不能合二为一？定制 ASIC 到底要卖多少 Token 才回本？',
    desc: '对比 B200 与昇腾 910C 的 ρ 判据、NVLink 小包延迟拐点 V*=878.9 KiB、Groq SRAM 容量墙与 $4M 掩膜回本线，并收官 7 芯选型总表。',
    guide: '先在实验 A 切换 B200 与昇腾 910C 看中间桥宽如何按 ρ 缩放，再拖动消息体积跨过 879 KiB；在实验 B2 点击对照表不同商业档位看回本年限。',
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
