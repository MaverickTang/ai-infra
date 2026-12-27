import { useState } from 'react';
import StepControls from '../StepControls.jsx';
import EndToEndAndDeviceStep from './ch12/EndToEndAndDeviceStep.jsx';
import SplitMigrationTpStep from './ch12/SplitMigrationTpStep.jsx';
import WanBbrFecQueqiaoStep from './ch12/WanBbrFecQueqiaoStep.jsx';
import WirelessMultipathStep from './ch12/WirelessMultipathStep.jsx';
import EdgeCloudFinaleStep from './ch12/EdgeCloudFinaleStep.jsx';

const STEPS = [
  {
    short: '端到端与端侧',
    title: '模型只跑 0.3 秒，用户却等 12.8 秒！手机本地跑 8B 天花板在哪？',
    desc: '拆解图片精修上行占比（94%）、语音缓冲耗尽（0.122 s）与手机 LPDDR5X / M3 Ultra / RTX PRO 6000 三档本地下界。',
  },
  {
    short: '切分与迁移',
    title: '端侧先算完特征反而慢 10 倍！跨 Wi-Fi 做 TP=2 有多惨？',
    desc: '对比原图 0.8 MB vs 完整视觉特征 8.192 MB（10.24 s），演练会话迁移回本曲线（20/22 轮）与 144 次同步启动。',
  },
  {
    short: '广域网与 Queqiao',
    title: '14% 随机丢包让 TCP 暴跌 1,850 倍！BBR + FEC 怎么压回 241 ms？',
    desc: '揭秘 Mathis 模型失灵原因，对比选择性重传 p99 (1.24 s) vs 自适应 FEC (241 ms) 以及 Queqiao 基线调优复盘。',
  },
  {
    short: '无线与多路径',
    title: '短 ACK 竟占 134 μs 空口！双网同时断链的锅都在共同出口？',
    desc: '拆解 OFDM 94 μs 固定开销、双路分流共同出口瓶颈（8→10 s）与共同故障域公式 p_fail = 2.49%。',
  },
  {
    short: '端边云大收官',
    title: '云端 H100 无限提速仍追不上附近工作站！12 章 AI Infra 完整拼图',
    desc: '联合对比端(64s)/边(11s)/云(31.6s)、上行门槛 3.83 Mbit/s、断连保进度，收官全书 12 章核心定量规律总表。',
  },
];

export default function Ch12EdgeCloudStage({ onJumpChapter, onStepVisited }) {
  const [step, setStep] = useState(0);

  const shapes =
    step === 0
      ? [{ label: '12.8 → 6.95 s', tone: 'ok' }, { label: '手机 84.8 GB/s', tone: 'q' }]
      : step === 1
        ? [{ label: '特征暴涨 10×', tone: 'hot' }, { label: '迁移 20 轮回本', tone: 'kv' }]
        : step === 2
          ? [{ label: 'BBR 快 1,850×', tone: 'ok' }, { label: 'FEC 241 ms', tone: 'v' }]
          : step === 3
            ? [{ label: '半数 ACK 省 2.1s', tone: 'ok' }, { label: 'p_fail = 2.49%', tone: 'hot' }]
            : [{ label: '云 31.6s · 1.12kJ', tone: 'ok' }, { label: '12/12 完结 ★', tone: 'kv' }];

  return (
    <StepControls
      steps={STEPS}
      stepIndex={step}
      onStepChange={setStep}
      shapes={shapes}
      locatorId="ch12"
      onJumpChapter={onJumpChapter}
      onStepVisited={onStepVisited}
    >
      {step === 0 && <EndToEndAndDeviceStep />}
      {step === 1 && <SplitMigrationTpStep />}
      {step === 2 && <WanBbrFecQueqiaoStep />}
      {step === 3 && <WirelessMultipathStep />}
      {step === 4 && <EdgeCloudFinaleStep onJumpChapter={onJumpChapter} />}
    </StepControls>
  );
}
