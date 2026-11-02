import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Line } from '@react-three/drei';
import { CanvasTexture, SRGBColorSpace, type Group, type Texture, Vector3 } from 'three';

const globeRadius = 2;
const latitudeValues = [-60, -30, 0, 30, 60];
const longitudeValues = Array.from({ length: 12 }, (_, index) => index * 30);
const continentPaths = [
  'M45 93l23-22 35-8 22-18 37 8 15 15 31-4 20 17 31 4 22 17-8 19-28 6-14 18-25 3-9 20-25 2-17 19-27-5-14-19-24-3-14-22-29-2-8-22-25-4-10-19 17-20-10-19z',
  'M180 201l25 6 18 19 29 1 17 19 27 5 19 25-7 24-19 13-7 24-15 17-5 30-20 27-9 39-16 32-16-10-8-35-16-20 4-28-14-28 4-25-15-20 5-28-14-20 11-27-8-22 15-21z',
  'M418 93l21-15 28 3 19-12 29 5 17-12 35 6 22 16 31-2 17 17 29-8 31 11 25-2 24 15 33-4 24 20-9 22-29 5-16 20-31 2-20 16-28-4-16 20-23-8-12-24-20-8-18 20-24-8-11-18-29 8-11-23-25 7-22-13-19 9-14-17-24 2-12-17-24 3-16-19-24-3-14-15 11-21-19-15z',
  'M468 183l27-8 22 13 27 1 21 21 29 7 15 22 24 5 13 25 25 9 10 29 28 12 7 31 19 20-5 26-21 1-15-24-22-7-13-22-23-7-10-25-22-10-12-26-26-7-15-23-27-3-9-24-24-7-5-26-24-11z',
  'M735 289l21-11 25 9 9 17 28 1 19 18-8 18-25 9-14 19-29-2-18-17-24 4-10-21 8-22z',
  'M816 94l18-17 28 7 14 17 27-2 14 21-15 15-26-7-18 10-19-13-18 3-14-15z',
  'M919 183l13-11 18 5 8 19-14 15-18-7z',
  'M95 55l18-10 15 7-8 15-18 3z',
  'M575 336l10 3 5 22-8 17-11-12z',
];

function createEarthTexture(): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;

  const context = canvas.getContext('2d');
  if (!context) throw new Error('Unable to create the globe texture canvas.');

  context.scale(1.024, 1.024);
  const ocean = context.createLinearGradient(0, 0, 1000, 500);
  ocean.addColorStop(0, '#236176');
  ocean.addColorStop(0.52, '#174a5d');
  ocean.addColorStop(1, '#103748');
  context.fillStyle = ocean;
  context.fillRect(0, 0, 1000, 500);

  context.strokeStyle = 'rgba(190, 239, 223, 0.1)';
  context.lineWidth = 1;
  for (const y of [125, 250, 375]) {
    context.beginPath();
    context.moveTo(0, y);
    context.lineTo(1000, y);
    context.stroke();
  }

  const land = context.createLinearGradient(140, 70, 800, 420);
  land.addColorStop(0, '#a3d99e');
  land.addColorStop(1, '#65b995');
  context.fillStyle = land;
  context.strokeStyle = 'rgba(218, 255, 215, 0.42)';
  context.lineWidth = 2;
  for (const path of continentPaths) {
    const shape = new Path2D(path);
    context.fill(shape);
    context.stroke(shape);
  }

  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

function GlobeGrid() {
  const lines = useMemo(() => {
    const latitudes = latitudeValues.map((latitude) => {
      const angle = (latitude * Math.PI) / 180;
      return Array.from({ length: 97 }, (_, index) => {
        const longitude = (index / 96) * Math.PI * 2;
        const radius = globeRadius * 1.004;
        return new Vector3(
          radius * Math.cos(angle) * Math.sin(longitude),
          radius * Math.sin(angle),
          radius * Math.cos(angle) * Math.cos(longitude),
        );
      });
    });

    const longitudes = longitudeValues.map((longitude) => {
      const angle = (longitude * Math.PI) / 180;
      return Array.from({ length: 65 }, (_, index) => {
        const latitude = ((index / 64) * 180 - 90) * (Math.PI / 180);
        const radius = globeRadius * 1.004;
        return new Vector3(
          radius * Math.cos(latitude) * Math.sin(angle),
          radius * Math.sin(latitude),
          radius * Math.cos(latitude) * Math.cos(angle),
        );
      });
    });

    return [...latitudes, ...longitudes];
  }, []);

  return (
    <>
      {lines.map((points, index) => (
        <Line
          key={index}
          points={points}
          color={index < latitudeValues.length ? '#b9ebd2' : '#9ad9c2'}
          lineWidth={index < latitudeValues.length ? 0.7 : 0.45}
          transparent
          opacity={index === 2 ? 0.28 : 0.15}
        />
      ))}
    </>
  );
}

function CityMarker({ latitude, longitude }: { latitude: number; longitude: number }) {
  const latitudeRadians = (latitude * Math.PI) / 180;
  const longitudeRadians = (longitude * Math.PI) / 180;
  const position: [number, number, number] = [
    globeRadius * 1.012 * Math.cos(latitudeRadians) * Math.sin(longitudeRadians),
    globeRadius * 1.012 * Math.sin(latitudeRadians),
    globeRadius * 1.012 * Math.cos(latitudeRadians) * Math.cos(longitudeRadians),
  ];

  return (
    <mesh position={position}>
      <sphereGeometry args={[0.022, 8, 8]} />
      <meshBasicMaterial color="#d7ffe9" />
    </mesh>
  );
}

function Earth({ texture, centered }: { texture: Texture; centered: boolean }) {
  const globeRef = useRef<Group>(null);
  const scrollProgress = useRef(0);
  const reducedMotion = useRef(false);

  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const updateScroll = () => {
      reducedMotion.current = preference.matches;
      const scrollableHeight = document.documentElement.scrollHeight - window.innerHeight;
      scrollProgress.current = preference.matches || scrollableHeight <= 0
        ? 0
        : window.scrollY / scrollableHeight;
    };

    updateScroll();
    window.addEventListener('scroll', updateScroll, { passive: true });
    window.addEventListener('resize', updateScroll);
    preference.addEventListener('change', updateScroll);

    return () => {
      window.removeEventListener('scroll', updateScroll);
      window.removeEventListener('resize', updateScroll);
      preference.removeEventListener('change', updateScroll);
    };
  }, []);

  useFrame((_, delta) => {
    if (!globeRef.current || reducedMotion.current) return;

    globeRef.current.rotation.y += delta * 0.11;
    const targetTilt = 0.16 + scrollProgress.current * 0.22;
    globeRef.current.rotation.x += (targetTilt - globeRef.current.rotation.x) * Math.min(delta, 1) * 0.8;
  });

  return (
    <>
      <ambientLight intensity={0.85} />
      <directionalLight position={[-4, 3, 5]} intensity={2.2} color="#d9ffe9" />
      <pointLight position={[3, -2, -2]} intensity={18} color="#327c72" />
      <group ref={globeRef} position={centered ? [0, 0, 0] : [2.1, 0, 0]} rotation={[0.16, -0.5, -0.08]}>
        <mesh>
          <sphereGeometry args={[globeRadius, 96, 64]} />
          <meshStandardMaterial map={texture} roughness={0.92} metalness={0.04} />
        </mesh>
        <GlobeGrid />
        <CityMarker latitude={51.5} longitude={-0.1} />
        <CityMarker latitude={40.7} longitude={-74} />
        <CityMarker latitude={35.7} longitude={139.7} />
        <CityMarker latitude={48.9} longitude={2.35} />
        <CityMarker latitude={-33.9} longitude={151.2} />
        <mesh rotation={[0.42, 0.12, -0.16]}>
          <torusGeometry args={[globeRadius * 1.16, 0.008, 8, 144]} />
          <meshBasicMaterial color="#85d6b3" transparent opacity={0.4} />
        </mesh>
      </group>
    </>
  );
}

function EarthTexture({ centered }: { centered: boolean }) {
  const texture = useMemo(createEarthTexture, []);

  useEffect(() => () => texture.dispose(), [texture]);

  return <Earth centered={centered} texture={texture} />;
}

export default function TradingBackground({ className = '' }: { className?: string }) {
  const isLandingBackground = className.split(/\s+/).includes('landing-background');

  return (
    <div aria-hidden="true" className={`trading-background ${className}`.trim()}>
      {isLandingBackground && (
        <div className="landing-shooting-stars">
          <span />
          <span />
          <span />
          <span />
        </div>
      )}
      <Canvas camera={{ position: [0, 0, 9], fov: 43 }} dpr={[1, 1.2]}>
        <EarthTexture centered={isLandingBackground} />
      </Canvas>
    </div>
  );
}
