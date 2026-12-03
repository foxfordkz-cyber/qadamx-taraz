import { lazy, Suspense, useState } from "react";
import { hasWebGL } from "../../features/explore/webgl";

// Three.js is loaded only where WebGL exists; elsewhere the panel keeps its dot grid.
const HeroScene = lazy(() =>
  import("../../features/explore/HeroScene").then((m) => ({
    default: m.HeroScene,
  })),
);

/** Decorative login/registration panel: the dot-matrix Qadam mark over a dark grid. */
export function BrandArt() {
  const [webgl] = useState(() => hasWebGL());
  return (
    <div className="brand-art" aria-hidden="true">
      {webgl && (
        <Suspense fallback={null}>
          <HeroScene tone="light" />
        </Suspense>
      )}
      <span className="brand-art-word">QADAMX</span>
    </div>
  );
}
