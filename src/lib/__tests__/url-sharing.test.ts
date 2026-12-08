import { describe, expect, test } from "bun:test";
import { defaults, defaultsDark, hslToOKLCH, oklchToCSS } from "@/lib/color-utils";
import { ColorConfig } from "@/lib/types";
import {
  decodeThemeFromURL,
  encodeThemeToURL,
  generateShareableURL,
  getThemeFromURL,
} from "@/lib/url-sharing";

function formatThemeCSS(
  light: Record<string, ColorConfig>,
  dark: Record<string, ColorConfig>,
  radius: string,
  format: "hsl" | "oklch"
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
  test("encodes and decodes light/dark theme tokens via URL payload", () => {
    const encoded = encodeThemeToURL(defaults, defaultsDark);
    expect(encoded).toMatch(/^[A-Za-z0-9_-]+$/);

    const decoded = decodeThemeFromURL(encoded);
    expect(decoded).toBeDefined();
    expect(decoded?.light.primary).toEqual(defaults.primary);
    expect(decoded?.dark.background).toEqual(defaultsDark.background);
    expect(decoded?.light["sidebar-ring"]).toEqual(defaults["sidebar-ring"]);
  });

  test("rounds fractional values cleanly and rejects malformed payloads", () => {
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
  });

  test("builds shareable URLs and safely handles missing window", () => {
    const url = generateShareableURL(defaults, defaultsDark, "https://tonemify.example");
    expect(url).toContain("https://tonemify.example/?theme=");

    const token = url.split("?theme=")[1];
    const decoded = decodeThemeFromURL(token);
    expect(decoded?.light.primary).toEqual(defaults.primary);
    expect(getThemeFromURL()).toBeNull();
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
