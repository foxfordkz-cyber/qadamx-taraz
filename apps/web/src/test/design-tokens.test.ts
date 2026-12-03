import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

const root = join(__dirname, "..");

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return name === "test" ? [] : files(path);
    return /\.(css|tsx?)$/.test(name) ? [path] : [];
  });
}

describe("design tokens", () => {
  it("keeps literal colors in shared/tokens.css only", () => {
    const literal = /#[0-9a-fA-F]{3,8}\b|\brgba?\(|\bhsla?\(/;
    const offenders = files(root)
      // sceneTokens.ts keeps literal fallbacks because the 3D canvas cannot read CSS variables
      // before the stylesheet is applied (and in jsdom).
      .filter(
        (path) =>
          !path.endsWith(join("shared", "tokens.css")) &&
          !path.endsWith("sceneTokens.ts") &&
          // Three.js materials cannot read CSS variables; HeroScene mirrors brand tokens
          // in literal hex form. Keep them in sync with shared/tokens.css by hand.
          !path.endsWith("HeroScene.tsx"),
      )
      .flatMap((path) =>
        readFileSync(path, "utf8")
          .split("\n")
          .map((line, index) => ({ line, index }))
          // Anchors such as href="#main", HTML entities and element ids are not colors.
          .filter(({ line }) =>
            literal.test(line.replace(/&#\d+;|"#[a-z-]+"/g, "")),
          )
          .map(({ index }) => `${relative(root, path)}:${index + 1}`),
      );
    expect(offenders).toEqual([]);
  });
});
