import { describe, expect, test } from "bun:test";
import { defaults, defaultsDark, hslToOKLCH, oklchToCSS } from "@/lib/color-utils";
import { createDefaultTheme } from "@/lib/theme-model";
import { ColorConfig } from "@/lib/types";
import {
  decodeThemeFromURL,
  decodeThemeModelFromURL,
  encodeThemeModelToURL,
  encodeThemeToURL,
  generateShareableURL,
  generateSharePageURL,
  getThemeFromURL,
} from "@/lib/url-sharing";

function formatThemeCSS(
  light: Record<string, ColorConfig>,
  dark: Record<string, ColorConfig>,
  radius: string,
  format: "hsl" | "oklch",
): string {
  const formatValue = (config: ColorConfig): string => {
    if (format === "oklch") {
      return oklchToCSS(hslToOKLCH(config));
    }
    const h = Math.round(config.hue * 10) / 10;
    const s = Math.round(config.saturation * 10) / 10;
    const l = Math.round(config.lightness * 10) / 10;
    return `${h} ${s}% ${l}%`;
  };

  const lightVars = Object.entries(light)
    .map(([name, config]) => `    --${name}: ${formatValue(config)};`)
    .join("\n");
  const darkVars = Object.entries(dark)
    .map(([name, config]) => `    --${name}: ${formatValue(config)};`)
    .join("\n");

  return `:root {\n    --radius: ${radius};\n${lightVars}\n  }\n\n  .dark {\n${darkVars}\n  }`;
}

describe("theme serialization and URL sharing", () => {
  test("encodes and decodes legacy v0 light/dark theme tokens via URL payload", () => {
    const encoded = encodeThemeToURL(defaults, defaultsDark);
    expect(encoded).toMatch(/^[A-Za-z0-9_-]+$/);

    const decoded = decodeThemeFromURL(encoded);
    expect(decoded).toBeDefined();
    expect(decoded?.light.primary).toEqual(defaults.primary);
    expect(decoded?.dark.background).toEqual(defaultsDark.background);
    expect(decoded?.light["sidebar-ring"]).toEqual(defaults["sidebar-ring"]);

    const modelDecoded = decodeThemeModelFromURL(encoded);
    expect(modelDecoded?.migratedFromVersion).toBe(0);
  });

  test("round-trips versioned Theme model with Unicode name, radius, format, and alpha", () => {
    const theme = createDefaultTheme({
      name: "Café Bloom",
      radius: "0.75rem",
      format: "oklch",
      includeAlpha: true,
    });
    theme.light.primary = { hue: 217.2, saturation: 91.3, lightness: 59.8, alpha: 0.75 };

    const encoded = encodeThemeModelToURL(theme);
    const decoded = decodeThemeModelFromURL(encoded);

    expect(decoded).toBeDefined();
    expect(decoded?.migratedFromVersion).toBe(1);
    expect(decoded?.theme.name).toBe("Café Bloom");
    expect(decoded?.theme.radius).toBe("0.75rem");
    expect(decoded?.theme.format).toBe("oklch");
    expect(decoded?.theme.includeAlpha).toBe(true);
    expect(decoded?.light.primary).toEqual({
      hue: 217.2,
      saturation: 91.3,
      lightness: 59.8,
      alpha: 0.75,
    });
  });

  test("rounds fractional values cleanly and rejects malformed or out-of-range payloads", () => {
    const fractional: Record<string, ColorConfig> = {
      primary: { hue: 217.24, saturation: 91.26, lightness: 59.84, alpha: 0.754 },
    };
    const encoded = encodeThemeToURL(fractional, fractional);
    const decoded = decodeThemeFromURL(encoded);

    expect(decoded?.light.primary).toEqual({
      hue: 217.2,
      saturation: 91.3,
      lightness: 59.8,
      alpha: 0.75,
    });
    expect(decodeThemeFromURL("not-valid-base64-json!!!")).toBeNull();

    const invalidCoords = btoa(
      JSON.stringify({ v: 1, l: { primary: [200, 250, 50] }, d: { primary: [200, 50, 50] } }),
    )
      .replace(/\+/g, "-")
      .replace(/\//g, "_")
      .replace(/=/g, "");
    expect(decodeThemeModelFromURL(invalidCoords)).toBeNull();
  });

  test("builds shareable URLs and safely handles missing window", () => {
    const url = generateShareableURL(defaults, defaultsDark, "https://tonemify.example", {
      radius: "1rem",
      format: "oklch",
      name: "Shared OKLCH",
    });
    expect(url).toContain("https://tonemify.example/?theme=");

    const token = url.split("?theme=")[1];
    const decoded = decodeThemeModelFromURL(token);
    expect(decoded?.theme.radius).toBe("1rem");
    expect(decoded?.theme.format).toBe("oklch");
    expect(decoded?.theme.name).toBe("Shared OKLCH");
    expect(getThemeFromURL()).toBeNull();
  });

  test("builds a versioned read-only share page URL", () => {
    const theme = createDefaultTheme({ name: "Shared" });
    const url = generateSharePageURL(theme, "https://tonemify.example");
    expect(url.startsWith("https://tonemify.example/share?theme=")).toBe(true);
    expect(decodeThemeModelFromURL(new URL(url).searchParams.get("theme") ?? "")?.theme.name).toBe("Shared");
  });

  test("serializes baseline CSS blocks in HSL and OKLCH formats", () => {
    const hslCss = formatThemeCSS(defaults, defaultsDark, "0.5rem", "hsl");
    expect(hslCss).toContain(":root {");
    expect(hslCss).toContain("--radius: 0.5rem;");
    expect(hslCss).toContain("--primary: 210 80% 45%;");
    expect(hslCss).toContain(".dark {");

    const oklchCss = formatThemeCSS(defaults, defaultsDark, "0.5rem", "oklch");
    expect(oklchCss).toContain("--primary: oklch(");
  });
});
