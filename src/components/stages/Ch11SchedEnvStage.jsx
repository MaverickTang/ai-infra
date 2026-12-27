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
    title: 'CPU 还空着 18 核，平台为什么已经爆内存（600 > 358 GiB）？',
    desc: '用代码修复平台三轮串行任务演示 GiB·s 面积规律，以及模型从 9s 拖慢到 12s 如何把工具内存推爆到 780 GiB。',
  },
  {
    short: '沙箱生命周期',
    title: '200 GiB 镜像压到 13 GiB！暂停 9 秒零收益，为啥抢占 2 小时赚 800 倍？',
    desc: '拆解按需加载 + virtio-pmem DAX 共享、每轮重建（600→180 GiB）与 SpecBox 预测预热期望等待 E[W]。',
  },
  {
    short: '放置与 RL 调度',
    title: '整池有卡有核为啥起不来？6 个实例拉权重为啥卡死在 3.93 秒？',
    desc: '演练成组碎片迁移（24 vs 32s）、SMT 干扰隔离（+45%→+17%）、出口争用与 DistRS 条件剩余时间（0.9 vs 90s）。',
  },
  {
    short: '路由与采购交点',
    title: '单价贵 2 倍的 Sonnet 5 为何更便宜？241 万项才该买预留 GPU？',
    desc: '算清思考预算压缩（-28.1%）、10 轮前缀缓存（省 62.8%）、Haiku vs Sonnet 双交点（79.5% / 91.8%）与采购盈亏线。',
  },
  {
    short: '恢复与终局选型',
    title: '单次便宜≠任务便宜！为什么唯一可行的是「快速服务 + 每轮重建」？',
    desc: '互动模拟例 11-8 重试树、重建临界 G*=2.16 s 与 Amdahl，收官例 11-9 四方案总账与第 11 章八项决策表。',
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
