import {
  THEME_SCHEMA_VERSION,
  Theme,
  createDefaultTheme,
  isValidColorConfig,
  normalizeColorConfig,
  normalizeRadius,
  validateTheme,
} from "./theme-model";
import { DEFAULT_RADIUS } from "./theme-tokens";
import { ColorConfig, ColorFormat } from "./types";

export interface ShareableThemeOptions {
  name?: string;
  radius?: string;
  format?: ColorFormat;
  includeAlpha?: boolean;
}

export interface DecodedURLTheme {
  light: Record<string, ColorConfig>;
  dark: Record<string, ColorConfig>;
  theme: Theme;
  migratedFromVersion: number;
}

interface CompactThemePayloadV0 {
  l: Record<string, number[]>;
  d: Record<string, number[]>;
}

interface CompactThemePayloadV1 extends CompactThemePayloadV0 {
  v: 1;
  n?: string;
  r?: string;
  f?: ColorFormat;
  a?: boolean;
}

function encodeUTF8Base64URL(value: string): string {
  const bytes = new TextEncoder().encode(value);
  let binary = "";
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=/g, "");
}

function decodeUTF8Base64URL(encoded: string): string {
  const base64 = encoded.replace(/-/g, "+").replace(/_/g, "/");
  const padded = base64 + "==".substring(0, (4 - (base64.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

function compressColors(
  colors: Record<string, ColorConfig>,
): Record<string, number[]> {
  const compressed: Record<string, number[]> = {};

  for (const [key, config] of Object.entries(colors)) {
    const normalized = normalizeColorConfig(config);
    compressed[key] = [
      Math.round(normalized.hue * 10) / 10,
      Math.round(normalized.saturation * 10) / 10,
      Math.round(normalized.lightness * 10) / 10,
      Math.round((normalized.alpha ?? 1) * 100) / 100,
    ];
  }

  return compressed;
}

function decompressColors(
  compressed: unknown,
): Record<string, ColorConfig> | null {
  if (!compressed || typeof compressed !== "object" || Array.isArray(compressed)) {
    return null;
  }

  const colors: Record<string, ColorConfig> = {};
  const entries = Object.entries(compressed as Record<string, unknown>);
  if (entries.length === 0) return null;

  for (const [key, values] of entries) {
    if (!Array.isArray(values) || values.length < 3) {
      return null;
    }

    const candidate: ColorConfig = {
      hue: Number(values[0]),
      saturation: Number(values[1]),
      lightness: Number(values[2]),
      alpha: values[3] !== undefined ? Number(values[3]) : 1,
    };

    if (!isValidColorConfig(candidate)) {
      return null;
    }

    colors[key] = candidate;
  }

  return colors;
}

/**
 * Encode a full versioned Theme model to a compact URL-safe string.
 */
export function encodeThemeModelToURL(theme: Theme): string {
  try {
    const payload: CompactThemePayloadV1 = {
      v: THEME_SCHEMA_VERSION,
      n: theme.name,
      r: normalizeRadius(theme.radius, DEFAULT_RADIUS),
      f: theme.format,
      ...(theme.includeAlpha ? { a: true } : {}),
      l: compressColors(theme.light),
      d: compressColors(theme.dark),
    };

    return encodeUTF8Base64URL(JSON.stringify(payload));
  } catch (error) {
    console.error("Failed to encode theme model:", error);
    return "";
  }
}

/**
 * Decode either a v1 versioned URL payload or a legacy v0 `{ l, d }` payload.
 */
export function decodeThemeModelFromURL(
  encoded: string,
): DecodedURLTheme | null {
  if (typeof encoded !== "string" || encoded.trim().length === 0) {
    return null;
  }

  try {
    const json = decodeUTF8Base64URL(encoded.trim());
    const parsed = JSON.parse(json) as Partial<CompactThemePayloadV1>;

    if (!parsed || typeof parsed !== "object") {
      return null;
    }

    const light = decompressColors(parsed.l);
    const dark = decompressColors(parsed.d);
    if (!light || !dark) {
      return null;
    }

    const version = typeof parsed.v === "number" ? parsed.v : 0;
    if (version !== 0 && version !== THEME_SCHEMA_VERSION) {
      return null;
    }

    const candidate = createDefaultTheme({
      name: typeof parsed.n === "string" && parsed.n.trim() ? parsed.n : "Shared Theme",
      light,
      dark,
      radius: typeof parsed.r === "string" ? parsed.r : DEFAULT_RADIUS,
      format: parsed.f === "oklch" ? "oklch" : "hsl",
      includeAlpha: Boolean(parsed.a),
      metadata: {
        source: "url",
        ...(version === 0 ? { migratedFromVersion: 0 } : {}),
      },
    });

    const validated = validateTheme(candidate);
    if (!validated.valid) {
      return null;
    }

    return {
      light,
      dark,
      theme: validated.theme,
      migratedFromVersion: version,
    };
  } catch (error) {
    console.error("Failed to decode theme:", error);
    return null;
  }
}

/**
 * Encode theme colors to a compact URL-safe string.
 * Emits versioned payload when metadata options are provided, or compact legacy-compatible payload otherwise.
 */
export function encodeThemeToURL(
  lightColors: Record<string, ColorConfig>,
  darkColors: Record<string, ColorConfig>,
  options?: ShareableThemeOptions,
): string {
  try {
    if (options) {
      const theme = createDefaultTheme({
        name: options.name ?? "Shared Theme",
        light: lightColors,
        dark: darkColors,
        radius: options.radius ?? DEFAULT_RADIUS,
        format: options.format ?? "hsl",
        includeAlpha: options.includeAlpha ?? false,
      });
      return encodeThemeModelToURL(theme);
    }

    const compactTheme: CompactThemePayloadV0 = {
      l: compressColors(lightColors),
      d: compressColors(darkColors),
    };

    return encodeUTF8Base64URL(JSON.stringify(compactTheme));
  } catch (error) {
    console.error("Failed to encode theme:", error);
    return "";
  }
}

/**
 * Decode theme colors from URL string (supports both v1 and legacy v0 payloads).
 */
export function decodeThemeFromURL(
  encoded: string,
): {
  light: Record<string, ColorConfig>;
  dark: Record<string, ColorConfig>;
  theme?: Theme;
} | null {
  const decoded = decodeThemeModelFromURL(encoded);
  if (!decoded) return null;

  return {
    light: decoded.light,
    dark: decoded.dark,
    theme: decoded.theme,
  };
}

/**
 * Generate a shareable URL with theme encoded
 */
export function generateShareableURL(
  lightColors: Record<string, ColorConfig>,
  darkColors: Record<string, ColorConfig>,
  baseURL?: string,
  options?: ShareableThemeOptions,
): string {
  const encoded = encodeThemeToURL(lightColors, darkColors, options);
  const base = baseURL || (typeof window !== "undefined" ? window.location.origin : "");
  return `${base}/?theme=${encoded}`;
}

/** Generate a versioned, read-only share page URL for a complete theme model. */
export function generateSharePageURL(
  theme: Theme,
  baseURL?: string,
): string {
  const encoded = encodeThemeModelToURL(theme);
  const base = baseURL || (typeof window !== "undefined" ? window.location.origin : "");
  return `${base}/share?theme=${encoded}`;
}

/**
 * Extract theme from current URL
 */
export function getThemeFromURL(): {
  light: Record<string, ColorConfig>;
  dark: Record<string, ColorConfig>;
  theme?: Theme;
} | null {
  if (typeof window === "undefined") return null;

  const params = new URLSearchParams(window.location.search);
  const themeParam = params.get("theme");

  if (!themeParam) return null;

  return decodeThemeFromURL(themeParam);
}

/**
 * Copy shareable URL to clipboard
 */
export async function copyShareableURL(
  lightColors: Record<string, ColorConfig>,
  darkColors: Record<string, ColorConfig>,
  options?: ShareableThemeOptions,
): Promise<boolean> {
  try {
    const url = generateShareableURL(lightColors, darkColors, undefined, options);
    await navigator.clipboard.writeText(url);
    return true;
  } catch (error) {
    console.error("Failed to copy URL:", error);
    return false;
  }
}

/**
 * Update URL with theme (without page reload)
 */
export function updateURLWithTheme(
  lightColors: Record<string, ColorConfig>,
  darkColors: Record<string, ColorConfig>,
  options?: ShareableThemeOptions,
): void {
  if (typeof window === "undefined") return;

  const encoded = encodeThemeToURL(lightColors, darkColors, options);
  const url = new URL(window.location.href);
  url.searchParams.set("theme", encoded);

  window.history.replaceState({}, "", url.toString());
}

/**
 * Clear theme from URL
 */
export function clearThemeFromURL(): void {
  if (typeof window === "undefined") return;

  const url = new URL(window.location.href);
  url.searchParams.delete("theme");

  window.history.replaceState({}, "", url.toString());
}
