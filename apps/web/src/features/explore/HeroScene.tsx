// Three-rendered hero: slowly rotating stacked coins (QadamX accent) and a crystal shop
// shape (brand green). Pure visuals; no data, no business logic, degrades to null when
// WebGL is unavailable or the user asked for reduced motion.

import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Environment, Float } from "@react-three/drei";
import * as THREE from "three";
import { hasWebGL } from "./webgl";

function Coin({
  y,
  delay,
  scale = 1,
}: {
  y: number;
  delay: number;
  scale?: number;
}) {
  const ref = useRef<THREE.Mesh>(null);
  useFrame((state) => {
    const t = state.clock.getElapsedTime() + delay;
    if (ref.current) {
      ref.current.rotation.y = t * 0.7;
      ref.current.position.y = y + Math.sin(t * 1.2) * 0.04;
    }
  });
  return (
    <mesh ref={ref} position={[0, y, 0]} scale={scale} castShadow receiveShadow>
      <cylinderGeometry args={[0.65, 0.65, 0.12, 48]} />
      <meshStandardMaterial
        color="#f2b83a"
        metalness={0.85}
        roughness={0.22}
        emissive="#2a1a00"
        emissiveIntensity={0.18}
      />
    </mesh>
  );
}

function Crystal() {
  const ref = useRef<THREE.Group>(null);
  useFrame((state) => {
    if (ref.current)
      ref.current.rotation.y = state.clock.getElapsedTime() * 0.35;
  });
  return (
    <group ref={ref} position={[1.6, 0.15, -0.4]}>
      <mesh castShadow>
        <octahedronGeometry args={[0.9, 0]} />
        <meshPhysicalMaterial
          color="#0d5546"
          metalness={0.45}
          roughness={0.12}
          clearcoat={1}
          clearcoatRoughness={0.1}
          emissive="#083026"
          emissiveIntensity={0.4}
        />
      </mesh>
      <mesh position={[0, 0, 0]}>
        <octahedronGeometry args={[0.92, 0]} />
        <meshBasicMaterial
          color="#bfdf76"
          wireframe
          transparent
          opacity={0.25}
        />
      </mesh>
    </group>
  );
}

function Shop() {
  const ref = useRef<THREE.Group>(null);
  useFrame((state) => {
    if (ref.current)
      ref.current.rotation.y =
        Math.sin(state.clock.getElapsedTime() * 0.4) * 0.25;
  });
  return (
    <group ref={ref} position={[-1.8, -0.3, 0]}>
      <mesh position={[0, 0, 0]} castShadow>
        <boxGeometry args={[1.5, 0.95, 1.1]} />
        <meshStandardMaterial color="#faf6ec" roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.72, 0]} rotation={[0, 0, 0]}>
        <cylinderGeometry args={[0.02, 0.02, 1.6, 8]} />
        <meshStandardMaterial color="#0d5546" />
      </mesh>
      <mesh position={[0, 0.8, 0]}>
        <boxGeometry args={[1.7, 0.18, 1.25]} />
        <meshStandardMaterial color="#0d5546" />
      </mesh>
      <mesh position={[0, 0.72, 0.55]}>
        <boxGeometry args={[1.75, 0.08, 0.02]} />
        <meshStandardMaterial color="#f2b83a" />
      </mesh>
    </group>
  );
}

function Scene() {
  return (
    <>
      <ambientLight intensity={0.55} />
      <directionalLight
        position={[4, 6, 5]}
        intensity={1.4}
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
      />
      <pointLight position={[-4, 2, 3]} intensity={0.4} color="#bfdf76" />
      <Float speed={1.1} rotationIntensity={0.1} floatIntensity={0.6}>
        <group position={[0.2, -0.15, 0]}>
          <Coin y={0.65} delay={0} />
          <Coin y={0.35} delay={0.3} scale={1.05} />
          <Coin y={0.05} delay={0.6} scale={1.1} />
          <Coin y={-0.25} delay={0.9} scale={1.15} />
        </group>
      </Float>
      <Crystal />
      <Shop />
      <Suspense fallback={null}>
        <Environment preset="sunset" />
      </Suspense>
    </>
  );
}

export function HeroScene() {
  const [enabled, setEnabled] = useState(false);
  useEffect(() => {
    const reduce =
      window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches ?? false;
    if (!reduce && hasWebGL()) setEnabled(true);
  }, []);
  // The camera sits in front of a clear canvas so the hero's gradient shows through.
  const dpr = useMemo<[number, number]>(() => [1, 2], []);
  if (!enabled) return null;
  return (
    <div className="hero-scene" aria-hidden="true">
      <Canvas
        dpr={dpr}
        shadows
        gl={{
          antialias: true,
          alpha: true,
          powerPreference: "high-performance",
        }}
        camera={{ position: [0, 1.1, 5.5], fov: 38 }}
      >
        <Scene />
      </Canvas>
    </div>
  );
}
