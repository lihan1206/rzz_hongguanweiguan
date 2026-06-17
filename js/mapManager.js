/**
 * 地图管理：Leaflet初始化、路网图层、热力图Canvas、车辆Canvas
 */

let mapInstance = null;
let networkLayer = null;
let heatCanvas = null;
let vehicleCanvas = null;
let heatCtx = null;
let vehicleCtx = null;
let currentPeriodId = 'peak_am';
let showHeatmap = true;
let showNetwork = true;
let showVehicles = true;

// 路段类型显示控制
const typeVisibility = { trunk: true, primary: true, secondary: true };

// Leaflet 内置 Canvas Overlay 的工具类
class CanvasOverlay {
  constructor(map, zIndex) {
    this.map = map;
    this.canvas = document.createElement('canvas');
    this.canvas.style.position = 'absolute';
    this.canvas.style.top = '0';
    this.canvas.style.left = '0';
    this.canvas.style.pointerEvents = 'none';
    this.canvas.style.zIndex = zIndex;
    map.getPanes().overlayPane.appendChild(this.canvas);
    this.ctx = this.canvas.getContext('2d');
    map.on('moveend zoomend resize', () => this.resize());
    this.resize();
  }

  resize() {
    const size = this.map.getSize();
    this.canvas.width  = size.x;
    this.canvas.height = size.y;
    this.canvas.style.width  = size.x + 'px';
    this.canvas.style.height = size.y + 'px';
  }

  // 将地理坐标转为 canvas 像素坐标
  latLngToPoint(lat, lng) {
    const pt = this.map.latLngToContainerPoint([lat, lng]);
    return { x: pt.x, y: pt.y };
  }

  clear() {
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
  }
}

let heatOverlay   = null;
let vehicleOverlay = null;

function initMap() {
  mapInstance = L.map('mapEl', {
    center: [30.5798, 104.0732],
    zoom: 14,
    zoomControl: true,
    attributionControl: false
  });

  // 暗色底图
  L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
    subdomains: 'abcd',
    maxZoom: 19
  }).addTo(mapInstance);

  // 去掉 Leaflet 默认版权角标（创建时已设 attributionControl:false，此处做双保险）
  if (mapInstance.attributionControl) mapInstance.attributionControl.remove();

  heatOverlay    = new CanvasOverlay(mapInstance, '405');
  vehicleOverlay = new CanvasOverlay(mapInstance, '406');

  heatCanvas   = heatOverlay.canvas;
  vehicleCanvas = vehicleOverlay.canvas;
  heatCtx       = heatOverlay.ctx;
  vehicleCtx    = vehicleOverlay.ctx;

  // 地图瓦片加载后再绘路网（避免闪烁）
  mapInstance.once('load', () => {
    loadNetworkLayer();
    drawHeatmap(currentPeriodId);
  });
  // 瓦片不一定触发 load，延迟兜底
  setTimeout(() => {
    loadNetworkLayer();
    drawHeatmap(currentPeriodId);
  }, 400);

  mapInstance.on('moveend zoomend', () => {
    drawHeatmap(currentPeriodId);
  });
}

// 加载路网 GeoJSON 图层
function loadNetworkLayer(geojson) {
  if (networkLayer) {
    mapInstance.removeLayer(networkLayer);
    networkLayer = null;
  }

  const data = geojson || buildNetworkGeoJSON();

  networkLayer = L.geoJSON(data, {
    filter: feature => typeVisibility[feature.properties.type] !== false,
    style: feature => {
      const props = feature.properties;
      const period = FLOW_DATA.periods.find(p => p.id === currentPeriodId);
      let color = ROAD_COLORS[props.type] || '#64748b';
      let weight = props.type === 'trunk' ? 5 : props.type === 'primary' ? 4 : 3;

      if (period && period.flows[props.id]) {
        const flow = period.flows[props.id];
        const vc   = flow.volume / props.capacity;
        color  = getVCColor(vc);
        // showHeatmap 为流量模式时用V/C颜色；否则用路段类型颜色
      }

      return {
        color:   showHeatmap ? color : ROAD_COLORS[props.type] || '#64748b',
        weight,
        opacity: 0.85,
        lineCap: 'round',
        lineJoin: 'round'
      };
    },
    onEachFeature: (feature, layer) => {
      layer.on('click', e => showSegmentPopup(feature.properties, e.latlng));
    }
  }).addTo(mapInstance);

  // 添加交叉口标记
  addIntersectionMarkers();
}

function addIntersectionMarkers() {
  INTERSECTIONS.forEach(j => {
    const icon = L.divIcon({
      className: '',
      html: `<div style="width:10px;height:10px;border-radius:50%;background:#1a56db;border:2px solid #3b82f6;box-shadow:0 0 8px rgba(26,86,219,0.6);cursor:pointer;" title="${j.name}"></div>`,
      iconSize: [10, 10],
      iconAnchor: [5, 5]
    });
    const marker = L.marker([j.lat, j.lng], { icon }).addTo(mapInstance);
    marker.on('click', () => showIntersectionDetail(j.id));
  });
}

// 路段属性弹窗
function showSegmentPopup(props, latlng) {
  const period = FLOW_DATA.periods.find(p => p.id === currentPeriodId);
  const flow   = period && period.flows[props.id];
  const vc     = flow ? (flow.volume / props.capacity).toFixed(2) : '-';
  const vcNum  = flow ? flow.volume / props.capacity : 0;
  const vcColor = getVCColor(vcNum);

  const typeNames = { trunk:'主干道', primary:'次干道', secondary:'支路' };
  const content = `
    <div class="seg-popup">
      <div class="name">${props.name}</div>
      <div class="props">
        <span class="prop-key">道路等级</span><span class="prop-val">${typeNames[props.type] || props.type}</span>
        <span class="prop-key">车道数</span><span class="prop-val">${props.lanes} 车道</span>
        <span class="prop-key">限制速度</span><span class="prop-val">${props.speedLimit} km/h</span>
        <span class="prop-key">通行能力</span><span class="prop-val">${props.capacity} 辆/h</span>
        <span class="prop-key">路段长度</span><span class="prop-val">${props.length} m</span>
        ${flow ? `<span class="prop-key">当前流量</span><span class="prop-val">${flow.volume} 辆/h</span>
        <span class="prop-key">平均速度</span><span class="prop-val">${flow.speed} km/h</span>
        <span class="prop-key">饱和度</span><span class="prop-val" style="color:${vcColor}">${vc}</span>` : ''}
      </div>
      ${flow ? `<div class="vc-bar"><div class="vc-fill" style="width:${Math.min(100,vcNum*100)}%;background:${vcColor}"></div></div>` : ''}
    </div>`;

  L.popup({ className: '', maxWidth: 260 }).setLatLng(latlng).setContent(content).openOn(mapInstance);
}

// 热力图绘制（基于 Canvas）
function drawHeatmap(periodId) {
  if (!heatCtx || !mapInstance) return;
  heatOverlay.clear();
  if (!showHeatmap) return;

  const period = FLOW_DATA.periods.find(p => p.id === periodId);
  if (!period) return;

  const nodeMap = {};
  INTERSECTIONS.forEach(j => { nodeMap[j.id] = j; });

  // 沿每条路段采样点，叠加高斯核
  const points = [];
  SEGMENTS.forEach(seg => {
    const flow = period.flows[seg.id];
    if (!flow) return;
    const fromNode = nodeMap[seg.from];
    const toNode   = nodeMap[seg.to];
    if (!fromNode || !toNode) return;

    const vc       = flow.volume / seg.capacity;
    const intensity = Math.min(1, vc * 1.2); // 饱和度越高热度越深

    // 沿线段均匀采样 5 个点
    for (let t = 0; t <= 1; t += 0.25) {
      const lat = fromNode.lat + (toNode.lat - fromNode.lat) * t;
      const lng = fromNode.lng + (toNode.lng - fromNode.lng) * t;
      const pt  = heatOverlay.latLngToPoint(lat, lng);
      points.push({ x: pt.x, y: pt.y, intensity });
    }
  });

  // 绘制高斯热力核
  const r = 40; // 核半径（像素）
  for (const pt of points) {
    const grad = heatCtx.createRadialGradient(pt.x, pt.y, 0, pt.x, pt.y, r);
    const alpha = pt.intensity * 0.55;
    // 颜色根据强度插值：蓝→绿→黄→红
    const col = heatIntensityColor(pt.intensity, alpha);
    grad.addColorStop(0,   col.center);
    grad.addColorStop(0.5, col.mid);
    grad.addColorStop(1,   'rgba(0,0,0,0)');
    heatCtx.fillStyle = grad;
    heatCtx.beginPath();
    heatCtx.arc(pt.x, pt.y, r, 0, Math.PI * 2);
    heatCtx.fill();
  }
}

// 热力颜色插值
function heatIntensityColor(t, alpha) {
  // 0=蓝，0.5=黄，1=红
  let r, g, b;
  if (t < 0.4) {
    const f = t / 0.4;
    r = Math.round(0   + 220 * f);
    g = Math.round(100 + 120 * f);
    b = Math.round(200 - 100 * f);
  } else if (t < 0.7) {
    const f = (t - 0.4) / 0.3;
    r = Math.round(220 + 35 * f);
    g = Math.round(220 - 80 * f);
    b = Math.round(100 - 80 * f);
  } else {
    const f = (t - 0.7) / 0.3;
    r = Math.round(255);
    g = Math.round(140 - 140 * f);
    b = Math.round(20  -  20 * f);
  }
  const a2 = Math.max(0, alpha - 0.1);
  return {
    center: `rgba(${r},${g},${b},${alpha})`,
    mid:    `rgba(${r},${g},${b},${a2})`
  };
}

// 车辆动画绘制
function drawVehicles(positions) {
  if (!vehicleCtx || !mapInstance) return;
  vehicleOverlay.clear();
  if (!showVehicles || !positions || !positions.length) return;

  const ctx = vehicleCtx;
  for (const v of positions) {
    const pt = vehicleOverlay.latLngToPoint(v.lat, v.lng);
    ctx.save();
    ctx.translate(pt.x, pt.y);
    ctx.rotate(v.angle);
    // 绘制三角形（箭头方向）
    ctx.beginPath();
    ctx.moveTo(0, -5);
    ctx.lineTo(3, 3);
    ctx.lineTo(-3, 3);
    ctx.closePath();
    ctx.fillStyle = v.color;
    ctx.shadowBlur  = 4;
    ctx.shadowColor = v.color;
    ctx.fill();
    ctx.restore();
  }
}

// 重新渲染路网颜色
function refreshNetworkColors() {
  loadNetworkLayer();
}

// 切换热力图显示
function toggleHeatmap(show) {
  showHeatmap = show;
  if (show) drawHeatmap(currentPeriodId);
  else heatOverlay && heatOverlay.clear();
  refreshNetworkColors();
}

// 切换车辆显示
function toggleVehicles(show) {
  showVehicles = show;
  if (!show) vehicleOverlay && vehicleOverlay.clear();
}

// 设置当前时段
function setPeriod(periodId) {
  currentPeriodId = periodId;
  drawHeatmap(periodId);
  refreshNetworkColors();
}

// 导入外部GeoJSON
function importGeoJSON(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = e => {
      try {
        const data = JSON.parse(e.target.result);
        loadNetworkLayer(data);
        resolve(data);
      } catch (err) {
        reject(err);
      }
    };
    reader.readAsText(file);
  });
}

// 截图当前地图区域
function captureMapScreenshot() {
  // 合并地图 tiles canvas + overlay canvas
  const mapEl = document.getElementById('mapEl');
  const tileCanvas = mapEl.querySelector('.leaflet-layer canvas');
  const w = heatCanvas.width;
  const h = heatCanvas.height;
  const out = document.createElement('canvas');
  out.width = w;
  out.height = h;
  const ctx2 = out.getContext('2d');
  ctx2.fillStyle = '#070d1a';
  ctx2.fillRect(0, 0, w, h);
  if (tileCanvas) ctx2.drawImage(tileCanvas, 0, 0);
  ctx2.drawImage(heatCanvas, 0, 0);
  ctx2.drawImage(vehicleCanvas, 0, 0);
  return out.toDataURL('image/png');
}
