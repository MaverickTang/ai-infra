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
    takeaway: '占用率只有 25% 也能靠宽加载把 HBM 覆盖到 2.15×；GEMM 分块从 32² 升到 128² 可把总流量压到 1,560 MiB。',
    title: '占用率只有 25% 反而跑满显存？GEMM 分块到底该切多大？',
    desc: '用 H100 单 SM 四维木桶打破“必须 100% Occupancy”的迷信，再权衡 32²/64²/128² 分块与带宽比。',
    guide: '先点 SM 配置预设并拖动「挂起宽加载」看 Little 覆盖率条，再在实验 B 拖带宽比观察 64² vs 128² 盈亏门槛。',
  },
  {
    short: 'Bank 冲突与切分',
    takeaway: '32-Bank 共享内存按列读会撞成 32 轮串行堵车；XOR Swizzle 零内存浪费就压回 1 轮无冲突。',
    title: '32 个线程为什么会挤进同一个柜台？XOR 异或怎么零成本解堵？',
    desc: '对比 Padding (+3.125%) 与 XOR Swizzle (0 浪费)，并看清 Split-8 归约带来的 166 ULP 浮点顺序漂移。',
    guide: '切换「朴素 / Padding / XOR Swizzle」与「按行 / 按列」，观察 32 个线程是否撞进同一红色柜台。',
  },
  {
    short: '融合与双缓冲',
    takeaway: 'SwiGLU+FP8 三合一融合砍掉 61.5% 流量（156→60 MiB），但峰值显存只降 12 MiB——流量与峰值不能画等号！',
    title: '算子融合省了 61.5% 流量，为什么显存峰值只降了 12 MiB？',
    desc: '彻底区分“时间累加的流量”和“空间并存的峰值”，再调双缓冲耗时观察何时逼近 2× 重叠。',
    guide: '切换融合/未融合看显存往返箭头消失；再点「拐点平衡」或拖单块搬运耗时 t_m 观察双缓冲时间轴重叠。',
  },
  {
    short: 'FlashAttention',
    takeaway: 'Online Softmax 靠递推最大值把 1,032 MiB 压回 404 MiB（0 误差）；但分块 b 不能压到 1，否则重算暴涨 41×。',
    title: '不用看完全篇就能算 Softmax？Online 递推与 99KB 分块寻优',
    desc: '验证 3 块 KV 递推与全量 Softmax 零误差，并权衡 SMEM 容量、HBM 流量与在线更新次数。',
    guide: '逐块点击展开 3 个 KV 块核对 0 误差，再对比 b=64 与 b=1 时的 HBM 字节和在线更新次数。',
  },
  {
    short: '运行时与 Graph',
    takeaway: 'CPU 发射卡在 20 μs 时 GPU 提速 4 倍也几乎 0 收益；CUDA Graph 外部输入超 12.82 MiB 拷贝会抵消省下的派活费。',
    title: 'GPU 算力提速 400% 总时间只省 0.74%？CUDA Graph 什么时候反变慢？',
    desc: '揭穿 Host-bound 伪瓶颈、定位 Graph 拷贝交叉点与动态形状分桶交叉点 r=65.2/89.3，收官 8 招总表。',
    guide: '先拖外部输入体积 X 跨过 12.82 MiB 看 Graph 盈亏翻转，再拖运行组数 r 观察动态形状最优策略切换。',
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
