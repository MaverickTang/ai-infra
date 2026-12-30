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
    takeaway: '470 GB 大模型单卡装不下，TP8 可把单卡压回 61.50 GB（仍可开 47 路 8K 会话），但要防只有 4 个 KV 头时的重复复制。',
    title: '470 GB 大模型塞进 8 卡 H100：只有 4 个 KV 头怎么分？',
    desc: '一张 Nested BSP 套娃图理清 DP/TP/SP/CP/PP/EP 分工，以及 Decode/Prefill 极性反转。',
    guide: '先点选 6 种并行模式看切分维度，再查看 Qwen3-235B TP8 单卡显存拆账表。',
  },
  {
    short: 'Ring/Tree 与 TP16',
    takeaway: '10 KiB 小消息时 Tree AllReduce 比 Ring 快 2.28×（交点 680 KiB）；跨机 TP16 因 128 次通信反慢于单机 TP8（6.67 vs 5.15 ms）。',
    title: '跨机 TP16 为什么反慢于单机 TP8？680 KiB 黄金交点在哪？',
    desc: '用 8 卡 H100 参数对比 Ring 与 Tree，亲眼看到跨机 50 GB/s 网卡如何反噬 TP 扩张。',
    guide: '拖动单次消息体积 M 跨过 680 KiB 交点，看绿色 Tree 与橙色 Ring 谁耗时更短。',
  },
  {
    short: 'CP/PP 与 MoE 期望',
    takeaway: '因果掩码让连续切分 CP 卡 1 多干 2.6×，Zig-Zag 首尾配平直接做到 18:18；16 个 Token 也会期望摸遍 82.4 / 128 个专家。',
    title: '因果掩码为何让卡 1 多干 2.6×？16 个 Token 会摸遍多少专家？',
    desc: '一键切换 Zig-Zag 配平，同步调 PP 微批数 b 和 MoE 批次 Token 数 m 观察气泡与活跃专家数。',
    guide: '在 8×8 下三角网格切换「连续 vs Zig-Zag」，再拖 PP 微批数 b 和 MoE Token 数 m。',
  },
  {
    short: '拓扑、UB 与内存池',
    takeaway: '机柜过 40 kW（24 卡）必须上液冷；华为 UB 把连接状态从 5.97 MiB 压回 10.85 KiB（省 563×），远端内存池需 u≥1,469 才跑满。',
    title: '为什么机柜过 40 kW 必须上液冷？UB 怎么把状态压缩 563 倍？',
    desc: '对比 3D Torus vs 无阻塞交换网、UB Jetty/TP 解耦以及远端内存池在途窗口陷阱。',
    guide: '点击机柜供电与节点数预设看 SRAM 是否爆表，再拖动内存池并发窗口 u 拉过 1,469。',
  },
  {
    short: '超节点规模寻优',
    takeaway: '在满足容量与 SLO 下，TP 度数越小越好（8 卡优先 4×TP2）；V4.1 Flash 扩到 64 卡吞吐暴涨 7.38×，再扩则会拐头向下。',
    title: '8 卡该切 4×TP2 还是 1×TP8？为什么扩到 64 卡吞吐暴涨 7.4×？',
    desc: '掌握超节点配比原则，看透 8 → 64 → 256 卡倒 U 曲线，收官第 6 章双表总账。',
    guide: '切换 4×TP2 与 1×TP8 对比单卡通信与抗故障能力，再看 64 卡闪存缩放曲线峰值。',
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
