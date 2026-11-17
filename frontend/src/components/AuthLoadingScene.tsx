import { Canvas, useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import type { Group } from 'three';

const orbitNodes = [
  [2.18, 0, 0],
  [-2.18, 0, 0],
  [0, 1.72, 1.18],
  [0, -1.72, -1.18],
  [1.32, 1.12, -1.5],
  [-1.32, -1.12, 1.5],
] as const;

function AuthScene({ reducedMotion }: { reducedMotion: boolean }) {
  const systemRef = useRef<Group>(null);

  useFrame((_, delta) => {
    if (!systemRef.current || reducedMotion) return;
    systemRef.current.rotation.y += delta * 0.1;
    systemRef.current.rotation.x += (0.12 - systemRef.current.rotation.x) * delta * 0.5;
  });

  return (
    <>
      <ambientLight intensity={0.45} />
      <pointLight position={[3, 3, 5]} intensity={16} color="#65e1bd" />
      <pointLight position={[-4, -2, -3]} intensity={11} color="#3d84c9" />
      <group ref={systemRef} rotation={[0.12, -0.5, 0.18]}>
        <mesh>
          <icosahedronGeometry args={[1.42, 3]} />
          <meshBasicMaterial color="#43c9aa" wireframe transparent opacity={0.26} />
        </mesh>
        <mesh>
          <sphereGeometry args={[1.12, 48, 36]} />
          <meshStandardMaterial color="#0b2528" metalness={0.42} roughness={0.38} />
        </mesh>
        <mesh rotation={[0.35, 0.4, 0.15]}>
          <torusGeometry args={[1.92, 0.009, 8, 160]} />
          <meshBasicMaterial color="#68dfbf" transparent opacity={0.76} />
        </mesh>
        <mesh rotation={[1.12, -0.2, 0.72]}>
          <torusGeometry args={[2.22, 0.006, 8, 160]} />
          <meshBasicMaterial color="#4a91c6" transparent opacity={0.58} />
        </mesh>
        <mesh rotation={[0.9, 0.8, -0.7]}>
          <torusGeometry args={[1.65, 0.004, 8, 144]} />
          <meshBasicMaterial color="#b4eadc" transparent opacity={0.32} />
        </mesh>
        {orbitNodes.map((position, index) => (
          <mesh key={index} position={position}>
            <sphereGeometry args={[index === 0 ? 0.075 : 0.045, 16, 16]} />
            <meshStandardMaterial
              color={index % 2 === 0 ? '#a3f4dc' : '#64a9d8'}
              emissive={index % 2 === 0 ? '#39bd9b' : '#327db2'}
              emissiveIntensity={2}
              toneMapped={false}
            />
          </mesh>
        ))}
      </group>
    </>
  );
}

export default function AuthLoadingScene({ reducedMotion }: { reducedMotion: boolean }) {
  return (
    <Canvas
      camera={{ position: [0, 0, 8], fov: 42 }}
      dpr={[1, 1.35]}
      fallback={<div className="auth-check-scene-fallback" />}
      frameloop={reducedMotion ? 'never' : 'always'}
      gl={{ alpha: true, antialias: true }}
    >
      <AuthScene reducedMotion={reducedMotion} />
    </Canvas>
  );
}
