/**
 * UI 管理：侧边栏导航、右侧面板内容、弹窗、通知
 */

// currentView 是本模块内部状态
// currentPeriodId / currentSchemeId 在 app.js 里赋到 window，这里直接引用 window 键
let currentView = 'network';

// 通知
function showToast(msg, type = 'info', duration = 3000) {
  const wrap = document.getElementById('toastWrap');
  if (!wrap) return;
  const icons = {
    success: '<svg viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clip-rule="evenodd"/></svg>',
    warning: '<svg viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clip-rule="evenodd"/></svg>',
    error:   '<svg viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clip-rule="evenodd"/></svg>',
    info:    '<svg viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clip-rule="evenodd"/></svg>'
  };
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.innerHTML = `${icons[type] || icons.info}${msg}`;
  wrap.appendChild(el);
  setTimeout(() => { el.style.opacity = '0'; el.style.transition = 'opacity 0.3s'; setTimeout(() => el.remove(), 300); }, duration);
}

// 切换导航视图
function switchView(view) {
  currentView = view;
  document.querySelectorAll('.nav-item').forEach(el => el.classList.remove('active'));
  document.getElementById('nav-' + view)?.classList.add('active');
  renderRightPanel(view);
}

// 渲染右侧面板内容
function renderRightPanel(view) {
  const panel = document.getElementById('rightPanelInner');
  if (!panel) return;

  const renders = {
    network:    renderNetworkPanel,
    flow:       renderFlowPanel,
    simulation: renderSimPanel,
    signal:     renderSignalPanel,
    analysis:   renderAnalysisPanel,
    export:     renderExportPanel
  };

  if (renders[view]) renders[view](panel);
}

// ─── 路网管理面板 ───────────────────────────────────────
function renderNetworkPanel(panel) {
  const stats = calcNetworkStats();
  panel.innerHTML = `
    <div class="panel-header">
      <div class="panel-title">
        <svg viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M12.586 4.586a2 2 0 112.828 2.828l-3 3a2 2 0 01-2.828 0 1 1 0 00-1.414 1.414 4 4 0 005.656 0l3-3a4 4 0 00-5.656-5.656l-1.5 1.5a1 1 0 101.414 1.414l1.5-1.5zm-5 5a2 2 0 012.828 0 1 1 0 101.414-1.414 4 4 0 00-5.656 0l-3 3a4 4 0 105.656 5.656l1.5-1.5a1 1 0 10-1.414-1.414l-1.5 1.5a2 2 0 11-2.828-2.828l3-3z" clip-rule="evenodd"/></svg>
        路网管理
      </div>
      <div class="panel-subtitle">成都天府新区核心区路网</div>
    </div>
    <div class="panel-body">
      <div class="stat-cards">
        <div class="stat-card accent"><div class="val">${stats.segmentCount}<span class="unit">条</span></div><div class="lbl">路段总数</div></div>
        <div class="stat-card teal"><div class="val">${stats.intersectionCount}<span class="unit">个</span></div><div class="lbl">信控交叉口</div></div>
        <div class="stat-card"><div class="val">${stats.totalLength}<span class="unit">km</span></div><div class="lbl">路网总里程</div></div>
        <div class="stat-card"><div class="val">${stats.density}<span class="unit">km/km²</span></div><div class="lbl">路网密度</div></div>
      </div>

      <div class="divider"></div>

      <div class="field-group">
        <label class="field-label">道路类型显示控制</label>
        <div class="type-filter">
          <label class="type-toggle">
            <span class="type-dot" style="background:#f97316"></span> 主干道（${stats.trunkCount}条 / ${stats.trunkLength}km）
            <label class="toggle-switch"><input type="checkbox" id="chk-trunk" checked onchange="onTypeToggle('trunk',this.checked)"><span class="toggle-track"></span><span class="toggle-thumb"></span></label>
          </label>
          <label class="type-toggle">
            <span class="type-dot" style="background:#3b82f6"></span> 次干道（${stats.primaryCount}条 / ${stats.primaryLength}km）
            <label class="toggle-switch"><input type="checkbox" id="chk-primary" checked onchange="onTypeToggle('primary',this.checked)"><span class="toggle-track"></span><span class="toggle-thumb"></span></label>
          </label>
          <label class="type-toggle">
            <span class="type-dot" style="background:#22c55e"></span> 支路（${stats.secondaryCount}条 / ${stats.secondaryLength}km）
            <label class="toggle-switch"><input type="checkbox" id="chk-secondary" checked onchange="onTypeToggle('secondary',this.checked)"><span class="toggle-track"></span><span class="toggle-thumb"></span></label>
          </label>
        </div>
      </div>

      <div class="divider"></div>

      <div class="field-group">
        <label class="field-label">导入自定义路网（GeoJSON）</label>
        <input type="file" id="geojsonInput" accept=".json,.geojson" style="display:none" onchange="handleGeoJSONImport(this)">
        <div class="btn-row">
          <button class="btn btn-secondary btn-full" onclick="document.getElementById('geojsonInput').click()">
            <svg viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M3 17a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zM6.293 6.707a1 1 0 010-1.414l3-3a1 1 0 011.414 0l3 3a1 1 0 01-1.414 1.414L11 5.414V13a1 1 0 11-2 0V5.414L7.707 6.707a1 1 0 01-1.414 0z" clip-rule="evenodd"/></svg>
            选择 GeoJSON 文件
          </button>
        </div>
        <div id="importStatus" style="font-size:11px;color:#64748b;margin-top:6px"></div>
      </div>

      <div class="divider"></div>

      <div class="chart-title">路段长度分布</div>
      <div class="chart-wrap" style="height:80px">
        <canvas id="segTypePie" data-height="80"></canvas>
      </div>

      <div class="divider"></div>

      <div class="field-group">
        <label class="field-label">路段明细（正向，${stats.mainSegCount}条）</label>
        <div style="max-height:180px;overflow-y:auto">
          <table class="data-table">
            <thead><tr><th>名称</th><th>类型</th><th>长度</th></tr></thead>
            <tbody>
              ${SEGMENTS.filter(s=>s.id.startsWith('S0')).map(s=>`
              <tr><td>${s.name}</td><td>${{trunk:'主干道',primary:'次干道',secondary:'支路'}[s.type]||s.type}</td><td class="num">${s.length}m</td></tr>`).join('')}
            </tbody>
          </table>
        </div>
      </div>
    </div>`;

  // 绘制路段类型构成图
  setTimeout(() => drawSegTypePie('segTypePie', stats), 50);
}

function drawSegTypePie(canvasId, stats) {
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;
  const dpr = window.devicePixelRatio || 1;
  const pw   = canvas.parentElement.offsetWidth;
  const ph   = 80;
  canvas.width  = pw * dpr;
  canvas.height = ph * dpr;
  canvas.style.width  = pw + 'px';
  canvas.style.height = ph + 'px';
  const ctx = canvas.getContext('2d');
  ctx.scale(dpr, dpr);

  const segments = [
    { label:'主干道', len: parseFloat(stats.trunkLength),    color:'#f97316' },
    { label:'次干道', len: parseFloat(stats.primaryLength),  color:'#3b82f6' },
    { label:'支路',   len: parseFloat(stats.secondaryLength),color:'#22c55e' }
  ];
  const total = segments.reduce((a,s) => a + s.len, 0);

  let barX = 0;
  const bh = 18, by = 10;
  ctx.clearRect(0, 0, pw, ph);
  segments.forEach(s => {
    const bw = (s.len / total) * pw;
    ctx.fillStyle = s.color;
    ctx.fillRect(barX, by, bw - 1, bh);
    barX += bw;
  });

  // 图例
  let lx = 0;
  segments.forEach(s => {
    ctx.fillStyle = s.color;
    ctx.fillRect(lx, 44, 10, 10);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '10px Inter, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`${s.label} ${s.len}km`, lx + 13, 54);
    lx += ctx.measureText(`${s.label} ${s.len}km`).width + 28;
  });
}

// ─── 流量分析面板 ───────────────────────────────────────
function renderFlowPanel(panel) {
  const periodId  = currentPeriodId;
  const pmMetrics = calcPeriodMetrics(periodId);
  const od        = FLOW_DATA.odMatrix;

  panel.innerHTML = `
    <div class="panel-header">
      <div class="panel-title">
        <svg viewBox="0 0 20 20" fill="currentColor"><path d="M2 11a1 1 0 011-1h2a1 1 0 011 1v5a1 1 0 01-1 1H3a1 1 0 01-1-1v-5zM8 7a1 1 0 011-1h2a1 1 0 011 1v9a1 1 0 01-1 1H9a1 1 0 01-1-1V7zM14 4a1 1 0 011-1h2a1 1 0 011 1v12a1 1 0 01-1 1h-2a1 1 0 01-1-1V4z"/></svg>
        宏观流量分析
      </div>
      <div class="panel-subtitle">点击路段可查看详细属性</div>
    </div>
    <div class="panel-body">
      <div class="field-group">
        <label class="field-label">分析时段</label>
        <div class="period-btns">
          ${FLOW_DATA.periods.map(p=>`<button class="period-btn ${p.id===periodId?'active':''}" onclick="onPeriodChange('${p.id}',this)">${p.shortName}</button>`).join('')}
        </div>
      </div>

      <div class="stat-cards">
        <div class="stat-card teal"><div class="val">${pmMetrics.avgSpeed}<span class="unit">km/h</span></div><div class="lbl">路网平均速度</div></div>
        <div class="stat-card ${parseFloat(pmMetrics.congestedRatio)>30?'danger':'warn'}">
          <div class="val">${pmMetrics.congestedRatio}<span class="unit">%</span></div><div class="lbl">拥堵路段比例</div></div>
        <div class="stat-card accent"><div class="val">${pmMetrics.avgVC}</div><div class="lbl">平均饱和度</div></div>
        <div class="stat-card"><div class="val">${(pmMetrics.totalVolume/1000).toFixed(1)}<span class="unit">千辆/h</span></div><div class="lbl">全网流量</div></div>
      </div>

      <div class="field-group">
        <label class="field-label">热力图叠加</label>
        <div class="field-row">
          <label class="type-toggle">
            热力图显示
            <label class="toggle-switch"><input type="checkbox" id="chkHeatmap" checked onchange="toggleHeatmap(this.checked)"><span class="toggle-track"></span><span class="toggle-thumb"></span></label>
          </label>
        </div>
      </div>

      <div class="divider"></div>

      <div class="chart-title">24小时流量变化趋势</div>
      <div class="chart-wrap" style="height:100px">
        <canvas id="flowTrendCanvas" data-height="100"></canvas>
      </div>

      <div class="divider"></div>

      <div class="chart-title">OD流量矩阵（辆/高峰小时）</div>
      <div class="od-matrix">
        <table class="od-table">
          <thead>
            <tr><th>来源 \\ 目的</th>${od.zones.map(z=>`<th>${z}</th>`).join('')}</tr>
          </thead>
          <tbody>
            ${od.data.map((row, ri) => `<tr><th>${od.zones[ri]}</th>${row.map((v,ci) => {
              const cls = ri===ci?'':'flow-'+flowClass(v);
              return `<td class="${cls}">${ri===ci?'-':v}</td>`;
            }).join('')}</tr>`).join('')}
          </tbody>
        </table>
      </div>

      <div class="divider"></div>

      <div class="chart-title">路段流量 Top 8（${FLOW_DATA.periods.find(p=>p.id===periodId)?.shortName}）</div>
      <div style="max-height:160px;overflow-y:auto">
        <table class="data-table" id="flowRankTable"></table>
      </div>
    </div>`;

  setTimeout(() => {
    drawFlowTrendChart('flowTrendCanvas');
    renderFlowRankTable(periodId);
  }, 50);
}

function flowClass(v) {
  if (v >= 2500) return 'high';
  if (v >= 1500) return 'mid';
  return 'low';
}

function renderFlowRankTable(periodId) {
  const period = FLOW_DATA.periods.find(p => p.id === periodId);
  if (!period) return;
  const table = document.getElementById('flowRankTable');
  if (!table) return;

  const sorted = SEGMENTS.filter(s => s.id.startsWith('S0') && period.flows[s.id])
    .map(s => ({ seg: s, flow: period.flows[s.id] }))
    .sort((a, b) => b.flow.volume - a.flow.volume)
    .slice(0, 8);

  const vcCol = d => {
    const vc = d.flow.volume / d.seg.capacity;
    return `<span style="color:${getVCColor(vc)}">${vc.toFixed(2)}</span>`;
  };

  table.innerHTML = `<thead><tr><th>路段</th><th class="num">流量</th><th class="num">速度</th><th class="num">V/C</th></tr></thead>
    <tbody>${sorted.map(d=>`<tr><td>${d.seg.name.slice(0,10)}</td><td class="num">${d.flow.volume}</td><td class="num">${d.flow.speed}</td><td class="num">${vcCol(d)}</td></tr>`).join('')}</tbody>`;
}

// ─── 车辆仿真面板 ───────────────────────────────────────
function renderSimPanel(panel) {
  panel.innerHTML = `
    <div class="panel-header">
      <div class="panel-title">
        <svg viewBox="0 0 20 20" fill="currentColor"><path d="M8 16.5a1.5 1.5 0 11-3 0 1.5 1.5 0 013 0zM15 16.5a1.5 1.5 0 11-3 0 1.5 1.5 0 013 0zM3 4a1 1 0 00-1 1v10a1 1 0 001 1h1.05a2.5 2.5 0 014.9 0H10a1 1 0 001-1V5a1 1 0 00-1-1H3zM14 7h-3a1 1 0 00-1 1v6.05A2.5 2.5 0 0115.95 16H17a1 1 0 001-1v-5a1 1 0 00-.293-.707L16 7.586A1 1 0 0015.293 7H14z"/></svg>
        微观仿真控制
      </div>
      <div class="panel-subtitle">IDM跟驰模型 · 信号联动</div>
    </div>
    <div class="panel-body">
      <div class="stat-cards">
        <div class="stat-card teal"><div class="val" id="simVehicleCount">0</div><div class="lbl">路网车辆数</div></div>
        <div class="stat-card accent"><div class="val" id="simAvgSpeed">0.0<span class="unit">km/h</span></div><div class="lbl">平均速度</div></div>
        <div class="stat-card"><div class="val" id="simAvgDelay">0.0<span class="unit">s</span></div><div class="lbl">均车延误</div></div>
        <div class="stat-card"><div class="val" id="simTotalVeh">0</div><div class="lbl">已完成车辆</div></div>
      </div>

      <div class="divider"></div>

      <div class="field-group">
        <label class="field-label">仿真控制</label>
        <div class="btn-row">
          <button class="btn btn-primary" id="simStartBtn" onclick="onSimStart()">
            <svg viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z" clip-rule="evenodd"/></svg>
            开始
          </button>
          <button class="btn btn-secondary" id="simPauseBtn" onclick="onSimPause()" disabled>
            <svg viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zM7 8a1 1 0 012 0v4a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v4a1 1 0 102 0V8a1 1 0 00-1-1z" clip-rule="evenodd"/></svg>
            暂停
          </button>
          <button class="btn btn-danger" id="simStopBtn" onclick="onSimStop()" disabled>
            <svg viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8 7a1 1 0 00-1 1v4a1 1 0 001 1h4a1 1 0 001-1V8a1 1 0 00-1-1H8z" clip-rule="evenodd"/></svg>
            停止
          </button>
        </div>
      </div>

      <div class="field-group">
        <label class="field-label">仿真速度</label>
        <div class="speed-btns">
          <button class="speed-btn active" id="speed1x" onclick="onSpeedChange(1,this)">1x</button>
          <button class="speed-btn" id="speed2x" onclick="onSpeedChange(2,this)">2x</button>
          <button class="speed-btn" id="speed5x" onclick="onSpeedChange(5,this)">5x</button>
          <button class="speed-btn" id="speed10x" onclick="onSpeedChange(10,this)">10x</button>
        </div>
      </div>

      <div class="field-group">
        <label class="field-label">车辆生成率（辆/分钟）</label>
        <div class="range-wrap">
          <input type="range" id="spawnRateSlider" min="2" max="20" value="8" step="1" oninput="onSpawnRateChange(this.value)">
          <span class="range-val" id="spawnRateVal">8</span>
        </div>
      </div>

      <div class="field-group">
        <label class="field-label">车辆显示</label>
        <label class="type-toggle">
          在地图上显示车辆
          <label class="toggle-switch"><input type="checkbox" id="chkVehicles" checked onchange="toggleVehicles(this.checked)"><span class="toggle-track"></span><span class="toggle-thumb"></span></label>
        </label>
      </div>

      <div class="divider"></div>

      <div class="chart-title">实时速度分布直方图</div>
      <div class="chart-wrap" style="height:90px">
        <canvas id="speedHistCanvas" data-height="90"></canvas>
      </div>

      <div class="divider"></div>

      <div class="chart-title">路网平均速度趋势（km/h）</div>
      <div class="chart-wrap" style="height:80px">
        <canvas id="speedTrendCanvas" data-height="80"></canvas>
      </div>

      <div class="divider"></div>

      <div class="field-group">
        <label class="field-label">IDM 参数（当前配置）</label>
        <table class="data-table">
          <tbody>
            <tr><td>最大加速度</td><td class="num">1.4 m/s²</td></tr>
            <tr><td>舒适减速度</td><td class="num">2.2 m/s²</td></tr>
            <tr><td>安全时距</td><td class="num">1.6 s</td></tr>
            <tr><td>最小间距</td><td class="num">2.0 m</td></tr>
            <tr><td>加速度指数</td><td class="num">4</td></tr>
          </tbody>
        </table>
      </div>
    </div>`;
}

// ─── 信号配时面板 ───────────────────────────────────────
function renderSignalPanel(panel) {
  const scheme = SCHEMES.find(s => s.id === currentSchemeId) || SCHEMES[0];
  const cfgMap = {};
  scheme.intersections.forEach(c => { cfgMap[c.id] = c; });

  panel.innerHTML = `
    <div class="panel-header">
      <div class="panel-title">
        <svg viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M11.3 1.046A1 1 0 0112 2v5h4a1 1 0 01.82 1.573l-7 10A1 1 0 018 18v-5H4a1 1 0 01-.82-1.573l7-10a1 1 0 011.12-.38z" clip-rule="evenodd"/></svg>
        信号配时管理
      </div>
      <div class="panel-subtitle">当前方案：${scheme.name}</div>
    </div>
    <div class="panel-body">
      <div class="field-group">
        <label class="field-label">配时方案</label>
        <select class="field-select" onchange="onSchemeSignalChange(this.value)">
          ${SCHEMES.map(s=>`<option value="${s.id}" ${s.id===currentSchemeId?'selected':''}>${s.name}</option>`).join('')}
        </select>
      </div>

      <div class="divider"></div>

      <div style="font-size:11px;color:#64748b;margin-bottom:8px">点击路口展开配时详情</div>

      ${INTERSECTIONS.map(j => {
        const cfg = cfgMap[j.id] || j;
        const ns  = cfg.phases[0], ew = cfg.phases[1];
        return `
        <div class="signal-editor" id="sigEditor_${j.id}">
          <div class="signal-editor-header" onclick="toggleSignalEditor('${j.id}')">
            <div>
              <div style="font-size:12px;font-weight:500">${j.name}</div>
              <div style="font-size:10px;color:#64748b;margin-top:2px">周期 ${cfg.cycle}s · NS绿 ${ns.green}s · EW绿 ${ew.green}s</div>
            </div>
            <svg id="sigArrow_${j.id}" viewBox="0 0 20 20" fill="currentColor" style="width:14px;height:14px;color:#64748b;transition:transform 0.2s">
              <path fill-rule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clip-rule="evenodd"/>
            </svg>
          </div>
          <div class="signal-editor-body" id="sigBody_${j.id}">
            <div class="phase-row">
              <div class="ph-dir ns">NS</div>
              <span style="flex:1;color:#94a3b8">南北向</span>
              <span style="color:#64748b;font-size:10px">绿:</span>
              <input type="number" min="15" max="90" value="${ns.green}" onchange="updateSignalPhase('${j.id}',0,'green',this.value)">
              <span style="color:#64748b;font-size:10px">黄:</span>
              <input type="number" min="2" max="5" value="${ns.yellow}" style="width:40px">
            </div>
            <div class="phase-row">
              <div class="ph-dir ew">EW</div>
              <span style="flex:1;color:#94a3b8">东西向</span>
              <span style="color:#64748b;font-size:10px">绿:</span>
              <input type="number" min="15" max="90" value="${ew.green}" onchange="updateSignalPhase('${j.id}',1,'green',this.value)">
              <span style="color:#64748b;font-size:10px">黄:</span>
              <input type="number" min="2" max="5" value="${ew.yellow}" style="width:40px">
            </div>
            <div class="phase-row" style="margin-top:4px">
              <span style="color:#64748b;flex:1">总周期:</span>
              <input type="number" min="60" max="180" value="${cfg.cycle}" style="width:60px" onchange="updateSignalCycle('${j.id}',this.value)"> s
            </div>
            <div style="margin-top:8px" id="sigStatus_${j.id}">
              <div class="chart-title">实时相位状态</div>
              <div class="phase-bar" id="phaseBar_${j.id}"></div>
            </div>
          </div>
        </div>`;
      }).join('')}
    </div>`;

  // 初始渲染相位条
  updateAllSignalBars();
}

function toggleSignalEditor(jId) {
  const body  = document.getElementById('sigBody_' + jId);
  const arrow = document.getElementById('sigArrow_' + jId);
  if (!body) return;
  const open = body.classList.toggle('open');
  if (arrow) arrow.style.transform = open ? 'rotate(180deg)' : '';
}

function updateAllSignalBars() {
  if (!simEngine.signal) return;
  INTERSECTIONS.forEach(j => {
    const bar = document.getElementById('phaseBar_' + j.id);
    if (!bar) return;
    const st = simEngine.signal.getState(j.id);
    if (!st) return;
    const nsColor = st.greenNS ? '#22c55e' : (st.yellowNS ? '#f59e0b' : '#ef4444');
    const ewColor = st.greenEW ? '#22c55e' : (st.yellowEW ? '#f59e0b' : '#ef4444');
    bar.innerHTML = `
      <div class="phase-seg" style="background:${nsColor};flex:${st.phases[0].green}" title="南北向绿灯"></div>
      <div class="phase-seg" style="background:#f59e0b;flex:${st.phases[0].yellow}" title="南北向黄灯"></div>
      <div class="phase-seg" style="background:${ewColor};flex:${st.phases[1].green}" title="东西向绿灯"></div>
      <div class="phase-seg" style="background:#f59e0b;flex:${st.phases[1].yellow}" title="东西向黄灯"></div>`;
  });
}

function updateSignalPhase(jId, phaseIdx, key, val) {
  const scheme = SCHEMES.find(s => s.id === currentSchemeId);
  if (!scheme) return;
  const cfg = scheme.intersections.find(c => c.id === jId);
  if (cfg) cfg.phases[phaseIdx][key] = parseInt(val);
  if (simEngine.signal) simEngine.signal.applyScheme(scheme.intersections);
  showToast(`已更新 ${INTERSECTIONS.find(j=>j.id===jId)?.name} 配时`, 'info', 1500);
}

function updateSignalCycle(jId, val) {
  const scheme = SCHEMES.find(s => s.id === currentSchemeId);
  if (!scheme) return;
  const cfg = scheme.intersections.find(c => c.id === jId);
  if (cfg) cfg.cycle = parseInt(val);
  if (simEngine.signal) simEngine.signal.applyScheme(scheme.intersections);
}

// ─── 方案分析面板 ───────────────────────────────────────
function renderAnalysisPanel(panel) {
  const results = compareAllSchemes();

  panel.innerHTML = `
    <div class="panel-header">
      <div class="panel-title">
        <svg viewBox="0 0 20 20" fill="currentColor"><path d="M9 2a1 1 0 000 2h2a1 1 0 100-2H9z"/><path fill-rule="evenodd" d="M4 5a2 2 0 012-2 3 3 0 003 3h2a3 3 0 003-3 2 2 0 012 2v11a2 2 0 01-2 2H6a2 2 0 01-2-2V5zm3 4a1 1 0 000 2h.01a1 1 0 100-2H7zm3 0a1 1 0 000 2h3a1 1 0 100-2h-3zm-3 4a1 1 0 100 2h.01a1 1 0 100-2H7zm3 0a1 1 0 100 2h3a1 1 0 100-2h-3z" clip-rule="evenodd"/></svg>
        方案对比分析
      </div>
      <div class="panel-subtitle">基于仿真指标的多方案横向对比</div>
    </div>
    <div class="panel-body">
      <div style="margin-bottom:10px">
        ${SCHEMES.map(s=>`
        <div class="scheme-card ${s.id===currentSchemeId?'selected':''}" onclick="selectSchemeForAnalysis('${s.id}',this)">
          <div class="name">${s.name}</div>
          <div class="desc">${s.desc}</div>
          <span class="tag ${s.tag}">${{baseline:'现状基准',optimized:'绿信比优化',wave:'绿波协调'}[s.tag]||s.tag}</span>
        </div>`).join('')}
      </div>

      <div class="divider"></div>

      <div class="tabs" id="analysisTabs">
        <div class="tab active" onclick="switchAnalysisTab('radar',this)">雷达图</div>
        <div class="tab" onclick="switchAnalysisTab('bar',this)">指标对比</div>
        <div class="tab" onclick="switchAnalysisTab('table',this)">数据表</div>
      </div>

      <div id="analysisTabRadar" class="panel-view active">
        <div class="chart-wrap" style="height:200px">
          <canvas id="radarCanvas" data-height="200"></canvas>
        </div>
      </div>

      <div id="analysisTabBar" class="panel-view">
        <div class="chart-title">平均速度（km/h）</div>
        <div class="chart-wrap" style="height:80px"><canvas id="barSpeed" data-height="80"></canvas></div>
        <div class="chart-title">总延误（辆·s）</div>
        <div class="chart-wrap" style="height:80px"><canvas id="barDelay" data-height="80"></canvas></div>
        <div class="chart-title">路网通量（辆/h）</div>
        <div class="chart-wrap" style="height:80px"><canvas id="barTP" data-height="80"></canvas></div>
      </div>

      <div id="analysisTabTable" class="panel-view">
        <table class="data-table">
          <thead><tr><th>指标</th>${results.map(r=>`<th>${r.schemeName.slice(0,6)}</th>`).join('')}</tr></thead>
          <tbody>
            <tr><td>平均速度(km/h)</td>${results.map(r=>`<td class="num" style="color:${r.avgSpeed===Math.max(...results.map(x=>x.avgSpeed))?'#14b8a6':''}">${r.avgSpeed}</td>`).join('')}</tr>
            <tr><td>总延误(辆·s)</td>${results.map(r=>`<td class="num" style="color:${r.totalDelay===Math.min(...results.map(x=>x.totalDelay))?'#14b8a6':''}">${r.totalDelay}</td>`).join('')}</tr>
            <tr><td>均次停车次数</td>${results.map(r=>`<td class="num" style="color:${r.avgStops===Math.min(...results.map(x=>x.avgStops))?'#14b8a6':''}">${r.avgStops}</td>`).join('')}</tr>
            <tr><td>平均饱和度</td>${results.map(r=>`<td class="num">${r.avgSaturation}</td>`).join('')}</tr>
            <tr><td>通量(辆/h)</td>${results.map(r=>`<td class="num" style="color:${r.throughput===Math.max(...results.map(x=>x.throughput))?'#14b8a6':''}">${r.throughput}</td>`).join('')}</tr>
          </tbody>
        </table>
      </div>

      <div class="divider"></div>

      <div class="chart-title">综合评估结论</div>
      <div class="compare-result" id="compareSummaryText">
        ${generateCompareSummary(results)}
      </div>
    </div>`;

  setTimeout(() => {
    drawRadarChart('radarCanvas', results);
    drawCompareBar('barSpeed', results, 'avgSpeed', '平均速度', 'km/h', 'high');
    drawCompareBar('barDelay', results, 'totalDelay', '总延误', '辆·s', 'low');
    drawCompareBar('barTP', results, 'throughput', '通量', '辆/h', 'high');
  }, 50);
}

function switchAnalysisTab(tab, el) {
  document.querySelectorAll('#analysisTabs .tab').forEach(t => t.classList.remove('active'));
  el.classList.add('active');
  document.querySelectorAll('.panel-view').forEach(v => v.classList.remove('active'));
  document.getElementById('analysisTab' + tab.charAt(0).toUpperCase() + tab.slice(1))?.classList.add('active');
  setTimeout(() => {
    const results = compareAllSchemes();
    drawRadarChart('radarCanvas', results);
    drawCompareBar('barSpeed', results, 'avgSpeed', '平均速度', 'km/h', 'high');
    drawCompareBar('barDelay', results, 'totalDelay', '总延误', '辆·s', 'low');
    drawCompareBar('barTP', results, 'throughput', '通量', '辆/h', 'high');
  }, 50);
}

function selectSchemeForAnalysis(schemeId, el) {
  document.querySelectorAll('.scheme-card').forEach(c => c.classList.remove('selected'));
  el.classList.add('selected');
  window.currentSchemeId = schemeId;
  const sel = document.getElementById('schemeSelect');
  if (sel) sel.value = schemeId;
  if (simEngine.signal) {
    const scheme = SCHEMES.find(s => s.id === schemeId);
    if (scheme) simEngine.signal.applyScheme(scheme.intersections);
  }
}

// ─── 导出面板 ───────────────────────────────────────────
function renderExportPanel(panel) {
  panel.innerHTML = `
    <div class="panel-header">
      <div class="panel-title">
        <svg viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M3 17a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm3.293-7.707a1 1 0 011.414 0L9 10.586V3a1 1 0 112 0v7.586l1.293-1.293a1 1 0 111.414 1.414l-3 3a1 1 0 01-1.414 0l-3-3a1 1 0 010-1.414z" clip-rule="evenodd"/></svg>
        结果导出
      </div>
      <div class="panel-subtitle">支持报告、数据表、地图截图</div>
    </div>
    <div class="panel-body">
      <div class="export-option">
        <div class="export-icon">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/></svg>
        </div>
        <div class="export-info">
          <div class="name">综合分析报告（JSON）</div>
          <div class="desc">包含路网、流量、方案指标完整数据</div>
        </div>
        <button class="btn btn-primary" onclick="exportAnalysisReport(currentSchemeId, currentPeriodId)">导出</button>
      </div>

      <div class="export-option">
        <div class="export-icon teal">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><line x1="3" y1="9" x2="21" y2="9"/><line x1="3" y1="15" x2="21" y2="15"/><line x1="9" y1="3" x2="9" y2="21"/></svg>
        </div>
        <div class="export-info">
          <div class="name">路段流量数据（CSV）</div>
          <div class="desc">当前时段各路段流量、速度、饱和度</div>
        </div>
        <button class="btn btn-teal" onclick="exportFlowCSV(currentPeriodId)">导出</button>
      </div>

      <div class="export-option">
        <div class="export-icon teal">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 17H5a2 2 0 01-2-2V5a2 2 0 012-2h11a2 2 0 012 2v3"/><rect x="11" y="11" width="10" height="10" rx="1"/></svg>
        </div>
        <div class="export-info">
          <div class="name">方案对比数据（CSV）</div>
          <div class="desc">三个方案仿真指标横向对比表</div>
        </div>
        <button class="btn btn-teal" onclick="exportSchemeCompareCSV()">导出</button>
      </div>

      <div class="export-option">
        <div class="export-icon teal">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/></svg>
        </div>
        <div class="export-info">
          <div class="name">OD矩阵数据（CSV）</div>
          <div class="desc">各区域间高峰小时OD流量表</div>
        </div>
        <button class="btn btn-teal" onclick="exportODMatrixCSV()">导出</button>
      </div>

      <div class="export-option">
        <div class="export-icon">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>
        </div>
        <div class="export-info">
          <div class="name">地图视图截图（PNG）</div>
          <div class="desc">含路网、热力图、车辆层的地图截图</div>
        </div>
        <button class="btn btn-primary" onclick="exportMapScreenshot()">截图</button>
      </div>
    </div>`;
}

// ─── 交叉口微观弹窗 ─────────────────────────────────────
function showIntersectionDetail(jId) {
  const j = INTERSECTIONS.find(x => x.id === jId);
  if (!j) return;
  const modal = document.getElementById('microModal');
  const title = document.getElementById('microModalTitle');
  if (modal && title) {
    title.textContent = j.name;
    modal.style.display = 'block';
    drawMicroAnimation(j);
  }
}

function closeMicroModal() {
  const modal = document.getElementById('microModal');
  if (modal) modal.style.display = 'none';
  stopMicroAnimation();
}

let microAnimFrame = null;

function stopMicroAnimation() {
  if (microAnimFrame) { cancelAnimationFrame(microAnimFrame); microAnimFrame = null; }
}

function drawMicroAnimation(j) {
  stopMicroAnimation();
  const canvas = document.getElementById('microCanvas');
  if (!canvas) return;
  const ctx  = canvas.getContext('2d');
  const W    = canvas.width, H = canvas.height;
  const cx   = W / 2, cy = H / 2;
  const veh  = [];

  // 生成交叉口内车辆
  for (let i = 0; i < 8; i++) {
    const dir = ['NS_N','NS_S','EW_E','EW_W'][Math.floor(i/2)];
    const dist = 30 + i * 18;
    veh.push({ dir, dist, speed: 2 + Math.random() * 3, color: '#22c55e', phase: Math.random() * 10 });
  }

  const scheme  = SCHEMES.find(s => s.id === currentSchemeId) || SCHEMES[0];
  const cfgMap  = {};
  scheme.intersections.forEach(c => { cfgMap[c.id] = c; });
  const cfg     = cfgMap[j.id] || j;

  let elapsed = 0;

  function loop() {
    ctx.fillStyle = '#050a14';
    ctx.fillRect(0, 0, W, H);

    // 路面
    const roadW = 36;
    ctx.fillStyle = '#1a2840';
    ctx.fillRect(cx - roadW, 0, roadW*2, H);
    ctx.fillRect(0, cy - roadW, W, roadW*2);

    // 中心线
    ctx.setLineDash([8, 6]);
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(cx, 0); ctx.lineTo(cx, H); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, cy); ctx.lineTo(W, cy); ctx.stroke();
    ctx.setLineDash([]);

    // 信号灯状态
    const secs   = elapsed / 60;
    const nsGreen = (secs % cfg.cycle) < cfg.phases[0].green;
    const ewGreen = (secs % cfg.cycle) >= (cfg.phases[0].green + cfg.phases[0].yellow) &&
                    (secs % cfg.cycle) < (cfg.phases[0].green + cfg.phases[0].yellow + cfg.phases[1].green);

    // 绘制信号灯指示（简单圆点）
    [
      {x: cx + roadW + 12, y: cy - roadW - 12, green: nsGreen},
      {x: cx - roadW - 12, y: cy + roadW + 12, green: nsGreen},
      {x: cx - roadW - 12, y: cy - roadW - 12, green: ewGreen},
      {x: cx + roadW + 12, y: cy + roadW + 12, green: ewGreen},
    ].forEach(sig => {
      ctx.beginPath();
      ctx.arc(sig.x, sig.y, 5, 0, Math.PI * 2);
      ctx.fillStyle = sig.green ? '#22c55e' : '#ef4444';
      ctx.shadowBlur = 8;
      ctx.shadowColor = sig.green ? '#22c55e' : '#ef4444';
      ctx.fill();
      ctx.shadowBlur = 0;
    });

    // 车辆运动
    veh.forEach(v => {
      let x, y, blocked = false;
      const stopDist = roadW - 5;

      if (v.dir === 'NS_N') {
        if (!nsGreen && v.dist < stopDist + 15) blocked = true;
        if (!blocked) v.dist -= v.speed;
        if (v.dist < -H/2) v.dist = H/2 + 30;
        x = cx - 10; y = cy + v.dist;
        v.color = nsGreen ? '#22c55e' : '#ef4444';
      } else if (v.dir === 'NS_S') {
        if (!nsGreen && v.dist < stopDist + 15) blocked = true;
        if (!blocked) v.dist -= v.speed;
        if (v.dist < -H/2) v.dist = H/2 + 30;
        x = cx + 10; y = cy - v.dist;
        v.color = nsGreen ? '#22c55e' : '#ef4444';
      } else if (v.dir === 'EW_E') {
        if (!ewGreen && v.dist < stopDist + 15) blocked = true;
        if (!blocked) v.dist -= v.speed;
        if (v.dist < -W/2) v.dist = W/2 + 30;
        x = cx + v.dist; y = cy - 10;
        v.color = ewGreen ? '#22c55e' : '#ef4444';
      } else {
        if (!ewGreen && v.dist < stopDist + 15) blocked = true;
        if (!blocked) v.dist -= v.speed;
        if (v.dist < -W/2) v.dist = W/2 + 30;
        x = cx - v.dist; y = cy + 10;
        v.color = ewGreen ? '#22c55e' : '#ef4444';
      }

      ctx.beginPath();
      ctx.rect(x - 4, y - 3, 8, 6);
      ctx.fillStyle = v.color;
      ctx.fill();
    });

    elapsed++;
    microAnimFrame = requestAnimationFrame(loop);
  }

  loop();
}

// ─── 事件处理 ──────────────────────────────────────────
function onPeriodChange(periodId, btn) {
  currentPeriodId = periodId;
  document.querySelectorAll('.period-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  setPeriod(periodId);
  const m = calcPeriodMetrics(periodId);
  // 刷新统计卡片（重新渲染整个面板更简单）
  renderFlowPanel(document.getElementById('rightPanelInner'));
}

function onTypeToggle(type, visible) {
  typeVisibility[type] = visible;
  loadNetworkLayer();
}

function handleGeoJSONImport(input) {
  const file = input.files[0];
  if (!file) return;
  const status = document.getElementById('importStatus');
  if (status) status.textContent = '正在解析文件...';
  importGeoJSON(file).then(data => {
    const count = data.features ? data.features.length : 0;
    if (status) status.textContent = `已导入 ${count} 条路段`;
    showToast(`成功导入 GeoJSON 路网，共 ${count} 条路段`, 'success');
  }).catch(err => {
    if (status) status.textContent = '文件格式错误';
    showToast('GeoJSON 解析失败：' + err.message, 'error');
  });
}

function onSchemeSignalChange(schemeId) {
  window.currentSchemeId = schemeId;
  const sel = document.getElementById('schemeSelect');
  if (sel) sel.value = schemeId;
  renderSignalPanel(document.getElementById('rightPanelInner'));
  const scheme = SCHEMES.find(s => s.id === schemeId);
  if (scheme && simEngine.signal) simEngine.signal.applyScheme(scheme.intersections);
}

let simRunning = false;

function onSimStart() {
  // 如果已运行中不重复初始化，直接继续
  if (!simEngine.running) {
    simEngine.init(window.currentSchemeId);
  }
  simEngine.start(onSimUpdate);
  simRunning = true;
  const startBtn = document.getElementById('simStartBtn');
  const pauseBtn = document.getElementById('simPauseBtn');
  const stopBtn  = document.getElementById('simStopBtn');
  if (startBtn) startBtn.disabled = true;
  if (pauseBtn) pauseBtn.disabled = false;
  if (stopBtn)  stopBtn.disabled  = false;
  showToast('仿真已启动', 'success', 2000);
}

function onSimPause() {
  const startBtn = document.getElementById('simStartBtn');
  const pauseBtn = document.getElementById('simPauseBtn');
  if (simRunning) {
    simEngine.pause();
    simRunning = false;
    if (startBtn) startBtn.disabled = false;
    if (pauseBtn) pauseBtn.disabled = true;
    showToast('仿真已暂停', 'info', 2000);
  } else {
    simEngine.start(onSimUpdate);
    simRunning = true;
    if (startBtn) startBtn.disabled = true;
    if (pauseBtn) pauseBtn.disabled = false;
  }
}

function onSimStop() {
  simEngine.stop();
  simRunning = false;
  vehicleOverlay && vehicleOverlay.clear();
  document.getElementById('simStartBtn').disabled  = false;
  document.getElementById('simPauseBtn').disabled  = true;
  document.getElementById('simStopBtn').disabled   = true;
  updateSimStats({ vehicleCount:0, avgSpeed:'0.0', avgDelay:'0.0', totalVehicles:0, speedSamples:[] });
  showToast('仿真已停止', 'info', 2000);
}

function onSpeedChange(mul, btn) {
  simEngine.setSpeed(mul);
  document.querySelectorAll('.speed-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
}

function onSpawnRateChange(val) {
  simEngine.spawnRate = parseInt(val);
  document.getElementById('spawnRateVal').textContent = val;
}

function onSimUpdate() {
  const m = simEngine.getLiveMetrics();
  updateSimStats(m);
  drawVehicles(simEngine.getVehiclePositions());
  // 更新仿真时钟
  const mins  = Math.floor(m.simTime / 60);
  const secs  = Math.floor(m.simTime % 60);
  const clock = document.getElementById('simClock');
  if (clock) clock.textContent = `${String(mins).padStart(2,'0')}:${String(secs).padStart(2,'0')}`;

  // 更新状态栏
  const sbVeh = document.getElementById('statusVehicles');
  if (sbVeh) sbVeh.textContent = m.vehicleCount;

  // 更新信号条（若当前在信号面板）
  if (currentView === 'signal') updateAllSignalBars();

  // 更新图表（节流：每秒刷新一次）
  if (currentView === 'simulation') {
    drawSpeedHistogram('speedHistCanvas', simEngine.vehicles.map(v => v.speed * 3.6));
    drawSpeedTrendLine('speedTrendCanvas', m.speedSamples);
  }
}

function updateSimStats(m) {
  const el = (id, val) => { const e = document.getElementById(id); if (e) e.textContent = val; };
  el('simVehicleCount', m.vehicleCount);
  el('simAvgSpeed', m.avgSpeed);
  el('simAvgDelay', m.avgDelay);
  el('simTotalVeh', m.totalVehicles);
}
