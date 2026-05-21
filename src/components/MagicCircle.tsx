import React, { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

interface MagicCircleProps {
  radius: number;
  rotationSpeed: number;
  intensity: number;
}

function createRingPoints(count: number, radius: number, yOffset: number): Float32Array {
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const theta = (i / count) * Math.PI * 2;
    const x = radius * Math.cos(theta);
    const z = radius * Math.sin(theta);
    positions[i * 3] = x;
    positions[i * 3 + 1] = yOffset;
    positions[i * 3 + 2] = z;
  }
  return positions;
}

function createRunePositions(count: number, radius: number, yOffset: number): Float32Array {
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const theta = (i / count) * Math.PI * 2;
    const x = radius * Math.cos(theta);
    const z = radius * Math.sin(theta);
    positions[i * 3] = x;
    positions[i * 3 + 1] = yOffset + Math.sin(theta * 4) * 0.1;
    positions[i * 3 + 2] = z;
  }
  return positions;
}

export default function MagicCircle({ radius, rotationSpeed, intensity }: MagicCircleProps) {
  const groupRef = useRef<THREE.Group>(null);
  const innerRingRef = useRef<THREE.Group>(null);
  const outerRingRef = useRef<THREE.Group>(null);
  const particlesRef = useRef<THREE.Points>(null);

  const ringPoints1 = useMemo(() => createRingPoints(120, radius * 1.05, -0.5), [radius]);
  const ringPoints2 = useMemo(() => createRingPoints(80, radius * 0.85, -0.3), [radius]);
  const ringPoints3 = useMemo(() => createRingPoints(100, radius * 1.2, 0.5), [radius]);
  const ringPoints4 = useMemo(() => createRingPoints(60, radius * 0.7, 0.2), [radius]);
  const runePoints1 = useMemo(() => createRunePositions(24, radius * 1.05, -0.5), [radius]);
  const runePoints2 = useMemo(() => createRunePositions(16, radius * 0.85, -0.3), [radius]);
  const runePoints3 = useMemo(() => createRunePositions(20, radius * 1.2, 0.5), [radius]);
  const flowParticles = useMemo(() => createRingPoints(200, radius * 1.05, -0.5), [radius]);

  const particlePositions = useRef<Float32Array>(flowParticles.slice());

  useFrame((_, delta) => {
    const t = performance.now() * 0.001;

    if (groupRef.current) {
      groupRef.current.rotation.y += delta * 0.15 * rotationSpeed;
      groupRef.current.rotation.x = Math.sin(t * 0.1) * 0.05;
    }

    if (innerRingRef.current) {
      innerRingRef.current.rotation.y -= delta * 0.25 * rotationSpeed;
      innerRingRef.current.rotation.x = Math.sin(t * 0.15 + 1) * 0.05;
    }

    if (outerRingRef.current) {
      outerRingRef.current.rotation.y += delta * 0.1 * rotationSpeed;
      outerRingRef.current.rotation.x = Math.sin(t * 0.08 + 2) * 0.08;
    }

    // Animate flow particles
    if (particlesRef.current) {
      const positions = particlePositions.current;
      for (let i = 0; i < positions.length / 3; i++) {
        const idx = i * 3;
        const angle = Math.atan2(positions[idx + 2], positions[idx]) + delta * 0.3;
        const r = Math.sqrt(positions[idx] ** 2 + positions[idx + 2] ** 2);
        positions[idx] = r * Math.cos(angle + delta * 0.2);
        positions[idx + 2] = r * Math.sin(angle + delta * 0.2);
        positions[idx + 1] += Math.sin(t + i * 0.1) * delta * 0.1;
      }
      particlesRef.current.geometry.attributes.position.needsUpdate = true;
    }
  });

  const glow = intensity * 0.5 + 0.5;
  const color = new THREE.Color('#4488FF');
  const secondaryColor = new THREE.Color('#00FFAA');

  return (
    <group>
      {/* Main horizontal ring */}
      <group ref={groupRef}>
        <lineSegments>
          <bufferGeometry>
            <bufferAttribute
              attach="attributes-position"
              count={ringPoints1.length / 3}
              array={ringPoints1}
              itemSize={3}
            />
          </bufferGeometry>
          <lineBasicMaterial color={color} transparent opacity={0.4 * glow} />
        </lineSegments>

        {/* Inner ring */}
        <lineSegments>
          <bufferGeometry>
            <bufferAttribute
              attach="attributes-position"
              count={ringPoints2.length / 3}
              array={ringPoints2}
              itemSize={3}
            />
          </bufferGeometry>
          <lineBasicMaterial color={secondaryColor} transparent opacity={0.3 * glow} />
        </lineSegments>

        {/* Runes */}
        <points>
          <bufferGeometry>
            <bufferAttribute
              attach="attributes-position"
              count={runePoints1.length / 3}
              array={runePoints1}
              itemSize={3}
            />
          </bufferGeometry>
          <pointsMaterial
            color={color}
            size={0.15 * glow}
            transparent
            opacity={0.8 * glow}
            sizeAttenuation
          />
        </points>

        {/* Inner runes */}
        <points>
          <bufferGeometry>
            <bufferAttribute
              attach="attributes-position"
              count={runePoints2.length / 3}
              array={runePoints2}
              itemSize={3}
            />
          </bufferGeometry>
          <pointsMaterial
            color={secondaryColor}
            size={0.12 * glow}
            transparent
            opacity={0.6 * glow}
            sizeAttenuation
          />
        </points>

        {/* Flow particles */}
        <points ref={particlesRef}>
          <bufferGeometry>
            <bufferAttribute
              attach="attributes-position"
              count={particlePositions.current.length / 3}
              array={particlePositions.current}
              itemSize={3}
            />
          </bufferGeometry>
          <pointsMaterial
            color={new THREE.Color('#88CCFF')}
            size={0.08}
            transparent
            opacity={0.4 * glow}
            sizeAttenuation
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </points>
      </group>

      {/* Inner tilted ring */}
      <group ref={innerRingRef}>
        <lineSegments>
          <bufferGeometry>
            <bufferAttribute
              attach="attributes-position"
              count={ringPoints4.length / 3}
              array={ringPoints4}
              itemSize={3}
            />
          </bufferGeometry>
          <lineBasicMaterial color={secondaryColor} transparent opacity={0.35 * glow} />
        </lineSegments>
      </group>

      {/* Outer ring */}
      <group ref={outerRingRef} rotation={[0.3, 0, 0]}>
        <lineSegments>
          <bufferGeometry>
            <bufferAttribute
              attach="attributes-position"
              count={ringPoints3.length / 3}
              array={ringPoints3}
              itemSize={3}
            />
          </bufferGeometry>
          <lineBasicMaterial color={new THREE.Color('#FF44AA')} transparent opacity={0.25 * glow} />
        </lineSegments>

        <points>
          <bufferGeometry>
            <bufferAttribute
              attach="attributes-position"
              count={runePoints3.length / 3}
              array={runePoints3}
              itemSize={3}
            />
          </bufferGeometry>
          <pointsMaterial
            color={new THREE.Color('#FF44AA')}
            size={0.1 * glow}
            transparent
            opacity={0.5 * glow}
            sizeAttenuation
          />
        </points>
      </group>
    </group>
  );
}
