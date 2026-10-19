import { Canvas } from '@react-three/fiber';

function Candle({ position, height, up }: {
  position: [number, number, number];
  height: number;
  up: boolean;
}) {
  return (
    <group position={position}>
      <mesh>
        <boxGeometry args={[0.12, height, 0.1]} />
        <meshStandardMaterial color={up ? '#4b7668' : '#78585b'} roughness={1} />
      </mesh>
      <mesh position={[0, 0, -0.02]}>
        <boxGeometry args={[0.018, height + 0.18, 0.018]} />
        <meshStandardMaterial color={up ? '#4b7668' : '#78585b'} roughness={1} />
      </mesh>
    </group>
  );
}

export default function TradingBackground() {
  const candles = [
    { x: -3.1, y: -0.45, height: 0.48, up: true },
    { x: -2.45, y: -0.18, height: 0.7, up: false },
    { x: -1.8, y: 0.02, height: 0.42, up: true },
    { x: -1.15, y: 0.22, height: 0.8, up: true },
    { x: -0.5, y: 0.31, height: 0.58, up: false },
    { x: 0.15, y: 0.48, height: 0.72, up: true },
    { x: 0.8, y: 0.62, height: 0.44, up: true },
    { x: 1.45, y: 0.72, height: 0.84, up: false },
    { x: 2.1, y: 0.96, height: 0.6, up: true },
    { x: 2.75, y: 1.08, height: 0.7, up: true },
  ];

  return (
    <div aria-hidden="true" className="trading-background">
      <Canvas camera={{ position: [0, 0, 9], fov: 45 }} dpr={[1, 1.2]}>
        <ambientLight intensity={1} />
        <group rotation={[0.1, -0.2, 0]}>
          {candles.map(({ x, y, ...candle }) => (
            <Candle key={x} position={[x, y, -2]} {...candle} />
          ))}
        </group>
      </Canvas>
    </div>
  );
}
