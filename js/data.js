/**
 * 路网、流量、方案配置数据
 * 基于成都天府新区核心区路网体系
 */

// 交叉口节点（WGS84坐标）
const INTERSECTIONS = [
  { id:'J001', name:'天府大道/科华南路口',  lat:30.5718, lng:104.0622, cycle:100, phases:[{dir:'NS',green:48,yellow:3},{dir:'EW',green:46,yellow:3}] },
  { id:'J002', name:'天府大道/锦城大道口',  lat:30.5718, lng:104.0732, cycle: 90, phases:[{dir:'NS',green:40,yellow:3},{dir:'EW',green:44,yellow:3}] },
  { id:'J003', name:'天府大道/华府大道口',  lat:30.5718, lng:104.0845, cycle: 90, phases:[{dir:'NS',green:42,yellow:3},{dir:'EW',green:42,yellow:3}] },
  { id:'J004', name:'剑南大道/科华南路口',  lat:30.5798, lng:104.0622, cycle:100, phases:[{dir:'NS',green:50,yellow:3},{dir:'EW',green:44,yellow:3}] },
  { id:'J005', name:'剑南大道/天府大道口',  lat:30.5798, lng:104.0732, cycle:120, phases:[{dir:'NS',green:55,yellow:3},{dir:'EW',green:59,yellow:3}] },
  { id:'J006', name:'剑南大道/华府大道口',  lat:30.5798, lng:104.0845, cycle:100, phases:[{dir:'NS',green:46,yellow:3},{dir:'EW',green:48,yellow:3}] },
  { id:'J007', name:'元华路/科华南路口',    lat:30.5878, lng:104.0622, cycle: 90, phases:[{dir:'NS',green:38,yellow:3},{dir:'EW',green:46,yellow:3}] },
  { id:'J008', name:'元华路/天府大道口',    lat:30.5878, lng:104.0732, cycle:100, phases:[{dir:'NS',green:44,yellow:3},{dir:'EW',green:50,yellow:3}] },
  { id:'J009', name:'元华路/华府大道口',    lat:30.5878, lng:104.0845, cycle: 90, phases:[{dir:'NS',green:40,yellow:3},{dir:'EW',green:44,yellow:3}] },
];

// 路段定义（双向，每条为单向）
const SEGMENTS = [
  // 横向路段（东西向）
  { id:'S001', name:'科华南路(天府-锦城段)', from:'J001', to:'J002', type:'primary',   lanes:3, speedLimit:50, capacity:1600, length:1148 },
  { id:'S002', name:'科华南路(锦城-华府段)', from:'J002', to:'J003', type:'primary',   lanes:3, speedLimit:50, capacity:1600, length:1137 },
  { id:'S003', name:'剑南大道(科华-天府段)', from:'J004', to:'J005', type:'trunk',     lanes:4, speedLimit:60, capacity:2000, length:1148 },
  { id:'S004', name:'剑南大道(天府-华府段)', from:'J005', to:'J006', type:'trunk',     lanes:4, speedLimit:60, capacity:2000, length:1137 },
  { id:'S005', name:'元华路(科华-天府段)',   from:'J007', to:'J008', type:'secondary', lanes:2, speedLimit:40, capacity:1000, length:1148 },
  { id:'S006', name:'元华路(天府-华府段)',   from:'J008', to:'J009', type:'secondary', lanes:2, speedLimit:40, capacity:1000, length:1137 },
  // 纵向路段（南北向）
  { id:'S007', name:'天府大道(科华-剑南段)', from:'J001', to:'J004', type:'trunk',     lanes:4, speedLimit:60, capacity:2000, length:890 },
  { id:'S008', name:'天府大道(剑南-元华段)', from:'J004', to:'J007', type:'trunk',     lanes:4, speedLimit:60, capacity:2000, length:890 },
  { id:'S009', name:'锦城大道(科华-剑南段)', from:'J002', to:'J005', type:'primary',   lanes:3, speedLimit:50, capacity:1600, length:890 },
  { id:'S010', name:'锦城大道(剑南-元华段)', from:'J005', to:'J008', type:'primary',   lanes:3, speedLimit:50, capacity:1600, length:890 },
  { id:'S011', name:'华府大道(科华-剑南段)', from:'J003', to:'J006', type:'primary',   lanes:3, speedLimit:50, capacity:1600, length:890 },
  { id:'S012', name:'华府大道(剑南-元华段)', from:'J006', to:'J009', type:'primary',   lanes:3, speedLimit:50, capacity:1600, length:890 },
  // 反向段（代表双向通行，简化处理 — 存储独立反向ID以便流量赋值）
  { id:'S101', name:'科华南路(锦城-天府段)', from:'J002', to:'J001', type:'primary',   lanes:3, speedLimit:50, capacity:1600, length:1148 },
  { id:'S102', name:'科华南路(华府-锦城段)', from:'J003', to:'J002', type:'primary',   lanes:3, speedLimit:50, capacity:1600, length:1137 },
  { id:'S103', name:'剑南大道(天府-科华段)', from:'J005', to:'J004', type:'trunk',     lanes:4, speedLimit:60, capacity:2000, length:1148 },
  { id:'S104', name:'剑南大道(华府-天府段)', from:'J006', to:'J005', type:'trunk',     lanes:4, speedLimit:60, capacity:2000, length:1137 },
  { id:'S105', name:'元华路(天府-科华段)',   from:'J008', to:'J007', type:'secondary', lanes:2, speedLimit:40, capacity:1000, length:1148 },
  { id:'S106', name:'元华路(华府-天府段)',   from:'J009', to:'J008', type:'secondary', lanes:2, speedLimit:40, capacity:1000, length:1137 },
  { id:'S107', name:'天府大道(剑南-科华段)', from:'J004', to:'J001', type:'trunk',     lanes:4, speedLimit:60, capacity:2000, length:890 },
  { id:'S108', name:'天府大道(元华-剑南段)', from:'J007', to:'J004', type:'trunk',     lanes:4, speedLimit:60, capacity:2000, length:890 },
  { id:'S109', name:'锦城大道(剑南-科华段)', from:'J005', to:'J002', type:'primary',   lanes:3, speedLimit:50, capacity:1600, length:890 },
  { id:'S110', name:'锦城大道(元华-剑南段)', from:'J008', to:'J005', type:'primary',   lanes:3, speedLimit:50, capacity:1600, length:890 },
  { id:'S111', name:'华府大道(剑南-科华段)', from:'J006', to:'J003', type:'primary',   lanes:3, speedLimit:50, capacity:1600, length:890 },
  { id:'S112', name:'华府大道(元华-剑南段)', from:'J009', to:'J006', type:'primary',   lanes:3, speedLimit:50, capacity:1600, length:890 },
];

// 各时段流量数据（辆/小时，含方向）
const FLOW_DATA = {
  periods: [
    {
      id: 'peak_am',
      name: '早高峰（7:00-9:00）',
      shortName: '早高峰',
      flows: {
        S001:{volume:1380, speed:26.2, density:52.7}, S002:{volume:1240, speed:27.8, density:44.6},
        S003:{volume:1750, speed:28.5, density:61.4}, S004:{volume:1620, speed:30.2, density:53.6},
        S005:{volume: 680, speed:31.5, density:21.6}, S006:{volume: 720, speed:30.8, density:23.4},
        S007:{volume:1820, speed:27.0, density:67.4}, S008:{volume:1650, speed:28.6, density:57.7},
        S009:{volume:1450, speed:28.0, density:51.8}, S010:{volume:1380, speed:29.1, density:47.4},
        S011:{volume:1290, speed:29.5, density:43.7}, S012:{volume:1180, speed:30.4, density:38.8},
        S101:{volume: 920, speed:32.5, density:28.3}, S102:{volume: 850, speed:33.2, density:25.6},
        S103:{volume:1350, speed:31.0, density:43.5}, S104:{volume:1180, speed:32.6, density:36.2},
        S105:{volume: 540, speed:33.8, density:16.0}, S106:{volume: 580, speed:34.5, density:16.8},
        S107:{volume:1520, speed:29.8, density:51.0}, S108:{volume:1410, speed:30.5, density:46.2},
        S109:{volume:1150, speed:30.8, density:37.3}, S110:{volume:1080, speed:31.4, density:34.4},
        S111:{volume: 980, speed:31.6, density:31.0}, S112:{volume: 920, speed:32.0, density:28.8},
      }
    },
    {
      id: 'peak_pm',
      name: '晚高峰（17:00-19:00）',
      shortName: '晚高峰',
      flows: {
        S001:{volume:1460, speed:25.0, density:58.4}, S002:{volume:1350, speed:26.8, density:50.4},
        S003:{volume:1890, speed:26.0, density:72.7}, S004:{volume:1780, speed:27.5, density:64.7},
        S005:{volume: 750, speed:30.0, density:25.0}, S006:{volume: 810, speed:29.5, density:27.5},
        S007:{volume:1950, speed:25.5, density:76.5}, S008:{volume:1780, speed:27.0, density:65.9},
        S009:{volume:1580, speed:26.5, density:59.6}, S010:{volume:1490, speed:27.8, density:53.6},
        S011:{volume:1380, speed:28.0, density:49.3}, S012:{volume:1260, speed:29.0, density:43.4},
        S101:{volume:1080, speed:30.2, density:35.8}, S102:{volume:1020, speed:31.0, density:32.9},
        S103:{volume:1420, speed:29.5, density:48.1}, S104:{volume:1280, speed:31.0, density:41.3},
        S105:{volume: 620, speed:32.5, density:19.1}, S106:{volume: 680, speed:33.0, density:20.6},
        S107:{volume:1680, speed:28.0, density:60.0}, S108:{volume:1540, speed:29.2, density:52.7},
        S109:{volume:1280, speed:29.5, density:43.4}, S110:{volume:1190, speed:30.2, density:39.4},
        S111:{volume:1080, speed:30.5, density:35.4}, S112:{volume: 990, speed:31.2, density:31.7},
      }
    },
    {
      id: 'off_peak',
      name: '平峰（10:00-16:00）',
      shortName: '平峰',
      flows: {
        S001:{volume: 780, speed:38.5, density:20.3}, S002:{volume: 720, speed:39.2, density:18.4},
        S003:{volume: 980, speed:41.0, density:23.9}, S004:{volume: 920, speed:42.5, density:21.6},
        S005:{volume: 380, speed:37.0, density:10.3}, S006:{volume: 420, speed:36.5, density:11.5},
        S007:{volume:1060, speed:40.0, density:26.5}, S008:{volume: 980, speed:41.2, density:23.8},
        S009:{volume: 840, speed:39.5, density:21.3}, S010:{volume: 790, speed:40.5, density:19.5},
        S011:{volume: 720, speed:40.8, density:17.6}, S012:{volume: 680, speed:41.5, density:16.4},
        S101:{volume: 650, speed:40.2, density:16.2}, S102:{volume: 620, speed:40.8, density:15.2},
        S103:{volume: 820, speed:42.0, density:19.5}, S104:{volume: 780, speed:43.0, density:18.1},
        S105:{volume: 310, speed:37.5, density: 8.3}, S106:{volume: 340, speed:37.0, density: 9.2},
        S107:{volume: 940, speed:41.5, density:22.7}, S108:{volume: 880, speed:42.5, density:20.7},
        S109:{volume: 760, speed:41.0, density:18.5}, S110:{volume: 720, speed:41.8, density:17.2},
        S111:{volume: 650, speed:42.0, density:15.5}, S112:{volume: 610, speed:42.5, density:14.4},
      }
    },
    {
      id: 'night',
      name: '低谷（22:00-6:00）',
      shortName: '低谷',
      flows: {
        S001:{volume: 180, speed:52.0, density: 3.5}, S002:{volume: 150, speed:53.5, density: 2.8},
        S003:{volume: 240, speed:55.0, density: 4.4}, S004:{volume: 210, speed:56.0, density: 3.8},
        S005:{volume:  80, speed:38.5, density: 2.1}, S006:{volume:  90, speed:38.0, density: 2.4},
        S007:{volume: 260, speed:54.5, density: 4.8}, S008:{volume: 230, speed:55.5, density: 4.1},
        S009:{volume: 200, speed:53.0, density: 3.8}, S010:{volume: 180, speed:54.0, density: 3.3},
        S011:{volume: 160, speed:54.5, density: 2.9}, S012:{volume: 140, speed:55.0, density: 2.5},
        S101:{volume: 140, speed:54.0, density: 2.6}, S102:{volume: 120, speed:55.0, density: 2.2},
        S103:{volume: 180, speed:56.0, density: 3.2}, S104:{volume: 160, speed:57.0, density: 2.8},
        S105:{volume:  60, speed:38.0, density: 1.6}, S106:{volume:  70, speed:37.5, density: 1.9},
        S107:{volume: 200, speed:55.5, density: 3.6}, S108:{volume: 185, speed:56.5, density: 3.3},
        S109:{volume: 165, speed:54.5, density: 3.0}, S110:{volume: 150, speed:55.5, density: 2.7},
        S111:{volume: 130, speed:55.0, density: 2.4}, S112:{volume: 120, speed:56.0, density: 2.1},
      }
    }
  ],

  // 24小时趋势（总量指数，以早高峰=100为基准）
  hourlyIndex: [12,10,8,6,7,12,48,100,88,65,55,60,58,52,58,72,88,96,80,55,40,28,20,15],

  // OD矩阵（主要区域间，单位：辆/高峰小时）
  odMatrix: {
    zones: ['天府商务区','科学城','麓湖生态城','兴隆湖区','正兴街道'],
    data: [
      [   0, 2840, 1650, 1980, 1420],
      [2640,    0, 1980, 2250, 1680],
      [1580, 1920,    0, 1460, 1050],
      [1820, 2150, 1380,    0, 1240],
      [1360, 1620, 1020, 1180,    0],
    ]
  }
};

// 方案配置数据
const SCHEMES = [
  {
    id: 'baseline',
    name: '基准方案',
    tag: 'baseline',
    desc: '现状定周期定配时方案，各交叉口独立控制，配时参数基于历史数据标定',
    intersections: JSON.parse(JSON.stringify(INTERSECTIONS.map(j => ({
      id: j.id,
      cycle: j.cycle,
      phases: JSON.parse(JSON.stringify(j.phases))
    })))),
    // 仿真结果（预先计算）
    metrics: { avgSpeed:28.6, totalDelay:18640, avgStops:2.4, avgSaturation:0.78, throughput:4280 }
  },
  {
    id: 'optA',
    name: '优化方案A：绿信比优化',
    tag: 'optimized',
    desc: '基于高峰流量调整各交叉口绿信比，主干道相位绿灯时间提高约15%，支路相位适当压缩',
    intersections: [
      { id:'J001', cycle:100, phases:[{dir:'NS',green:55,yellow:3},{dir:'EW',green:39,yellow:3}] },
      { id:'J002', cycle: 90, phases:[{dir:'NS',green:48,yellow:3},{dir:'EW',green:36,yellow:3}] },
      { id:'J003', cycle: 90, phases:[{dir:'NS',green:50,yellow:3},{dir:'EW',green:34,yellow:3}] },
      { id:'J004', cycle:100, phases:[{dir:'NS',green:58,yellow:3},{dir:'EW',green:36,yellow:3}] },
      { id:'J005', cycle:120, phases:[{dir:'NS',green:65,yellow:3},{dir:'EW',green:49,yellow:3}] },
      { id:'J006', cycle:100, phases:[{dir:'NS',green:56,yellow:3},{dir:'EW',green:38,yellow:3}] },
      { id:'J007', cycle: 90, phases:[{dir:'NS',green:45,yellow:3},{dir:'EW',green:39,yellow:3}] },
      { id:'J008', cycle:100, phases:[{dir:'NS',green:52,yellow:3},{dir:'EW',green:42,yellow:3}] },
      { id:'J009', cycle: 90, phases:[{dir:'NS',green:46,yellow:3},{dir:'EW',green:38,yellow:3}] },
    ],
    metrics: { avgSpeed:31.8, totalDelay:14250, avgStops:1.9, avgSaturation:0.70, throughput:4680 }
  },
  {
    id: 'optB',
    name: '优化方案B：绿波协调',
    tag: 'wave',
    desc: '以天府大道（J001→J004→J007）为主线实施绿波协调，协调车速50km/h，兼顾垂直道路适当优化',
    intersections: [
      { id:'J001', cycle:100, phases:[{dir:'NS',green:52,yellow:3},{dir:'EW',green:42,yellow:3}] },
      { id:'J002', cycle: 90, phases:[{dir:'NS',green:44,yellow:3},{dir:'EW',green:40,yellow:3}] },
      { id:'J003', cycle: 90, phases:[{dir:'NS',green:46,yellow:3},{dir:'EW',green:38,yellow:3}] },
      { id:'J004', cycle:100, phases:[{dir:'NS',green:52,yellow:3},{dir:'EW',green:42,yellow:3}] },
      { id:'J005', cycle:120, phases:[{dir:'NS',green:60,yellow:3},{dir:'EW',green:54,yellow:3}] },
      { id:'J006', cycle:100, phases:[{dir:'NS',green:50,yellow:3},{dir:'EW',green:44,yellow:3}] },
      { id:'J007', cycle: 90, phases:[{dir:'NS',green:42,yellow:3},{dir:'EW',green:42,yellow:3}] },
      { id:'J008', cycle:100, phases:[{dir:'NS',green:46,yellow:3},{dir:'EW',green:48,yellow:3}] },
      { id:'J009', cycle: 90, phases:[{dir:'NS',green:42,yellow:3},{dir:'EW',green:42,yellow:3}] },
    ],
    metrics: { avgSpeed:33.5, totalDelay:12180, avgStops:1.6, avgSaturation:0.66, throughput:4920 }
  }
];

// 用于在地图上绘制的路段 GeoJSON（根据交叉口坐标生成线型几何）
function buildNetworkGeoJSON() {
  const nodeMap = {};
  INTERSECTIONS.forEach(j => { nodeMap[j.id] = j; });

  const features = SEGMENTS.map(seg => {
    const fromNode = nodeMap[seg.from];
    const toNode   = nodeMap[seg.to];
    if (!fromNode || !toNode) return null;
    return {
      type: 'Feature',
      properties: {
        id: seg.id,
        name: seg.name,
        type: seg.type,
        lanes: seg.lanes,
        speedLimit: seg.speedLimit,
        capacity: seg.capacity,
        length: seg.length,
        from: seg.from,
        to: seg.to
      },
      geometry: {
        type: 'LineString',
        // GeoJSON 坐标为 [lng, lat]
        coordinates: [[fromNode.lng, fromNode.lat], [toNode.lng, toNode.lat]]
      }
    };
  }).filter(Boolean);

  return { type: 'FeatureCollection', features };
}

// 路段类型颜色映射
const ROAD_COLORS = {
  trunk:     '#f97316',
  primary:   '#3b82f6',
  secondary: '#22c55e',
  tertiary:  '#64748b'
};

// 路段流量 V/C 颜色
function getVCColor(vc) {
  if (vc <= 0.6) return '#22c55e';
  if (vc <= 0.7) return '#86efac';
  if (vc <= 0.8) return '#f59e0b';
  if (vc <= 0.9) return '#f97316';
  return '#ef4444';
}

// 按段ID查找段
function getSegmentById(id) {
  return SEGMENTS.find(s => s.id === id);
}

// 按交叉口ID查找
function getIntersectionById(id) {
  return INTERSECTIONS.find(j => j.id === id);
}
