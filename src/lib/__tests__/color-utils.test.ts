import { describe, expect, test } from "bun:test";
import {
  convertColor,
  defaults,
  defaultsDark,
  formatOKLCHForCSS,
  generateThemeColorsFromPrimary,
  getReadableForeground,
  hexToHSL,
  hslToHex,
  hslToOKLCH,
  oklchToCSS,
  oklchToHSL,
  parseOKLCH,
  parseToHSL,
} from "@/lib/color-utils";
import {
  calculateContrastRatio,
  compositeColor,
  simulateColorVision,
} from "@/lib/accessibility";

describe("color-utils parsing and conversion", () => {
  test("parses hex colors with and without alpha", () => {
    const blue = parseToHSL("#3b82f6", "hex");
    expect(blue).toBeDefined();
    expect(blue?.hue).toBeCloseTo(217.2, 0);
    expect(blue?.saturation).toBeCloseTo(91.2, 0);
    expect(blue?.lightness).toBeCloseTo(59.8, 0);
    expect(blue?.alpha).toBe(1);

    const translucent = parseToHSL("#3b82f680", "hex");
    expect(translucent).toBeDefined();
    expect(translucent?.alpha).toBeCloseTo(128 / 255, 2);

    const short = parseToHSL("#38f", "hex");
    expect(short?.hue).toBeCloseTo(215, 0);
    expect(parseToHSL("#12345", "hex")).toBeNull();
  });

  test("parses rgb, hsl, space-separated hsl, and oklch inputs", () => {
    const rgb = parseToHSL("rgba(59, 130, 246, 0.5)", "rgb");
    expect(rgb?.alpha).toBe(0.5);
    expect(rgb?.hue).toBeCloseTo(217.2, 0);

    const hslFn = parseToHSL("hsl(210, 80%, 45%)", "hsl");
    expect(hslFn).toEqual({
      hue: 210,
      saturation: 80,
      lightness: 45,
      alpha: 1,
    });

    const hslSpace = parseToHSL("210 80% 45% / 50%", "auto");
    expect(hslSpace).toEqual({
      hue: 210,
      saturation: 80,
      lightness: 45,
      alpha: 0.5,
    });

    const oklch = parseToHSL("oklch(0.62 0.18 259 / 50%)", "oklch");
    expect(oklch).toBeDefined();
    expect(oklch?.alpha).toBe(0.5);
    expect(oklch?.hue).toBeGreaterThan(200);
  });

  test("returns null for invalid inputs", () => {
    expect(parseToHSL("", "auto")).toBeNull();
    expect(parseToHSL("not-a-color", "auto")).toBeNull();
    expect(parseToHSL("not-a-color", "hex")).toBeNull();
    expect(parseOKLCH("rgb(0, 0, 0)")).toBeNull();
    expect(convertColor("invalid", "hex")).toBeNull();
  });

  test("round-trips hex <-> hsl and hsl <-> oklch", () => {
    const hsl = hexToHSL("#3b82f6");
    const hex = hslToHex(hsl.hue, hsl.saturation, hsl.lightness);
    expect(hex.toLowerCase()).toBe("#3b82f6");

    const alphaHex = hslToHex(210, 80, 45, 0.5);
    expect(alphaHex).toMatch(/^#[0-9a-f]{8}$/i);

    const oklch = hslToOKLCH({ hue: 210, saturation: 80, lightness: 45, alpha: 1 });
    expect(formatOKLCHForCSS(oklch)).toMatch(/^\d+\.\d{4} \d+\.\d{4} \d+\.\d{2}$/);
    const css = oklchToCSS({ ...oklch, alpha: 0.5 });
    expect(css).toContain(" / 50%)");

    const parsedOklch = parseOKLCH("oklch(0.55 0.16 250 / 0.5)");
    expect(parsedOklch).toBeDefined();
    expect(parsedOklch?.l).toBeCloseTo(55, 5);
    expect(parsedOklch?.c).toBe(0.16);
    expect(parsedOklch?.h).toBe(250);
    expect(parsedOklch?.alpha).toBe(0.5);

    const backToHsl = oklchToHSL(oklch);
    expect(backToHsl.hue).toBeCloseTo(210, 0);
    expect(backToHsl.saturation).toBeCloseTo(80, 0);
    expect(backToHsl.lightness).toBeCloseTo(45, 0);
  });

  test("converts colors across output formats", () => {
    expect(convertColor("hsl(0, 100%, 50%)", "hex")).toBe("#ff0000");
    expect(convertColor("hsl(0, 100%, 50%)", "rgb")).toBe("rgb(255, 0, 0)");
    expect(convertColor("hsl(0, 100%, 50%)", "rgba")).toBe("rgba(255, 0, 0, 1)");
    expect(convertColor("#ff0000", "hsl")).toBe("hsl(0, 100%, 50%)");
    expect(convertColor("#ff0000", "custom")).toBe("--primary: 0 100% 50%;");
  });

  test("exposes complete light/dark defaults and primary palette generation", () => {
    const requiredTokens = [
      "background",
      "foreground",
      "primary",
      "primary-foreground",
      "secondary",
      "accent",
      "destructive",
      "border",
      "input",
      "ring",
      "chart-1",
      "sidebar",
    ];

    for (const token of requiredTokens) {
      expect(defaults[token]).toBeDefined();
      expect(defaultsDark[token]).toBeDefined();
    }

    const light = generateThemeColorsFromPrimary(210, 80, 45, false);
    const dark = generateThemeColorsFromPrimary(210, 80, 45, true);
    expect(light.primary.hue).toBe(210);
    expect(dark.primary.hue).toBe(210);
    expect(light.background.lightness).toBeGreaterThan(dark.background.lightness);
  });

  test("generates contrast-aware semantic foregrounds across extreme seeds", () => {
    const seeds = [
      { hue: 55, saturation: 95, lightness: 90 },
      { hue: 220, saturation: 90, lightness: 12 },
      { hue: 300, saturation: 8, lightness: 50 },
    ];

    for (const seed of seeds) {
      for (const darkMode of [false, true]) {
        const theme = generateThemeColorsFromPrimary(
          seed.hue,
          seed.saturation,
          seed.lightness,
          darkMode,
        );
        const pairs = [
          ["background", "foreground"],
          ["card", "card-foreground"],
          ["popover", "popover-foreground"],
          ["primary", "primary-foreground"],
          ["secondary", "secondary-foreground"],
          ["accent", "accent-foreground"],
          ["destructive", "destructive-foreground"],
        ] as const;

        for (const [background, foreground] of pairs) {
          expect(calculateContrastRatio(theme[background], theme[foreground])).toBeGreaterThan(4.49);
        }
      }
    }

    expect(getReadableForeground({ hue: 55, saturation: 95, lightness: 90 }).lightness).toBeLessThan(20);
    expect(getReadableForeground({ hue: 220, saturation: 90, lightness: 12 }).lightness).toBeGreaterThan(90);
  });

  test("supports alpha-aware compositing and color-vision simulation", () => {
    const white = { hue: 0, saturation: 0, lightness: 100, alpha: 1 };
    const translucentBlack = { hue: 0, saturation: 0, lightness: 0, alpha: 0.5 };
    const composite = compositeColor(translucentBlack, white);

    expect(composite.lightness).toBeCloseTo(50, 0);
    expect(calculateContrastRatio(translucentBlack, white)).toBeCloseTo(3.98, 1);

    for (const deficiency of ["protanopia", "deuteranopia", "tritanopia", "achromatopsia"] as const) {
      const simulated = simulateColorVision(defaults.primary, deficiency);
      expect(simulated.alpha).toBe(defaults.primary.alpha);
      expect(simulated.hue).toBeGreaterThan(-1);
      expect(simulated.hue).toBeLessThan(360);
    }
  });
});
