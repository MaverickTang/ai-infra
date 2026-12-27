import { useState } from 'react';
import StepControls from '../StepControls.jsx';
import ClosHierAllReduceStep from './ch7/ClosHierAllReduceStep.jsx';
import RemoteReadWallStep from './ch7/RemoteReadWallStep.jsx';
import CongestionSprayStep from './ch7/CongestionSprayStep.jsx';
import OverlapOrderingStep from './ch7/OverlapOrderingStep.jsx';
import ClusterCheckpointStep from './ch7/ClusterCheckpointStep.jsx';

const STEPS = [
  {
    short: '胖树与分层归约',
    title: '6.5 万张卡怎么连不堵车？分层 AllReduce 凭什么快 5.83 倍？',
    desc: '算清 Clos 胖树 k³/4 规模与多轨同号零 Spine 流量，对比 2×8 卡 192 MiB 同步的平面环 (7.57 ms) vs 分层归约 (1.30 ms) 与 SHARP。',
  },
  {
    short: '远程读与三重墙',
    title: '读 64 B 远端数据为何花 2,222 ns？槽位够了为啥还跑不满带宽？',
    desc: '7 阶段拆解 RoCE 5 次 PCIe 往返 (74.3%) vs UB Load 419 ns，算清稀疏复用拐点 r≥11 与小包发射率/Tag 三重天花板。',
  },
  {
    short: '拥塞与逐包喷洒',
    title: '均值 40% 利用率为何爆满 1 GB 队列？ECMP 碰撞怎样跌到 28.3%？',
    desc: '亲眼看到相位对齐拥塞、PFC (0.33 μs) + DCQCN (20 μs) 黄金分工，以及 8 路径逐包喷洒如何反杀 ECMP 提速 5.8×。',
  },
  {
    short: '重叠与网卡缓存',
    title: '通信怎么藏进反向计算背后？23 个节点怎么就能撑爆网卡 SRAM？',
    desc: '交互切换 6 种计算-通信重叠工况（分层完美隐藏 vs 平面环暴露 4.6 ms），并看清顺序放宽解耦与 RoCE/UB 缓存溢出阈值。',
  },
  {
    short: '千卡扩展与存档',
    title: '1024 卡训练扩超节点快 36.1%？万卡集群每隔多久存一次档最划算？',
    desc: '拉动 Young-Daly U 型曲线找到最优 Checkpoint 间隔 44.7 分钟，收官第 7 章 8 招速查总表与第二幕「芯片与集群」！',
  },
];

export default function Ch7NetworkStage({ onJumpChapter, onStepVisited }) {
  const [step, setStep] = useState(0);

  const shapes =
    step === 0
      ? [{ label: 'N3 = 65,536', tone: 'q' }, { label: '分层快 5.83×', tone: 'ok' }]
      : step === 1
        ? [{ label: '2222 → 419 ns', tone: 'ok' }, { label: 'r ≥ 11 · 三重墙', tone: 'hot' }]
        : step === 2
          ? [{ label: 'PFC 1.023 MB', tone: 'kv' }, { label: '喷洒快 5.8×', tone: 'ok' }]
          : step === 3
            ? [{ label: '100% 隐藏通信', tone: 'ok' }, { label: 'N=23 vs 2,428', tone: 'hot' }]
            : [{ label: 'I* = 44.7 min', tone: 'v' }, { label: '第二幕收官', tone: 'ok' }];

  return (
    <StepControls
      steps={STEPS}
      stepIndex={step}
      onStepChange={setStep}
      shapes={shapes}
      locatorId="ch7"
      onJumpChapter={onJumpChapter}
      onStepVisited={onStepVisited}
    >
      {step === 0 && <ClosHierAllReduceStep />}
      {step === 1 && <RemoteReadWallStep />}
      {step === 2 && <CongestionSprayStep />}
      {step === 3 && <OverlapOrderingStep />}
      {step === 4 && <ClusterCheckpointStep onJumpChapter={onJumpChapter} />}
    </StepControls>
  );
}
