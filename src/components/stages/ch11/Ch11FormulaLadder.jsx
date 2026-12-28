import SlimFormulaLadder from '../../SlimFormulaLadder.jsx';

const STAGES = [
  {
    id: 1,
    tag: '第 1 步',
    name: '任务面积账',
    tex: String.raw`\overline N_{\mathrm{env}} = \lambda \overline T_{\mathrm{env}}`,
    shape: '600 vs 358 GiB',
    tone: '#7ab3f8',
    bg: 'rgba(122,179,248,0.12)',
    border: 'rgba(122,179,248,0.42)',
    delta: {
      kept: '第 10 章搞定了多卡训练与 RL 反馈循环',
      added: '进入共享平台：算清模型等待期白占的 GiB·s 面积',
      outShape: 'CPU 空 18 核却爆内存',
    },
  },
  {
    id: 2,
    tag: '第 2 步',
    name: '沙箱生命周期',
    tex: String.raw`E[W] = P - h\min(P, L)`,
    shape: '600 → 180 GiB',
    tone: '#52d1a0',
    bg: 'rgba(82,209,160,0.12)',
    border: 'rgba(82,209,160,0.42)',
    delta: {
      kept: '等待期驻留直接撑爆 358 GiB 主机内存',
      added: '用只读共享、抢占暂停与每轮重建（SpecBox 预热）压平峰值',
      outShape: '预热 E[W] 2.0→0.5s',
    },
  },
  {
    id: 3,
    tag: '第 3 步',
    name: '放置与 RL 调度',
    tex: String.raw`T_{\mathrm{all}} \ge \max\left(\frac{W}{B_{\mathrm{rx}}},\ \frac{nW}{B_{\mathrm{tx}}}\right)`,
    shape: '3.93 s · 剩余 90 s',
    tone: '#eab354',
    bg: 'rgba(234,179,84,0.12)',
    border: 'rgba(234,179,84,0.42)',
    delta: {
      kept: '单台沙箱已轻量化，开始拼成多机共享集群',
      added: '处理成组碎片、SMT 干扰、分发出口瓶颈与验证长尾',
      outShape: '干扰 +45%→+17%',
    },
  },
  {
    id: 4,
    tag: '第 4 步',
    name: '路由与采购',
    tex: String.raw`F + Nv < Nc, \quad h^* = 79.5\% / 91.8\%`,
    shape: '241 万项交点',
    tone: '#b497f8',
    bg: 'rgba(180,151,248,0.12)',
    border: 'rgba(180,151,248,0.42)',
    delta: {
      kept: '平台不仅要跑得通，还要算明白每单花多少钱',
      added: '对比思考预算、前缀缓存、大小模型路由与预留/按量交点',
      outShape: '10 轮缓存省 62.8%',
    },
  },
  {
    id: 5,
    tag: '第 5 步',
    name: '恢复与终局选型',
    tex: String.raw`\overline C_{q,d} = \frac{C_{\mathrm{all}}}{N_{q,d}}, \quad G^* = 2.16\ \text{s}`,
    shape: '快速 + 重建 ★',
    tone: '#d4735e',
    bg: 'rgba(212,115,94,0.13)',
    border: 'rgba(212,115,94,0.46)',
    delta: {
      kept: '集齐容量、生命周期、调度与定价全部积木',
      added: '核算重试树按时成本、重建临界 G* 与例 11-9 四方案决选',
      outShape: '21s · 180 GiB ✓',
    },
  },
];

export default function Ch11FormulaLadder({ activeStage }) {
  return <SlimFormulaLadder stages={STAGES} activeStage={activeStage} gridClass="ch1-ladder-grid ch2-ladder-grid" />;
}
