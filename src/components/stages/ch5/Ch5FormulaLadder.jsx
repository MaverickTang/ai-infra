import SlimFormulaLadder from '../../SlimFormulaLadder.jsx';

const STAGES = [
  {
    id: 1,
    tag: '第 1 步',
    name: '分块与占用率',
    tex: String.raw`V(m,n) = \frac{N}{n}(2MK) + \frac{M}{m}(2KN) + 2MN`,
    shape: '少读 HBM vs 少占槽',
    tone: '#7ab3f8',
    bg: 'rgba(122,179,248,0.12)',
    border: 'rgba(122,179,248,0.42)',
  },
  {
    id: 2,
    tag: '第 2 步',
    name: 'Bank 与切分',
    tex: String.raw`\mathrm{Bank}(r,c) = c \oplus r`,
    shape: '32 路堵车 → 1 轮',
    tone: '#b497f8',
    bg: 'rgba(180,151,248,0.12)',
    border: 'rgba(180,151,248,0.42)',
  },
  {
    id: 3,
    tag: '第 3 步',
    name: '融合与双缓冲',
    tex: String.raw`T_{\mathrm{pipe}} = t_m + (n-1)\max(t_m, t_c) + t_c`,
    shape: '流量 ≠ 峰值显存',
    tone: '#52d1a0',
    bg: 'rgba(82,209,160,0.12)',
    border: 'rgba(82,209,160,0.42)',
  },
  {
    id: 4,
    tag: '第 4 步',
    name: 'Online Softmax',
    tex: String.raw`r = \exp(m - m'),\ \ell' = r\ell + \sum p_j`,
    shape: 'FlashAttention 核心',
    tone: '#d4735e',
    bg: 'rgba(212,115,94,0.13)',
    border: 'rgba(212,115,94,0.46)',
  },
  {
    id: 5,
    tag: '第 5 步',
    name: '运行时与 Graph',
    tex: String.raw`X^* = \frac{B \cdot \Delta T_{\mathrm{launch}}}{2}`,
    shape: 'Host-bound · 分桶',
    tone: '#eab354',
    bg: 'rgba(234,179,84,0.12)',
    border: 'rgba(234,179,84,0.42)',
  },
];

export default function Ch5FormulaLadder({ activeStage }) {
  return <SlimFormulaLadder stages={STAGES} activeStage={activeStage} gridClass="ch1-ladder-grid ch2-ladder-grid" />;
}
