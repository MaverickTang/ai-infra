import { useState } from 'react';
import StepControls from '../StepControls.jsx';
import TaskResourceAreaStep from './ch11/TaskResourceAreaStep.jsx';
import SandboxLifecycleStep from './ch11/SandboxLifecycleStep.jsx';
import PlacementAndRlSchedStep from './ch11/PlacementAndRlSchedStep.jsx';
import ModelRoutingPurchaseStep from './ch11/ModelRoutingPurchaseStep.jsx';
import RecoveryAndPlatformFinaleStep from './ch11/RecoveryAndPlatformFinaleStep.jsx';

const STEPS = [
  {
    short: '任务面积账',
    takeaway: 'CPU 空着 18/48 核，但等待模型的沙箱把 Host 内存撑爆到 600 > 358 GiB——内存是按「GiB × 秒」算账的。',
    title: 'CPU 还空着 18 核，平台为什么已经爆内存（600 > 358 GiB）？',
    desc: '用代码修复平台三轮串行任务演示 GiB·s 面积规律，看模型变慢如何连累工具机爆内存。',
    guide: '切换模型延迟（9s vs 12s）与沙箱策略，对比 CPU 核数条与 Host 内存红线。',
  },
  {
    short: '沙箱生命周期',
    takeaway: '按需加载 + 每轮重建把内存从 600 压回 180 GiB；SpecBox 提前 L=2s 预热（h=75%）把期望等待压到 0.5 s。',
    title: '200 GiB 镜像压到 13 GiB！暂停 9 秒零收益，为啥抢占 2 小时赚 800 倍？',
    desc: '拆解 DAX 共享、每轮重建与预测预热提前量 L 和命中率 h 的闲置代价。',
    guide: '点击 4 档预热情景预设，观察时间轴里红色空等闲置条和期望等待 E[W] 变化。',
  },
  {
    short: '放置与 RL 调度',
    takeaway: '6 个临时实例共享 200G 出口分发权重会卡在 3.93 s（单实例 2.62 s）；长尾验证任务已跑 10s 时真实剩余期望高达 90 s。',
    title: '整池有卡有核为啥起不来？6 个实例拉权重为啥卡死在 3.93 秒？',
    desc: '演练成组碎片迁移、SMT 干扰隔离、共享出口争用与 DistRS 条件剩余时间。',
    guide: '先点选分发实例数预设看共享出口何时成瓶颈，再拖已执行时间 e 对比朴素 vs 真实剩余时间。',
  },
  {
    short: '路由与采购交点',
    takeaway: 'Sonnet 5 前缀命中率 h ≥ 79.5% 成本反超 Haiku，h ≥ 91.8% 期限也反超；月任务量达 2.41M 才该买预留 GPU。',
    title: '单价贵 2 倍的 Sonnet 5 为何更便宜？241 万项才该买预留 GPU？',
    desc: '算清思考预算压缩、10 轮前缀缓存、Haiku/Sonnet 双交点与预留 vs 按量盈亏线。',
    guide: '先拖前缀命中率 h 跨过 79.5% / 91.8% 双交点，再拖月任务量跨过 2.41M 采购线。',
  },
  {
    short: '恢复与终局选型',
    takeaway: '轮间等待 G > 2.16 s 就该每轮重建而非保留；代码修复平台唯一可行的是「快速服务 (6s) + 每轮重建 (180 GiB, 21s)」。',
    title: '单次便宜≠任务便宜！为什么唯一可行的是「快速服务 + 每轮重建」？',
    desc: '模拟重试树与重建临界点 G*=2.16 s，收官例 11-9 四方案总账与 8 项决策表。',
    guide: '拖动等待间隔 G 跨过 2.16 s 看推荐策略翻转，再核对下方四方案可行性总表。',
  },
];

export default function Ch11SchedEnvStage({ onJumpChapter, onStepVisited }) {
  const [step, setStep] = useState(0);

  const shapes =
    step === 0
      ? [{ label: '600 > 358 GiB', tone: 'hot' }, { label: 'CPU 仅 30/48', tone: 'q' }]
      : step === 1
        ? [{ label: '600 → 180 GiB', tone: 'ok' }, { label: 'E[W] = 0.5 s', tone: 'kv' }]
        : step === 2
          ? [{ label: '出口 3.93 s', tone: 'v' }, { label: '剩余 90 s', tone: 'hot' }]
          : step === 3
            ? [{ label: 'h* = 79.5 / 91.8%', tone: 'ok' }, { label: '241 万项交点', tone: 'v' }]
            : [{ label: '21s · 180 GiB ✓', tone: 'ok' }, { label: 'G* = 2.16 s', tone: 'kv' }];

  return (
    <StepControls
      steps={STEPS}
      stepIndex={step}
      onStepChange={setStep}
      shapes={shapes}
      locatorId="ch11"
      onJumpChapter={onJumpChapter}
      onStepVisited={onStepVisited}
    >
      {step === 0 && <TaskResourceAreaStep />}
      {step === 1 && <SandboxLifecycleStep />}
      {step === 2 && <PlacementAndRlSchedStep />}
      {step === 3 && <ModelRoutingPurchaseStep />}
      {step === 4 && <RecoveryAndPlatformFinaleStep onJumpChapter={onJumpChapter} />}
    </StepControls>
  );
}
