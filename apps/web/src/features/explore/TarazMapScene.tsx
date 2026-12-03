import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import {
  Component,
  Suspense,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from "react";
import {
  AdditiveBlending,
  AmbientLight,
  CanvasTexture,
  BufferGeometry,
  Color,
  DirectionalLight,
  Float32BufferAttribute,
  Fog,
  HemisphereLight,
  InstancedMesh,
  Material,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
  PerspectiveCamera,
  PointsMaterial,
  SRGBColorSpace,
  Vector3,
  type Group,
  type Mesh,
} from "three";
import type { VenueAsset } from "./types";
import { readMapColors, type MapColors } from "./sceneTokens";
import { Projector, type ScreenPoints } from "./SceneAnchors";
import {
  BLOCKS,
  MAP_HALF,
  POND,
  STREETS,
  carAt,
  cityBuildings,
  cityCars,
  cityLamps,
  cityTrees,
  placeVenues,
  random,
  streetWidth,
  type Box,
  type Placement,
} from "./tarazLayout";

export interface MapVenue {
  slug: string;
  name: string;
  asset?: VenueAsset;
}

export interface TarazMapSceneProps {
  venues: MapVenue[];
  selected: string | null;
  night: boolean;
  /** prefers-reduced-motion: no traffic, no camera flight, frames only on demand. */
  reduced: boolean;
  /** The map is on screen; off screen it renders nothing. */
  active: boolean;
  /** Touch devices get smaller shadow maps and pixel ratio. */
  light: boolean;
  onSelect: (slug: string) => void;
  onLost: () => void;
}

class Boundary extends Component<
  { children: ReactNode; fallback: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

/** Window grid for the houses: dark walls, some lit windows. Used as an emissive map. */
function windowTexture(c: MapColors) {
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 128;
  const g = canvas.getContext("2d");
  if (g) {
    const rnd = random(3);
    g.fillStyle = c.car;
    g.fillRect(0, 0, 64, 128);
    for (let col = 0; col < 4; col++)
      for (let row = 0; row < 8; row++) {
        g.fillStyle = rnd() < 0.62 ? c.white : c.car;
        g.fillRect(5 + col * 15, 6 + row * 15, 9, 8);
      }
  }
  const t = new CanvasTexture(canvas);
  t.colorSpace = SRGBColorSpace;
  return t;
}

function makeMaterials(c: MapColors) {
  const windows = windowTexture(c);
  return {
    windows,
    roof: new MeshStandardMaterial({ color: c.buildingDay, roughness: 0.9 }),
    ground: new MeshStandardMaterial({ color: c.groundDay, roughness: 1 }),
    block: new MeshStandardMaterial({ color: c.blockDay, roughness: 1 }),
    street: new MeshStandardMaterial({ color: c.streetDay, roughness: 0.95 }),
    lit: new MeshStandardMaterial({
      color: c.buildingDay,
      roughness: 0.85,
      emissive: c.window,
      emissiveMap: windows,
      emissiveIntensity: 0,
    }),
    dark: new MeshStandardMaterial({ color: c.buildingDay, roughness: 0.85 }),
    tree: new MeshStandardMaterial({
      color: c.treeDay,
      roughness: 0.9,
      flatShading: true,
    }),
    trunk: new MeshStandardMaterial({ color: c.trunk, roughness: 1 }),
    water: new MeshStandardMaterial({
      color: c.water,
      roughness: 0.2,
      metalness: 0.1,
      emissive: c.water,
      emissiveIntensity: 0.08,
    }),
    plot: new MeshStandardMaterial({ color: c.white, roughness: 0.9 }),
    lamp: new MeshBasicMaterial({ color: c.trunk }),
    car: new MeshStandardMaterial({
      color: c.car,
      roughness: 0.5,
      emissive: c.headlight,
      emissiveIntensity: 0,
    }),
    ring: new MeshBasicMaterial({
      color: c.accent,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    }),
    beam: new MeshBasicMaterial({
      color: c.accent,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: AdditiveBlending,
    }),
    cloud: new MeshStandardMaterial({
      color: c.white,
      transparent: true,
      opacity: 0.6,
      roughness: 1,
      depthWrite: false,
    }),
    stars: new PointsMaterial({
      color: c.white,
      size: 1.6,
      sizeAttenuation: false,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      fog: false,
    }),
  };
}
type Materials = ReturnType<typeof makeMaterials>;

const tmp = new Object3D();
function useInstances(
  ref: RefObject<InstancedMesh | null>,
  items: {
    x: number;
    y: number;
    z: number;
    sx: number;
    sy: number;
    sz: number;
    ry?: number;
  }[],
) {
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    items.forEach((b, i) => {
      tmp.position.set(b.x, b.y, b.z);
      tmp.scale.set(b.sx, b.sy, b.sz);
      tmp.rotation.set(0, b.ry ?? 0, 0);
      tmp.updateMatrix();
      mesh.setMatrixAt(i, tmp.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [ref, items]);
}

function Boxes({
  items,
  material,
  shadows = true,
}: {
  items: Box[];
  material: Material | Material[];
  shadows?: boolean;
}) {
  const ref = useRef<InstancedMesh>(null);
  useInstances(ref, items);
  if (!items.length) return null;
  return (
    <instancedMesh
      ref={ref}
      args={[undefined, material, items.length]}
      castShadow={shadows}
      receiveShadow
    >
      <boxGeometry />
    </instancedMesh>
  );
}

/** Ground, blocks, streets, pond: flat pieces that only receive shadows. */
function Ground({ m }: { m: Materials }) {
  const len = MAP_HALF * 2;
  const blocks = useMemo(
    () =>
      BLOCKS.map((b) => ({
        x: b.x,
        y: 0.15,
        z: b.z,
        sx: b.w,
        sy: 0.3,
        sz: b.d,
      })),
    [],
  );
  const streets = useMemo(
    () =>
      STREETS.flatMap((c) => [
        { x: c, y: 0.05, z: 0, sx: streetWidth(c), sy: 0.1, sz: len },
        { x: 0, y: 0.05, z: c, sx: len, sy: 0.1, sz: streetWidth(c) },
      ]),
    [len],
  );
  return (
    <group>
      <mesh material={m.ground} position={[0, -1.5, 0]} receiveShadow>
        <boxGeometry args={[len + 12, 3, len + 12]} />
      </mesh>
      <Boxes items={streets} material={m.street} shadows={false} />
      <Boxes items={blocks} material={m.block} shadows={false} />
      <mesh
        material={m.water}
        position={[POND.x, 0.34, POND.z]}
        rotation={[-Math.PI / 2, 0, 0]}
        receiveShadow
      >
        <circleGeometry args={[POND.r, 40]} />
      </mesh>
    </group>
  );
}

function Trees({ placements, m }: { placements: Placement[]; m: Materials }) {
  const trees = useMemo(() => cityTrees(placements), [placements]);
  const crowns = useMemo(
    () =>
      trees.map((t) => ({
        x: t.x,
        y: 0.3 + 1.2 * t.s + 2.2 * t.s,
        z: t.z,
        sx: t.s,
        sy: t.s,
        sz: t.s,
      })),
    [trees],
  );
  const trunks = useMemo(
    () =>
      trees.map((t) => ({
        x: t.x,
        y: 0.3 + 0.6 * t.s,
        z: t.z,
        sx: t.s,
        sy: t.s,
        sz: t.s,
      })),
    [trees],
  );
  const crownRef = useRef<InstancedMesh>(null);
  const trunkRef = useRef<InstancedMesh>(null);
  useInstances(crownRef, crowns);
  useInstances(trunkRef, trunks);
  return (
    <group>
      <instancedMesh
        ref={crownRef}
        args={[undefined, m.tree, crowns.length]}
        castShadow
      >
        <coneGeometry args={[1.7, 4.4, 6]} />
      </instancedMesh>
      <instancedMesh ref={trunkRef} args={[undefined, m.trunk, trunks.length]}>
        <cylinderGeometry args={[0.25, 0.3, 1.2, 5]} />
      </instancedMesh>
    </group>
  );
}

function Lamps({ m }: { m: Materials }) {
  const lamps = useMemo(
    () =>
      cityLamps().map((l) => ({
        x: l.x,
        y: 2.2,
        z: l.z,
        sx: 0.45,
        sy: 0.45,
        sz: 0.45,
      })),
    [],
  );
  const ref = useRef<InstancedMesh>(null);
  useInstances(ref, lamps);
  return (
    <instancedMesh ref={ref} args={[undefined, m.lamp, lamps.length]}>
      <sphereGeometry args={[1, 8, 6]} />
    </instancedMesh>
  );
}

function Traffic({ m, moving }: { m: Materials; moving: boolean }) {
  const cars = useMemo(() => cityCars(), []);
  const ref = useRef<InstancedMesh>(null);
  const time = useRef(0);
  const place = (t: number) => {
    const mesh = ref.current;
    if (!mesh) return;
    cars.forEach((car, i) => {
      const p = carAt(car, t);
      tmp.position.set(p.x, 0.75, p.z);
      tmp.rotation.set(0, p.ry, 0);
      tmp.scale.set(3.2, 1.1, 1.6);
      tmp.updateMatrix();
      mesh.setMatrixAt(i, tmp.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  };
  useLayoutEffect(() => place(time.current));
  useFrame((_, dt) => {
    if (!moving) return;
    time.current += Math.min(dt, 0.1);
    place(time.current);
  });
  return (
    <instancedMesh
      ref={ref}
      args={[undefined, m.car, cars.length]}
      frustumCulled={false}
    >
      <boxGeometry />
    </instancedMesh>
  );
}

function Clouds({ m, moving }: { m: Materials; moving: boolean }) {
  const group = useRef<Group>(null);
  const clouds = useMemo(() => {
    const rnd = random(41);
    return Array.from({ length: 4 }, () => ({
      x: (rnd() - 0.5) * 200,
      z: (rnd() - 0.5) * 200,
      s: 3 + rnd() * 2.5,
    }));
  }, []);
  useFrame((_, dt) => {
    if (!moving || !group.current) return;
    group.current.children.forEach((c, i) => {
      c.position.x += Math.min(dt, 0.1) * (1.5 + i * 0.3);
      if (c.position.x > 130) c.position.x = -130;
    });
  });
  return (
    <group ref={group}>
      {clouds.map((c, i) => (
        <group
          key={i}
          position={[c.x, 62 + i * 4, c.z]}
          scale={[c.s * 1.6, c.s * 0.55, c.s]}
        >
          <mesh material={m.cloud}>
            <sphereGeometry args={[1, 10, 8]} />
          </mesh>
          <mesh material={m.cloud} position={[1.1, -0.2, 0.2]} scale={0.75}>
            <sphereGeometry args={[1, 10, 8]} />
          </mesh>
          <mesh material={m.cloud} position={[-1.1, -0.25, -0.1]} scale={0.7}>
            <sphereGeometry args={[1, 10, 8]} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function Stars({ m }: { m: Materials }) {
  const geometry = useMemo(() => {
    const rnd = random(77);
    const pts: number[] = [];
    for (let i = 0; i < 260; i++) {
      const a = rnd() * Math.PI * 2,
        e = 0.15 + rnd() * 1.2,
        r = 420;
      pts.push(
        Math.cos(a) * Math.cos(e) * r,
        Math.sin(e) * r,
        Math.sin(a) * Math.cos(e) * r,
      );
    }
    const g = new BufferGeometry();
    g.setAttribute("position", new Float32BufferAttribute(pts, 3));
    return g;
  }, []);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return <points geometry={geometry} material={m.stars} />;
}

function VenueModel({ url }: { url: string }) {
  const { scene } = useGLTF(url);
  const { gl, invalidate } = useThree();
  // The cached scene can be on screen elsewhere (venue page), so the map uses a copy.
  const copy = useMemo(() => {
    const c = scene.clone(true);
    c.traverse((o) => {
      const mesh = o as Mesh;
      if (mesh.isMesh) {
        mesh.castShadow = true;
        mesh.receiveShadow = true;
      }
    });
    return c;
  }, [scene]);
  // Shadows are drawn once per change, so a model that arrives asks for a new shadow map.
  useLayoutEffect(() => {
    gl.shadowMap.needsUpdate = true;
    invalidate();
  }, [copy, gl, invalidate]);
  return <primitive object={copy} />;
}

function Venue({
  venue,
  place,
  m,
  hovered,
  onHover,
  onSelect,
}: {
  venue: MapVenue;
  place: Placement;
  m: Materials;
  hovered: boolean;
  onHover: (slug: string | null) => void;
  onSelect: (slug: string) => void;
}) {
  // Until the model arrives (or if it fails), a plain block of the same size stands in.
  const stand = (
    <mesh
      material={m.dark}
      position={[place.x, place.slab + place.h / 2, place.z]}
      castShadow
      receiveShadow
    >
      <boxGeometry args={[place.w, place.h, place.d]} />
    </mesh>
  );
  return (
    <group
      onClick={(e) => {
        e.stopPropagation();
        onSelect(venue.slug);
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        onHover(venue.slug);
      }}
      onPointerOut={() => onHover(null)}
    >
      <mesh
        material={m.plot}
        position={[place.x, place.slab / 2, place.z]}
        receiveShadow
        scale={hovered ? [1.03, 1, 1.03] : [1, 1, 1]}
      >
        <boxGeometry args={[place.w + 6, place.slab, place.d + 6]} />
      </mesh>
      {venue.asset ? (
        <Boundary fallback={stand}>
          <Suspense fallback={stand}>
            <group position={place.origin} scale={place.scale}>
              <VenueModel url={venue.asset.model_url} />
            </group>
          </Suspense>
        </Boundary>
      ) : (
        stand
      )}
    </group>
  );
}

/** Pulsing outline and a soft light beam over the chosen venue. */
function Highlight({
  place,
  m,
  moving,
}: {
  place: Placement | undefined;
  m: Materials;
  moving: boolean;
}) {
  const ring = useRef<Group>(null);
  const beam = useRef<Mesh>(null);
  const clock = useRef(0);
  const { invalidate } = useThree();
  useEffect(() => invalidate(), [place, invalidate]);
  useFrame((_, dt) => {
    clock.current += Math.min(dt, 0.1);
    const pulse = moving ? 0.5 + 0.5 * Math.sin(clock.current * 2.4) : 1;
    const target = place ? 1 : 0;
    const want = target * (0.55 + 0.4 * pulse);
    m.ring.opacity = moving
      ? m.ring.opacity + (want - m.ring.opacity) * 0.2
      : want;
    m.beam.opacity = place ? 0.07 + 0.06 * pulse : 0;
    if (ring.current && place) {
      ring.current.position.set(place.x, place.slab + 0.05, place.z);
      const grow = 1 + (moving ? 0.03 * pulse : 0);
      ring.current.scale.set(grow, 1, grow);
    }
    if (beam.current && place) {
      beam.current.position.set(place.x, place.h / 2 + 30, place.z);
      beam.current.scale.set(
        Math.max(place.w, place.d) / 2.6,
        1,
        Math.max(place.w, place.d) / 2.6,
      );
    }
  });
  const w = (place?.w ?? 0) + 8,
    d = (place?.d ?? 0) + 8;
  return (
    <>
      <group ref={ring} visible={!!place}>
        {[
          [0, d / 2, w, 0.9],
          [0, -d / 2, w, 0.9],
          [w / 2, 0, 0.9, d],
          [-w / 2, 0, 0.9, d],
        ].map(([x, z, sx, sz], i) => (
          <mesh key={i} material={m.ring} position={[x, 0, z]}>
            <boxGeometry args={[sx, 0.25, sz]} />
          </mesh>
        ))}
      </group>
      <mesh ref={beam} material={m.beam} visible={!!place}>
        <cylinderGeometry args={[0.3, 1, 60, 24, 1, true]} />
      </mesh>
    </>
  );
}

/** Day/night: one value from 0 to 1 eases between the two palettes. */
function Theme({
  m,
  c,
  night,
  reduced,
  lights,
}: {
  m: Materials;
  c: MapColors;
  night: boolean;
  reduced: boolean;
  lights: RefObject<{
    ambient: AmbientLight | null;
    hemi: HemisphereLight | null;
    sun: DirectionalLight | null;
    glow: (DirectionalLight | null)[];
  }>;
}) {
  const { scene, gl, invalidate } = useThree();
  const k = useRef(night ? 1 : 0);
  const pal = useMemo(() => {
    const col = (v: string) => new Color(v);
    return {
      sky: [col(c.skyDay), col(c.skyNight)],
      ground: [col(c.groundDay), col(c.groundNight)],
      block: [col(c.blockDay), col(c.blockNight)],
      street: [col(c.streetDay), col(c.streetNight)],
      building: [col(c.buildingDay), col(c.buildingNight)],
      tree: [col(c.treeDay), col(c.treeNight)],
      lamp: [col(c.streetDay), col(c.lamp)],
      sun: [col(c.sun), col(c.moon)],
      plot: [col(c.white), col(c.buildingNight)],
    };
  }, [c]);
  const background = useMemo(() => new Color(), []);
  const apply = (v: number) => {
    const mix = (pair: Color[], target: Color) =>
      target.lerpColors(pair[0], pair[1], v);
    mix(pal.sky, background);
    scene.background = background;
    if (scene.fog instanceof Fog) mix(pal.sky, scene.fog.color);
    mix(pal.ground, m.ground.color);
    mix(pal.block, m.block.color);
    mix(pal.street, m.street.color);
    mix(pal.building, m.lit.color);
    mix(pal.building, m.dark.color);
    mix(pal.building, m.roof.color);
    mix(pal.tree, m.tree.color);
    mix(pal.lamp, m.lamp.color);
    mix(pal.plot, m.plot.color);
    m.lit.emissiveIntensity = 1.15 * v;
    m.car.emissiveIntensity = 0.9 * v;
    m.water.emissiveIntensity = 0.08 + 0.3 * v;
    m.cloud.opacity = 0.6 * (1 - v);
    m.stars.opacity = v;
    const l = lights.current;
    if (l.ambient) l.ambient.intensity = 0.22 - 0.1 * v;
    if (l.hemi) l.hemi.intensity = 0.55 - 0.38 * v;
    if (l.sun) {
      l.sun.intensity = 1.9 - 1.35 * v;
      mix(pal.sun, l.sun.color);
    }
    for (const g of l.glow) if (g) g.intensity = 0.9 * v;
    gl.shadowMap.needsUpdate = true;
  };
  useLayoutEffect(() => {
    apply(k.current);
    invalidate();
  }, [pal]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => invalidate(), [night, invalidate]);
  useFrame((_, dt) => {
    const target = night ? 1 : 0;
    if (Math.abs(k.current - target) < 0.002) return;
    k.current = reduced
      ? target
      : k.current + (target - k.current) * Math.min(1, Math.min(dt, 0.1) * 2.6);
    if (Math.abs(k.current - target) < 0.002) k.current = target;
    apply(k.current);
    invalidate();
  });
  return null;
}

const VIEW = new Vector3(1, 0.92, 1.12).normalize();

/** Eases the camera to the overview or to the chosen venue. */
function Rig({
  placements,
  selected,
  reduced,
}: {
  placements: Placement[];
  selected: string | null;
  reduced: boolean;
}) {
  const { camera, size, invalidate } = useThree();
  const look = useRef(new Vector3());
  const goal = useMemo(() => ({ pos: new Vector3(), look: new Vector3() }), []);
  const first = useRef(true);
  useEffect(() => {
    const c = camera as PerspectiveCamera;
    const aspect = size.width / Math.max(size.height, 1);
    const tanV = Math.tan((c.fov * Math.PI) / 360);
    const tanH = tanV * aspect;
    const p = placements.find((v) => v.slug === selected);
    let dist: number;
    if (p) {
      const half = Math.max(p.w, p.d) * 0.62 + 5;
      goal.look.set(p.x, p.h * 0.3, p.z);
      dist = Math.max(half / tanH, (half * 0.75 + p.h * 0.4) / tanV);
    } else {
      const halfW = aspect < 1 ? 92 : 112;
      goal.look.set(0, 0, 6);
      dist = Math.max(halfW / tanH, 78 / tanV);
    }
    goal.pos.copy(VIEW).multiplyScalar(dist).add(goal.look);
    if (first.current || reduced) {
      camera.position.copy(goal.pos);
      look.current.copy(goal.look);
      camera.lookAt(look.current);
      first.current = false;
    }
    invalidate();
  }, [
    camera,
    goal,
    placements,
    reduced,
    selected,
    size.width,
    size.height,
    invalidate,
  ]);
  useFrame((_, dt) => {
    const near =
      camera.position.distanceTo(goal.pos) < 0.05 &&
      look.current.distanceTo(goal.look) < 0.05;
    if (near) return;
    const a = 1 - Math.exp(-Math.min(dt, 1 / 30) * 3.2);
    camera.position.lerp(goal.pos, a);
    look.current.lerp(goal.look, a);
    camera.lookAt(look.current);
    invalidate();
  });
  return null;
}

/** Shadows are static (cars and clouds cast none), so the map is drawn into the shadow map on change only. */
function StaticShadows() {
  const { gl } = useThree();
  useEffect(() => {
    gl.shadowMap.autoUpdate = false;
    gl.shadowMap.needsUpdate = true;
  }, [gl]);
  return null;
}

export default function TarazMapScene({
  venues,
  selected,
  night,
  reduced,
  active,
  light,
  onSelect,
  onLost,
}: TarazMapSceneProps) {
  const [colors] = useState(readMapColors);
  const m = useMemo(() => makeMaterials(colors), [colors]);
  useEffect(() => () => Object.values(m).forEach((mat) => mat.dispose()), [m]);
  const placements = useMemo(() => placeVenues(venues), [venues]);
  const buildings = useMemo(() => cityBuildings(placements), [placements]);
  const lit = useMemo(() => buildings.filter((b) => b.lit), [buildings]);
  // Box faces: +x, -x, roof, floor, +z, -z. Windows on the walls only.
  const litFaces = useMemo(
    () => [m.lit, m.lit, m.roof, m.roof, m.lit, m.lit],
    [m],
  );
  const dark = useMemo(() => buildings.filter((b) => !b.lit), [buildings]);
  const [hover, setHover] = useState<string | null>(null);
  const [screen, setScreen] = useState<ScreenPoints>({});
  const lights = useRef<{
    ambient: AmbientLight | null;
    hemi: HemisphereLight | null;
    sun: DirectionalLight | null;
    glow: (DirectionalLight | null)[];
  }>({ ambient: null, hemi: null, sun: null, glow: [] });
  const moving = active && !reduced;
  useEffect(() => {
    document.body.style.cursor = hover ? "pointer" : "";
    return () => {
      document.body.style.cursor = "";
    };
  }, [hover]);
  const chosen = placements.find((p) => p.slug === selected);
  const shadowSize = light ? 1024 : 2048;
  return (
    <div className="tmap-canvas">
      <Canvas
        shadows="percentage"
        frameloop={active ? (reduced ? "demand" : "always") : "never"}
        dpr={[1, light ? 1.5 : 2]}
        camera={{ fov: 30, near: 1, far: 1400, position: [200, 180, 220] }}
        gl={{ antialias: true, powerPreference: "default" }}
        onCreated={({ gl }) => {
          gl.domElement.addEventListener("webglcontextlost", onLost, {
            once: true,
          });
        }}
      >
        <fog attach="fog" args={[colors.skyDay, 420, 900]} />
        <ambientLight
          ref={(l) => {
            lights.current.ambient = l;
          }}
          intensity={0.85}
        />
        <hemisphereLight
          ref={(l) => {
            lights.current.hemi = l;
          }}
          args={[colors.white, colors.groundDay, 0.9]}
        />
        <directionalLight
          ref={(l) => {
            lights.current.sun = l;
            // Directional shadow cameras do not refresh their projection by themselves.
            l?.shadow.camera.updateProjectionMatrix();
          }}
          position={[-95, 130, 55]}
          intensity={2.3}
          castShadow
          shadow-mapSize={[shadowSize, shadowSize]}
          shadow-bias={-0.0004}
          shadow-normalBias={0.04}
          shadow-radius={4}
          shadow-camera-left={-135}
          shadow-camera-right={135}
          shadow-camera-top={135}
          shadow-camera-bottom={-135}
          shadow-camera-near={10}
          shadow-camera-far={420}
        />
        {/* Soft blue fill from the street side, only at night. */}
        <directionalLight
          ref={(l) => {
            lights.current.glow[0] = l;
          }}
          color={colors.window}
          position={[-80, 30, -60]}
          intensity={0}
        />
        <StaticShadows />
        <Theme
          m={m}
          c={colors}
          night={night}
          reduced={reduced}
          lights={lights}
        />
        <Rig placements={placements} selected={selected} reduced={reduced} />
        <Ground m={m} />
        <Boxes items={lit} material={litFaces} />
        <Boxes items={dark} material={m.dark} />
        <Trees placements={placements} m={m} />
        <Lamps m={m} />
        <Traffic m={m} moving={moving} />
        <Clouds m={m} moving={moving} />
        <Stars m={m} />
        {venues.map((v, i) => (
          <Venue
            key={v.slug}
            venue={v}
            place={placements[i]}
            m={m}
            hovered={hover === v.slug}
            onHover={setHover}
            onSelect={onSelect}
          />
        ))}
        <Highlight place={chosen} m={m} moving={moving} />
        <Projector
          anchors={placements.map((p) => ({ id: p.slug, position: p.top }))}
          onChange={setScreen}
        />
      </Canvas>
      {/* Name tags follow the buildings; the venue buttons under the map are the keyboard path. */}
      <div className="tmap-tags" aria-hidden="true">
        {venues.map((v) => {
          const point = screen[v.slug];
          if (!point?.visible) return null;
          const on = v.slug === selected || v.slug === hover;
          return (
            <button
              key={v.slug}
              type="button"
              tabIndex={-1}
              className={`tmap-tag${on ? " is-on" : ""}`}
              style={{ left: point.x, top: point.y }}
              onClick={() => onSelect(v.slug)}
              onMouseEnter={() => setHover(v.slug)}
              onMouseLeave={() => setHover(null)}
            >
              <span className="tmap-tag-dot" />
              {v.name}
            </button>
          );
        })}
      </div>
    </div>
  );
}
