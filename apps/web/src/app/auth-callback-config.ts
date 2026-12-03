// One exact callback per build. The public site origin is a build-time setting
// (VITE_PUBLIC_SITE_URL, a bare https origin); it defaults to the original
// Cloudflare site. No callback is derived from query strings, hosting metadata,
// forwarded headers or runtime input.
export const DEFAULT_PUBLIC_SITE_ORIGIN = "https://qadamx-taraz.pages.dev";

export function resolvePublicSiteOrigin(configured?: string) {
  const value = configured?.trim();
  if (!value) return DEFAULT_PUBLIC_SITE_ORIGIN;
  try {
    const url = new URL(value);
    if (
      url.protocol !== "https:" ||
      url.origin !== value.replace(/\/$/, "") ||
      url.username ||
      url.password ||
      url.search ||
      url.hash ||
      (url.pathname !== "/" && url.pathname !== "")
    )
      return DEFAULT_PUBLIC_SITE_ORIGIN;
    return url.origin;
  } catch {
    return DEFAULT_PUBLIC_SITE_ORIGIN;
  }
}

// The build config (vite.config.ts) evaluates this in Node, where the value comes
// from the build environment; the browser bundle receives the resolved constant.
const configuredSite: string | undefined =
  import.meta.env?.VITE_PUBLIC_SITE_URL ??
  (typeof process !== "undefined"
    ? process.env.VITE_PUBLIC_SITE_URL
    : undefined);

export const PRODUCTION_EMAIL_CALLBACK_URL = `${resolvePublicSiteOrigin(
  configuredSite,
)}/auth/callback`;

export function registrationOriginAllowed(
  callback: string,
  origin: string,
  productionBuild = false,
) {
  if (callback !== PRODUCTION_EMAIL_CALLBACK_URL) return false;
  if (origin === new URL(callback).origin) return true;
  // Only isolated loopback development/tests bypass the deployed-origin check.
  // A production bundle never permits localhost or another deployment alias.
  if (productionBuild) return false;
  try {
    const url = new URL(origin);
    return (
      url.origin === origin &&
      url.protocol === "http:" &&
      ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname)
    );
  } catch {
    return false;
  }
}
