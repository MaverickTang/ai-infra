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
    takeaway: '图片精修 12.80 s 里 94% 耗在上行网络（模型仅跑 0.3 s）；压缩减半可压回 6.95 s，直到 800 Mbit/s 才零收益。',
    title: '模型只跑 0.3 秒，用户却等 12.8 秒！手机本地跑 8B 天花板在哪？',
    desc: '拆解图片上传占比、实时语音欠速耗尽缓冲以及手机 LPDDR5X / 工作站 / 服务器本地下界。',
    guide: '先拖上行速率跨过 800 Mbit/s 零收益点，再点选不同初始缓冲预设看音频水箱几秒放空。',
  },
  {
    short: '切分与迁移',
    takeaway: '端侧先算完视觉特征（8.192 MB）比直接传原图（0.8 MB）反慢 10 倍；会话迁移需 20 轮（恢复 1s）或 22 轮才回本。',
    title: '端侧先算完特征反而慢 10 倍！跨 Wi-Fi 做 TP=2 有多惨？',
    desc: '对比原图 vs 特征切分、会话迁移回本线以及跨 Wi-Fi 144 次同步启动灾难。',
    guide: '拖动剩余交互轮数 N 跨过 20/22 轮看净节省转正，再对比恢复 1s 与 2s 档位。',
  },
  {
    short: '广域网与 Queqiao',
    takeaway: '14% 随机丢包让传统 TCP 按 Mathis 跌到 0.155 Mbit/s（18.3 s）；BBR+自适应 FEC 恢复到 286.4 Mbit/s、241 ms。',
    title: '14% 随机丢包让 TCP 暴跌 1,850 倍！BBR + FEC 怎么压回 241 ms？',
    desc: '对比 Mathis 与 BBR、选择性重传 p99 与自适应 FEC，并复盘 Queqiao 基线调优。',
    guide: '切换丢包率档位对比 TCP 与 BBR 吞吐条，再对照重传 vs FEC 尾部延迟。',
  },
  {
    short: '无线与多路径',
    takeaway: 'OFDM 固定开销让短 ACK 占满 134 μs 空口（减半 ACK 省 2.06 s）；双网若共用同一出口，总耗时仍卡在 10 s 而非 8 s。',
    title: '短 ACK 竟占 134 μs 空口！双网同时断链的锅都在共同出口？',
    desc: '拆解 Wi-Fi 空口开销、双路分流共同出口瓶颈以及共同故障域概率 p_fail = 2.49%。',
    guide: '切换 ACK 合并与共同出口开关，直观对比传输时间条与双断链概率变化。',
  },
  {
    short: '端边云大收官',
    takeaway: '20 轮截图 Agent（45 s）：端侧 64.0 s 超时，边缘最快（11.0 s），云端达标且更省电（31.6 s, 1.12 kJ）但下界 11.6 s 仍追不上边缘。',
    title: '云端 H100 无限提速仍追不上附近工作站！12 章 AI Infra 完整拼图',
    desc: '综合比较端/边/云三档时间与能耗、断连保进度，收官全书 12 章核心定量规律总表。',
    guide: '拖动云端上行速率 b 跨过 3.83 Mbit/s 达标门槛，最后通览 12 章全景定量总结表。',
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
