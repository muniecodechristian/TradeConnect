import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import {
  AdditiveBlending,
  BufferGeometry,
  Float32BufferAttribute,
  type Group,
  Vector3,
} from 'three';

const globeRadius = 2;
const latitudeBands = 36;
const longitudeSegments = 72;

function createGlobeGrid(): BufferGeometry {
  const positions: number[] = [];
  const radius = globeRadius * 1.004;

  const pointAt = (latitudeIndex: number, longitudeIndex: number) => {
    const latitude = ((latitudeIndex / latitudeBands) * 180 - 90) * (Math.PI / 180);
    const longitude = ((longitudeIndex / longitudeSegments) * 360) * (Math.PI / 180);
    return new Vector3(
      radius * Math.cos(latitude) * Math.sin(longitude),
      radius * Math.sin(latitude),
      radius * Math.cos(latitude) * Math.cos(longitude),
    );
  };

  const addSegment = (start: Vector3, end: Vector3) => {
    positions.push(start.x, start.y, start.z, end.x, end.y, end.z);
  };

  for (let latitude = 1; latitude < latitudeBands; latitude += 1) {
    for (let longitude = 0; longitude < longitudeSegments; longitude += 1) {
      addSegment(pointAt(latitude, longitude), pointAt(latitude, longitude + 1));
    }
  }

  for (let longitude = 0; longitude < longitudeSegments; longitude += 1) {
    for (let latitude = 0; latitude < latitudeBands; latitude += 1) {
      addSegment(pointAt(latitude, longitude), pointAt(latitude + 1, longitude));
    }
  }

  for (let latitude = 0; latitude < latitudeBands; latitude += 1) {
    for (let longitude = 0; longitude < longitudeSegments; longitude += 1) {
      const nextLongitude = longitude + 1;
      if ((latitude + longitude) % 2 === 0) {
        addSegment(pointAt(latitude, longitude), pointAt(latitude + 1, nextLongitude));
      } else {
        addSegment(pointAt(latitude, nextLongitude), pointAt(latitude + 1, longitude));
      }
    }
  }

  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  return geometry;
}

function GlobeGrid() {
  const geometry = useMemo(createGlobeGrid, []);

  useEffect(() => () => geometry.dispose(), [geometry]);

  return (
    <lineSegments geometry={geometry}>
      <lineBasicMaterial color="#4779ad" transparent opacity={0.82} />
    </lineSegments>
  );
}

function Earth({ centered }: { centered: boolean }) {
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
      <ambientLight intensity={0.65} />
      <directionalLight position={[-4, 3, 5]} intensity={1.1} color="#b4d2f7" />
      <pointLight position={[3, -2, -2]} intensity={8} color="#327cda" />
      <group ref={globeRef} position={centered ? [0, 0, 0] : [2.1, 0, 0]} rotation={[0.16, -0.5, -0.08]}>
        <mesh>
          <sphereGeometry args={[globeRadius, 96, 64]} />
          <meshStandardMaterial color="#102b4b" roughness={0.96} metalness={0.02} />
        </mesh>
        <mesh>
          <sphereGeometry args={[globeRadius * 1.035, 64, 48]} />
          <shaderMaterial
            blending={AdditiveBlending}
            depthWrite={false}
            fragmentShader="varying vec3 vNormal; varying vec3 vViewDirection; void main() { float rim = pow(1.0 - max(dot(normalize(vNormal), normalize(vViewDirection)), 0.0), 2.3); gl_FragColor = vec4(0.18, 0.4, 0.72, rim * 0.24); }"
            transparent
            vertexShader="varying vec3 vNormal; varying vec3 vViewDirection; void main() { vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); vNormal = normalize(normalMatrix * normal); vViewDirection = normalize(-mvPosition.xyz); gl_Position = projectionMatrix * mvPosition; }"
          />
        </mesh>
        <GlobeGrid />
      </group>
    </>
  );
}

export default function TradingBackground({
  className = '',
  centered,
}: {
  className?: string;
  centered?: boolean;
}) {
  const isLandingBackground = className.split(/\s+/).includes('landing-background');

  useEffect(() => {
    if (!isLandingBackground) return;
    const timerId = window.setTimeout(() => window.dispatchEvent(new Event('resize')), 100);
    return () => window.clearTimeout(timerId);
  }, [isLandingBackground]);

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
        <Earth centered={centered ?? isLandingBackground} />
      </Canvas>
    </div>
  );
}
