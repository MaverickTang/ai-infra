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
    takeaway: 'k=64 三层 Clos 胖树连 65,536 张卡；分层 AllReduce 先走机内 NVLink 再走跨机，比平面环快 5.83 倍（7.57→1.30 ms）。',
    title: '6.5 万张卡怎么连不堵车？分层 AllReduce 凭什么快 5.83 倍？',
    desc: '算清 Clos 胖树规模与多轨同号零 Spine 流量，对比平面环 vs 分层归约与 SHARP。',
    guide: '切换平面环与分层归约对比 192 MiB 同步耗时，看跨机链路承载流量怎么暴降。',
  },
  {
    short: '远程读与三重墙',
    takeaway: 'RoCE 读 64 B 远端数据因 5 次 PCIe 往返耗时 2,222 ns（UB Load 仅 419 ns）；256 B 小包还会撞上发射率/Tag 三重墙。',
    title: '读 64 B 远端数据为何花 2,222 ns？槽位够了为啥还跑不满带宽？',
    desc: '7 阶段拆解 RoCE vs UB Load 延迟构成，并验证稀疏 KV 复用拐点 r* = 11。',
    guide: '拖动复用次数 r 跨过 11 看本地暂存何时反超远程直读，再拖消息粒度 m 跨过 50 GB/s 门槛。',
  },
  {
    short: '拥塞与逐包喷洒',
    takeaway: '64 路 Incast 靠 PFC 急刹（1.023 MB 缓存）+ DCQCN 降速协作防爆表；8 路径逐包喷洒反杀 ECMP 哈希碰撞提速 5.8×。',
    title: '均值 40% 利用率为何爆满 1 GB 队列？ECMP 碰撞怎样跌到 28.3%？',
    desc: '直观对比 PFC/DCQCN 分工，以及逐包喷洒如何避免生日悖论把链路压到 28.3%。',
    guide: '拖动发送端数 N 观察交换机缓存需求飙升，再切换 ECMP vs 逐包喷洒对比延迟条。',
  },
  {
    short: '重叠与网卡缓存',
    takeaway: '分层归约能把通信 100% 藏在反向计算背后；而传统 RoCE 每 23 个节点就可能撑爆网卡 256 KiB SRAM 缓存。',
    title: '通信怎么藏进反向计算背后？23 个节点怎么就能撑爆网卡 SRAM？',
    desc: '切换 6 种计算-通信重叠工况，对照顺序放宽与 RoCE/UB 缓存溢出阈值。',
    guide: '逐一点击 6 种重叠工况预设，看橙色通信条能否完整躲在绿色反向计算条下面。',
  },
  {
    short: '千卡扩展与存档',
    takeaway: 'Young-Daly 曲线揭示万卡集群存档太勤耽误工期、太稀丢进度——C=1m, MTBF=1000m 时最优间隔 I* = 44.7 分钟。',
    title: '1024 卡训练扩超节点快 36.1%？万卡集群每隔多久存一次档最划算？',
    desc: '拉动 U 型曲线找最优 Checkpoint 间隔，收官第 7 章与第二幕「芯片与集群」！',
    guide: '先点 3 种集群故障档位预设，再拖动设定间隔 I 滑块到谷底验证最低总损耗率。',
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
