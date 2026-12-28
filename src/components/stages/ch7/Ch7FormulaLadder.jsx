import SlimFormulaLadder from '../../SlimFormulaLadder.jsx';

const STAGES = [
  {
    id: 1,
    tag: '第 1 步',
    name: '胖树与分层',
    tex: String.raw`N_3 = \frac{k^3}{4},\ T \ge \frac{V_{\mathcal{C}}}{B_{\mathcal{C}}}`,
    shape: '多轨 · SHARP',
    tone: '#7ab3f8',
    bg: 'rgba(122,179,248,0.12)',
    border: 'rgba(122,179,248,0.42)',
  },
  {
    id: 2,
    tag: '第 2 步',
    name: '三重吞吐墙',
    tex: String.raw`B_{\mathrm{eff}} \le \min\!\left(B_{\mathrm{path}}, \frac{Nm}{T}, \frac{m}{\delta}\right)`,
    shape: '延迟 2222 → 419 ns',
    tone: '#d4735e',
    bg: 'rgba(212,115,94,0.13)',
    border: 'rgba(212,115,94,0.46)',
  },
  {
    id: 3,
    tag: '第 3 步',
    name: '拥塞与喷洒',
    tex: String.raw`Q_{\max} = (\lambda - B)\Delta t`,
    shape: 'PFC · DCQCN · ECMP',
    tone: '#eab354',
    bg: 'rgba(234,179,84,0.12)',
    border: 'rgba(234,179,84,0.42)',
  },
  {
    id: 4,
    tag: '第 4 步',
    name: '重叠与顺序',
    tex: String.raw`T_{\mathrm{step}} = \max(20, t_{\mathrm{ready}}+T_n) + 2`,
    shape: '慢卡 · 缓存溢出',
    tone: '#52d1a0',
    bg: 'rgba(82,209,160,0.12)',
    border: 'rgba(82,209,160,0.42)',
  },
  {
    id: 5,
    tag: '第 5 步',
    name: '千卡与存档',
    tex: String.raw`I^* = \sqrt{2 \cdot C \cdot \mathrm{MTBF}}`,
    shape: 'Young-Daly 公式',
    tone: '#b497f8',
    bg: 'rgba(180,151,248,0.12)',
    border: 'rgba(180,151,248,0.42)',
  },
];

export default function Ch7FormulaLadder({ activeStage }) {
  return <SlimFormulaLadder stages={STAGES} activeStage={activeStage} />;
}
