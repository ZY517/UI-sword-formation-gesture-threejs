import React, { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

interface StarFieldProps {
  starCount: number;
}

export default function StarField({ starCount }: StarFieldProps) {
  const starsRef = useRef<THREE.Points>(null);
  const nebulaRef = useRef<THREE.Points>(null);
  const shootingStarsRef = useRef<THREE.Points>(null);

  const starPositions = useMemo(() => {
    const positions = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount * 3; i++) {
      positions[i] = (Math.random() - 0.5) * 200;
    }
    return positions;
  }, [starCount]);

  const starColors = useMemo(() => {
    const colors = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const colorVal = 0.5 + Math.random() * 0.5;
      const choice = Math.random();
      if (choice < 0.6) {
        // White/blue
        colors[i * 3] = 0.8 + Math.random() * 0.2;
        colors[i * 3 + 1] = 0.8 + Math.random() * 0.2;
        colors[i * 3 + 2] = 1.0;
      } else if (choice < 0.8) {
        // Yellow
        colors[i * 3] = 1.0;
        colors[i * 3 + 1] = 0.8 + Math.random() * 0.2;
        colors[i * 3 + 2] = 0.5 + Math.random() * 0.3;
      } else if (choice < 0.95) {
        // Blue
        colors[i * 3] = 0.4 + Math.random() * 0.3;
        colors[i * 3 + 1] = 0.5 + Math.random() * 0.3;
        colors[i * 3 + 2] = 1.0;
      } else {
        // Red
        colors[i * 3] = 1.0;
        colors[i * 3 + 1] = 0.3 + Math.random() * 0.2;
        colors[i * 3 + 2] = 0.3 + Math.random() * 0.2;
      }
    }
    return colors;
  }, [starCount]);

  const starSizes = useMemo(() => {
    const sizes = new Float32Array(starCount);
    for (let i = 0; i < starCount; i++) {
      sizes[i] = 0.05 + Math.random() * 0.2;
    }
    return sizes;
  }, [starCount]);

  const nebulaPositions = useMemo(() => {
    const positions = new Float32Array(2000 * 3);
    for (let i = 0; i < 2000; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const r = 30 + Math.random() * 70;
      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = (Math.random() - 0.5) * 40;
      positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    return positions;
  }, []);

  const nebulaColors = useMemo(() => {
    const colors = new Float32Array(2000 * 3);
    for (let i = 0; i < 2000; i++) {
      const choice = Math.random();
      if (choice < 0.4) {
        // Purple nebula
        colors[i * 3] = 0.3 + Math.random() * 0.3;
        colors[i * 3 + 1] = 0.1 + Math.random() * 0.1;
        colors[i * 3 + 2] = 0.5 + Math.random() * 0.5;
      } else if (choice < 0.7) {
        // Blue nebula
        colors[i * 3] = 0.1 + Math.random() * 0.2;
        colors[i * 3 + 1] = 0.2 + Math.random() * 0.3;
        colors[i * 3 + 2] = 0.5 + Math.random() * 0.5;
      } else {
        // Red nebula
        colors[i * 3] = 0.4 + Math.random() * 0.4;
        colors[i * 3 + 1] = 0.05 + Math.random() * 0.1;
        colors[i * 3 + 2] = 0.1 + Math.random() * 0.2;
      }
    }
    return colors;
  }, []);

  // Shooting star state
  const shootingStarData = useMemo(() => {
    const positions = new Float32Array(30 * 3);
    const velocities: { x: number; y: number; z: number; life: number; maxLife: number }[] = [];
    for (let i = 0; i < 30; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 100;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 60;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 100 - 50;
      velocities.push({
        x: (Math.random() - 0.5) * 0.5,
        y: -0.3 - Math.random() * 0.5,
        z: (Math.random() - 0.5) * 0.3,
        life: Math.random() * 200,
        maxLife: 200 + Math.random() * 300,
      });
    }
    return { positions, velocities };
  }, []);

  useFrame((_, delta) => {
    if (starsRef.current) {
      starsRef.current.rotation.y += delta * 0.01;
      starsRef.current.rotation.x += delta * 0.003;
    }

    if (nebulaRef.current) {
      nebulaRef.current.rotation.y += delta * 0.008;
      nebulaRef.current.rotation.x = Math.sin(performance.now() * 0.0001) * 0.05;
    }

    // Animate shooting stars
    if (shootingStarsRef.current) {
      const pos = shootingStarsRef.current.geometry.attributes.position
        .array as Float32Array;
      for (let i = 0; i < 30; i++) {
        const v = shootingStarData.velocities[i];
        v.life += 1;
        if (v.life > v.maxLife) {
          v.life = 0;
          pos[i * 3] = (Math.random() - 0.5) * 100;
          pos[i * 3 + 1] = 20 + Math.random() * 30;
          pos[i * 3 + 2] = (Math.random() - 0.5) * 100 - 50;
          continue;
        }
        pos[i * 3] += v.x;
        pos[i * 3 + 1] += v.y;
        pos[i * 3 + 2] += v.z;
      }
      shootingStarsRef.current.geometry.attributes.position.needsUpdate = true;
    }
  });

  return (
    <group>
      {/* Background stars */}
      <points ref={starsRef}>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            count={starPositions.length / 3}
            array={starPositions}
            itemSize={3}
          />
          <bufferAttribute
            attach="attributes-color"
            count={starColors.length / 3}
            array={starColors}
            itemSize={3}
          />
          <bufferAttribute
            attach="attributes-size"
            count={starSizes.length}
            array={starSizes}
            itemSize={1}
          />
        </bufferGeometry>
        <pointsMaterial
          size={0.15}
          vertexColors
          transparent
          opacity={0.8}
          sizeAttenuation
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>

      {/* Nebula particles */}
      <points ref={nebulaRef}>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            count={nebulaPositions.length / 3}
            array={nebulaPositions}
            itemSize={3}
          />
          <bufferAttribute
            attach="attributes-color"
            count={nebulaColors.length / 3}
            array={nebulaColors}
            itemSize={3}
          />
        </bufferGeometry>
        <pointsMaterial
          size={0.8}
          vertexColors
          transparent
          opacity={0.15}
          sizeAttenuation
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>

      {/* Shooting stars */}
      <points ref={shootingStarsRef}>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            count={shootingStarData.positions.length / 3}
            array={shootingStarData.positions}
            itemSize={3}
          />
        </bufferGeometry>
        <pointsMaterial
          color="#FFFFFF"
          size={0.3}
          transparent
          opacity={0.6}
          sizeAttenuation
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>
    </group>
  );
}
