import SlimFormulaLadder from '../../SlimFormulaLadder.jsx';

const STAGES = [
  {
    id: 1,
    tag: '第 1 步',
    name: '批处理与分块',
    tex: String.raw`b_{\mathrm{KV}} = \left\lceil \frac{D_w}{Lk} \right\rceil`,
    shape: '2K→51 · 8K→13',
    tone: '#7ab3f8',
    bg: 'rgba(122,179,248,0.12)',
    border: 'rgba(122,179,248,0.42)',
  },
  {
    id: 2,
    tag: '第 2 步',
    name: '分页与共享',
    tex: String.raw`M_{\mathrm{KV}} = 864 + 324b`,
    shape: '18.56 → 5.91 GiB',
    tone: '#52d1a0',
    bg: 'rgba(82,209,160,0.12)',
    border: 'rgba(82,209,160,0.42)',
  },
  {
    id: 3,
    tag: '第 3 步',
    name: '压缩与卸载',
    tex: String.raw`\Delta T = \frac{\Delta D}{\beta} - T_c`,
    shape: 'q8_0 · 卸载链路',
    tone: '#eab354',
    bg: 'rgba(234,179,84,0.12)',
    border: 'rgba(234,179,84,0.42)',
  },
  {
    id: 4,
    tag: '第 4 步',
    name: '推测解码',
    tex: String.raw`\mathbb{E}[N] = 1 + a + a^2 + a^3 + a^4`,
    shape: '无损接受/拒绝',
    tone: '#b497f8',
    bg: 'rgba(180,151,248,0.12)',
    border: 'rgba(180,151,248,0.42)',
  },
  {
    id: 5,
    tag: '第 5 步',
    name: '有效吞吐',
    tex: String.raw`R_{\mathrm{good}} = \frac{\sum Q_i D_i}{T_{\mathrm{obs}}}`,
    shape: '12 GiB × 7s 决选',
    tone: '#d4735e',
    bg: 'rgba(212,115,94,0.13)',
    border: 'rgba(212,115,94,0.46)',
  },
];

export default function Ch8FormulaLadder({ activeStage }) {
  return <SlimFormulaLadder stages={STAGES} activeStage={activeStage} />;
}
