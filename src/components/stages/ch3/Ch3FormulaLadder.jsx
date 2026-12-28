import SlimFormulaLadder from '../../SlimFormulaLadder.jsx';

const STAGES = [
  {
    id: 1,
    tag: '第 1 步',
    name: '流体排队',
    tex: String.raw`Q_{k+1} = \max(0, Q_k + A_k - \mu\Delta t)`,
    shape: '闲时算力存不住',
    tone: '#7ab3f8',
    bg: 'rgba(122,179,248,0.12)',
    border: 'rgba(122,179,248,0.42)',
  },
  {
    id: 2,
    tag: '第 2 步',
    name: '占坑与成功成本',
    tex: String.raw`C_{\mathrm{success}} = \frac{c}{p}`,
    shape: 'GiB·s · 杰文斯悖论',
    tone: '#4fd1c5',
    bg: 'rgba(79,209,197,0.12)',
    border: 'rgba(79,209,197,0.42)',
  },
  {
    id: 3,
    tag: '第 3 步',
    name: '多模态膨胀',
    tex: String.raw`n_v = \frac{H W}{p^2 r^2}`,
    shape: '0.8MB → 56.25 MiB',
    tone: '#b497f8',
    bg: 'rgba(180,151,248,0.12)',
    border: 'rgba(180,151,248,0.42)',
  },
  {
    id: 4,
    tag: '第 4 步',
    name: '训练 6ND & 18B',
    tex: String.raw`F_{\mathrm{train}} \approx 6 N D`,
    shape: '3× 算力 · 9× 显存',
    tone: '#d4735e',
    bg: 'rgba(212,115,94,0.13)',
    border: 'rgba(212,115,94,0.46)',
  },
  {
    id: 5,
    tag: '第 5 步',
    name: '盈亏平衡 Q*',
    tex: String.raw`Q_* = \frac{\Delta C_0}{\Delta c}`,
    shape: '训推全生命周期',
    tone: '#63d48c',
    bg: 'rgba(99,212,140,0.12)',
    border: 'rgba(99,212,140,0.44)',
  },
];

export default function Ch3FormulaLadder({ activeStage }) {
  return <SlimFormulaLadder stages={STAGES} activeStage={activeStage} gridClass="ch1-ladder-grid ch2-ladder-grid" />;
}
