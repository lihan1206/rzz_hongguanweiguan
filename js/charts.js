/**
 * Canvas 图表渲染模块
 * 不依赖第三方库，直接用 Canvas 2D API 绘制
 */

// 通用绘图工具
function setupCanvas(canvas) {
  const dpr = window.devicePixelRatio || 1;
  const rect = canvas.parentElement.getBoundingClientRect();
  canvas.width  = rect.width  * dpr;
  canvas.height = (canvas.dataset.height ? parseInt(canvas.dataset.height) : rect.height) * dpr;
  const ctx = canvas.getContext('2d');
  ctx.scale(dpr, dpr);
  canvas.style.width  = rect.width + 'px';
  canvas.style.height = (canvas.dataset.height || rect.height) + 'px';
  return { ctx, w: rect.width, h: parseInt(canvas.dataset.height) || rect.height };
}

// 折线图（24小时流量趋势）
function drawFlowTrendChart(canvasId) {
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;
  const { ctx, w, h } = setupCanvas(canvas);

  const data   = FLOW_DATA.hourlyIndex;
  const labels = Array.from({length:24}, (_,i) => i + ':00');
  const padL=38, padR=12, padT=14, padB=28;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;

  ctx.clearRect(0, 0, w, h);

  // 背景网格
  ctx.strokeStyle = 'rgba(30,48,80,0.6)';
  ctx.lineWidth   = 1;
  const maxVal = 110;
  for (let i = 0; i <= 5; i++) {
    const y = padT + plotH * (1 - i / 5);
    ctx.beginPath();
    ctx.moveTo(padL, y);
    ctx.lineTo(padL + plotW, y);
    ctx.stroke();
    ctx.fillStyle = '#64748b';
    ctx.font = '10px Inter, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(Math.round(maxVal * i / 5), padL - 4, y + 3);
  }

  // X轴标签（每隔6小时）
  ctx.fillStyle = '#64748b';
  ctx.textAlign = 'center';
  ctx.font = '10px Inter, sans-serif';
  for (let i = 0; i < 24; i += 6) {
    const x = padL + (i / 23) * plotW;
    ctx.fillText(labels[i], x, h - padB + 14);
  }

  // 面积填充
  ctx.beginPath();
  data.forEach((val, i) => {
    const x = padL + (i / (data.length - 1)) * plotW;
    const y = padT + plotH * (1 - val / maxVal);
    i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
  });
  ctx.lineTo(padL + plotW, padT + plotH);
  ctx.lineTo(padL, padT + plotH);
  ctx.closePath();
  const grad = ctx.createLinearGradient(0, padT, 0, padT + plotH);
  grad.addColorStop(0, 'rgba(26,86,219,0.35)');
  grad.addColorStop(1, 'rgba(26,86,219,0.02)');
  ctx.fillStyle = grad;
  ctx.fill();

  // 折线
  ctx.beginPath();
  ctx.strokeStyle = '#3b82f6';
  ctx.lineWidth = 2;
  data.forEach((val, i) => {
    const x = padL + (i / (data.length - 1)) * plotW;
    const y = padT + plotH * (1 - val / maxVal);
    i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
  });
  ctx.stroke();

  // 高峰标记
  const peakIdx = data.indexOf(Math.max(...data));
  const px = padL + (peakIdx / (data.length - 1)) * plotW;
  const py = padT + plotH * (1 - data[peakIdx] / maxVal);
  ctx.beginPath();
  ctx.arc(px, py, 4, 0, Math.PI * 2);
  ctx.fillStyle = '#f97316';
  ctx.fill();
}

// 速度直方图（实时）
function drawSpeedHistogram(canvasId, vehicleSpeeds) {
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;
  const { ctx, w, h } = setupCanvas(canvas);

  ctx.clearRect(0, 0, w, h);

  // 速度区间：0-70 km/h，步长 10
  const bins = [0,0,0,0,0,0,0];
  const labels = ['0-10','10-20','20-30','30-40','40-50','50-60','60+'];

  if (!vehicleSpeeds || !vehicleSpeeds.length) {
    // 无数据时显示提示
    ctx.fillStyle = '#64748b';
    ctx.font = '11px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('仿真运行后显示速度分布', w/2, h/2);
    return;
  }

  vehicleSpeeds.forEach(s => {
    const idx = Math.min(6, Math.floor(s / 10));
    bins[idx]++;
  });

  const maxBin = Math.max(...bins, 1);
  const padL=32, padR=8, padT=10, padB=22;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;
  const bw    = plotW / bins.length;

  // 颜色按速度段
  const colors = ['#ef4444','#f97316','#f59e0b','#eab308','#22c55e','#14b8a6','#3b82f6'];

  bins.forEach((val, i) => {
    const bh  = plotH * (val / maxBin);
    const x   = padL + i * bw + 2;
    const y   = padT + plotH - bh;
    ctx.fillStyle = colors[i];
    ctx.globalAlpha = 0.85;
    ctx.fillRect(x, y, bw - 4, bh);
    ctx.globalAlpha = 1;

    // 数量
    if (val > 0) {
      ctx.fillStyle = '#e2e8f0';
      ctx.font = '9px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(val, x + (bw - 4) / 2, y - 3);
    }

    // 标签
    ctx.fillStyle = '#64748b';
    ctx.font = '9px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(labels[i], x + (bw - 4) / 2, h - padB + 12);
  });

  // Y轴
  ctx.strokeStyle = 'rgba(30,48,80,0.8)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(padL, padT);
  ctx.lineTo(padL, padT + plotH);
  ctx.lineTo(padL + plotW, padT + plotH);
  ctx.stroke();
}

// 雷达图（方案对比）
function drawRadarChart(canvasId, data) {
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;
  const { ctx, w, h } = setupCanvas(canvas);

  ctx.clearRect(0, 0, w, h);

  const cx = w / 2, cy = h / 2;
  const R  = Math.min(w, h) * 0.38;
  const axes = ['平均速度', '延误降低', '停车次数', '路网通量', '饱和度改善'];
  const N    = axes.length;

  // 归一化数据（0~1）— 比基准的改善比例
  const baseline = data.find(d => d.schemeId === 'baseline');
  if (!baseline) return;

  const colors = ['#64748b', '#0d9488', '#1a56db'];
  const schemes = data;

  // 背景蜘蛛网
  ctx.strokeStyle = 'rgba(30,48,80,0.7)';
  ctx.lineWidth   = 1;
  for (let ring = 1; ring <= 5; ring++) {
    ctx.beginPath();
    for (let i = 0; i <= N; i++) {
      const angle = (i / N) * Math.PI * 2 - Math.PI / 2;
      const r     = R * ring / 5;
      const x = cx + r * Math.cos(angle);
      const y = cy + r * Math.sin(angle);
      i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  // 轴线
  for (let i = 0; i < N; i++) {
    const angle = (i / N) * Math.PI * 2 - Math.PI / 2;
    ctx.beginPath();
    ctx.strokeStyle = 'rgba(30,48,80,0.9)';
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + R * Math.cos(angle), cy + R * Math.sin(angle));
    ctx.stroke();
    // 轴标签
    ctx.fillStyle = '#94a3b8';
    ctx.font = '10px Inter, sans-serif';
    ctx.textAlign = 'center';
    const lx = cx + (R + 20) * Math.cos(angle);
    const ly = cy + (R + 20) * Math.sin(angle) + 4;
    ctx.fillText(axes[i], lx, ly);
  }

  // 各方案多边形
  schemes.forEach((scheme, si) => {
    const maxSpeed = 40, maxDelay = 20000, maxStops = 3, maxTP = 6000, maxSat = 1.0;
    // 归一化：越高越好
    const vals = [
      scheme.avgSpeed / maxSpeed,
      (maxDelay - scheme.totalDelay) / maxDelay,
      (maxStops - scheme.avgStops) / maxStops,
      scheme.throughput / maxTP,
      (maxSat - scheme.avgSaturation) / maxSat
    ];

    ctx.beginPath();
    for (let i = 0; i <= N; i++) {
      const angle = (i % N / N) * Math.PI * 2 - Math.PI / 2;
      const r     = R * Math.max(0, Math.min(1, vals[i % N]));
      const x = cx + r * Math.cos(angle);
      const y = cy + r * Math.sin(angle);
      i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fillStyle = colors[si] + '30';
    ctx.fill();
    ctx.strokeStyle = colors[si];
    ctx.lineWidth = 2;
    ctx.stroke();
  });

  // 图例
  schemes.forEach((s, i) => {
    const lx = 8, ly = 12 + i * 18;
    ctx.fillStyle = colors[i];
    ctx.fillRect(lx, ly - 7, 14, 3);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '10px Inter, sans-serif';
    ctx.textAlign = 'left';
    const shortName = s.schemeName.replace('优化方案', '方案').replace('基准方案', '基准').slice(0, 8);
    ctx.fillText(shortName, lx + 18, ly);
  });
}

// 条形对比图
function drawCompareBar(canvasId, data, metric, label, unit, goodDirection) {
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;
  const { ctx, w, h } = setupCanvas(canvas);

  ctx.clearRect(0, 0, w, h);

  const vals   = data.map(d => d[metric]);
  const maxVal = Math.max(...vals) * 1.15;
  const colors = ['#64748b', '#0d9488', '#1a56db'];
  const padL=14, padR=10, padT=10, padB=30;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;
  const bw    = plotW / vals.length;

  vals.forEach((val, i) => {
    const bh  = plotH * (val / maxVal);
    const x   = padL + i * bw + 4;
    const y   = padT + plotH - bh;

    // 是否最优
    const isBest = goodDirection === 'high'
      ? val === Math.max(...vals)
      : val === Math.min(...vals);

    ctx.fillStyle = isBest ? colors[i] : colors[i] + '80';
    ctx.fillRect(x, y, bw - 8, bh);

    // 数值
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '10px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(typeof val === 'number' && val > 100 ? val.toFixed(0) : val.toFixed(1), x + (bw-8)/2, y - 4);

    // 方案名（缩短显示）
    ctx.fillStyle = '#94a3b8';
    ctx.font = '9px Inter, sans-serif';
    ctx.textAlign = 'center';
    const shortName = data[i].schemeName.includes('基准') ? '基准' :
                      data[i].schemeName.includes('A') ? '方案A' : '方案B';
    ctx.fillText(shortName, x + (bw-8)/2, h - padB + 14);
  });
}

// 实时速度趋势折线（仿真运行期间）
function drawSpeedTrendLine(canvasId, samples) {
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;
  const { ctx, w, h } = setupCanvas(canvas);

  ctx.clearRect(0, 0, w, h);

  if (!samples || samples.length < 2) {
    ctx.fillStyle = '#64748b';
    ctx.font = '11px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('等待仿真数据...', w/2, h/2);
    return;
  }

  const padL=34, padR=8, padT=10, padB=20;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;
  const maxV  = 60;

  // 网格
  ctx.strokeStyle = 'rgba(30,48,80,0.5)';
  ctx.lineWidth = 1;
  [0,20,40,60].forEach(v => {
    const y = padT + plotH * (1 - v/maxV);
    ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(padL+plotW, y); ctx.stroke();
    ctx.fillStyle = '#64748b';
    ctx.font = '9px Inter, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(v, padL-4, y+3);
  });

  // 折线
  ctx.beginPath();
  ctx.strokeStyle = '#14b8a6';
  ctx.lineWidth = 1.5;
  const step = plotW / Math.max(samples.length - 1, 1);
  samples.forEach((v, i) => {
    const x = padL + i * step;
    const y = padT + plotH * (1 - Math.min(v, maxV) / maxV);
    i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
  });
  ctx.stroke();
}
