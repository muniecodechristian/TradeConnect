import { useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { BufferGeometry, Float32BufferAttribute, Group } from 'three';
import { useReducedMotion } from 'framer-motion';

function FlowParticles() {
  const points = useMemo(() => {
    const positions: number[] = [];
    const count = 2200;
    const majorRadius = 1.12;
    const minorRadius = 0.3;
    const goldenAngle = Math.PI * (3 - Math.sqrt(5));

    for (let index = 0; index < count; index += 1) {
      const u = index * goldenAngle;
      const v = (index / count) * Math.PI * 2 * 37;
      const radius = majorRadius + minorRadius * Math.cos(v);
      positions.push(radius * Math.cos(u), minorRadius * Math.sin(v), radius * Math.sin(u));
    }

    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
    return geometry;
  }, []);

  const group = useRef<Group>(null);
  const reduceMotion = useReducedMotion();

  useFrame(({ clock }) => {
    if (!group.current || reduceMotion) return;
    group.current.rotation.y = clock.elapsedTime * 0.12;
    group.current.rotation.z = Math.sin(clock.elapsedTime * 0.16) * 0.08;
  });

  return (
    <group ref={group} rotation={[0.42, 0, -0.18]}>
      <points geometry={points}>
        <pointsMaterial color="#a9b5ff" size={0.012} sizeAttenuation transparent opacity={0.82} depthWrite={false} />
      </points>
      <mesh>
        <torusGeometry args={[1.12, 0.3, 10, 112]} />
        <meshBasicMaterial color="#7478ff" wireframe transparent opacity={0.11} />
      </mesh>
      <mesh rotation={[0.2, 0.15, 0.35]}>
        <torusGeometry args={[1.48, 0.006, 5, 120]} />
        <meshBasicMaterial color="#52c7ff" transparent opacity={0.5} />
      </mesh>
      <mesh rotation={[-0.15, 0.4, -0.28]}>
        <torusGeometry args={[0.77, 0.005, 5, 100]} />
        <meshBasicMaterial color="#b475ff" transparent opacity={0.42} />
      </mesh>
    </group>
  );
}

export default function MarketFlow3D() {
  const reduceMotion = useReducedMotion();

  return (
    <div aria-label="Visualisation 3D abstraite du flux de marché" className="market-flow-scene" role="img">
      <Canvas
        camera={{ position: [0, 0, 4.2], fov: 42 }}
        dpr={[1, 1.5]}
        fallback={<div className="market-flow-fallback" />}
        frameloop={reduceMotion ? 'demand' : 'always'}
        gl={{ alpha: true, antialias: true, powerPreference: 'low-power' }}
      >
        <ambientLight intensity={0.7} />
        <FlowParticles />
      </Canvas>
    </div>
  );
}
