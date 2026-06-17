/**
 * 数据导出：JSON报告、CSV流量数据、截图
 */

function exportAnalysisReport(schemeId, periodId) {
  const scheme  = SCHEMES.find(s => s.id === schemeId) || SCHEMES[0];
  const period  = FLOW_DATA.periods.find(p => p.id === periodId) || FLOW_DATA.periods[0];
  const netStats = calcNetworkStats();
  const pmMetrics = calcPeriodMetrics(periodId);
  const allMetrics = compareAllSchemes();

  const report = {
    reportTitle: '宏观微观一体化交通组织仿真分析报告',
    generatedAt: new Date().toLocaleString('zh-CN'),
    network: {
      name: '成都天府新区核心区路网',
      stats: netStats
    },
    currentPeriod: {
      id: period.id,
      name: period.name,
      metrics: pmMetrics
    },
    currentScheme: {
      id: scheme.id,
      name: scheme.name,
      description: scheme.desc,
      metrics: scheme.metrics
    },
    schemeComparison: allMetrics.map(m => ({
      scheme: m.schemeName,
      avgSpeed_kmh: m.avgSpeed,
      totalDelay_s: m.totalDelay,
      avgStops: m.avgStops,
      avgSaturation: m.avgSaturation,
      throughput_vh: m.throughput
    })),
    intersections: INTERSECTIONS.map(j => {
      const schemeCfg = (scheme.intersections || []).find(x => x.id === j.id) || j;
      return {
        id: j.id,
        name: j.name,
        cycle: schemeCfg.cycle,
        phases: schemeCfg.phases
      };
    })
  };

  const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
  downloadBlob(blob, `交通仿真分析报告_${formatDateFileName()}.json`);
}

function exportFlowCSV(periodId) {
  const period = FLOW_DATA.periods.find(p => p.id === periodId) || FLOW_DATA.periods[0];
  const rows   = [['路段编号','路段名称','道路等级','车道数','设计通行能力(辆/h)',
                   '观测流量(辆/h)','平均速度(km/h)','流量密度(辆/km)','饱和度']];

  SEGMENTS.filter(s => s.id.startsWith('S0')).forEach(seg => {
    const flow = period.flows[seg.id];
    if (!flow) return;
    const typeNames = { trunk:'主干道', primary:'次干道', secondary:'支路' };
    const vc = (flow.volume / seg.capacity).toFixed(3);
    rows.push([
      seg.id, seg.name, typeNames[seg.type] || seg.type,
      seg.lanes, seg.capacity,
      flow.volume, flow.speed, flow.density, vc
    ]);
  });

  const csv = rows.map(r => r.join(',')).join('\n');
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8' });
  downloadBlob(blob, `路段流量数据_${period.shortName}_${formatDateFileName()}.csv`);
}

function exportSchemeCompareCSV() {
  const data = compareAllSchemes();
  const rows = [['方案名称','平均速度(km/h)','总延误(辆·s)','平均停车次数','平均饱和度','通量(辆/h)']];
  data.forEach(m => {
    rows.push([m.schemeName, m.avgSpeed, m.totalDelay, m.avgStops, m.avgSaturation, m.throughput]);
  });
  const csv = rows.map(r => r.join(',')).join('\n');
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8' });
  downloadBlob(blob, `方案对比结果_${formatDateFileName()}.csv`);
}

function exportODMatrixCSV() {
  const od   = FLOW_DATA.odMatrix;
  const rows = [['来源\\目的'].concat(od.zones)];
  od.data.forEach((row, i) => {
    rows.push([od.zones[i]].concat(row));
  });
  const csv = rows.map(r => r.join(',')).join('\n');
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8' });
  downloadBlob(blob, `OD流量矩阵_${formatDateFileName()}.csv`);
}

function exportMapScreenshot() {
  try {
    const dataUrl = captureMapScreenshot();
    const a = document.createElement('a');
    a.href     = dataUrl;
    a.download = `路网地图截图_${formatDateFileName()}.png`;
    a.click();
    showToast('地图截图已保存', 'success');
  } catch(e) {
    showToast('截图生成失败，请检查浏览器权限', 'error');
  }
}

function exportPanelScreenshot(canvasId) {
  const canvas = document.getElementById(canvasId);
  if (!canvas) { showToast('图表不存在', 'error'); return; }
  const a = document.createElement('a');
  a.href     = canvas.toDataURL('image/png');
  a.download = `图表截图_${formatDateFileName()}.png`;
  a.click();
  showToast('图表截图已保存', 'success');
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a   = document.createElement('a');
  a.href     = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  showToast(`已导出：${filename}`, 'success');
}

function formatDateFileName() {
  const d = new Date();
  return `${d.getFullYear()}${String(d.getMonth()+1).padStart(2,'0')}${String(d.getDate()).padStart(2,'0')}_${String(d.getHours()).padStart(2,'0')}${String(d.getMinutes()).padStart(2,'0')}`;
}
