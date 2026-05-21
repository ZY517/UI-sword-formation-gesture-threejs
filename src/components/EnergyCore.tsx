import React, { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { type FormationState } from '../hooks/useSwordFormation';

interface EnergyCoreProps {
  state: FormationState;
  transitionProgress: number;
}

export default function EnergyCore({ state, transitionProgress }: EnergyCoreProps) {
  const meshRef = useRef<THREE.Mesh>(null);
  const glowRef = useRef<THREE.Mesh>(null);
  const auraRef = useRef<THREE.Points>(null);

  const sphereGeo = useMemo(() => new THREE.SphereGeometry(0.4, 24, 24), []);
  const glowGeo = useMemo(() => new THREE.SphereGeometry(0.8, 16, 16), []);
  const auraPositions = useMemo(() => {
    const positions = new Float32Array(300 * 3);
    for (let i = 0; i < 300; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const r = 0.6 + Math.random() * 1.5;
      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = r * Math.cos(phi);
      positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    return positions;
  }, []);

  const auraSizes = useMemo(() => {
    const sizes = new Float32Array(300);
    for (let i = 0; i < 300; i++) {
      sizes[i] = 0.02 + Math.random() * 0.06;
    }
    return sizes;
  }, []);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();

    if (meshRef.current) {
      const pulse = 1 + Math.sin(t * 2) * 0.1;
      meshRef.current.scale.setScalar(pulse);

      let intensity = 0.8;
      if (state === 'converging') {
        intensity = 1.5 + Math.sin(t * 4) * 0.3;
      } else if (state === 'ultimate') {
        const convergePhase = transitionProgress < 0.35;
        intensity = convergePhase
          ? 2 + Math.sin(t * 8) * 0.5
          : 0.5 + Math.sin(t * 3) * 0.2;
      } else if (state === 'shielding') {
        intensity = 0.4 + Math.sin(t * 1.5) * 0.1;
      }

      const mat = meshRef.current.material as THREE.MeshBasicMaterial;
      mat.color.setHSL(0.12 - intensity * 0.02, 1, 0.5 + intensity * 0.3);
      mat.opacity = intensity;
    }

    if (glowRef.current) {
      let glowScale = 1;
      if (state === 'converging') {
        glowScale = 1.5 + Math.sin(t * 3) * 0.3;
      } else if (state === 'ultimate' && transitionProgress < 0.35) {
        glowScale = 2.5 + Math.sin(t * 5) * 0.5;
      }
      glowRef.current.scale.setScalar(glowScale);

      const mat = glowRef.current.material as THREE.MeshBasicMaterial;
      mat.opacity = 0.2 + glowScale * 0.1;
    }

    if (auraRef.current) {
      auraRef.current.rotation.y = t * 0.1;
      auraRef.current.rotation.x = Math.sin(t * 0.05) * 0.1;

      if (state === 'converging') {
        const scale = 1 + Math.sin(t * 2) * 0.2;
        auraRef.current.scale.setScalar(scale);
      } else {
        auraRef.current.scale.setScalar(1);
      }
    }
  });

  return (
    <group>
      {/* Inner bright core */}
      <mesh ref={meshRef} geometry={sphereGeo}>
        <meshBasicMaterial
          color="#FF8800"
          transparent
          opacity={0.9}
        />
      </mesh>

      {/* Outer glow */}
      <mesh ref={glowRef} geometry={glowGeo}>
        <meshBasicMaterial
          color="#FF4400"
          transparent
          opacity={0.2}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>

      {/* Second glow layer */}
      <mesh geometry={glowGeo} scale={1.8}>
        <meshBasicMaterial
          color="#FFAA00"
          transparent
          opacity={0.08}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>

      {/* Energy aura particles */}
      <points ref={auraRef}>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            count={auraPositions.length / 3}
            array={auraPositions}
            itemSize={3}
          />
          <bufferAttribute
            attach="attributes-size"
            count={auraSizes.length}
            array={auraSizes}
            itemSize={1}
          />
        </bufferGeometry>
        <pointsMaterial
          color="#FFCC44"
          size={0.05}
          transparent
          opacity={0.6}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          sizeAttenuation
        />
      </points>
    </group>
  );
}
