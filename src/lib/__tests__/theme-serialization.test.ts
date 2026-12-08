import { describe, expect, test } from "bun:test";
import { defaults, defaultsDark } from "@/lib/color-utils";
import {
  THEME_SCHEMA_VERSION,
  createDefaultTheme,
  migrateThemeData,
  validateTheme,
} from "@/lib/theme-model";
import {
  importThemeInput,
  detectThemeConventions,
  parseThemeCSS,
  parseThemeJSON,
  serializeThemeToCSS,
  serializeThemeToJSON,
  serializeThemeToTailwindV3,
  serializeThemeToTailwindV4,
  serializeThemeToStyleDictionary,
} from "@/lib/theme-serialization";
import { RADIUS_PRESETS } from "@/lib/theme-tokens";
import { diffThemes, formatThemeDiff } from "@/lib/theme-diff";

describe("theme-serialization and model contracts", () => {
  test("round-trips HSL CSS including radius and alpha", () => {
    const base = createDefaultTheme({
      name: "Ocean Alpha",
      radius: "0.75rem",
      format: "hsl",
      includeAlpha: true,
    });
    base.light.primary = { hue: 215, saturation: 82, lightness: 48, alpha: 0.5 };
    base.dark.accent = { hue: 280, saturation: 65, lightness: 55, alpha: 0.75 };

    const css = serializeThemeToCSS(base);
    const parsed = parseThemeCSS(css);

    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;

    expect(parsed.detectedFormat).toBe("hsl");
    expect(parsed.theme.radius).toBe("0.75rem");
    expect(parsed.theme.includeAlpha).toBe(true);
    expect(parsed.theme.light.primary.hue).toBeCloseTo(215, 0);
    expect(parsed.theme.light.primary.alpha).toBeCloseTo(0.5, 2);
    expect(parsed.theme.dark.accent.alpha).toBeCloseTo(0.75, 2);
  });

  test("round-trips OKLCH CSS including alpha and all radius presets", () => {
    for (const radius of RADIUS_PRESETS) {
      const theme = createDefaultTheme({
        name: `OKLCH-${radius}`,
        radius,
        format: "oklch",
        includeAlpha: true,
      });
      theme.light.primary = { hue: 210, saturation: 80, lightness: 45, alpha: 0.6 };

      const css = serializeThemeToCSS(theme);
      expect(css).toContain(`--radius: ${radius};`);
      expect(css).toContain("--primary: oklch(");

      const parsed = parseThemeCSS(css);
      expect(parsed.ok).toBe(true);
      if (!parsed.ok) continue;

      expect(parsed.detectedFormat).toBe("oklch");
      expect(parsed.theme.radius).toBe(radius);
      expect(parsed.theme.light.primary.hue).toBeCloseTo(210, 0);
      expect(parsed.theme.light.primary.alpha).toBeCloseTo(0.6, 2);
    }
  });

  test("preserves unknown tokens and strips CSS comments cleanly", () => {
    const css = `
      /* Commented out block should be ignored:
      :root { --primary: 0 0% 0%; }
      */
      :root {
        --radius: 0.3rem;
        --primary: 210 80% 45%;
        --brand-glow: 0 0 20px rgba(0, 0, 0, 0.2);
      }
      .dark {
        --primary: 210 80% 55%;
        --sidebar-custom: 1px solid red;
      }
    `;

    const parsed = parseThemeCSS(css);
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;

    expect(parsed.theme.radius).toBe("0.3rem");
    expect(parsed.theme.light.primary.hue).toBe(210);
    expect(parsed.unknownTokens.light["brand-glow"]).toBe("0 0 20px rgba(0, 0, 0, 0.2)");
    expect(parsed.unknownTokens.dark["sidebar-custom"]).toBe("1px solid red");
    expect(parsed.warnings.some((w) => w.code === "UNKNOWN_TOKEN")).toBe(true);

    const reserialized = serializeThemeToCSS(parsed.theme);
    expect(reserialized).toContain("--brand-glow: 0 0 20px rgba(0, 0, 0, 0.2);");
    expect(reserialized).toContain("--sidebar-custom: 1px solid red;");
  });

  test("round-trips versioned JSON and migrates legacy v0 JSON", () => {
    const theme = createDefaultTheme({
      name: "JSON Theme",
      radius: "1rem",
      format: "oklch",
      includeAlpha: true,
    });
    const json = serializeThemeToJSON(theme);
    const parsed = parseThemeJSON(json);

    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;

    expect(parsed.migratedFromVersion).toBe(THEME_SCHEMA_VERSION);
    expect(parsed.theme.name).toBe("JSON Theme");
    expect(parsed.theme.radius).toBe("1rem");
    expect(parsed.theme.format).toBe("oklch");

    const legacyV0 = JSON.stringify({
      name: "Legacy Palette",
      lightColors: { primary: defaults.primary, background: defaults.background },
      darkColors: { primary: defaultsDark.primary, background: defaultsDark.background },
      radius: "0.3rem",
    });

    const migrated = parseThemeJSON(legacyV0);
    expect(migrated.ok).toBe(true);
    if (!migrated.ok) return;

    expect(migrated.migratedFromVersion).toBe(0);
    expect(migrated.theme.schemaVersion).toBe(1);
    expect(migrated.theme.name).toBe("Legacy Palette");
    expect(migrated.theme.radius).toBe("0.3rem");
    expect(migrated.theme.light.foreground).toEqual(defaults.foreground);
  });

  test("rejects malformed CSS, malformed JSON, invalid radius, and invalid schema versions", () => {
    expect(parseThemeCSS("").ok).toBe(false);
    expect(parseThemeCSS("body { color: red; }").ok).toBe(false);

    const badRadius = parseThemeCSS(`:root { --radius: banana; --primary: 210 80% 45%; }`);
    expect(badRadius.ok).toBe(false);
    if (!badRadius.ok) {
      expect(badRadius.errors.some((e) => e.code === "INVALID_RADIUS")).toBe(true);
    }

    const badToken = parseThemeCSS(`:root { --primary: not-a-color; }`);
    expect(badToken.ok).toBe(false);
    if (!badToken.ok) {
      expect(badToken.errors[0].line).toBe(1);
      expect(badToken.errors[0].message).toContain("Line 1");
    }

    const badJson = parseThemeJSON("{ invalid json");
    expect(badJson.ok).toBe(false);
    if (!badJson.ok) {
      expect(badJson.errors[0].code).toBe("MALFORMED_JSON");
    }

    const futureVersion = migrateThemeData({
      schemaVersion: 99,
      name: "Future",
      light: defaults,
      dark: defaultsDark,
    });
    expect(futureVersion.ok).toBe(false);

    const badColor = validateTheme({
      schemaVersion: 1,
      name: "Broken",
      light: { primary: { hue: 200, saturation: 250, lightness: 50 } },
      dark: defaultsDark,
    });
    expect(badColor.valid).toBe(false);
  });

  test("imports JSON, full CSS, and explicit single-color inputs through unified importer", () => {
    const theme = createDefaultTheme({ name: "Imported JSON", radius: "0" });
    const jsonImport = importThemeInput(serializeThemeToJSON(theme), "auto");
    expect(jsonImport.ok).toBe(true);
    if (jsonImport.ok) {
      expect(jsonImport.kind).toBe("json");
      expect(jsonImport.theme.radius).toBe("0");
    }

    const shortHexImport = importThemeInput("#38f", "hex");
    expect(shortHexImport.ok).toBe(true);
    if (shortHexImport.ok) {
      expect(shortHexImport.kind).toBe("single-color");
      expect(shortHexImport.theme.light.primary.hue).toBeCloseTo(215, 0);
    }

    const autoSingleColor = importThemeInput("#3b82f6", "auto");
    expect(autoSingleColor.ok).toBe(false);
    if (!autoSingleColor.ok) {
      expect(autoSingleColor.errors[0].code).toBe("FORMAT_REQUIRED");
    }
  });

  test("detects source conventions for imported theme CSS", () => {
    expect(
      detectThemeConventions(`
        @import "tailwindcss";
        @theme inline { --color-primary: var(--primary); }
        :root { --primary: 210 80% 45%; }
      `),
    ).toEqual(["css-variables", "shadcn", "tailwind-v4"]);

    expect(detectThemeConventions("@tailwind base; @tailwind utilities;"))
      .toEqual(["tailwind-v3"]);

    const globalsImport = importThemeInput(`
      @tailwind base;
      @tailwind components;
      @tailwind utilities;
      :root { --primary: 210 80% 45%; --radius: 0.5rem; }
      .dark { --primary: 210 80% 65%; }
    `, "auto");
    expect(globalsImport.ok).toBe(true);
    if (globalsImport.ok) {
      expect(globalsImport.conventions).toEqual(["css-variables", "shadcn", "tailwind-v3"]);
      expect(globalsImport.theme.radius).toBe("0.5rem");
    }
  });

  test("exports Tailwind v3 and v4 integration formats", () => {
    const hslTheme = createDefaultTheme({ name: "Tailwind HSL", format: "hsl" });
    const v3 = serializeThemeToTailwindV3(hslTheme);
    const v4 = serializeThemeToTailwindV4(hslTheme);

    expect(v3).toContain('darkMode: ["class"]');
    expect(v3).toContain('"primary": "hsl(var(--primary))"');
    expect(v4).toContain("@theme inline");
    expect(v4).toContain("--color-primary: var(--primary);");
    expect(v4).toContain(":root {");

    const oklchTheme = createDefaultTheme({ format: "oklch" });
    expect(serializeThemeToTailwindV3(oklchTheme)).toContain(
      '"primary": "var(--primary)"',
    );
  });

  test("exports Style Dictionary-compatible tokens", () => {
    const output = JSON.parse(serializeThemeToStyleDictionary(createDefaultTheme({ format: "hsl" })));
    expect(output.color.light.primary.type).toBe("color");
    expect(output.color.dark.primary.value).toContain(" ");
    expect(output.radius.type).toBe("dimension");
  });

  test("creates deterministic theme diffs", () => {
    const before = createDefaultTheme({ name: "Before", radius: "0.5rem" });
    const after = createDefaultTheme({ name: "After", radius: "1rem", format: "oklch" });
    after.light.primary = { ...after.light.primary, hue: 240, alpha: 0.5 };
    after.dark["muted-foreground"] = {
      ...after.dark["muted-foreground"],
      lightness: 72,
    };

    const diff = diffThemes(before, after);
    expect(diff.map((entry) => entry.path)).toEqual([
      "dark.muted-foreground.lightness",
      "format",
      "light.primary.alpha",
      "light.primary.hue",
      "radius",
    ]);
    expect(formatThemeDiff(diff)).toContain("light.primary.hue:");
    expect(formatThemeDiff([])).toBe("No theme changes.");
  });
});
