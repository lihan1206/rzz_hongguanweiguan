/**
 * 应用入口：权限校验、模块初始化、全局状态协调
 */

// 未登录则跳回登录页
(function checkAuth() {
  if (!sessionStorage.getItem('tsis_logged')) {
    window.location.href = 'index.html';
  }
})();

// 全局状态
window.currentPeriodId  = 'peak_am';
window.currentSchemeId  = 'baseline';

// 页面加载完成后启动
document.addEventListener('DOMContentLoaded', function () {
  initUserInfo();

  // 信号机需先于地图初始化（点击交叉口时有信号标记）
  simEngine.init(window.currentSchemeId);

  initMap();

  // 地图加载完成后默认显示路网面板
  setTimeout(() => {
    switchView('network');
    updateStatusBar();
    startStatusClock();
  }, 300);

  bindToolbarEvents();
  bindGlobalShortcuts();
});

// 填充用户信息
function initUserInfo() {
  const username = sessionStorage.getItem('tsis_user') || 'admin';
  const avatarEl = document.getElementById('userAvatar');
  const nameEl   = document.getElementById('userName');
  if (avatarEl) avatarEl.textContent = username.charAt(0).toUpperCase();
  if (nameEl)   nameEl.textContent   = username;
}

// 工具栏按钮事件
function bindToolbarEvents() {
  // 方案选择下拉
  const sel = document.getElementById('schemeSelect');
  if (sel) {
    sel.addEventListener('change', function () {
      currentSchemeId = this.value;
      // 如果仿真已在运行，切换信号配时
      if (simEngine.signal) {
        const scheme = SCHEMES.find(s => s.id === currentSchemeId);
        if (scheme) simEngine.signal.applyScheme(scheme.intersections);
      }
      // 初始化仿真引擎（不启动）
      simEngine.init(currentSchemeId);
      showToast('已切换至：' + (SCHEMES.find(s=>s.id===currentSchemeId)?.name||''), 'info', 2000);
    });
  }

  // 重置地图视图
  document.getElementById('btnResetView')?.addEventListener('click', () => {
    if (mapInstance) mapInstance.setView([30.5798, 104.0732], 14);
  });

  // 定位至路网中心
  document.getElementById('btnLocate')?.addEventListener('click', () => {
    if (mapInstance) mapInstance.fitBounds([[30.570, 104.060],[30.590, 104.086]]);
  });

  // 仿真快捷按钮（工具栏）
  document.getElementById('tbSimStart')?.addEventListener('click', () => {
    switchView('simulation');
    setTimeout(onSimStart, 100);
  });

  document.getElementById('tbSimPause')?.addEventListener('click', onSimPause);
  document.getElementById('tbSimStop')?.addEventListener('click', onSimStop);
}

// 状态栏时钟
function startStatusClock() {
  function tick() {
    const el = document.getElementById('statusTime');
    if (el) el.textContent = new Date().toLocaleTimeString('zh-CN', { hour12: false });
  }
  tick();
  setInterval(tick, 1000);
}

// 状态栏坐标跟踪
function updateStatusBar() {
  if (!mapInstance) return;
  mapInstance.on('mousemove', function (e) {
    const coordEl = document.getElementById('statusCoord');
    if (coordEl) {
      coordEl.textContent = `${e.latlng.lat.toFixed(5)}, ${e.latlng.lng.toFixed(5)}`;
    }
  });
  mapInstance.on('zoomend', function () {
    const zoomEl = document.getElementById('statusZoom');
    if (zoomEl) zoomEl.textContent = 'L' + mapInstance.getZoom();
  });
}

// 键盘快捷键
function bindGlobalShortcuts() {
  document.addEventListener('keydown', function (e) {
    // ESC 关闭弹窗
    if (e.key === 'Escape') closeMicroModal();
    // 空格 暂停/继续仿真
    if (e.key === ' ' && e.target.tagName !== 'INPUT') {
      e.preventDefault();
      if (simEngine.running) onSimPause();
    }
  });
}

// 退出登录
function doLogout() {
  sessionStorage.removeItem('tsis_logged');
  sessionStorage.removeItem('tsis_user');
  simEngine.stop();
  window.location.href = 'index.html';
}

// 打开帮助
function openHelp() {
  showToast('快捷键：空格键 暂停/恢复仿真 · ESC 关闭弹窗 · 点击路段查看属性 · 点击路口查看微观动画', 'info', 5000);
}

// 全局异常捕获（防止单模块错误导致整体崩溃）
window.addEventListener('error', function (e) {
  console.error('[全局错误]', e.message, e.filename, e.lineno);
});
