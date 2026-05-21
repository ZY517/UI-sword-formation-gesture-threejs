import React, { useRef, useMemo, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { type FormationState } from '../hooks/useSwordFormation';
import { lerp, sphericalToCartesian, easeInOutCubic, easeOutCubic } from '../utils/mathUtils';

interface SwordData {
  theta: number;
  phi: number;
  orbitRadius: number;
  baseRadius: number;
  speed: number;
  phase: number;
  color: THREE.Color;
  currentPos: THREE.Vector3;
  targetPos: THREE.Vector3;
  currentRadius: number;
}

interface SwordSwarmProps {
  count: number;
  formationRadius: number;
  rotationSpeed: number;
  state: FormationState;
  transitionProgress: number;
  swayIntensity: number;
}

function createSwordGeometry(): THREE.BufferGeometry {
  const shape = new THREE.Shape();

  const h = 1.0;
  const w = 0.04;

  // Tip
  shape.moveTo(0, h);
  // Right blade
  shape.lineTo(w * 0.5, h * 0.7);
  shape.lineTo(w * 0.55, h * 0.3);
  shape.lineTo(w * 0.35, 0);
  // Right guard
  shape.lineTo(w * 0.5, -0.02);
  shape.lineTo(w * 0.5, -0.06);
  shape.lineTo(w * 0.2, -0.06);
  // Right handle
  shape.lineTo(w * 0.15, -0.18);
  shape.lineTo(w * 0.12, -0.22);
  // Pommel
  shape.lineTo(0, -0.25);
  // Left handle
  shape.lineTo(-0.12, -0.22);
  shape.lineTo(-0.15, -0.18);
  // Left guard
  shape.lineTo(-0.2, -0.06);
  shape.lineTo(-0.5, -0.06);
  shape.lineTo(-0.5, -0.02);
  // Left blade
  shape.lineTo(-0.35, 0);
  shape.lineTo(-0.55, h * 0.3);
  shape.lineTo(-0.5, h * 0.7);
  shape.closePath();

  const geo = new THREE.ShapeGeometry(shape);
  geo.computeVertexNormals();
  return geo;
}

export default function SwordSwarm({
  count,
  formationRadius,
  rotationSpeed,
  state,
  transitionProgress,
  swayIntensity,
}: SwordSwarmProps) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  const swordGeometry = useMemo(() => createSwordGeometry(), []);

  const instances = useMemo<SwordData[]>(() => {
    const data: SwordData[] = [];
    const colorPalette = [
      new THREE.Color('#FFD700'),
      new THREE.Color('#FFAA00'),
      new THREE.Color('#00FFAA'),
      new THREE.Color('#44DDFF'),
      new THREE.Color('#8844FF'),
      new THREE.Color('#FF4488'),
      new THREE.Color('#FF6600'),
    ];

    for (let i = 0; i < count; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const r = formationRadius * (0.85 + Math.random() * 0.3);
      const speed = 0.3 + Math.random() * 0.7;
      const phase = Math.random() * Math.PI * 2;

      const color = colorPalette[Math.floor(Math.random() * colorPalette.length)].clone();
      color.multiplyScalar(0.8 + Math.random() * 0.4);

      const pos = sphericalToCartesian(r, theta, phi);

      data.push({
        theta,
        phi,
        orbitRadius: r,
        baseRadius: r,
        speed,
        phase,
        color,
        currentPos: pos.clone(),
        targetPos: pos.clone(),
        currentRadius: r,
      });
    }
    return data;
  }, [count, formationRadius]);

  // Set instance colors
  useEffect(() => {
    if (!meshRef.current) return;
    const colors = new Float32Array(count * 3);
    instances.forEach((data, i) => {
      colors[i * 3] = data.color.r;
      colors[i * 3 + 1] = data.color.g;
      colors[i * 3 + 2] = data.color.b;
    });
    meshRef.current.instanceColor = new THREE.InstancedBufferAttribute(colors, 3);
  }, [instances, count]);

  useFrame((_, delta) => {
    if (!meshRef.current) return;
    const dt = Math.min(delta, 0.05);
    const speedFactor = rotationSpeed * 0.3;

    instances.forEach((data, i) => {
      let targetRadius = data.baseRadius;
      let targetTheta = data.theta;
      let targetPhi = data.phi;
      let wobbleX = 0;
      let wobbleY = 0;

      switch (state) {
        case 'orbit': {
          data.theta += dt * data.speed * speedFactor;
          targetRadius = data.baseRadius;
          break;
        }

        case 'converging': {
          data.theta += dt * data.speed * speedFactor * 0.5;
          const p = easeInOutCubic(Math.min(transitionProgress * 3, 1));
          targetRadius = data.baseRadius * (1 - p * 0.92);
          wobbleY = Math.sin(data.phase + performance.now() * 0.003) * 0.2 * (1 - p);
          break;
        }

        case 'diffusing': {
          data.theta += dt * data.speed * speedFactor * 0.3;
          const p = easeInOutCubic(Math.min(transitionProgress * 2, 1));
          targetRadius = data.baseRadius * (1 + p * 2.5);
          break;
        }

        case 'ultimate': {
          const t = transitionProgress;
          data.theta += dt * data.speed * speedFactor * (t < 0.35 ? 2 : t < 0.7 ? 8 : 0.5);

          if (t < 0.3) {
            // Converge
            const p = easeInOutCubic(t / 0.3);
            targetRadius = data.baseRadius * (1 - p * 0.95);
            wobbleY = Math.sin(data.phase + performance.now() * 0.01) * 0.3 * (1 - p);
          } else if (t < 0.7) {
            // Burst
            const p = (t - 0.3) / 0.4;
            const burstR = easeOutCubic(p) * (6 + Math.random() * 4);
            targetRadius = data.baseRadius * 0.05 + burstR;
            data.phi += dt * (0.5 + Math.random() * 1.5);
          } else {
            // Return
            const p = (t - 0.7) / 0.3;
            const burstOffset = data.baseRadius * 0.05 + (6 + (i % 4)) * (1 - p);
            targetRadius = data.baseRadius * p + burstOffset * (1 - p);
          }
          break;
        }

        case 'shielding': {
          const p = Math.min(transitionProgress * 2, 1);
          const shieldR = data.baseRadius * 0.6;
          targetRadius = lerp(data.baseRadius, shieldR, p);

          const angle = (i / count) * Math.PI * 2;
          const ring = Math.floor(i / (count / 5)) / 5;
          targetTheta = angle + performance.now() * 0.0003 * (ring + 0.5);
          targetPhi = Math.PI * 0.3 + ring * Math.PI * 0.4;
          break;
        }

        case 'maxburst': {
          const t = transitionProgress;
          if (t < 0.2) {
            const p = t / 0.2;
            targetRadius = data.baseRadius * (1 - p * 0.7);
          } else {
            const p = (t - 0.2) / 0.8;
            targetRadius = data.baseRadius * 0.3 + p * 20;
            data.theta += dt * (2 + Math.random() * 3);
            data.phi += dt * (1 + Math.random() * 2);
          }
          break;
        }
      }

      const sway = swayIntensity * Math.sin(performance.now() * 0.002);
      targetTheta += sway * 0.1;

      // Smooth radius transition
      data.currentRadius = lerp(data.currentRadius, targetRadius, 1 - Math.exp(-3 * dt));

      // Calculate position
      const pos = sphericalToCartesian(
        data.currentRadius,
        targetTheta,
        targetPhi
      );
      pos.x += wobbleX;
      pos.y += wobbleY;

      // Set instance matrix
      dummy.position.copy(pos);

      // Point sword tip toward center (0,0,0)
      const dir = new THREE.Vector3(0, 0, 0).sub(dummy.position).normalize();
      const up = new THREE.Vector3(0, 1, 0);
      const quat = new THREE.Quaternion().setFromUnitVectors(up, dir);

      // Add tilt based on orbit
      const tiltAngle = Math.sin(data.phase + performance.now() * 0.002) * 0.15;
      const tiltQ = new THREE.Quaternion().setFromAxisAngle(
        new THREE.Vector3(0, 0, 1),
        tiltAngle
      );
      quat.multiply(tiltQ);

      dummy.quaternion.copy(quat);
      dummy.scale.setScalar(0.8 + Math.random() * 0.4);
      dummy.updateMatrix();
      meshRef.current!.setMatrixAt(i, dummy.matrix);
    });

    meshRef.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={meshRef} args={[swordGeometry, undefined, count]}>
      <meshStandardMaterial
        metalness={0.85}
        roughness={0.15}
        side={THREE.DoubleSide}
        transparent
        opacity={0.95}
        emissive={new THREE.Color('#FFD700')}
        emissiveIntensity={0.6}
        toneMapped={false}
      />
    </instancedMesh>
  );
}
