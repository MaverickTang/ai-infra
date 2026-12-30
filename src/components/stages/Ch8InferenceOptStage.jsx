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
    takeaway: '拼批让权重搬运摊薄 29 倍，但并发到 b_KV = 51(2K) / 13(8K) 时 KV 就会反超权重；分块预填充可防卡顿放大 14 倍。',
    title: '拼批把读取砍掉 29 倍！为什么连续批处理反而把卡顿放大 14 倍？',
    desc: '算清 Qwen3-8B 的 b_KV 拐点，对比固定/连续/分块预填充以及末块注意力配对暴涨 30.9×。',
    guide: '先拖并发 batch 跨过 b_KV 拐点，再拖已有历史 h 看末块注意力计算量怎么陡增。',
  },
  {
    short: '分页与前缀共享',
    takeaway: 'PagedAttention 分页 + 写时复制前缀共享，把 16 条 8K 长请求 KV 从 18.56 GiB 压回 5.91 GiB，12 GiB 并发从 10 抬到 35 条。',
    title: '活页册式 PagedAttention：16 条长请求怎么从 18.56 GiB 压回 5.91 GiB？',
    desc: '演练整段预留 64 → 分页 52 → 共享 44 槽位，并用引用计数把显存留给更多长对话。',
    guide: '在上方槽位格点切「整段 / 分页 / 共享前缀」，再到实验 B 点选并发数与预算预设对比容量条。',
  },
  {
    short: 'KV 压缩与卸载',
    takeaway: 'q8_0 虽少读 540 MiB，只有当省下的搬运时间 ΔD/β > 反量化开销 T_c 才真正提速；FFN 卸载走 PCIe 要 42.5 ms（C2C 仅 6.0 ms）。',
    title: 'q8_0 省了 540 MiB 为何可能更慢？9 层 FFN 走 PCIe 要等多久？',
    desc: '拆解 BF16/q8_0/q4_0 的 scale 字节与净省时判据，对比 PCIe Gen5 与 NVLink-C2C 卸载代价。',
    guide: '拖动反量化开销 T_c 滑块看净省时何时变负，再切换 PCIe 与 NVLink-C2C 对比每步卸载延迟。',
  },
  {
    short: '推测解码与变长',
    takeaway: '草稿模型先猜、大模型一次并行验证，数学分布 100% 无损；a=0.75 时每轮期望吐 3.05 词（8.64 ms/tok），DSpark 最优 k=4。',
    title: '草稿模型先猜、大模型批改：为何数学无损还能快 3 倍？',
    desc: '用两符号接受/拒绝采样演明白无损原理，并查看不同接受率与验证长度下的吞吐峰。',
    guide: '先拖接受率 a 与草稿耗时观察盈亏上限，再点击上方 3 组 p(A)/q(A) 分布预设验证数学无损。',
  },
  {
    short: 'Goodput 与终极选型',
    takeaway: '12 GiB × 7s 约束下 16 条 8K 长请求唯有方案 D（共享前缀 + DFlash 推测：9.02 GiB, 4.56 s）同时达标！',
    title: '到达率翻 4 倍有效吞吐反跌 41%！12 GiB × 7s 平面图决选 A/B/C/D',
    desc: '用二维可行域图拍板方案 D，体验内存缩水与短输出反转，并收官 RTX PRO 6000 MBU/MFU 实测表。',
    guide: '点击不同约束情景预设看 A/B/C/D 四个点谁落进左下角绿色可行域，再对照末尾实测表。',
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
