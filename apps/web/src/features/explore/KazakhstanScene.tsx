import { Canvas } from "@react-three/fiber";
import { Html, OrbitControls } from "@react-three/drei";
import { useMemo } from "react";
import { readSceneColors } from "./sceneTokens";

export type MapRegion = {
  region: string;
  label: string;
  lat: number;
  lon: number;
  value: number;
};

const SCALE = 1.1;
const LAT0 = 48;
const LON0 = 67;
const TALLEST = 7;

/** Equirectangular placement around the middle of the country; a bar marks a regional centre. */
export function place(lat: number, lon: number) {
  const k = Math.cos((LAT0 * Math.PI) / 180);
  return { x: (lon - LON0) * k * SCALE, z: -(lat - LAT0) * SCALE };
}

export default function KazakhstanScene({
  regions,
  selected,
  onSelect,
}: {
  regions: MapRegion[];
  selected: string | null;
  onSelect: (region: string | null) => void;
}) {
  const colors = useMemo(readSceneColors, []);
  const max = Math.max(...regions.map((r) => r.value));
  return (
    <Canvas
      frameloop="demand"
      dpr={[1, 1.5]}
      camera={{ position: [0, 16, 15], fov: 38 }}
      onPointerMissed={() => onSelect(null)}
    >
      <color attach="background" args={[colors.sky]} />
      <ambientLight intensity={0.85} />
      <directionalLight position={[8, 14, 6]} intensity={1.1} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]}>
        <planeGeometry args={[34, 20]} />
        <meshStandardMaterial color={colors.ground} />
      </mesh>
      <gridHelper args={[34, 34, colors.rule, colors.bounce]} />
      {regions.map((r) => {
        const { x, z } = place(r.lat, r.lon);
        const height = Math.max(0.12, (r.value / max) * TALLEST);
        const on = selected === r.region;
        return (
          <group key={r.region} position={[x, 0, z]}>
            <mesh
              position={[0, height / 2, 0]}
              onClick={(e) => {
                e.stopPropagation();
                onSelect(r.region);
              }}
            >
              <boxGeometry args={[0.7, height, 0.7]} />
              <meshStandardMaterial
                color={on ? colors.selected : colors.green}
              />
            </mesh>
            <Html position={[0, height + 0.35, 0]} center distanceFactor={14}>
              <span
                className={`kzmap-tag${on ? " kzmap-tag--on" : ""}`}
                onClick={() => onSelect(r.region)}
              >
                {r.label}
              </span>
            </Html>
          </group>
        );
      })}
      <OrbitControls
        enablePan={false}
        enableDamping
        minPolarAngle={0.35}
        maxPolarAngle={1.25}
        minDistance={10}
        maxDistance={30}
      />
    </Canvas>
  );
}
