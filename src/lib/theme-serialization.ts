import { parse as parseCuloriColor, hsl as toCuloriHsl } from "culori";
import {
  defaults,
  defaultsDark,
  generateThemeColorsFromPrimary,
  hslToOKLCH,
  oklchToCSS,
  parseToHSL,
} from "./color-utils";
import {
  DEFAULT_RADIUS,
  THEME_TOKEN_KEYS,
  isKnownThemeToken,
} from "./theme-tokens";
import {
  Theme,
  ThemeTokenValues,
  ThemeValidationIssue,
  createDefaultTheme,
  isValidColorConfig,
  isValidRadius,
  migrateThemeData,
  normalizeColorConfig,
  normalizeRadius,
} from "./theme-model";
import { ColorConfig, ColorFormat, ColorInputFormat } from "./types";

export interface ThemeCSSSerializeOptions {
  format?: ColorFormat;
  includeAlpha?: boolean;
  radius?: string;
}

export type ThemeJSONParseResult =
  | {
      ok: true;
      theme: Theme;
      migratedFromVersion: number;
      warnings: ThemeValidationIssue[];
    }
  | {
      ok: false;
      errors: ThemeValidationIssue[];
    };

export interface ThemeCSSParseOptions {
  fillMissingFromPrimary?: boolean;
  defaultRadius?: string;
  name?: string;
}

export type ThemeConvention =
  | "shadcn"
  | "tailwind-v3"
  | "tailwind-v4"
  | "css-variables";

export function detectThemeConventions(css: string): ThemeConvention[] {
  const conventions = new Set<ThemeConvention>();

  if (/:root\s*\{|\.dark\s*\{|--[a-zA-Z0-9-]+\s*:/.test(css)) {
    conventions.add("css-variables");
  }
  if (/--(?:background|foreground|primary|primary-foreground)\s*:/.test(css)) {
    conventions.add("shadcn");
  }
  if (
    /@theme(?:\s+inline)?\s*\{|@import\s+["']tailwindcss["']|--color-[a-zA-Z0-9-]+\s*:/.test(
      css,
    )
  ) {
    conventions.add("tailwind-v4");
  }
  if (/@tailwind\s+(?:base|components|utilities)|@config\s+/.test(css)) {
    conventions.add("tailwind-v3");
  }

  return [...conventions];
}

export type ThemeCSSParseResult =
  | {
      ok: true;
      theme: Theme;
      detectedFormat: ColorFormat;
      unknownTokens: {
        light: Record<string, string>;
        dark: Record<string, string>;
      };
      conventions: ThemeConvention[];
      warnings: ThemeValidationIssue[];
    }
  | {
      ok: false;
      errors: ThemeValidationIssue[];
      warnings: ThemeValidationIssue[];
    };

export type ThemeImportResult =
  | {
      ok: true;
      kind: "json" | "css" | "single-color";
      theme: Theme;
      conventions: ThemeConvention[];
      warnings: ThemeValidationIssue[];
    }
  | {
      ok: false;
      errors: ThemeValidationIssue[];
      warnings: ThemeValidationIssue[];
    };

function roundTo(value: number, decimals: number): number {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

export function formatColorTokenForCSS(
  config: ColorConfig,
  format: ColorFormat,
  includeAlpha = false,
): string {
  const normalized = normalizeColorConfig(config);
  const alpha = normalized.alpha ?? 1;

  if (format === "oklch") {
    const oklchInput = includeAlpha || alpha < 1
      ? normalized
      : { ...normalized, alpha: 1 };
    return oklchToCSS(hslToOKLCH(oklchInput));
  }

  const h = roundTo(normalized.hue, 1);
  const s = roundTo(normalized.saturation, 1);
  const l = roundTo(normalized.lightness, 1);

  if (alpha < 1 && (includeAlpha || alpha < 1)) {
    const alphaPercent = roundTo(alpha * 100, 1);
    if (Number.isInteger(alphaPercent)) {
      return `${h} ${s}% ${l}% / ${alphaPercent}%`;
    }
    return `${h} ${s}% ${l}% / ${roundTo(alpha, 3)}`;
  }

  return `${h} ${s}% ${l}%`;
}

export function serializeThemeToCSS(
  theme: Pick<
    Theme,
    "light" | "dark" | "radius" | "format" | "includeAlpha" | "unknownTokens"
  >,
  options: ThemeCSSSerializeOptions = {},
): string {
  const format = options.format ?? theme.format ?? "hsl";
  const includeAlpha = options.includeAlpha ?? theme.includeAlpha ?? false;
  const radius = normalizeRadius(options.radius ?? theme.radius, DEFAULT_RADIUS);

  const formatSection = (
    tokens: ThemeTokenValues,
    customTokens?: Record<string, string>,
  ): string[] => {
    const lines: string[] = [];
    const emitted = new Set<string>();

    for (const key of THEME_TOKEN_KEYS) {
      const config = tokens[key];
      if (!config) continue;
      lines.push(
        `    --${key}: ${formatColorTokenForCSS(config, format, includeAlpha)};`,
      );
      emitted.add(key);
    }

    for (const [key, config] of Object.entries(tokens)) {
      if (emitted.has(key)) continue;
      lines.push(
        `    --${key}: ${formatColorTokenForCSS(config, format, includeAlpha)};`,
      );
      emitted.add(key);
    }

    if (customTokens) {
      for (const [key, rawValue] of Object.entries(customTokens)) {
        if (emitted.has(key)) continue;
        lines.push(`    --${key}: ${rawValue};`);
      }
    }

    return lines;
  };

  const lightLines = formatSection(theme.light, theme.unknownTokens?.light);
  const darkLines = formatSection(theme.dark, theme.unknownTokens?.dark);

  return `:root {\n    --radius: ${radius};\n${lightLines.join("\n")}\n  }\n\n  .dark {\n${darkLines.join("\n")}\n  }`;
}

export function serializeThemeToJSON(theme: Theme): string {
  return JSON.stringify(theme, null, 2);
}

/** Generate a Style Dictionary-compatible token tree with CSS color values. */
export function serializeThemeToStyleDictionary(theme: Theme): string {
  const toValue = (config: ColorConfig) =>
    formatColorTokenForCSS(config, theme.format, theme.includeAlpha);
  const section = (tokens: ThemeTokenValues) =>
    Object.fromEntries(
      Object.entries(tokens).map(([key, config]) => [key, { value: toValue(config), type: "color" }]),
    );

  return JSON.stringify(
    {
      color: {
        light: section(theme.light),
        dark: section(theme.dark),
      },
      radius: { value: theme.radius, type: "dimension" },
    },
    null,
    2,
  );
}

/** Generate Tailwind v4 CSS-first theme mappings for a shadcn token set. */
export function serializeThemeToTailwindV4(theme: Theme): string {
  const tokenMappings = THEME_TOKEN_KEYS.map(
    (key) => `  --color-${key}: var(--${key});`,
  ).join("\n");

  return `${serializeThemeToCSS(theme)}\n\n@theme inline {\n${tokenMappings}\n}`;
}

/** Generate a Tailwind v3-compatible config fragment backed by CSS variables. */
export function serializeThemeToTailwindV3(theme: Theme): string {
  const colorValue = (key: string) =>
    theme.format === "hsl" ? `hsl(var(--${key}))` : `var(--${key})`;
  const colors = THEME_TOKEN_KEYS.map(
    (key) => `      "${key}": "${colorValue(key)}",`,
  ).join("\n");

  return `/** Generated by Tonemify */
module.exports = {
  darkMode: ["class"],
  theme: {
    extend: {
      colors: {
${colors}
      },
    },
  },
};`;
}

export function parseThemeJSON(raw: string): ThemeJSONParseResult {
  if (typeof raw !== "string" || raw.trim().length === 0) {
    return {
      ok: false,
      errors: [
        {
          code: "EMPTY_JSON",
          field: "root",
          message: "Theme JSON input cannot be empty.",
        },
      ],
    };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch (error) {
    return {
      ok: false,
      errors: [
        {
          code: "MALFORMED_JSON",
          field: "root",
          message:
            error instanceof Error
              ? `Malformed JSON: ${error.message}`
              : "Malformed JSON input.",
        },
      ],
    };
  }

  const migrated = migrateThemeData(parsed);
  if (!migrated.ok) {
    return {
      ok: false,
      errors: migrated.errors,
    };
  }

  return {
    ok: true,
    theme: migrated.theme,
    migratedFromVersion: migrated.migratedFromVersion,
    warnings: migrated.warnings,
  };
}

function expandShortHex(value: string): string {
  const trimmed = value.trim();
  const shortMatch = trimmed.match(/^#?([a-fA-F0-9]{3,4})$/);
  if (!shortMatch) return trimmed;

  const chars = shortMatch[1].split("");
  const expanded = chars.map((ch) => ch + ch).join("");
  return `#${expanded}`;
}

export function parseColorString(
  rawValue: string,
  format: ColorInputFormat = "auto",
): ColorConfig | null {
  const trimmed = rawValue.trim();
  if (!trimmed) return null;

  const normalizedInput =
    format === "hex" || (format === "auto" && /^#?[a-fA-F0-9]{3,4}$/.test(trimmed))
      ? expandShortHex(trimmed)
      : trimmed;

  const parsed = parseToHSL(normalizedInput, format);
  if (parsed && isValidColorConfig(parsed)) {
    return normalizeColorConfig(parsed);
  }

  // Fallback to culori for standard CSS color syntax (e.g., space-separated hsl()/rgb(), named colors)
  if (format === "auto" || format === "hsl" || format === "rgb" || format === "oklch") {
    try {
      const culoriParsed = parseCuloriColor(normalizedInput);
      if (culoriParsed) {
        if (format === "hsl" && culoriParsed.mode !== "hsl") return null;
        if (format === "rgb" && culoriParsed.mode !== "rgb") return null;
        if (format === "oklch" && culoriParsed.mode !== "oklch") return null;

        const hslColor = toCuloriHsl(culoriParsed);
        if (hslColor) {
          const candidate: ColorConfig = {
            hue: hslColor.h ?? 0,
            saturation: (hslColor.s ?? 0) * 100,
            lightness: (hslColor.l ?? 0) * 100,
            alpha: hslColor.alpha ?? 1,
          };
          if (isValidColorConfig(candidate)) {
            return normalizeColorConfig(candidate);
          }
        }
      }
    } catch {
      return null;
    }
  }

  return null;
}

function stripCSSComments(css: string): string {
  return css.replace(/\/\*[\s\S]*?\*\//g, "");
}

function extractCSSBlocks(
  css: string,
  selectorRegex: RegExp,
): Array<{ content: string; start: number }> {
  const blocks: Array<{ content: string; start: number }> = [];
  let match: RegExpExecArray | null;
  while ((match = selectorRegex.exec(css)) !== null) {
    if (match[1]) {
      const openingBrace = match[0].indexOf("{");
      blocks.push({
        content: match[1],
        start: match.index + openingBrace + 1,
      });
    }
  }
  return blocks;
}

export function parseThemeCSS(
  css: string,
  options: ThemeCSSParseOptions = {},
): ThemeCSSParseResult {
  if (typeof css !== "string" || css.trim().length === 0) {
    return {
      ok: false,
      errors: [
        {
          code: "EMPTY_CSS",
          field: "root",
          message: "Theme CSS input cannot be empty.",
        },
      ],
      warnings: [],
    };
  }

  const cleaned = stripCSSComments(css);
  const conventions = detectThemeConventions(cleaned);
  const lightBlocks = extractCSSBlocks(cleaned, /:root\s*\{([^}]*)\}/g);
  const darkBlocks = extractCSSBlocks(cleaned, /\.dark\s*\{([^}]*)\}/g);

  if (lightBlocks.length === 0 && darkBlocks.length === 0) {
    return {
      ok: false,
      errors: [
        {
          code: "MISSING_THEME_SELECTORS",
          field: "root",
          message:
            'No ":root { ... }" or ".dark { ... }" blocks found in CSS input.',
        },
      ],
      warnings: [],
    };
  }

  const errors: ThemeValidationIssue[] = [];
  const warnings: ThemeValidationIssue[] = [];
  const parsedLight: ThemeTokenValues = {};
  const parsedDark: ThemeTokenValues = {};
  const unknownLight: Record<string, string> = {};
  const unknownDark: Record<string, string> = {};

  let oklchCount = 0;
  let hslCount = 0;
  let detectedRadius: string | undefined;
  let includeAlpha = false;

  const parseBlockDeclarations = (
    blockContent: string,
    blockStart: number,
    mode: "light" | "dark",
    target: ThemeTokenValues,
    unknownTarget: Record<string, string>,
  ) => {
    const declarationRegex = /--([a-zA-Z0-9-]+)\s*:\s*([^;]+);/g;
    let match: RegExpExecArray | null;

    while ((match = declarationRegex.exec(blockContent)) !== null) {
      const name = match[1].trim();
      const rawValue = match[2].trim();
      const line = cleaned.slice(0, blockStart + match.index).split("\n").length;

      if (name === "radius") {
        if (isValidRadius(rawValue)) {
          detectedRadius = normalizeRadius(rawValue, options.defaultRadius ?? DEFAULT_RADIUS);
        } else {
          errors.push({
            code: "INVALID_RADIUS",
            field: `${mode}.radius`,
            mode,
            token: "radius",
            line,
            message: `Line ${line}: invalid "--radius" value "${rawValue}" in ${mode} block.`,
          });
        }
        continue;
      }

      if (!isKnownThemeToken(name)) {
        unknownTarget[name] = rawValue;
        warnings.push({
          code: "UNKNOWN_TOKEN",
          field: `${mode}.${name}`,
          mode,
          token: name,
          message: `Unknown CSS variable "--${name}" in ${mode} block was preserved separately.`,
        });
        continue;
      }

      const parsedColor = parseColorString(rawValue, "auto");
      if (!parsedColor) {
        errors.push({
          code: "INVALID_COLOR_VALUE",
          field: `${mode}.${name}`,
          mode,
          token: name,
          line,
          message: `Line ${line}: failed to parse "--${name}: ${rawValue}" in ${mode} block.`,
        });
        continue;
      }

      if (/^oklch\(/i.test(rawValue)) {
        oklchCount += 1;
      } else {
        hslCount += 1;
      }

      if ((parsedColor.alpha ?? 1) < 1) {
        includeAlpha = true;
      }

      target[name] = parsedColor;
    }
  };

  for (const block of lightBlocks) {
    parseBlockDeclarations(block.content, block.start, "light", parsedLight, unknownLight);
  }

  for (const block of darkBlocks) {
    parseBlockDeclarations(block.content, block.start, "dark", parsedDark, unknownDark);
  }

  const parsedKnownCount =
    Object.keys(parsedLight).length + Object.keys(parsedDark).length;

  if (parsedKnownCount === 0) {
    if (errors.length === 0) {
      errors.push({
        code: "NO_VALID_TOKENS",
        field: "root",
        message: "No valid theme color variables found in CSS input.",
      });
    }
    return {
      ok: false,
      errors,
      warnings,
    };
  }

  const fillFromPrimary = options.fillMissingFromPrimary ?? true;
  const primarySeed = parsedLight.primary ?? parsedDark.primary;

  const fallbackLight =
    fillFromPrimary && primarySeed
      ? generateThemeColorsFromPrimary(
          primarySeed.hue,
          primarySeed.saturation,
          primarySeed.lightness,
          false,
        )
      : defaults;

  const fallbackDark =
    fillFromPrimary && primarySeed
      ? generateThemeColorsFromPrimary(
          primarySeed.hue,
          primarySeed.saturation,
          primarySeed.lightness,
          true,
        )
      : defaultsDark;

  const mergedLight: ThemeTokenValues = {};
  const mergedDark: ThemeTokenValues = {};

  for (const key of THEME_TOKEN_KEYS) {
    mergedLight[key] = normalizeColorConfig(parsedLight[key] ?? fallbackLight[key]);
    mergedDark[key] = normalizeColorConfig(parsedDark[key] ?? fallbackDark[key]);
  }

  if (errors.length > 0) {
    return {
      ok: false,
      errors,
      warnings,
    };
  }

  const detectedFormat: ColorFormat = oklchCount > hslCount ? "oklch" : "hsl";
  const hasUnknown =
    Object.keys(unknownLight).length > 0 || Object.keys(unknownDark).length > 0;

  const theme = createDefaultTheme({
    name: options.name ?? "Imported Theme",
    light: mergedLight,
    dark: mergedDark,
    radius: detectedRadius ?? options.defaultRadius ?? DEFAULT_RADIUS,
    format: detectedFormat,
    includeAlpha,
    unknownTokens: hasUnknown
      ? {
          ...(Object.keys(unknownLight).length > 0 ? { light: unknownLight } : {}),
          ...(Object.keys(unknownDark).length > 0 ? { dark: unknownDark } : {}),
        }
      : undefined,
    metadata: {
      source: "import",
    },
  });

  return {
    ok: true,
    theme,
    detectedFormat,
    unknownTokens: {
      light: unknownLight,
      dark: unknownDark,
    },
    conventions,
    warnings,
  };
}

export function importThemeInput(
  input: string,
  formatHint: ColorInputFormat = "auto",
  options: ThemeCSSParseOptions = {},
): ThemeImportResult {
  const trimmed = input.trim();
  if (!trimmed) {
    return {
      ok: false,
      errors: [
        {
          code: "EMPTY_INPUT",
          field: "root",
          message: "Import input cannot be empty.",
        },
      ],
      warnings: [],
    };
  }

  if (formatHint === "auto" && trimmed.startsWith("{")) {
    const jsonResult = parseThemeJSON(trimmed);
    if (!jsonResult.ok) {
      return {
        ok: false,
        errors: jsonResult.errors,
        warnings: [],
      };
    }
    return {
      ok: true,
      kind: "json",
      theme: jsonResult.theme,
      conventions: ["css-variables"],
      warnings: jsonResult.warnings,
    };
  }

  const hasCSSSelectors = /:root\s*\{|\.dark\s*\{/s.test(trimmed);
  if (hasCSSSelectors) {
    const cssResult = parseThemeCSS(trimmed, options);
    if (!cssResult.ok) {
      return {
        ok: false,
        errors: cssResult.errors,
        warnings: cssResult.warnings,
      };
    }
    return {
      ok: true,
      kind: "css",
      theme: cssResult.theme,
      conventions: cssResult.conventions,
      warnings: cssResult.warnings,
    };
  }

  if (formatHint === "auto") {
    return {
      ok: false,
      errors: [
        {
          code: "FORMAT_REQUIRED",
          field: "format",
          message:
            "Please select a color format (HEX, RGB, HSL, or OKLCH) for single color input, or paste full CSS/JSON theme.",
        },
      ],
      warnings: [],
    };
  }

  const parsedColor = parseColorString(trimmed, formatHint);
  if (!parsedColor) {
    return {
      ok: false,
      errors: [
        {
          code: "INVALID_SINGLE_COLOR",
          field: "color",
          message: `Invalid ${formatHint.toUpperCase()} color format. Please check your input.`,
        },
      ],
      warnings: [],
    };
  }

  const light = generateThemeColorsFromPrimary(
    parsedColor.hue,
    parsedColor.saturation,
    parsedColor.lightness,
    false,
  );
  const dark = generateThemeColorsFromPrimary(
    parsedColor.hue,
    parsedColor.saturation,
    parsedColor.lightness,
    true,
  );

  const theme = createDefaultTheme({
    name: options.name ?? "Generated Theme",
    light,
    dark,
    radius: options.defaultRadius ?? DEFAULT_RADIUS,
    format: formatHint === "oklch" ? "oklch" : "hsl",
    includeAlpha: (parsedColor.alpha ?? 1) < 1,
    metadata: {
      source: "import",
    },
  });

  return {
    ok: true,
    kind: "single-color",
    theme,
    conventions: ["css-variables"],
    warnings: [],
  };
}
