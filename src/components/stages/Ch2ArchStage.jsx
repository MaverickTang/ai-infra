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
    takeaway: '拆开 Qwen3-8B 单层看清：78.3% 参数与权重搬运都藏在 FFN 里，长上下文 Prefill 才让注意力算力抬头。',
    title: '拆开 Qwen3-8B 的 1 层：算力到底被谁吃掉了？',
    desc: '跟着 m 个 Token 走完「注意力投影 → 互相打分 → SwiGLU FFN」，分清 Prefill 与 Decode 各自的大头。',
    guide: '先点「8K 读题 Prefill」与「8K 逐字 Decode」预设对比，再拖动本次输入 P 看线性层与注意力层比例切换。',
  },
  {
    short: 'KV 缓存暴涨',
    takeaway: '只存一份 1.27 GiB 的 KV 草稿本，生成 1,025 个字却要累计重读 1,224 GiB——并发 B ≥ 13 时 KV 读取直接追平权重。',
    title: '用空间换时间：存下 1.27 GiB 草稿本，却要反复搬运 1,224 GiB！',
    desc: '理解为什么只缓存 K/V 不缓存 Q，以及长对话和高并发下 KV 如何变成显存与带宽的头号杀手。',
    guide: '先点「B=13（8K 追平权重）」预设，再拖并发用户 B 和提示词 H，盯紧 KV 读取量如何反超 15.14 GB 权重。',
  },
  {
    short: '状态瘦身路线',
    takeaway: 'GQA 省 KV 显存但注意力算力不减；MLA 靠乘法结合律吸收 Q 矩阵少搬 53×；混合线性注意力把状态锁成定长。',
    title: '五代压缩妙招：GQA、MLA 潜变量吸收、定长线性矩阵与 CED',
    desc: '横向对比 1K～1M 上下文下五种架构的状态体积，看清交叉点 H* 与各自的精度/计算取舍。',
    guide: '切换不同架构胶囊与上下文长度，比较状态体积阶梯和 MLA 潜变量吸收路径。',
  },
  {
    short: 'MoE 专家路由',
    takeaway: '同样 64 个 Token、算力 1:1 完全相同，但大家话题分散把 256 个专家全摸一遍（U=256），显存读取量暴涨 32 倍。',
    title: 'MoE 混合专家：总参数 35B 只算 3B，为何读取量仍能差 32 倍？',
    desc: '亲眼看见 MoE 在批处理下从「算术少」变成「搬权重多」，真正决定读取的是不重复专家并集 U。',
    guide: '拖动「不重复专家数 U」滑块从 8 拉到 256，看 16×16 专家矩阵热力点亮数与显存读取倍率飙升。',
  },
  {
    short: '并发上限总账',
    takeaway: '4090 (24G) 跑 Qwen3-8B 8K 最多 B_max=4；H100 (80G) 跑 70B 4-bit 8K 最多 B_max=14，反推单卡最大参数一目了然。',
    title: '显存容量反噬：正推最大并发 B_max & 反推最大参数 N_max',
    desc: '用精确字节数算出单卡接待上限，末尾默认展开五款旗舰模型的硬核全景对照表。',
    guide: '在「正推 B_max」与「反推 N_max」间切换，拖动上下文 S 或点显卡预设看槽位切分条实时变化。',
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
