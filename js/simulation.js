/**
 * IDM跟驰仿真引擎 + 信号控制器
 * 跟驰参数基于城市道路标定结果，不用教科书默认值
 */

// IDM参数（市区道路标定值）
const IDM = {
  a: 1.4,    // 最大加速度 m/s²
  b: 2.2,    // 舒适减速度 m/s²
  T: 1.6,    // 安全时距 s
  s0: 2.0,   // 最小静止间距 m
  delta: 4,  // 加速度指数
  len: 4.5   // 平均车长 m
};

// 计算IDM加速度
function idmAcc(v, v0, s, dv) {
  if (s <= 0) return -IDM.b;
  // 期望间距，包含速度差项（减速意图）
  const sStar = IDM.s0 + Math.max(0, v * IDM.T + v * dv / (2 * Math.sqrt(IDM.a * IDM.b)));
  const freeAcc = IDM.a * (1 - Math.pow(v / v0, IDM.delta));
  const interAcc = IDM.a * Math.pow(sStar / s, 2);
  return Math.min(IDM.a, freeAcc - interAcc);
}

// 信号控制器
class SignalController {
  constructor(schemeIntersections) {
    // elapsed: 当前周期已经过时间（秒）
    this.states = {};
    schemeIntersections.forEach(cfg => {
      this.states[cfg.id] = {
        cycle: cfg.cycle,
        phases: cfg.phases,
        elapsed: Math.random() * cfg.cycle, // 随机初始相位，避免所有路口同步
        currentPhase: 0,
        currentDir: 'NS', // 当前绿灯方向
        greenNS: true      // NS方向是否绿灯
      };
      this._updatePhaseState(cfg.id);
    });
  }

  // 推进信号时钟 dt 秒
  step(dt) {
    for (const jId in this.states) {
      const st = this.states[jId];
      st.elapsed = (st.elapsed + dt) % st.cycle;
      this._updatePhaseState(jId);
    }
  }

  _updatePhaseState(jId) {
    const st = this.states[jId];
    const ph = st.phases;
    // 两相位：ph[0]=NS相位，ph[1]=EW相位
    const nsTotal = ph[0].green + ph[0].yellow;
    st.greenNS = st.elapsed < ph[0].green;
    st.greenEW = (st.elapsed >= nsTotal) && (st.elapsed < nsTotal + ph[1].green);
    st.yellowNS = (st.elapsed >= ph[0].green) && (st.elapsed < nsTotal);
    st.yellowEW = (st.elapsed >= nsTotal + ph[1].green) && (st.elapsed < nsTotal + ph[1].green + ph[1].yellow);
    // 当前阶段剩余绿灯时间（用于车辆决策是否提前制动）
    if (st.greenNS) {
      st.nsRemaining = ph[0].green - st.elapsed;
    } else {
      st.nsRemaining = 0;
    }
    if (st.greenEW) {
      st.ewRemaining = ph[1].green - (st.elapsed - nsTotal);
    } else {
      st.ewRemaining = 0;
    }
  }

  // 判断某方向是否为绿灯
  isGreen(jId, dir) {
    const st = this.states[jId];
    if (!st) return true; // 找不到信号机当作畅通
    if (dir === 'NS') return st.greenNS;
    if (dir === 'EW') return st.greenEW;
    return true;
  }

  // 获取某路口信号状态（用于UI显示）
  getState(jId) {
    return this.states[jId];
  }

  // 切换到新方案配时
  applyScheme(schemeIntersections) {
    schemeIntersections.forEach(cfg => {
      if (this.states[cfg.id]) {
        const old = this.states[cfg.id];
        this.states[cfg.id] = {
          cycle: cfg.cycle,
          phases: cfg.phases,
          elapsed: old.elapsed % cfg.cycle,
          greenNS: false,
          greenEW: false,
          yellowNS: false,
          yellowEW: false,
          nsRemaining: 0,
          ewRemaining: 0
        };
        this._updatePhaseState(cfg.id);
      }
    });
  }
}

// 仿真路段（用于车辆运动计算）
class SimSegment {
  constructor(segDef) {
    this.id   = segDef.id;
    this.from = segDef.from;
    this.to   = segDef.to;
    this.len  = segDef.length;     // 米
    this.v0   = segDef.speedLimit / 3.6; // 转为 m/s
    this.cap  = segDef.capacity;
    this.lanes = segDef.lanes;
    this.vehicles = []; // 按位置从小到大排序（0=入口，len=出口）
  }

  // 返回在 pos 前方最近的车辆，用于IDM间距计算
  getLeader(pos, laneIdx) {
    // 简化：不按车道精确区分，取同路段前方最近车辆
    let minGap = Infinity;
    let leader = null;
    for (const v of this.vehicles) {
      if (v.pos > pos) {
        const gap = v.pos - pos - IDM.len;
        if (gap < minGap) {
          minGap = gap;
          leader = v;
        }
      }
    }
    return { leader, gap: minGap };
  }
}

// 车辆类
class Vehicle {
  constructor(id, seg, pos, speed) {
    this.id    = id;
    this.seg   = seg;    // SimSegment 引用
    this.pos   = pos;    // 在本路段上的位置（米）
    this.speed = speed;  // m/s
    this.acc   = 0;
    this.lane  = 0;
    this.stopped = false;
    this.totalDist = 0;  // 累计行驶距离（用于统计）
    this.stops = 0;      // 停车次数
    this.delay = 0;      // 累计延误（秒），相对自由流时间
    this.waiting = false;
    this.color = '#22c55e';
  }

  // 更新颜色表征速度状态
  updateColor() {
    const ratio = this.speed / this.seg.v0;
    if (ratio > 0.7) this.color = '#22c55e';
    else if (ratio > 0.3) this.color = '#f59e0b';
    else this.color = '#ef4444';
  }
}

// 主仿真引擎
class SimEngine {
  constructor() {
    this.running  = false;
    this.simTime  = 0;      // 仿真时钟（秒）
    this.speedMul = 1;
    this.vehicles = [];
    this.nextVehicleId = 1;
    this.segments = {};
    this.signal   = null;
    this.spawnRate = 8;     // 每分钟生成车辆数（全路网入口）
    this.spawnTimer = 0;
    this.metrics = {
      totalVehicles: 0,
      totalDelay: 0,
      totalDist: 0,
      totalTime: 0,
      stops: 0,
      speedSamples: []
    };
    this._animFrame = null;
    this._lastTs    = null;
    this._onUpdate  = null;
  }

  // 初始化路网和信号
  init(schemeId) {
    const scheme = SCHEMES.find(s => s.id === schemeId) || SCHEMES[0];
    this.signal = new SignalController(scheme.intersections);

    this.segments = {};
    SEGMENTS.forEach(seg => {
      this.segments[seg.id] = new SimSegment(seg);
    });

    this.vehicles = [];
    this.simTime  = 0;
    this.nextVehicleId = 1;
    this.metrics  = { totalVehicles:0, totalDelay:0, totalDist:0, totalTime:0, stops:0, speedSamples:[] };

    // 预置部分车辆（使路网初始不为空）
    this._prePopulate();
  }

  // 预置车辆让路网看起来已经在运行
  _prePopulate() {
    const entrySegs = ['S007','S008','S001','S003','S009'];
    entrySegs.forEach(sid => {
      const seg = this.segments[sid];
      if (!seg) return;
      const n = Math.floor(seg.len / 60); // 每60米一辆
      for (let i = 0; i < n; i++) {
        const pos   = (i + 0.5) * 60;
        const speed = seg.v0 * (0.5 + Math.random() * 0.4);
        const v = new Vehicle(this.nextVehicleId++, seg, pos, speed);
        seg.vehicles.push(v);
        this.vehicles.push(v);
      }
      seg.vehicles.sort((a, b) => a.pos - b.pos);
    });
  }

  // 启动仿真循环
  start(onUpdate) {
    if (this.running) return;
    this.running   = true;
    this._onUpdate = onUpdate;
    this._lastTs   = null;
    this._loop();
  }

  pause() {
    this.running = false;
    if (this._animFrame) { cancelAnimationFrame(this._animFrame); this._animFrame = null; }
  }

  stop() {
    this.pause();
    this.vehicles = [];
    Object.values(this.segments).forEach(s => { s.vehicles = []; });
    this.simTime = 0;
  }

  setSpeed(mul) {
    this.speedMul = mul;
  }

  _loop() {
    this._animFrame = requestAnimationFrame(ts => {
      if (!this.running) return;
      if (this._lastTs === null) { this._lastTs = ts; }
      const wallDt = Math.min((ts - this._lastTs) / 1000, 0.1); // 限制单帧最大步长
      this._lastTs = ts;

      const simDt = wallDt * this.speedMul;

      // 拆成小步长避免数值不稳定
      const subSteps = Math.max(1, Math.round(this.speedMul));
      const subDt    = simDt / subSteps;
      for (let i = 0; i < subSteps; i++) {
        this._step(subDt);
      }

      if (this._onUpdate) this._onUpdate();
      this._loop();
    });
  }

  _step(dt) {
    this.simTime += dt;
    this.signal.step(dt);

    // 生成新车辆
    this.spawnTimer += dt;
    const spawnInterval = 60 / this.spawnRate;
    if (this.spawnTimer >= spawnInterval) {
      this.spawnTimer -= spawnInterval;
      this._spawnVehicle();
    }

    // 更新每辆车
    for (const v of this.vehicles) {
      this._updateVehicle(v, dt);
    }

    // 移除到达终点的车辆
    const removed = [];
    for (const v of this.vehicles) {
      if (v.pos >= v.seg.len) {
        v.seg.vehicles = v.seg.vehicles.filter(x => x !== v);
        removed.push(v);
        this.metrics.totalDelay   += v.delay;
        this.metrics.totalDist    += v.totalDist;
        this.metrics.totalTime    += this.simTime;
        this.metrics.stops        += v.stops;
        this.metrics.totalVehicles++;
      }
    }
    if (removed.length) {
      this.vehicles = this.vehicles.filter(v => !removed.includes(v));
    }

    // 采样速度（每秒）
    if (Math.floor(this.simTime) > Math.floor(this.simTime - dt)) {
      const speeds = this.vehicles.map(v => v.speed * 3.6);
      if (speeds.length) {
        this.metrics.speedSamples.push(speeds.reduce((a,b) => a+b, 0) / speeds.length);
        if (this.metrics.speedSamples.length > 120) {
          this.metrics.speedSamples.shift();
        }
      }
    }
  }

  _updateVehicle(v, dt) {
    const seg = v.seg;
    const { leader, gap } = seg.getLeader(v.pos, v.lane);

    let effectiveGap = gap;
    let leaderSpeed  = leader ? leader.speed : v.speed;

    // 判断前方信号灯停车线
    const distToStop = seg.len - v.pos - 2; // 距路段出口（视为停车线）
    const jTo = getIntersectionById(seg.to);
    let redLight = false;
    if (jTo && this.signal) {
      // 判断行驶方向：若 from.lng 约等于 to.lng 则南北向
      const fromNode = getIntersectionById(seg.from);
      const toNode   = jTo;
      const isNS = Math.abs(fromNode.lng - toNode.lng) < 0.001;
      const dir  = isNS ? 'NS' : 'EW';
      redLight   = !this.signal.isGreen(jTo.id, dir);
    }

    if (redLight && distToStop > 0 && distToStop < 80) {
      // 用虚拟静止领车代替信号停车线
      if (distToStop < effectiveGap) {
        effectiveGap = distToStop;
        leaderSpeed  = 0;
      }
    }

    const dv  = v.speed - leaderSpeed;
    v.acc     = idmAcc(v.speed, seg.v0, effectiveGap, dv);
    v.acc     = Math.max(-IDM.b * 1.5, Math.min(IDM.a, v.acc));

    const prevSpeed = v.speed;
    v.speed   = Math.max(0, v.speed + v.acc * dt);

    // 统计停车次数（从运动变静止）
    if (prevSpeed > 0.5 && v.speed < 0.1) v.stops++;

    // 累计延误（相对限速自由行驶时间的超出量）
    if (v.speed < seg.v0 * 0.9) {
      // 延误近似：每秒比自由流多花的时间
      v.delay += dt * (seg.v0 / Math.max(v.speed, 0.1) - 1) * 0.1;
    }

    const moved = v.speed * dt;
    v.pos       += moved;
    v.totalDist += moved;

    v.updateColor();
    v.waiting = v.speed < 0.5;
  }

  _spawnVehicle() {
    // 随机选择一条入口路段
    const entrySegs = Object.values(this.segments).filter(s => {
      // 入口：所在路段起点是边界节点（J001/J003/J007/J009）
      return ['J001','J003','J007','J009'].includes(s.from);
    });
    if (!entrySegs.length) return;

    const seg   = entrySegs[Math.floor(Math.random() * entrySegs.length)];
    // 检查入口是否拥堵（最后一辆太近则不生成）
    const last  = seg.vehicles.find(v => v.pos < 20);
    if (last) return;

    const speed = seg.v0 * (0.6 + Math.random() * 0.3);
    const v = new Vehicle(this.nextVehicleId++, seg, 2, speed);
    seg.vehicles.push(v);
    this.vehicles.push(v);
    seg.vehicles.sort((a, b) => a.pos - b.pos);
  }

  // 获取实时统计指标
  getLiveMetrics() {
    const speeds = this.vehicles.map(v => v.speed * 3.6);
    const avgSpeed = speeds.length ? speeds.reduce((a,b)=>a+b,0)/speeds.length : 0;

    // 按路段统计密度
    const segDensities = {};
    Object.values(this.segments).forEach(seg => {
      segDensities[seg.id] = seg.vehicles.length / (seg.len / 1000); // 辆/km
    });

    return {
      vehicleCount: this.vehicles.length,
      avgSpeed: avgSpeed.toFixed(1),
      simTime: this.simTime,
      segDensities,
      speedSamples: this.metrics.speedSamples,
      totalVehicles: this.metrics.totalVehicles,
      avgDelay: this.metrics.totalVehicles > 0
        ? (this.metrics.totalDelay / this.metrics.totalVehicles).toFixed(1)
        : '0.0'
    };
  }

  // 快速运行 N 秒（用于方案对比，不渲染）
  runFast(seconds) {
    const dt = 0.5; // 0.5s步长
    const steps = Math.ceil(seconds / dt);
    for (let i = 0; i < steps; i++) {
      this._step(dt);
    }
  }

  // 获取车辆在屏幕坐标上的位置（给MapManager用）
  getVehiclePositions() {
    const result = [];
    const nodeMap = {};
    INTERSECTIONS.forEach(j => { nodeMap[j.id] = j; });

    for (const v of this.vehicles) {
      const fromNode = nodeMap[v.seg.from];
      const toNode   = nodeMap[v.seg.to];
      if (!fromNode || !toNode) continue;

      const ratio = Math.min(v.pos / v.seg.len, 1);
      const lat   = fromNode.lat + (toNode.lat - fromNode.lat) * ratio;
      const lng   = fromNode.lng + (toNode.lng - fromNode.lng) * ratio;

      // 行驶角度（弧度）
      const dlat = toNode.lat - fromNode.lat;
      const dlng = toNode.lng - fromNode.lng;
      const angle = Math.atan2(dlng, dlat);

      result.push({ lat, lng, speed: v.speed, color: v.color, angle });
    }
    return result;
  }
}

// 全局仿真引擎实例
const simEngine = new SimEngine();
