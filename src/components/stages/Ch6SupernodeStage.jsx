import { useState } from 'react';
import StepControls from '../StepControls.jsx';
import ParallelismMapStep from './ch6/ParallelismMapStep.jsx';
import TensorRingTreeStep from './ch6/TensorRingTreeStep.jsx';
import CpPpMoeStep from './ch6/CpPpMoeStep.jsx';
import TopologyUbPoolStep from './ch6/TopologyUbPoolStep.jsx';
import SupernodeSizingStep from './ch6/SupernodeSizingStep.jsx';

const STEPS = [
  {
    short: '六维并行与 235B',
    title: '470 GB 大模型塞进 8 卡 H100：只有 4 个 KV 头怎么分？',
    desc: '一张 Nested BSP 套娃图理清 DP/TP/SP/CP/PP/EP 分工，再算清 Qwen3-235B 的 KV 头复制陷阱与 Decode/Prefill 极性反转。',
  },
  {
    short: 'Ring/Tree 与 TP16',
    title: '跨机 TP16 为什么反慢于单机 TP8？680 KiB 黄金交点在哪？',
    desc: '用 8 卡 H100 参数对比 Ring 与 Tree AllReduce（10 KiB 时 Tree 快 2.28×），并亲眼看到 128 次跨机通信如何让 TP16 倒退到 6.67 ms。',
  },
  {
    short: 'CP/PP 与 MoE 期望',
    title: '因果掩码为何让卡 1 多干 2.6×？16 个 Token 会摸遍多少专家？',
    desc: '在 8×8 下三角网格上一键切换 Zig-Zag 首尾配平（18:18），同时拉动 PP 气泡公式与 MoE 激活专家期望逼出大 EP。',
  },
  {
    short: '拓扑、UB 与内存池',
    title: '为什么机柜过 40 kW 必须上液冷？UB 怎么把状态压缩 563 倍？',
    desc: '对比 3D Torus vs 无阻塞交换网的 3× 差距、华为 UB Jetty/TP Channel 解耦，以及远端内存池 u=128 仅跑出 8.7% 带宽的陷阱。',
  },
  {
    short: '超节点规模寻优',
    title: '8 卡该切 4×TP2 还是 1×TP8？为什么扩到 64 卡吞吐暴涨 7.4×？',
    desc: '掌握“TP 越小越好、省卡扩 DP”原则，看透 V4.1 Flash 从 8 → 64 → 256 卡的倒 U 曲线，收官双表总账。',
  },
];

export default function Ch6SupernodeStage({ onJumpChapter, onStepVisited }) {
  const [step, setStep] = useState(0);

  const shapes =
    step === 0
      ? [{ label: '6 维并行套娃', tone: 'q' }, { label: '61.5 GB · 47 路', tone: 'ok' }]
      : step === 1
        ? [{ label: '680 KiB 交点', tone: 'v' }, { label: 'TP16 反慢 29.5%', tone: 'hot' }]
        : step === 2
          ? [{ label: 'Zig-Zag 18:18', tone: 'ok' }, { label: 'E=82.4 / 125.9', tone: 'kv' }]
          : step === 3
            ? [{ label: '40 kW 液冷线', tone: 'hot' }, { label: 'UB 省 563×', tone: 'ok' }]
            : [{ label: '4×TP2 稳赢', tone: 'ok' }, { label: '64 卡暴涨 7.38×', tone: 'kv' }];

  return (
    <StepControls
      steps={STEPS}
      stepIndex={step}
      onStepChange={setStep}
      shapes={shapes}
      locatorId="ch6"
      onJumpChapter={onJumpChapter}
      onStepVisited={onStepVisited}
    >
      {step === 0 && <ParallelismMapStep />}
      {step === 1 && <TensorRingTreeStep />}
      {step === 2 && <CpPpMoeStep />}
      {step === 3 && <TopologyUbPoolStep />}
      {step === 4 && <SupernodeSizingStep onJumpChapter={onJumpChapter} />}
    </StepControls>
  );
}
