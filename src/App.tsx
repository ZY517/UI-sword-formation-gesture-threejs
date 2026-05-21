import React, { useState, useCallback, useEffect } from 'react';
import { Canvas } from '@react-three/fiber';
import SwordFormationScene from './components/SwordFormationScene';
import ControlPanel from './components/ControlPanel';
import CameraPreview from './components/CameraPreview';
import GestureController from './components/GestureController';
import { useHandGesture } from './hooks/useHandGesture';
import { useSwordFormation } from './hooks/useSwordFormation';
import type { GestureType } from './utils/gestureUtils';

export default function App() {
  const formation = useSwordFormation();
  const gestureHook = useHandGesture();

  const [bloomIntensity, setBloomIntensity] = useState(1.5);
  const [trailIntensity, setTrailIntensity] = useState(0.8);
  const [starCount, setStarCount] = useState(3000);
  const [lowPerformance, setLowPerformance] = useState(false);
  const [cameraEnabled, setCameraEnabled] = useState(false);

  const {
    state,
    transitionProgress,
    params: { radius, speed, swayIntensity },
    swordCount,
    actions,
    setSwordCount,
  } = formation;

  const handleGesture = useCallback(
    (gesture: GestureType) => {
      actions.handleGesture(gesture);
    },
    [actions]
  );

  const toggleCamera = useCallback(() => {
    if (cameraEnabled) {
      gestureHook.stopCamera();
      setCameraEnabled(false);
    } else {
      gestureHook.startCamera();
      setCameraEnabled(true);
    }
  }, [cameraEnabled, gestureHook]);

  // Auto-detect mobile for low-performance mode
  useEffect(() => {
    const check = () => {
      if (window.innerWidth < 768 || 'ontouchstart' in window) {
        setLowPerformance(true);
      }
    };
    check();
  }, []);

  return (
    <div className="app-container">
      {/* 3D Scene */}
      <div className="canvas-container">
        <Canvas
          camera={{ position: [0, 5, 15], fov: 60, near: 0.1, far: 200 }}
          gl={{
            antialias: !lowPerformance,
            powerPreference: lowPerformance ? 'low-power' : 'high-performance',
          }}
          dpr={lowPerformance ? [1, 1.5] : [1, 2]}
        >
          <SwordFormationScene
            state={state}
            transitionProgress={transitionProgress}
            swordCount={swordCount}
            formationRadius={radius}
            rotationSpeed={speed}
            swayIntensity={swayIntensity}
            bloomIntensity={bloomIntensity}
            trailIntensity={trailIntensity}
            starCount={starCount}
            lowPerformance={lowPerformance}
          />
        </Canvas>
      </div>

      {/* Gesture Controller (invisible) */}
      {cameraEnabled && (
        <GestureController gesture={gestureHook} onGesture={handleGesture} />
      )}

      {/* Camera Preview */}
      <CameraPreview
        landmarks={gestureHook.landmarks}
        isCameraReady={cameraEnabled && gestureHook.isCameraReady}
        isTracking={gestureHook.isTracking}
        stream={null}
      />

      {/* Control Panel */}
      <ControlPanel
        swordCount={swordCount}
        formationRadius={radius}
        speed={speed}
        state={state}
        gesture={gestureHook.gesture}
        isCameraReady={cameraEnabled && gestureHook.isCameraReady}
        isTracking={gestureHook.isTracking}
        onSwordCountChange={setSwordCount}
        onRadiusChange={actions.setRadius}
        onSpeedChange={actions.setSpeed}
        onBloomChange={setBloomIntensity}
        onTrailChange={setTrailIntensity}
        onParticleChange={setStarCount}
        onConverge={actions.converge}
        onDiffuse={actions.diffuse}
        onUltimate={actions.triggerUltimate}
        onShield={actions.shield}
        onReset={actions.reset}
        onToggleCamera={toggleCamera}
        bloomIntensity={bloomIntensity}
        trailIntensity={trailIntensity}
        starCount={starCount}
        lowPerformance={lowPerformance}
        onLowPerformanceChange={setLowPerformance}
      />
    </div>
  );
}
