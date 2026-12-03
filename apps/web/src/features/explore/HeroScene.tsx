// Dot-matrix hero: the Qadam step mark rebuilt from ~2 000 WebGL points. The dots assemble on
// load, breathe in a slow wave, tilt toward the pointer and part around it. Pure decoration:
// no data and no business logic. No network fetches; any WebGL failure is caught here so the
// page keeps working. Renders nothing without WebGL; with reduced motion it draws one still frame.

import { Component, useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { hasWebGL } from "./webgl";

const TONES = { blue: "#2a44ff", light: "#93a1ff" } as const;
export type DotTone = keyof typeof TONES;
const SIZE = 29.4; // world units across the sampling grid

/** Rasterise the Qadam mark (same path as the logo) and keep the grid cells it covers. */
function sampleMark(GRID: number) {
  const SPACING = SIZE / GRID;
  const canvas = document.createElement("canvas");
  canvas.width = GRID;
  canvas.height = GRID;
  const ctx = canvas.getContext("2d");
  if (!ctx) return new Float32Array();
  const k = GRID / 40;
  ctx.scale(k, k);
  ctx.strokeStyle = "#000";
  ctx.fillStyle = "#000";
  ctx.lineWidth = 5.2;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(5, 32);
  ctx.lineTo(14, 32);
  ctx.lineTo(14, 23);
  ctx.lineTo(23, 23);
  ctx.lineTo(23, 14);
  ctx.lineTo(28, 14);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(33.5, 14, 3.6, 0, Math.PI * 2);
  ctx.fill();
  const { data } = ctx.getImageData(0, 0, GRID, GRID);
  const points: number[] = [];
  for (let y = 0; y < GRID; y += 1)
    for (let x = 0; x < GRID; x += 1)
      if (data[(y * GRID + x) * 4 + 3] > 110)
        points.push((x - GRID / 2) * SPACING, (GRID / 2 - y) * SPACING, 0);
  return new Float32Array(points);
}

const vertex = /* glsl */ `
  uniform float uTime;
  uniform float uIntro;
  uniform vec2 uMouse;
  uniform float uSize;
  attribute float aRand;
  varying float vGlow;
  void main() {
    vec3 p = position;
    p.z += sin(p.x * 0.28 + uTime * 1.1) * 0.35 + cos(p.y * 0.24 + uTime * 0.8) * 0.35;
    vec2 d = p.xy - uMouse;
    float dist = length(d);
    float force = smoothstep(3.2, 0.0, dist);
    p.xy += normalize(d + 0.0001) * force * 1.4;
    p.z += force * 2.2;
    vec3 scatter = vec3(
      (aRand - 0.5) * 46.0,
      (fract(aRand * 7.31) - 0.5) * 34.0,
      (fract(aRand * 3.17) - 0.5) * 30.0
    );
    float t = clamp(uIntro * 1.4 - aRand * 0.4, 0.0, 1.0);
    t = t * t * (3.0 - 2.0 * t);
    p = mix(p + scatter, p, t);
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = uSize * (1.0 + force * 0.8) / -mv.z;
    vGlow = force;
  }
`;

const fragment = /* glsl */ `
  uniform vec3 uColor;
  varying float vGlow;
  void main() {
    vec2 c = gl_PointCoord - 0.5;
    if (dot(c, c) > 0.25) discard;
    gl_FragColor = vec4(mix(uColor, vec3(0.05, 0.05, 0.06), vGlow * 0.6), 1.0);
  }
`;

function DotMark({ still, tone }: { still: boolean; tone: DotTone }) {
  const ref = useRef<THREE.Points>(null);
  const { camera, gl, size } = useThree();
  // Phones get a coarser grid and a closer camera: fewer, bigger dots read better there.
  const small = size.width < 640;
  const grid = small ? 50 : 92;
  const spacing = SIZE / grid;
  useEffect(() => {
    camera.position.z = small ? 33 : 46;
    camera.updateProjectionMatrix();
  }, [camera, small]);
  const pointer = useRef(new THREE.Vector2(9, 9));
  const geometry = useMemo(() => {
    const positions = sampleMark(grid);
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    const rand = new Float32Array(positions.length / 3);
    for (let i = 0; i < rand.length; i += 1)
      rand[i] = Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1;
    g.setAttribute("aRand", new THREE.BufferAttribute(rand, 1));
    return g;
  }, [grid]);
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: vertex,
        fragmentShader: fragment,
        uniforms: {
          uTime: { value: 0 },
          uIntro: { value: still ? 1 : 0 },
          uMouse: { value: new THREE.Vector2(99, 99) },
          uSize: { value: 0 },
          uColor: { value: new THREE.Color(TONES[tone]) },
        },
      }),
    [still, tone],
  );
  useEffect(
    () => () => {
      geometry.dispose();
      material.dispose();
    },
    [geometry, material],
  );
  // The canvas ignores pointer events (the copy above it stays clickable), so track the
  // pointer on the window and convert it to this canvas's normalised coordinates.
  useEffect(() => {
    const move = (e: PointerEvent) => {
      const r = gl.domElement.getBoundingClientRect();
      pointer.current.set(
        ((e.clientX - r.left) / r.width) * 2 - 1,
        -((e.clientY - r.top) / r.height) * 2 + 1,
      );
    };
    const leave = () => pointer.current.set(9, 9);
    window.addEventListener("pointermove", move, { passive: true });
    document.addEventListener("pointerleave", leave);
    return () => {
      window.removeEventListener("pointermove", move);
      document.removeEventListener("pointerleave", leave);
    };
  }, [gl]);
  const plane = useMemo(
    () => new THREE.Plane(new THREE.Vector3(0, 0, 1), 0),
    [],
  );
  const ray = useMemo(() => new THREE.Raycaster(), []);
  const hit = useMemo(() => new THREE.Vector3(), []);
  useFrame((state, delta) => {
    const points = ref.current;
    const u = material.uniforms;
    // Dot diameter tracks the on-screen grid spacing, so dots never merge on small canvases.
    const fov = THREE.MathUtils.degToRad(
      (camera as THREE.PerspectiveCamera).fov,
    );
    u.uSize.value =
      (0.58 * spacing * state.size.height * state.viewport.dpr) /
      (2 * Math.tan(fov / 2));
    if (!points || still) return;
    u.uTime.value = state.clock.getElapsedTime();
    u.uIntro.value = Math.min(1, u.uIntro.value + delta * 0.55);
    const p = pointer.current;
    const inside = Math.abs(p.x) <= 1.2 && Math.abs(p.y) <= 1.2;
    points.rotation.y += ((inside ? p.x * 0.35 : 0) - points.rotation.y) * 0.05;
    points.rotation.x +=
      ((inside ? -p.y * 0.25 : 0) - points.rotation.x) * 0.05;
    if (inside) {
      ray.setFromCamera(p, camera);
      if (ray.ray.intersectPlane(plane, hit)) {
        points.worldToLocal(hit);
        u.uMouse.value.set(hit.x, hit.y);
      }
    } else u.uMouse.value.set(99, 99);
  });
  return <points ref={ref} geometry={geometry} material={material} />;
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

export function HeroScene({ tone = "blue" }: { tone?: DotTone } = {}) {
  const [mode, setMode] = useState<"off" | "live" | "still">("off");
  useEffect(() => {
    if (!hasWebGL()) return;
    const reduce =
      window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches ?? false;
    setMode(reduce ? "still" : "live");
  }, []);
  const dpr = useMemo<[number, number]>(() => [1, 2], []);
  if (mode === "off") return null;
  return (
    <SceneBoundary>
      <div className="hero-scene" aria-hidden="true">
        <Canvas
          dpr={dpr}
          frameloop={mode === "still" ? "demand" : "always"}
          gl={{
            antialias: true,
            alpha: true,
            powerPreference: "high-performance",
          }}
          camera={{ position: [0, 0, 46], fov: 40 }}
        >
          <DotMark still={mode === "still"} tone={tone} />
        </Canvas>
      </div>
    </SceneBoundary>
  );
}
