import React, { useState, useEffect } from 'react';
import type { FormationState } from '../hooks/useSwordFormation';
import type { GestureType } from '../utils/gestureUtils';

const GESTURE_LABELS: Record<string, string> = {
  NONE: '无',
  OPEN_PALM: '张开手掌',
  FIST: '握拳',
  POINT: '食指点出',
  SWIPE_LEFT: '左滑',
  SWIPE_RIGHT: '右滑',
  TWO_HANDS_OPEN: '双手张开',
  TWO_HANDS_CLOSE: '双手合拢',
};

interface ControlPanelProps {
  swordCount: number;
  formationRadius: number;
  speed: number;
  state: FormationState;
  gesture: GestureType;
  isCameraReady: boolean;
  isTracking: boolean;
  onSwordCountChange: (n: number) => void;
  onRadiusChange: (r: number) => void;
  onSpeedChange: (s: number) => void;
  onBloomChange: (b: number) => void;
  onTrailChange: (t: number) => void;
  onParticleChange: (p: number) => void;
  onConverge: () => void;
  onDiffuse: () => void;
  onUltimate: () => void;
  onShield: () => void;
  onReset: () => void;
  onToggleCamera: () => void;
  bloomIntensity: number;
  trailIntensity: number;
  starCount: number;
  lowPerformance: boolean;
  onLowPerformanceChange: (v: boolean) => void;
}

const STATE_LABELS: Record<string, string> = {
  orbit: '剑阵运行',
  converging: '聚合中...',
  diffusing: '扩散中...',
  ultimate: '万剑齐发!',
  shielding: '护体剑盾',
  maxburst: '最大爆发!',
};

export default function ControlPanel({
  swordCount,
  formationRadius,
  speed,
  state,
  gesture,
  isCameraReady,
  isTracking,
  onSwordCountChange,
  onRadiusChange,
  onSpeedChange,
  onBloomChange,
  onTrailChange,
  onParticleChange,
  onConverge,
  onDiffuse,
  onUltimate,
  onShield,
  onReset,
  onToggleCamera,
  bloomIntensity,
  trailIntensity,
  starCount,
  lowPerformance,
  onLowPerformanceChange,
}: ControlPanelProps) {
  const [fps, setFps] = useState(60);
  const [collapsed, setCollapsed] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    setIsMobile(window.innerWidth < 768);
    const checkMobile = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  // FPS counter
  useEffect(() => {
    let frames = 0;
    let lastTime = performance.now();
    const tick = () => {
      frames++;
      const now = performance.now();
      if (now - lastTime >= 1000) {
        setFps(Math.round((frames * 1000) / (now - lastTime)));
        frames = 0;
        lastTime = now;
      }
      raf = requestAnimationFrame(tick);
    };
    let raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <>
      {/* FPS counter */}
      <div className="fps-counter">
        <span className="fps-value">{fps}</span>
        <span className="fps-label">FPS</span>
        <span className="state-label">{STATE_LABELS[state] || state}</span>
        {gesture !== 'NONE' && (
          <span className="gesture-label">手势: {GESTURE_LABELS[gesture]}</span>
        )}
      </div>

      {/* Instructions */}
      <div className="instructions">
        🖱 拖拽旋转 · 滚轮缩放 · 右侧面板控制
        {isMobile ? ' · 点击按钮操作' : ' · 开启摄像头手势操控'}
      </div>

      {/* Toggle collapse button */}
      <button
        className="panel-toggle"
        onClick={() => setCollapsed(!collapsed)}
      >
        {collapsed ? '◀' : '▶'}
      </button>

      {/* Control Panel */}
      <div className={`control-panel ${collapsed ? 'collapsed' : ''} ${isMobile ? 'mobile' : ''}`}>
        <h2 className="panel-title">大庚剑阵</h2>
        <p className="panel-subtitle">· 万剑归宗 ·</p>

        <div className="control-section">
          <h3>剑阵参数</h3>

          <div className="slider-group">
            <label>飞剑数量: {swordCount}</label>
            <input
              type="range"
              min={50}
              max={800}
              value={swordCount}
              onChange={(e) => onSwordCountChange(Number(e.target.value))}
            />
          </div>

          <div className="slider-group">
            <label>剑阵半径: {formationRadius.toFixed(1)}</label>
            <input
              type="range"
              min={2}
              max={20}
              step={0.5}
              value={formationRadius}
              onChange={(e) => onRadiusChange(Number(e.target.value))}
            />
          </div>

          <div className="slider-group">
            <label>旋转速度: {speed.toFixed(2)}</label>
            <input
              type="range"
              min={0.05}
              max={3}
              step={0.05}
              value={speed}
              onChange={(e) => onSpeedChange(Number(e.target.value))}
            />
          </div>
        </div>

        <div className="control-section">
          <h3>视觉特效</h3>

          <div className="slider-group">
            <label>Bloom 强度: {bloomIntensity.toFixed(1)}</label>
            <input
              type="range"
              min={0}
              max={3}
              step={0.1}
              value={bloomIntensity}
              onChange={(e) => onBloomChange(Number(e.target.value))}
            />
          </div>

          <div className="slider-group">
            <label>拖尾强度: {trailIntensity.toFixed(1)}</label>
            <input
              type="range"
              min={0}
              max={2}
              step={0.1}
              value={trailIntensity}
              onChange={(e) => onTrailChange(Number(e.target.value))}
            />
          </div>

          <div className="slider-group">
            <label>粒子数量: {starCount}</label>
            <input
              type="range"
              min={500}
              max={5000}
              step={100}
              value={starCount}
              onChange={(e) => onParticleChange(Number(e.target.value))}
            />
          </div>

          <div className="toggle-group">
            <label>
              <input
                type="checkbox"
                checked={lowPerformance}
                onChange={(e) => onLowPerformanceChange(e.target.checked)}
              />
              低配模式
            </label>
          </div>
        </div>

        <div className="control-section">
          <h3>剑诀控制</h3>

          <div className="button-grid">
            <button className="btn btn-gold" onClick={onConverge}>
              聚合
            </button>
            <button className="btn btn-cyan" onClick={onDiffuse}>
              扩散
            </button>
            <button className="btn btn-purple" onClick={onUltimate}>
              万剑齐发
            </button>
            <button className="btn btn-blue" onClick={onShield}>
              护体剑盾
            </button>
            <button className="btn btn-white" onClick={onReset}>
              重置
            </button>
            <button
              className={`btn ${isCameraReady ? 'btn-green' : 'btn-gray'}`}
              onClick={onToggleCamera}
            >
              {isCameraReady ? '关闭摄像头' : '开启摄像头'}
            </button>
          </div>
        </div>

        <div className="control-section">
          <h3>手势说明</h3>
          <ul className="gesture-list">
            <li>✋ 张开手掌 — 剑阵扩散</li>
            <li>✊ 握拳 — 剑阵聚合</li>
            <li>☝️ 食指点出 — 万剑齐发</li>
            <li>👈 左右滑动 — 旋转方向/速度</li>
            <li>🤲 双手张开 — 最大爆发</li>
            <li>🙏 双手合拢 — 护体剑盾</li>
          </ul>
        </div>

        {!isCameraReady && (
          <p className="camera-hint">
            开启摄像头可使用手势操控
          </p>
        )}
        {isCameraReady && !isTracking && (
          <p className="camera-hint tracking">
            等待手势识别...
          </p>
        )}
      </div>
    </>
  );
}
