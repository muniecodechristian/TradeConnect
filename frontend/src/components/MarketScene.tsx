import { Canvas } from '@react-three/fiber';
import { Float, OrbitControls } from '@react-three/drei';

const candles = [
  { x: -2.6, y: -0.5, h: 0.55, up: true },
  { x: -2.1, y: -0.1, h: 0.75, up: true },
  { x: -1.6, y: 0.12, h: 0.52, up: false },
  { x: -1.1, y: 0.05, h: 0.82, up: true },
  { x: -0.6, y: 0.38, h: 0.62, up: true },
  { x: -0.1, y: 0.22, h: 0.88, up: false },
  { x: 0.4, y: 0.42, h: 0.72, up: true },
  { x: 0.9, y: 0.62, h: 0.58, up: true },
  { x: 1.4, y: 0.46, h: 0.86, up: false },
  { x: 1.9, y: 0.85, h: 0.74, up: true },
  { x: 2.4, y: 1.12, h: 0.62, up: true },
];

function Candlestick({ x, y, h, up }: (typeof candles)[number]) {
  const color = up ? '#6de2b1' : '#ff7187';

  return (
    <group position={[x, y, 0]}>
      <mesh>
        <boxGeometry args={[0.22, h, 0.18]} />
        <meshStandardMaterial color={color} roughness={0.34} metalness={0.12} />
      </mesh>
      <mesh position={[0, 0, -0.03]}>
        <boxGeometry args={[0.035, h + 0.3, 0.035]} />
        <meshStandardMaterial color={color} />
      </mesh>
    </group>
  );
}

export default function MarketScene() {
  return (
    <Canvas camera={{ position: [0, 1.2, 8], fov: 35 }} dpr={[1, 1.5]}>
      <color attach="background" args={['#10151c']} />
      <ambientLight intensity={1.5} />
      <pointLight position={[4, 5, 5]} intensity={28} color="#76e3b4" />
      <pointLight position={[-4, -2, 3]} intensity={12} color="#5975ff" />
      <Float speed={1.2} rotationIntensity={0.06} floatIntensity={0.25}>
        <group rotation={[0.12, -0.2, 0]}>
          {candles.map((candle) => (
            <Candlestick key={candle.x} {...candle} />
          ))}
        </group>
      </Float>
      <OrbitControls enableZoom={false} enablePan={false} minPolarAngle={1.1} maxPolarAngle={2} />
    </Canvas>
  );
}
