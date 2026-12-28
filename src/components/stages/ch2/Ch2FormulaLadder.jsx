import SlimFormulaLadder from '../../SlimFormulaLadder.jsx';

const STAGES = [
  {
    id: 1,
    tag: '第 1 步',
    name: '单层计算账',
    tex: String.raw`F_{\mathrm{lin}} = 2 m k n`,
    shape: 'FFN 占参数 78.3%',
    tone: '#7ab3f8',
    bg: 'rgba(122,179,248,0.12)',
    border: 'rgba(122,179,248,0.42)',
  },
  {
    id: 2,
    tag: '第 2 步',
    name: 'KV 累计搬运',
    tex: String.raw`c_{\mathrm{KV}} = 2 L n_{\mathrm{KV}} d_h b_{\mathrm{KV}}`,
    shape: 'Qwen3-8B: 144 KiB/tok',
    tone: '#4fd1c5',
    bg: 'rgba(79,209,197,0.12)',
    border: 'rgba(79,209,197,0.42)',
  },
  {
    id: 3,
    tag: '第 3 步',
    name: '状态压缩',
    tex: String.raw`M_{\mathrm{state}}(H) = M_{\mathrm{fixed}} + c_{\mathrm{state}} H`,
    shape: '交点 H* = M_fixed / c',
    tone: '#b497f8',
    bg: 'rgba(180,151,248,0.12)',
    border: 'rgba(180,151,248,0.42)',
  },
  {
    id: 4,
    tag: '第 4 步',
    name: 'MoE 路由并集',
    tex: String.raw`R_{\mathrm{expert}} = b_W \cdot N_e \cdot U`,
    shape: 'U ∈ [k_top, E]（差 32×）',
    tone: '#eab354',
    bg: 'rgba(234,179,84,0.12)',
    border: 'rgba(234,179,84,0.44)',
  },
  {
    id: 5,
    tag: '第 5 步',
    name: '并发上限',
    tex: String.raw`B_{\max} = \left\lfloor \dfrac{M_{\mathrm{free}}}{M_{\mathrm{state/req}}} \right\rfloor`,
    shape: '正推并发 / 反推参数',
    tone: '#63d48c',
    bg: 'rgba(99,212,140,0.12)',
    border: 'rgba(99,212,140,0.44)',
  },
];

export default function Ch2FormulaLadder({ activeStage }) {
  return <SlimFormulaLadder stages={STAGES} activeStage={activeStage} gridClass="ch1-ladder-grid ch2-ladder-grid" />;
}
