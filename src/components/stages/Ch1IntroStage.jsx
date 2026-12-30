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
    short: '工厂心智模型',
    takeaway: '先把 GPU 抽象成「仓库 + 传送带 + 加工车间」：读题 Prefill 算力吃满，逐字 Decode 传送带堵车。',
    title: '先抽象成一座工厂：搬数据 + 做算术（顺便避开 GB/GiB 陷阱）',
    desc: '打好字节与精度地基，顺手避开十进制 GB 与二进制 GiB 相差 7% 的换算坑。',
    guide: '先切换「读题 Prefill」与「逐字答 Decode」看动画节奏，再在下方积木 B 点选不同 GB 预设感受换算差异。',
  },
  {
    short: '硬件全景双图',
    takeaway: '后面 11 章绝不会换掉这张底图——每一章只是把放大镜拧进其中某一个硬件部位。',
    title: '大模型在计算机硬件里是怎么跑起来的？（上下双图 1:1 同步）',
    desc: '把上一步的工厂放回真实电脑：上边看“算法正在算哪一步”，下边看“数据正经哪条公路搬进 GPU”。',
    guide: '从第 1 微步逐格点到第 5 微步（最堵车的 FFN 搬权重），对比右侧搬运耗时与计算耗时条。',
  },
  {
    short: '能不能装下',
    takeaway: 'BF16 的 Llama-70B 光权重就占 141.11 GB，装不进单张 80 GB H100；分组 8-bit 压到 78.56 GB 刚好卡进去。',
    title: '第一道算术题：显存容量 M_W + M_state + M_work ≤ M_cap',
    desc: '亲手切换 70B / 8B 模型、量化精度与显卡，看清权重、KV 缓存与工作区三笔账怎么撞上红线。',
    guide: '先切换 BF16 与 8-bit 看显存条跨过 80 GB 红线，再拖动上下文 S 或点并发用户预设看 KV 如何膨胀。',
  },
  {
    short: '到底卡在哪',
    takeaway: '70B 8-bit 单用户 Decode 搬权重 20.90 ms、做算术仅 0.14 ms（慢 148 倍）——给算力翻倍几乎 0 提速。',
    title: '第二道算术题：搬数据耗时 vs 做算术耗时（相差 148 倍！）',
    desc: '用 70B 8-bit @ H100 做一场赛跑，再用 Amdahl 定律看懂为什么必须先抓占比最大那一段瓶颈。',
    guide: '先对比「算力翻倍」与「带宽翻倍」按钮的结果，再拖动 Amdahl 蓝段占比 f 与加速倍数 s 看天花板。',
  },
  {
    short: '拼批与屋顶线',
    takeaway: '拼批 B 让权重只搬 1 遍却服务多人：拖过拐点 B* ≈ 148 才爬上 Roofline 屋顶，但 KV 会反向限制并发。',
    title: '第三道算术题：批处理 Batching 如何把工作点推上 Roofline 屋顶？',
    desc: '既然搬 1 趟权重这么贵，那就一次服务 B 个用户！观察吞吐上涨、单用户延迟不变与显存反噬。',
    guide: '拖动用户数 B 滑块跨过 B*=148，盯紧工作点从左侧带宽斜坡爬向右侧算力平顶。',
  },
  {
    short: '实测校准账本',
    takeaway: '实测比公式慢 3 倍往往不是显卡虚标，而是 CPU 逐步打日志（14 ms）和发射开销遮住了真实硬件下界。',
    title: '为什么实测比公式慢 3 倍？剥洋葱两步排查法 + 基准速查账本',
    desc: '拿 Qwen3-8B 在 RTX PRO 6000 上的真实测量数据逐层剥开：MBU 从 32.5% 一路校准到 80.6%。',
    guide: '逐项勾选排查步骤看 GPU 实测条如何逼近 8.62 ms 物理下界，最后对照下方基准账本。',
  },
];

export default function Ch1IntroStage({ onJumpChapter, onStepVisited }) {
  const [step, setStep] = useState(0);

  const shapes =
    step === 0
      ? [{ label: 'Prefill vs Decode', tone: 'q' }, { label: '五问法则', tone: 'kv' }]
      : step === 1
        ? [{ label: '上下双图 1:1', tone: 'kv' }, { label: '7 步数据搬运', tone: 'hot' }]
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
      {step === 0 && <FactoryMentalModelStep />}
      {step === 1 && <HardwareDualMapStep />}
      {step === 2 && <CapacityBudgetStep />}
      {step === 3 && <TimeLowerBoundStep />}
      {step === 4 && <BatchRooflineStep />}
      {step === 5 && <RealCalibrationStep onJumpChapter={onJumpChapter} />}
    </StepControls>
  );
}
