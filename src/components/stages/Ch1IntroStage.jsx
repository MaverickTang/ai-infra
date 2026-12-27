import { useState } from 'react';
import StepControls from '../StepControls.jsx';
import HardwareDualMapStep from './ch1/HardwareDualMapStep.jsx';
import FactoryMentalModelStep from './ch1/FactoryMentalModelStep.jsx';
import CapacityBudgetStep from './ch1/CapacityBudgetStep.jsx';
import TimeLowerBoundStep from './ch1/TimeLowerBoundStep.jsx';
import BatchRooflineStep from './ch1/BatchRooflineStep.jsx';
import RealCalibrationStep from './ch1/RealCalibrationStep.jsx';

const STEPS = [
  {
    short: '硬件全景双图',
    title: '大模型在计算机硬件里是怎么跑起来的？（上下双图 1:1 同步）',
    desc: '把 LLM 底座第 7 章原汁原味搬过来：上边看“算法正在算哪一步”，下边看“数据正经哪条公路搬进 GPU”。先建立物理画面，再学算账！',
  },
  {
    short: '工厂心智模型',
    title: '简化成一座工厂：搬数据 + 做算术（顺便避开 GB/GiB 陷阱）',
    desc: '把上一步的 GPU 抽象成“大仓库 + 传送带 + 加工车间”，切换「读题 Prefill」与「逐字答 Decode」，一眼看懂为什么聊天出字时车间老在干等。',
  },
  {
    short: '能不能装下',
    title: '第一道算术题：显存容量 M_W + M_state + M_work ≤ M_cap',
    desc: '亲手切换 70B / 8B 模型、量化精度与显卡，看清为什么 BF16 的 70B 装不进单张 80 GB 的 H100，而分组 8-bit 量化刚好能卡进去。',
  },
  {
    short: '到底卡在哪',
    title: '第二道算术题：搬数据耗时 vs 做算术耗时（相差 148 倍！）',
    desc: '用 70B 8-bit @ H100 做一场赛跑，亲手试“给算力翻倍”vs“给带宽翻倍”哪个真管用，再用讲透原理的 Amdahl 定律看懂为什么先抓最大瓶颈。',
  },
  {
    short: '拼批与屋顶线',
    title: '第三道算术题：批处理 Batching 如何把工作点推上 Roofline 屋顶？',
    desc: '既然搬 1 趟权重这么贵，那就一次服务 B 个用户！拖动 B 看工作点沿带宽斜坡爬向拐点 B* = 148，同时直面“吞吐涨了、单用户延迟没降”和显存反噬。',
  },
  {
    short: '实测校准账本',
    title: '为什么实测比公式慢 3 倍？剥洋葱两步排查法 + 基准速查账本',
    desc: '拿 Qwen3-8B 在 RTX PRO 6000 上的真实测量数据逐层剥开：原来超过一半的“慢”不是显卡不行，而是逐步打印日志和 CPU 调度开销！',
  },
];

export default function Ch1IntroStage({ onJumpChapter, onStepVisited }) {
  const [step, setStep] = useState(0);

  const shapes =
    step === 0
      ? [{ label: '上下双图 1:1', tone: 'kv' }, { label: '7 步数据搬运', tone: 'hot' }]
      : step === 1
        ? [{ label: 'Prefill vs Decode', tone: 'q' }, { label: '五问法则', tone: 'kv' }]
        : step === 2
          ? [{ label: 'M ≤ M_cap', tone: 'q' }, { label: '141.1 → 78.6 GB', tone: 'ok' }]
          : step === 3
            ? [{ label: 'T ≥ max(F/Π, R/β)', tone: 'v' }, { label: '148× 差距', tone: 'hot' }]
            : step === 4
              ? [{ label: 'B* ≈ 148', tone: 'hot' }, { label: 'Roofline', tone: 'w' }]
              : [{ label: 'MBU 32.5% → 80.6%', tone: 'ok' }, { label: '真实基准', tone: 'kv' }];

  return (
    <StepControls
      steps={STEPS}
      stepIndex={step}
      onStepChange={setStep}
      shapes={shapes}
      locatorId="ch1"
      onJumpChapter={onJumpChapter}
      onStepVisited={onStepVisited}
    >
      {step === 0 && <HardwareDualMapStep />}
      {step === 1 && <FactoryMentalModelStep />}
      {step === 2 && <CapacityBudgetStep />}
      {step === 3 && <TimeLowerBoundStep />}
      {step === 4 && <BatchRooflineStep />}
      {step === 5 && <RealCalibrationStep onJumpChapter={onJumpChapter} />}
    </StepControls>
  );
}
