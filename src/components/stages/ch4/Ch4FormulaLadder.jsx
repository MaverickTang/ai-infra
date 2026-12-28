import SlimFormulaLadder from '../../SlimFormulaLadder.jsx';

const STAGES = [
  {
    id: 1,
    tag: '第 1 步',
    name: '能耗翻转',
    tex: String.raw`B_E^* = \left\lceil \frac{E_{\mathrm{move}}}{E_{\mathrm{comp}}} \right\rceil`,
    shape: '搬运 90% vs 算 2.8%',
    tone: '#d4735e',
    bg: 'rgba(212,115,94,0.13)',
    border: 'rgba(212,115,94,0.46)',
    delta: {
      kept: '前 3 章从时间角度算清了“搬数据比算术慢”',
      added: '换用物理焦耳标尺：算清 HBM 搬运耗电是计算的 42 倍，以及 TDP 功耗墙迫使降频',
      outShape: 'B ≥ 33 翻转 · H100 0.60 pJ 预算',
    },
  },
  {
    id: 2,
    tag: '第 2 步',
    name: '三单元木桶',
    tex: String.raw`\tau \ge \max(T_{\mathrm{mat}}, T_{\mathrm{smem}}, T_{\mathrm{exp}})`,
    shape: '补零与单元失衡',
    tone: '#b497f8',
    bg: 'rgba(180,151,248,0.12)',
    border: 'rgba(180,151,248,0.42)',
    delta: {
      kept: '把整颗芯片当单一算力池',
      added: '掀开 SM 盖子看 Tensor Core、超越函数与 SMEM 协作，以及小块补零惩罚 η_shape',
      outShape: 'MoE 效率 12.5% · 单翻倍 1.00×',
    },
  },
  {
    id: 3,
    tag: '第 3 步',
    name: '量化体积',
    tex: String.raw`V_W = \frac{n b}{8} + \frac{n}{g} s`,
    shape: '压缩 3.76× · 须融合',
    tone: '#52d1a0',
    bg: 'rgba(82,209,160,0.12)',
    border: 'rgba(82,209,160,0.42)',
    delta: {
      kept: '权重和激活固定为 BF16（2 字节）',
      added: '计入分组缩放因子元数据，对比未融合落盘灾难与片上寄存器随路反量化',
      outShape: '8.5 MiB vs 错误 72.5 MiB',
    },
  },
  {
    id: 4,
    tag: '第 4 步',
    name: '在途并发',
    tex: String.raw`N_o \ge \left\lceil \frac{R \cdot L}{s} \right\rceil`,
    shape: 'Little 定律 · 槽位数',
    tone: '#7ab3f8',
    bg: 'rgba(122,179,248,0.12)',
    border: 'rgba(122,179,248,0.42)',
    delta: {
      kept: '只盯着峰值带宽 R（TB/s）',
      added: '引入物理延迟 L：算清跑满带宽需要多少在途请求、异步流水需要几个片上槽位',
      outShape: '5090 需 7,000 · 3 槽零气泡',
    },
  },
  {
    id: 5,
    tag: '第 5 步',
    name: '互联与回本',
    tex: String.raw`V^* = \frac{F_0}{\Delta c}`,
    shape: '双 Die · α-β · 选型',
    tone: '#eab354',
    bg: 'rgba(234,179,84,0.12)',
    border: 'rgba(234,179,84,0.42)',
    delta: {
      kept: '单裸片内的计算与存储优化',
      added: '走出单裸片看双 Die ρ、NVLink 拐点 V*=αR，用流片 NRE 与 7 芯总表定夺架构选型',
      outShape: '910C 差 5.9× · 40T 回本',
    },
  },
];

export default function Ch4FormulaLadder({ activeStage }) {
  return <SlimFormulaLadder stages={STAGES} activeStage={activeStage} />;
}
