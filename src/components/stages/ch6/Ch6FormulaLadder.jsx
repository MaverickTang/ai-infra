import SlimFormulaLadder from '../../SlimFormulaLadder.jsx';

const STAGES = [
  {
    id: 1,
    tag: '第 1 步',
    name: '并行与原语',
    tex: String.raw`\mathrm{AR}(M) \equiv \mathrm{RS}(M) + \mathrm{AG}(M)`,
    shape: '6 维切分套娃',
    tone: '#7ab3f8',
    bg: 'rgba(122,179,248,0.12)',
    border: 'rgba(122,179,248,0.42)',
  },
  {
    id: 2,
    tag: '第 2 步',
    name: 'TP 与通信交点',
    tex: String.raw`T(p) = \frac{T_{\mathrm{local}}(1)}{p} + 128\,T_{\mathrm{AR}}(p)`,
    shape: 'Ring vs Tree · 680 KiB',
    tone: '#d4735e',
    bg: 'rgba(212,115,94,0.13)',
    border: 'rgba(212,115,94,0.46)',
  },
  {
    id: 3,
    tag: '第 3 步',
    name: 'CP/PP 与 MoE',
    tex: String.raw`\mathbb{E}[E_{\mathrm{act}}] = E\!\left[1 - \left(1-\frac{k}{E}\right)^m\right]`,
    shape: 'Zig-Zag · 气泡比例',
    tone: '#b497f8',
    bg: 'rgba(180,151,248,0.12)',
    border: 'rgba(180,151,248,0.42)',
  },
  {
    id: 4,
    tag: '第 4 步',
    name: '拓扑与 UB',
    tex: String.raw`S_{\mathrm{UB}} = 52A + 56(H-1)`,
    shape: '液冷 · 内存池窗口',
    tone: '#52d1a0',
    bg: 'rgba(82,209,160,0.12)',
    border: 'rgba(82,209,160,0.42)',
  },
  {
    id: 5,
    tag: '第 5 步',
    name: '规模寻优',
    tex: String.raw`\text{吞吐} \propto \frac{B_{\max}(N)}{T_{\mathrm{step}}(N)}`,
    shape: '4×TP2 · 倒 U 曲线',
    tone: '#eab354',
    bg: 'rgba(234,179,84,0.12)',
    border: 'rgba(234,179,84,0.42)',
  },
];

export default function Ch6FormulaLadder({ activeStage }) {
  return <SlimFormulaLadder stages={STAGES} activeStage={activeStage} />;
}
