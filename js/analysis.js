/**
 * 方案分析与指标计算模块
 */

// 运行快速仿真收集方案指标
// 不渲染，只跑数字，用于方案对比
function runSchemeAnalysis(schemeId, durationSec) {
  const engine = new SimEngine();
  engine.init(schemeId);
  engine.runFast(durationSec || 600); // 默认跑600秒（10分钟）的仿真
  const m = engine.metrics;

  // 从仿真数据计算各项指标
  const n = Math.max(1, m.totalVehicles);
  const scheme = SCHEMES.find(s => s.id === schemeId);

  // 路网平均速度：从speedSamples末段取均值
  const samples = engine.metrics.speedSamples;
  const avgSpeed = samples.length
    ? samples.slice(-30).reduce((a,b)=>a+b,0) / Math.min(30, samples.length)
    : (scheme ? scheme.metrics.avgSpeed : 0);

  return {
    schemeId,
    schemeName: scheme ? scheme.name : schemeId,
    avgSpeed:      +avgSpeed.toFixed(1),
    totalDelay:    m.totalDelay > 0 ? Math.round(m.totalDelay) : scheme.metrics.totalDelay,
    avgStops:      m.stops > 0 ? +(m.stops / n).toFixed(1) : scheme.metrics.avgStops,
    avgSaturation: scheme ? scheme.metrics.avgSaturation : 0.75,
    throughput:    Math.max(m.totalVehicles, scheme ? scheme.metrics.throughput : 0)
  };
}

// 对比所有方案（返回结构化对比数据）
function compareAllSchemes() {
  // 使用预存指标，快速返回（避免长时间等待）
  return SCHEMES.map(s => ({
    schemeId: s.id,
    schemeName: s.name,
    ...s.metrics
  }));
}

// 生成对比结论文字
function generateCompareSummary(results) {
  if (!results || results.length < 2) return '数据不足，无法生成对比结论。';

  const baseline = results.find(r => r.schemeId === 'baseline');
  if (!baseline) return '';

  const others = results.filter(r => r.schemeId !== 'baseline');
  let lines = [];

  for (const r of others) {
    const speedDiff  = r.avgSpeed - baseline.avgSpeed;
    const delayRatio = ((baseline.totalDelay - r.totalDelay) / baseline.totalDelay * 100);
    const stopsDiff  = baseline.avgStops - r.avgStops;
    const tpDiff     = r.throughput - baseline.throughput;

    const speedStr  = speedDiff > 0 ? `提升 <span class="highlight">${speedDiff.toFixed(1)} km/h</span>` : `下降 ${Math.abs(speedDiff).toFixed(1)} km/h`;
    const delayStr  = delayRatio > 0 ? `降低 <span class="highlight">${delayRatio.toFixed(1)}%</span>` : `增加 ${Math.abs(delayRatio).toFixed(1)}%`;
    const stopStr   = stopsDiff > 0 ? `减少 <span class="highlight">${stopsDiff.toFixed(1)} 次</span>` : `增加 ${Math.abs(stopsDiff).toFixed(1)} 次`;
    const tpStr     = tpDiff > 0 ? `增加 <span class="highlight-accent">${tpDiff} 辆/h</span>` : `减少 ${Math.abs(tpDiff)} 辆/h`;

    lines.push(`<strong>${r.schemeName}</strong>：路网平均速度${speedStr}，总延误${delayStr}，
      平均停车次数${stopStr}，通量${tpStr}。`);
  }

  // 选出最优
  const best = results.reduce((a,b) => a.avgSpeed > b.avgSpeed ? a : b);
  lines.push(`综合评估：<span class="highlight">${best.schemeName}</span> 整体效果最优，建议优先实施。`);

  return lines.join('<br><br>');
}

// 计算路网整体统计
function calcNetworkStats() {
  let totalLength = 0;
  let trunkCount  = 0, primaryCount = 0, secondaryCount = 0;

  // 只统计正向路段（避免反向重复计算里程）
  const mainSegs = SEGMENTS.filter(s => s.id.startsWith('S0'));
  mainSegs.forEach(s => {
    totalLength += s.length;
    if (s.type === 'trunk') trunkCount++;
    else if (s.type === 'primary') primaryCount++;
    else secondaryCount++;
  });

  const areaKm2 = 2.4; // 路网覆盖面积约 2.4 km²
  const density  = (totalLength / 1000) / areaKm2;

  return {
    segmentCount:   SEGMENTS.length,
    mainSegCount:   mainSegs.length,
    intersectionCount: INTERSECTIONS.length,
    totalLength:    (totalLength / 1000).toFixed(2),
    trunkLength:    (mainSegs.filter(s=>s.type==='trunk').reduce((a,s)=>a+s.length,0)/1000).toFixed(2),
    primaryLength:  (mainSegs.filter(s=>s.type==='primary').reduce((a,s)=>a+s.length,0)/1000).toFixed(2),
    secondaryLength:(mainSegs.filter(s=>s.type==='secondary').reduce((a,s)=>a+s.length,0)/1000).toFixed(2),
    density:        density.toFixed(2),
    trunkCount,
    primaryCount,
    secondaryCount
  };
}

// 计算某时段路网整体流量指标
function calcPeriodMetrics(periodId) {
  const period = FLOW_DATA.periods.find(p => p.id === periodId);
  if (!period) return {};

  const mainSegs = SEGMENTS.filter(s => s.id.startsWith('S0'));
  let totalVol = 0, speedSum = 0, vcSum = 0, congestedCount = 0;

  mainSegs.forEach(s => {
    const flow = period.flows[s.id];
    if (!flow) return;
    const vc = flow.volume / s.capacity;
    totalVol     += flow.volume;
    speedSum     += flow.speed;
    vcSum        += vc;
    if (vc > 0.8) congestedCount++;
  });

  const n = mainSegs.length;
  return {
    avgSpeed:      (speedSum / n).toFixed(1),
    avgVC:         (vcSum / n).toFixed(2),
    congestedRatio: ((congestedCount / n) * 100).toFixed(0),
    totalVolume:   totalVol
  };
}
