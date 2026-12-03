// three.js materials cannot read CSS variables, so scenes copy the shared tokens once.
const token = (name: string, fallback: string) => {
  try {
    return (
      getComputedStyle(document.documentElement)
        .getPropertyValue(name)
        .trim() || fallback
    );
  } catch {
    return fallback;
  }
};

export type SceneColors = ReturnType<typeof readSceneColors>;

export const readSceneColors = () => ({
  sky: token("--qadam-scene-sky", "#dfeceb"),
  paper: token("--qadam-paper", "#f6f1e6"),
  ground: token("--qadam-surface-muted", "#e9e9df"),
  bounce: token("--qadam-line-hover", "#b8c5b6"),
  plot: token("--qadam-white", "#fffdf8"),
  selected: token("--qadam-lime", "#f2b83a"),
  green: token("--qadam-green", "#0d5546"),
  subtle: token("--qadam-surface-subtle", "#f0f0e6"),
  rule: token("--qadam-muted-light", "#7d8a7f"),
});

/** Day and night palettes of the 3D Taraz map; literal values are fallbacks only. */
export const readMapColors = () => ({
  skyDay: token("--qadam-map3d-sky-day", "#e8ebf4"),
  skyNight: token("--qadam-map3d-sky-night", "#060918"),
  groundDay: token("--qadam-map3d-ground-day", "#f6f6f3"),
  groundNight: token("--qadam-map3d-ground-night", "#0d1023"),
  blockDay: token("--qadam-map3d-block-day", "#ececeb"),
  blockNight: token("--qadam-map3d-block-night", "#141831"),
  streetDay: token("--qadam-map3d-street-day", "#cfd2dc"),
  streetNight: token("--qadam-map3d-street-night", "#1c2142"),
  buildingDay: token("--qadam-map3d-building-day", "#ffffff"),
  buildingNight: token("--qadam-map3d-building-night", "#232846"),
  window: token("--qadam-map3d-window", "#a9b6ff"),
  treeDay: token("--qadam-map3d-tree-day", "#1d2757"),
  treeNight: token("--qadam-map3d-tree-night", "#0f1533"),
  trunk: token("--qadam-map3d-trunk", "#47474f"),
  water: token("--qadam-map3d-water", "#2a44ff"),
  lamp: token("--qadam-map3d-lamp", "#d4dbff"),
  sun: token("--qadam-map3d-sun", "#fff7ea"),
  moon: token("--qadam-map3d-moon", "#8d9dff"),
  car: token("--qadam-map3d-car", "#0c0c0e"),
  headlight: token("--qadam-map3d-headlight", "#fff3c4"),
  accent: token("--qadam-accent", "#2a44ff"),
  white: token("--qadam-white", "#ffffff"),
});
export type MapColors = ReturnType<typeof readMapColors>;
