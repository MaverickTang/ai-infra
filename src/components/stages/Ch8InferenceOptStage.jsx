import { useState } from 'react';
import StepControls from '../StepControls.jsx';
import BatchChunkStep from './ch8/BatchChunkStep.jsx';
import PagedPrefixStep from './ch8/PagedPrefixStep.jsx';
import KvQuantOffloadStep from './ch8/KvQuantOffloadStep.jsx';
import SpecDecodeStep from './ch8/SpecDecodeStep.jsx';
import GoodputFinaleStep from './ch8/GoodputFinaleStep.jsx';

const STEPS = [
  {
    short: '批处理与分块',
    title: '拼批把读取砍掉 29 倍！为什么连续批处理反而把卡顿放大 14 倍？',
    desc: '算清 Qwen3-8B 的 KV 超过权重拐点 b_KV=51/13，对比固定/连续/分块预填充，以及末块注意力配对暴涨 30.9×。',
  },
  {
    short: '分页与前缀共享',
    title: '活页册式 PagedAttention：16 条长请求怎么从 18.56 GiB 压回 5.91 GiB？',
    desc: '演练整段预留 64 → 分页 52 → 共享 44 槽位，并用写时复制与引用计数把 12 GiB 并发上限从 10 抬到 35 条。',
  },
  {
    short: 'KV 压缩与卸载',
    title: 'q8_0 省了 540 MiB 为何可能更慢？9 层 FFN 走 PCIe 要等多久？',
    desc: '拆解 BF16/q8_0/q4_0 的 scale 字节条、净省时公式 ΔD/β − T_c、Q 精度质量实验，以及 PCIe 42.5 ms vs NVLink-C2C 6.0 ms。',
  },
  {
    short: '推测解码与变长',
    title: '草稿模型先猜、大模型批改：为何数学无损还能快 3 倍？',
    desc: '用两符号接受/拒绝采样演明白无损原理，算清 a=0.75 时 E[N]=3.05（8.64 ms/tok）和 DSpark 最优验证长度 k=4。',
  },
  {
    short: 'Goodput 与终极选型',
    title: '到达率翻 4 倍有效吞吐反跌 41%！12 GiB × 7s 平面图决选 A/B/C/D',
    desc: '用二维可行域图拍板方案 D（9.02 GiB, 4.56 s），体验内存缩水/短输出反转，并收官 RTX PRO 6000 MBU/MFU 实测表。',
  },
];

export default function Ch8InferenceOptStage({ onJumpChapter, onStepVisited }) {
  const [step, setStep] = useState(0);

  const shapes =
    step === 0
      ? [{ label: 'b_KV = 51 / 13', tone: 'q' }, { label: '376 → 133 ms', tone: 'ok' }]
      : step === 1
        ? [{ label: '64 → 52 → 44 槽', tone: 'ok' }, { label: '10 → 35 条', tone: 'kv' }]
        : step === 2
          ? [{ label: 'ΔD/β − T_c', tone: 'v' }, { label: '42.5 vs 6.0 ms', tone: 'hot' }]
          : step === 3
            ? [{ label: 'E[N] = 3.05', tone: 'ok' }, { label: '最优 k = 4', tone: 'kv' }]
            : [{ label: '方案 D 唯一可行', tone: 'ok' }, { label: '4.56s · 9.02 GiB', tone: 'v' }];

  return (
    <StepControls
      steps={STEPS}
      stepIndex={step}
      onStepChange={setStep}
      shapes={shapes}
      locatorId="ch8"
      onJumpChapter={onJumpChapter}
      onStepVisited={onStepVisited}
    >
      {step === 0 && <BatchChunkStep />}
      {step === 1 && <PagedPrefixStep />}
      {step === 2 && <KvQuantOffloadStep />}
      {step === 3 && <SpecDecodeStep />}
      {step === 4 && <GoodputFinaleStep onJumpChapter={onJumpChapter} />}
    </StepControls>
  );
}
