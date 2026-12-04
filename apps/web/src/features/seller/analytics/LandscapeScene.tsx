import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { useEffect, useMemo, useRef } from "react";
import type { Mesh } from "three";
import { readSceneColors } from "../../explore/sceneTokens";
import { prefersReducedMotion } from "./motion";
import type { Cell } from "./landscapeModel";

const STEP = 1.15;

function Bar({
  cell,
  height,
  x,
  z,
  selected,
  color,
  highlight,
  onSelect,
  animate,
}: {
  cell: Cell;
  height: number;
  x: number;
  z: number;
  selected: boolean;
  color: string;
  highlight: string;
  onSelect: (cell: Cell) => void;
  animate: boolean;
}) {
  const mesh = useRef<Mesh>(null);
  const invalidate = useThree((s) => s.invalidate);
  const grown = useRef(animate ? 0 : 1);
  useFrame((_, delta) => {
    if (!mesh.current || grown.current >= 1) return;
    grown.current = Math.min(1, grown.current + delta / 0.9);
    const eased = 1 - Math.pow(1 - grown.current, 3);
    mesh.current.scale.y = Math.max(0.001, eased);
    mesh.current.position.y = (height * eased) / 2;
    invalidate();
  });
  const h = Math.max(height, 0.04);
  return (
    <mesh
      ref={mesh}
      position={[x, animate ? 0 : h / 2, z]}
      scale={[1, animate ? 0.001 : 1, 1]}
      onClick={(event) => {
        event.stopPropagation();
        onSelect(cell);
      }}
      onPointerOver={(event) => {
        event.stopPropagation();
        onSelect(cell);
      }}
    >
      <boxGeometry args={[0.8, h, 0.8]} />
      <meshStandardMaterial color={selected ? highlight : color} />
    </mesh>
  );
}

function Scene({
  cells,
  weeks,
  selected,
  onSelect,
  reduced,
}: {
  cells: Cell[];
  weeks: number;
  selected: string | null;
  onSelect: (cell: Cell) => void;
  reduced: boolean;
}) {
  const colors = useMemo(readSceneColors, []);
  const max = Math.max(1, ...cells.map((c) => c.value));
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => invalidate(), [selected, invalidate]);
  // A fixed vertical FOV clips tall bars on narrow (phone) canvases: move back as the
  // canvas gets narrower than the 1.9 aspect the camera was framed for.
  const camera = useThree((s) => s.camera);
  const aspect = useThree((s) => s.size.width / Math.max(1, s.size.height));
  const span = Math.max(9, weeks * STEP + 4);
  const distance = Math.min(1.9, Math.max(1, 1.9 / aspect));
  useEffect(() => {
    camera.position.set(
      span * 0.55 * distance,
      span * 0.6 * distance,
      span * 0.75 * distance,
    );
    camera.lookAt(0, 0, 0);
    invalidate();
  }, [camera, span, distance, invalidate]);
  const offsetX = (6 * STEP) / 2;
  const offsetZ = ((weeks - 1) * STEP) / 2;
  return (
    <>
      <ambientLight intensity={0.8} />
      <directionalLight position={[6, 9, 5]} intensity={1.1} />
      <mesh position={[0, -0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[7 * STEP + 1, weeks * STEP + 1]} />
        <meshStandardMaterial color={colors.ground} />
      </mesh>
      {cells.map((cell) => (
        <Bar
          key={cell.date}
          cell={cell}
          height={(cell.value / max) * 4}
          x={cell.weekday * STEP - offsetX}
          z={cell.week * STEP - offsetZ}
          selected={selected === cell.date}
          color={colors.green}
          highlight={colors.selected}
          onSelect={onSelect}
          animate={!reduced}
        />
      ))}
      <OrbitControls
        makeDefault
        enablePan={false}
        minDistance={5}
        maxDistance={Math.max(22, span * 1.2 * distance)}
        maxPolarAngle={Math.PI / 2.05}
        autoRotate={false}
        enableDamping={!reduced}
      />
    </>
  );
}

export default function LandscapeScene(props: {
  cells: Cell[];
  weeks: number;
  selected: string | null;
  onSelect: (cell: Cell) => void;
}) {
  const reduced = prefersReducedMotion();
  const size = Math.max(9, props.weeks * STEP + 4);
  return (
    <Canvas
      frameloop="demand"
      dpr={[1, 1.5]}
      gl={{ antialias: false, powerPreference: "low-power" }}
      camera={{ position: [size * 0.55, size * 0.6, size * 0.75], fov: 40 }}
      aria-hidden="true"
    >
      <Scene {...props} reduced={reduced} />
    </Canvas>
  );
}
