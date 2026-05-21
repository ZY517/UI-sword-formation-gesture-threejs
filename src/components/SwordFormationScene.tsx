import React, { useRef, useEffect, useMemo } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { EffectComposer, Bloom, Vignette, ChromaticAberration, Noise } from '@react-three/postprocessing';
import * as THREE from 'three';
import type { FormationState } from '../hooks/useSwordFormation';
import SwordSwarm from './SwordSwarm';
import MagicCircle from './MagicCircle';
import EnergyCore from './EnergyCore';
import StarField from './StarField';

interface SwordFormationSceneProps {
  state: FormationState;
  transitionProgress: number;
  swordCount: number;
  formationRadius: number;
  rotationSpeed: number;
  swayIntensity: number;
  bloomIntensity: number;
  trailIntensity: number;
  starCount: number;
  lowPerformance: boolean;
}

export default function SwordFormationScene({
  state,
  transitionProgress,
  swordCount,
  formationRadius,
  rotationSpeed,
  swayIntensity,
  bloomIntensity,
  trailIntensity,
  starCount,
  lowPerformance,
}: SwordFormationSceneProps) {
  const { camera } = useThree();
  const bloomRef = useRef<any>(null);
  const shakeRef = useRef({ x: 0, y: 0, intensity: 0 });

  // Camera shake effect
  useFrame(() => {
    const shake = shakeRef.current;
    if (shake.intensity > 0) {
      shake.x = (Math.random() - 0.5) * shake.intensity * 0.1;
      shake.y = (Math.random() - 0.5) * shake.intensity * 0.1;
      shake.intensity *= 0.95;
      if (shake.intensity < 0.001) {
        shake.intensity = 0;
        shake.x = 0;
        shake.y = 0;
      }
    }
  });

  // Trigger camera shake and effects on ultimate burst
  useEffect(() => {
    if (state === 'ultimate' && transitionProgress > 0.3 && transitionProgress < 0.35) {
      shakeRef.current.intensity = 1;
    }
    if (state === 'maxburst' && transitionProgress > 0.15 && transitionProgress < 0.25) {
      shakeRef.current.intensity = 1.5;
    }
  }, [state, transitionProgress]);

  // Update bloom + afterimage intensity
  useEffect(() => {
    if (bloomRef.current) {
      let bIntensity = bloomIntensity;
      if (state === 'ultimate') {
        bIntensity = bloomIntensity * (1 + (1 - Math.abs(transitionProgress - 0.5) * 2) * 2);
      } else if (state === 'converging') {
        bIntensity = bloomIntensity * 1.5;
      }
      bloomRef.current.intensity = bIntensity;
    }
  }, [bloomIntensity, state, transitionProgress]);

  // White flash mesh for ultimate burst
  const flashRef = useRef<THREE.Mesh>(null);
  useFrame(() => {
    if (!flashRef.current) return;
    let opacity = 0;

    if (state === 'ultimate' && transitionProgress > 0.3 && transitionProgress < 0.4) {
      const t = (transitionProgress - 0.3) / 0.1;
      opacity = Math.sin(t * Math.PI) * 0.6;
    }
    if (state === 'maxburst' && transitionProgress > 0.15 && transitionProgress < 0.25) {
      const t = (transitionProgress - 0.15) / 0.1;
      opacity = Math.sin(t * Math.PI) * 0.8;
    }

    (flashRef.current.material as THREE.MeshBasicMaterial).opacity = opacity;
  });

  const flashGeo = useMemo(() => new THREE.PlaneGeometry(100, 100), []);

  return (
    <>
      {/* Lighting */}
      <ambientLight intensity={0.1} />
      <pointLight position={[0, 0, 0]} intensity={2} color="#FF8800" distance={30} decay={1} />
      <directionalLight position={[10, 10, 10]} intensity={0.3} />

      {/* Camera controls */}
      <OrbitControls
        enablePan={false}
        minDistance={3}
        maxDistance={25}
        autoRotate={true}
        autoRotateSpeed={rotationSpeed * 0.3}
        enableDamping
        dampingFactor={0.05}
      />

      {/* Background */}
      <color attach="background" args={['#050510']} />
      <fog attach="fog" args={['#050510', 50, 100]} />

      {/* Scene elements */}
      <StarField starCount={lowPerformance ? 1000 : starCount} />

      <group position={[0, 0, 0]}>
        <EnergyCore state={state} transitionProgress={transitionProgress} />
        <MagicCircle
          radius={formationRadius}
          rotationSpeed={rotationSpeed}
          intensity={state === 'converging' ? 1.5 : state === 'ultimate' ? 2 : 1}
        />
        {!lowPerformance && (
          <SwordSwarm
            count={swordCount}
            formationRadius={formationRadius}
            rotationSpeed={rotationSpeed}
            state={state}
            transitionProgress={transitionProgress}
            swayIntensity={swayIntensity}
          />
        )}
        {lowPerformance && (
          <SwordSwarm
            count={Math.min(swordCount, 150)}
            formationRadius={formationRadius}
            rotationSpeed={rotationSpeed}
            state={state}
            transitionProgress={transitionProgress}
            swayIntensity={swayIntensity}
          />
        )}
      </group>

      {/* White flash overlay */}
      <mesh ref={flashRef} geometry={flashGeo} renderOrder={999}>
        <meshBasicMaterial
          color="#FFFFFF"
          transparent
          opacity={0}
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Post-processing */}
      <EffectComposer>
        <Bloom
          ref={bloomRef}
          luminanceThreshold={0.1}
          luminanceSmoothing={0.7}
          intensity={bloomIntensity}
          mipmapBlur
        />
        <Vignette offset={0.3} darkness={0.7} />
        <ChromaticAberration
          offset={new THREE.Vector2(0.003, 0.003)}
          radialModulation={false}
          modulationOffset={0}
        />
        <Noise opacity={lowPerformance ? 0.01 : 0.025} />
      </EffectComposer>
    </>
  );
}
