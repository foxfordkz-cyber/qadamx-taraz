// Three-rendered hero: stacked coins, a crystal, a tiny shop and rising sales bars inside an
// orbit of data points. Pure visuals; no data and no business logic. The environment map is
// built locally from light formers (no network fetch), and any WebGL failure is caught here so
// the page around it keeps working. Renders nothing without WebGL or with reduced motion.

import {
  Component,
  Suspense,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { ReactNode } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Environment, Float, Lightformer } from "@react-three/drei";
import * as THREE from "three";
import { hasWebGL } from "./webgl";

const GOLD = "#f2b83a";
const GREEN = "#0d5546";
const GREEN_DEEP = "#08382e";
const LIME = "#bfdf76";
const PAPER = "#faf6ec";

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
    <mesh ref={ref} position={[0, y, 0]} scale={scale}>
      <cylinderGeometry args={[0.65, 0.65, 0.12, 64]} />
      <meshStandardMaterial
        color={GOLD}
        metalness={0.55}
        roughness={0.28}
        emissive={GOLD}
        emissiveIntensity={0.22}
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
    <group ref={ref} position={[1.55, 0.4, -0.5]}>
      <mesh>
        <octahedronGeometry args={[0.7, 0]} />
        <meshPhysicalMaterial
          color={GREEN}
          metalness={0.4}
          roughness={0.08}
          clearcoat={1}
          clearcoatRoughness={0.05}
          emissive={GREEN_DEEP}
          emissiveIntensity={0.35}
        />
      </mesh>
      <mesh>
        <octahedronGeometry args={[0.73, 0]} />
        <meshBasicMaterial color={LIME} wireframe transparent opacity={0.3} />
      </mesh>
    </group>
  );
}

function Bars() {
  // Seven "days" of sales growing and settling: a quiet nod to the 7-day forecast.
  const heights = [0.35, 0.5, 0.42, 0.7, 0.62, 0.9, 1.1];
  const refs = useRef<(THREE.Mesh | null)[]>([]);
  useFrame((state) => {
    const t = state.clock.getElapsedTime();
    refs.current.forEach((mesh, i) => {
      if (!mesh) return;
      const grow = Math.min(1, Math.max(0.05, (t - i * 0.18) * 0.9));
      const h = heights[i] * grow * (1 + Math.sin(t * 1.4 + i) * 0.04);
      mesh.scale.y = h;
      mesh.position.y = h / 2;
    });
  });
  return (
    <group position={[-1.75, -0.95, 0.4]} rotation={[0, 0.35, 0]}>
      {heights.map((_, i) => (
        <mesh
          key={i}
          ref={(m) => {
            refs.current[i] = m;
          }}
          position={[i * 0.2, 0.1, 0]}
        >
          <boxGeometry args={[0.14, 1, 0.14]} />
          <meshStandardMaterial
            color={i === heights.length - 1 ? GOLD : GREEN}
            metalness={0.3}
            roughness={0.35}
          />
        </mesh>
      ))}
      <mesh position={[0.6, 0, 0]}>
        <boxGeometry args={[1.6, 0.03, 0.4]} />
        <meshStandardMaterial color={PAPER} roughness={0.9} />
      </mesh>
    </group>
  );
}

function Orbit() {
  const ref = useRef<THREE.Points>(null);
  const geometry = useMemo(() => {
    const count = 160;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i += 1) {
      const a = (i / count) * Math.PI * 2;
      const r = 2.3 + Math.sin(i * 12.9898) * 0.25;
      positions[i * 3] = Math.cos(a) * r;
      positions[i * 3 + 1] = Math.sin(i * 78.233) * 0.25;
      positions[i * 3 + 2] = Math.sin(a) * r;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    return g;
  }, []);
  useEffect(() => () => geometry.dispose(), [geometry]);
  useFrame((state) => {
    if (ref.current)
      ref.current.rotation.y = state.clock.getElapsedTime() * 0.12;
  });
  return (
    <points ref={ref} geometry={geometry} rotation={[0.35, 0, 0.12]}>
      <pointsMaterial
        color={LIME}
        size={0.045}
        sizeAttenuation
        transparent
        opacity={0.85}
      />
    </points>
  );
}

function Scene() {
  return (
    <>
      <ambientLight intensity={0.6} />
      <directionalLight position={[4, 6, 5]} intensity={1.5} />
      <pointLight position={[-4, 2, 3]} intensity={0.5} color={LIME} />
      <Float speed={1.1} rotationIntensity={0.12} floatIntensity={0.6}>
        <group position={[0.2, -0.1, 0]}>
          <Coin y={0.65} delay={0} />
          <Coin y={0.35} delay={0.3} scale={1.05} />
          <Coin y={0.05} delay={0.6} scale={1.1} />
          <Coin y={-0.25} delay={0.9} scale={1.15} />
        </group>
      </Float>
      <Crystal />
      <Bars />
      <Orbit />
      {/* Local light formers: reflections without downloading an HDR file. */}
      <Environment resolution={128}>
        <Lightformer
          form="rect"
          intensity={2.4}
          position={[0, 4, 3]}
          scale={[8, 2, 1]}
        />
        <Lightformer
          form="rect"
          intensity={1.2}
          color={GOLD}
          position={[-5, 1, 0]}
          rotation-y={Math.PI / 2}
          scale={[6, 2, 1]}
        />
        <Lightformer
          form="ring"
          intensity={1.5}
          color={LIME}
          position={[4, 2, -2]}
          scale={2}
        />
      </Environment>
    </>
  );
}

class SceneBoundary extends Component<
  { children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    // Decorative only: drop the scene, keep the page.
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

export function HeroScene() {
  const [enabled, setEnabled] = useState(false);
  useEffect(() => {
    const reduce =
      window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches ?? false;
    if (!reduce && hasWebGL()) setEnabled(true);
  }, []);
  const dpr = useMemo<[number, number]>(() => [1, 2], []);
  if (!enabled) return null;
  return (
    <SceneBoundary>
      <div className="hero-scene" aria-hidden="true">
        <Canvas
          dpr={dpr}
          gl={{
            antialias: true,
            alpha: true,
            powerPreference: "high-performance",
          }}
          camera={{ position: [0, 1.1, 6.2], fov: 38 }}
        >
          <Suspense fallback={null}>
            <Scene />
          </Suspense>
        </Canvas>
      </div>
    </SceneBoundary>
  );
}
