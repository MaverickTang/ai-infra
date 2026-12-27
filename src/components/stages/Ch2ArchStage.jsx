import { useState } from 'react';
import StepControls from '../StepControls.jsx';
import LayerAnatomyStep from './ch2/LayerAnatomyStep.jsx';
import KvCacheBoomStep from './ch2/KvCacheBoomStep.jsx';
import StateCompressionStep from './ch2/StateCompressionStep.jsx';
import MoeRoutingStep from './ch2/MoeRoutingStep.jsx';
import CapacityConcurrencyStep from './ch2/CapacityConcurrencyStep.jsx';

const STEPS = [
  {
    short: '单层解剖',
    title: '拆开 Qwen3-8B 的 1 层：算力到底被谁吃掉了？',
    desc: '从第 1 章的粗账钻进模型内部，跟着 m 个 Token 走完「注意力投影 → 互相打分 → SwiGLU FFN」，亲眼看到 78.3% 参数都藏在 FFN 里。',
  },
  {
    short: 'KV 缓存暴涨',
    title: '用空间换时间：存下 1.27 GiB 草稿本，却要反复搬运 1,224 GiB！',
    desc: '为什么只缓存 K/V 不缓存 Q？当对话变长、并发增多时，读 KV 草稿本甚至会比读 15 GB 模型权重还慢。',
  },
  {
    short: '状态瘦身路线',
    title: '五代压缩妙招：GQA、MLA 潜变量吸收、定长线性矩阵与 CED',
    desc: '对比 1K～1M 上下文下五种架构的状态体积，看懂混合注意力为什么有交叉点 H*，以及 MLA 怎么靠乘法结合律少搬 53 倍数据。',
  },
  {
    short: 'MoE 专家路由',
    title: 'MoE 混合专家：总参数 35B 只算 3B，为何读取量仍能差 32 倍？',
    desc: '拨动 256 个路由专家的分散度滑块，亲眼见证“计算量 1:1 完全相同，但因为大家挑的专家不一样，显存读取量暴涨 32 倍”的反直觉真相。',
  },
  {
    short: '并发上限总账',
    title: '显存容量反噬：正推最大并发 B_max & 反推最大参数 N_max',
    desc: '用精确字节数算出单卡最多能同时接待多少用户，并在末尾默认展开五款现代旗舰模型的硬核全景对照表与四大避坑误区。',
  },
];

export default function Ch2ArchStage({ onJumpChapter, onStepVisited }) {
  const [step, setStep] = useState(0);

  const shapes =
    step === 0
      ? [{ label: 'F = 2·m·k·n', tone: 'q' }, { label: 'FFN 占 78.3%', tone: 'v' }]
      : step === 1
        ? [{ label: '144 KiB / tok', tone: 'kv' }, { label: '读取放大 ~967×', tone: 'hot' }]
        : step === 2
          ? [{ label: 'GQA / MLA / KDA', tone: 'w' }, { label: 'CED 砍半 Prefill', tone: 'ok' }]
          : step === 3
            ? [{ label: '256 选 8 专家', tone: 'v' }, { label: '读取差 32×', tone: 'hot' }]
            : [{ label: 'B_max / N_max', tone: 'ok' }, { label: '5 款旗舰总账', tone: 'kv' }];

  return (
    <StepControls
      steps={STEPS}
      stepIndex={step}
      onStepChange={setStep}
      shapes={shapes}
      locatorId="ch2"
      onJumpChapter={onJumpChapter}
      onStepVisited={onStepVisited}
    >
      {step === 0 && <LayerAnatomyStep />}
      {step === 1 && <KvCacheBoomStep />}
      {step === 2 && <StateCompressionStep />}
      {step === 3 && <MoeRoutingStep />}
      {step === 4 && <CapacityConcurrencyStep onJumpChapter={onJumpChapter} />}
    </StepControls>
  );
}
