import { defaults, defaultsDark } from "./color-utils";
import { DEFAULT_RADIUS, THEME_TOKEN_KEYS, isKnownThemeToken } from "./theme-tokens";
import { ColorConfig, ColorFormat } from "./types";

export const THEME_SCHEMA_VERSION = 1 as const;

export type ThemeTokenValues = Record<string, ColorConfig>;

export interface ThemeMetadata {
  source?: "editor" | "preset" | "import" | "url" | "storage";
  description?: string;
  migratedFromVersion?: number;
}

export interface Theme {
  schemaVersion: typeof THEME_SCHEMA_VERSION;
  id: string;
  name: string;
  light: ThemeTokenValues;
  dark: ThemeTokenValues;
  radius: string;
  format: ColorFormat;
  includeAlpha: boolean;
  unknownTokens?: {
    light?: Record<string, string>;
    dark?: Record<string, string>;
  };
  metadata?: ThemeMetadata;
  createdAt: string;
  updatedAt: string;
}

export interface ThemeValidationIssue {
  code: string;
  field: string;
  message: string;
  line?: number;
  mode?: "light" | "dark";
  token?: string;
}

export type ThemeValidationResult =
  | {
      valid: true;
      theme: Theme;
      warnings: ThemeValidationIssue[];
    }
  | {
      valid: false;
      errors: ThemeValidationIssue[];
    };

export type ThemeMigrationResult =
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

const RADIUS_PATTERN = /^(?:0|(?:0|[1-9]\d*)(?:\.\d+)?(?:rem|px|em))$/i;

export function normalizeThemeId(name: string): string {
  const slug = name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return slug || "untitled-theme";
}

export function isValidRadius(radius: unknown): radius is string {
  return typeof radius === "string" && RADIUS_PATTERN.test(radius.trim());
}

export function normalizeRadius(radius: unknown, fallback = DEFAULT_RADIUS): string {
  if (typeof radius !== "string") return fallback;
  const trimmed = radius.trim();
  if (!RADIUS_PATTERN.test(trimmed)) return fallback;
  if (trimmed === "0px" || trimmed === "0rem" || trimmed === "0em") {
    return "0";
  }
  return trimmed;
}

export function isValidColorConfig(value: unknown): value is ColorConfig {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Record<string, unknown>;

  const hue = candidate.hue;
  const saturation = candidate.saturation;
  const lightness = candidate.lightness;
  const alpha = candidate.alpha ?? 1;

  return (
    typeof hue === "number" &&
    Number.isFinite(hue) &&
    typeof saturation === "number" &&
    Number.isFinite(saturation) &&
    typeof lightness === "number" &&
    Number.isFinite(lightness) &&
    typeof alpha === "number" &&
    Number.isFinite(alpha) &&
    saturation >= 0 &&
    saturation <= 100 &&
    lightness >= 0 &&
    lightness <= 100 &&
    alpha >= 0 &&
    alpha <= 1
  );
}

export function normalizeColorConfig(config: ColorConfig): ColorConfig {
  const hue = ((config.hue % 360) + 360) % 360;
  const saturation = Math.max(0, Math.min(100, config.saturation));
  const lightness = Math.max(0, Math.min(100, config.lightness));
  const alpha = Math.max(0, Math.min(1, config.alpha ?? 1));

  return {
    hue,
    saturation,
    lightness,
    alpha,
  };
}

export function cloneThemeColors(colors: ThemeTokenValues): ThemeTokenValues {
  const copy: ThemeTokenValues = {};
  for (const [key, config] of Object.entries(colors)) {
    copy[key] = normalizeColorConfig(config);
  }
  return copy;
}

export function normalizeTokenMap(
  colors: ThemeTokenValues,
  fallbackDefaults: ThemeTokenValues,
): {
  tokens: ThemeTokenValues;
  missingDefaults: string[];
  unknownKeys: string[];
} {
  const tokens: ThemeTokenValues = {};
  const missingDefaults: string[] = [];
  const unknownKeys: string[] = [];

  for (const key of THEME_TOKEN_KEYS) {
    const candidate = colors[key];
    if (candidate && isValidColorConfig(candidate)) {
      tokens[key] = normalizeColorConfig(candidate);
    } else {
      tokens[key] = normalizeColorConfig(fallbackDefaults[key]);
      missingDefaults.push(key);
    }
  }

  for (const [key, value] of Object.entries(colors)) {
    if (!isKnownThemeToken(key)) {
      unknownKeys.push(key);
      if (isValidColorConfig(value)) {
        tokens[key] = normalizeColorConfig(value);
      }
    }
  }

  return { tokens, missingDefaults, unknownKeys };
}

export interface CreateThemeInput {
  id?: string;
  name?: string;
  light?: ThemeTokenValues;
  dark?: ThemeTokenValues;
  radius?: string;
  format?: ColorFormat;
  includeAlpha?: boolean;
  unknownTokens?: Theme["unknownTokens"];
  metadata?: ThemeMetadata;
  createdAt?: string;
  updatedAt?: string;
}

export function createDefaultTheme(input: CreateThemeInput = {}): Theme {
  const now = new Date().toISOString();
  const name = input.name?.trim() || "Untitled Theme";
  const light = cloneThemeColors(input.light ?? defaults);
  const dark = cloneThemeColors(input.dark ?? defaultsDark);

  return {
    schemaVersion: THEME_SCHEMA_VERSION,
    id: input.id?.trim() || normalizeThemeId(name),
    name,
    light,
    dark,
    radius: normalizeRadius(input.radius, DEFAULT_RADIUS),
    format: input.format === "oklch" ? "oklch" : "hsl",
    includeAlpha: Boolean(input.includeAlpha),
    ...(input.unknownTokens ? { unknownTokens: input.unknownTokens } : {}),
    ...(input.metadata ? { metadata: input.metadata } : {}),
    createdAt: input.createdAt || now,
    updatedAt: input.updatedAt || now,
  };
}

function validateTokenSection(
  section: unknown,
  mode: "light" | "dark",
  fallbackDefaults: ThemeTokenValues,
): {
  tokens?: ThemeTokenValues;
  errors: ThemeValidationIssue[];
  warnings: ThemeValidationIssue[];
} {
  const errors: ThemeValidationIssue[] = [];
  const warnings: ThemeValidationIssue[] = [];

  if (!section || typeof section !== "object" || Array.isArray(section)) {
    errors.push({
      code: "INVALID_TOKEN_MAP",
      field: mode,
      mode,
      message: `Expected "${mode}" to be an object mapping token names to HSL color configs.`,
    });
    return { errors, warnings };
  }

  const rawEntries = Object.entries(section as Record<string, unknown>);
  if (rawEntries.length === 0) {
    errors.push({
      code: "EMPTY_TOKEN_MAP",
      field: mode,
      mode,
      message: `Theme "${mode}" token map cannot be empty.`,
    });
    return { errors, warnings };
  }

  const validEntries: ThemeTokenValues = {};

  for (const [token, value] of rawEntries) {
    if (!isValidColorConfig(value)) {
      errors.push({
        code: "INVALID_COLOR_VALUE",
        field: `${mode}.${token}`,
        mode,
        token,
        message: `Invalid color value for "${mode}.${token}". Expected finite hue, saturation (0-100), lightness (0-100), and optional alpha (0-1).`,
      });
      continue;
    }

    if (!isKnownThemeToken(token)) {
      warnings.push({
        code: "UNKNOWN_TOKEN",
        field: `${mode}.${token}`,
        mode,
        token,
        message: `Unknown token "${token}" in ${mode} palette was preserved.`,
      });
    }

    validEntries[token] = normalizeColorConfig(value);
  }

  if (errors.length > 0) {
    return { errors, warnings };
  }

  const normalized = normalizeTokenMap(validEntries, fallbackDefaults);
  if (normalized.missingDefaults.length > 0) {
    warnings.push({
      code: "MISSING_TOKENS_FILLED",
      field: mode,
      mode,
      message: `Filled ${normalized.missingDefaults.length} missing ${mode} token(s) from defaults.`,
    });
  }

  return {
    tokens: normalized.tokens,
    errors,
    warnings,
  };
}

export function validateTheme(candidate: unknown): ThemeValidationResult {
  if (!candidate || typeof candidate !== "object" || Array.isArray(candidate)) {
    return {
      valid: false,
      errors: [
        {
          code: "INVALID_THEME_OBJECT",
          field: "root",
          message: "Theme payload must be a JSON object.",
        },
      ],
    };
  }

  const record = candidate as Record<string, unknown>;
  const errors: ThemeValidationIssue[] = [];
  const warnings: ThemeValidationIssue[] = [];

  if (record.schemaVersion !== THEME_SCHEMA_VERSION) {
    errors.push({
      code: "UNSUPPORTED_SCHEMA_VERSION",
      field: "schemaVersion",
      message: `Unsupported schemaVersion "${String(record.schemaVersion)}". Expected ${THEME_SCHEMA_VERSION}.`,
    });
  }

  const name =
    typeof record.name === "string" && record.name.trim().length > 0
      ? record.name.trim()
      : "Untitled Theme";

  if (typeof record.name !== "string" || record.name.trim().length === 0) {
    warnings.push({
      code: "MISSING_NAME",
      field: "name",
      message: 'Theme name missing or empty; defaulted to "Untitled Theme".',
    });
  }

  const format: ColorFormat =
    record.format === "oklch"
      ? "oklch"
      : record.format === "hsl" || record.format === undefined
        ? "hsl"
        : "hsl";

  if (
    record.format !== undefined &&
    record.format !== "hsl" &&
    record.format !== "oklch"
  ) {
    errors.push({
      code: "INVALID_FORMAT",
      field: "format",
      message: `Unsupported color format "${String(record.format)}". Expected "hsl" or "oklch".`,
    });
  }

  if (record.radius !== undefined && !isValidRadius(record.radius)) {
    errors.push({
      code: "INVALID_RADIUS",
      field: "radius",
      message: `Invalid radius "${String(record.radius)}". Expected "0" or a CSS length (e.g. "0.5rem").`,
    });
  }

  const lightResult = validateTokenSection(record.light, "light", defaults);
  const darkResult = validateTokenSection(record.dark, "dark", defaultsDark);

  errors.push(...lightResult.errors, ...darkResult.errors);
  warnings.push(...lightResult.warnings, ...darkResult.warnings);

  if (errors.length > 0 || !lightResult.tokens || !darkResult.tokens) {
    return { valid: false, errors };
  }

  const now = new Date().toISOString();
  const id =
    typeof record.id === "string" && record.id.trim().length > 0
      ? record.id.trim()
      : normalizeThemeId(name);

  const theme: Theme = {
    schemaVersion: THEME_SCHEMA_VERSION,
    id,
    name,
    light: lightResult.tokens,
    dark: darkResult.tokens,
    radius: normalizeRadius(record.radius, DEFAULT_RADIUS),
    format,
    includeAlpha: Boolean(record.includeAlpha),
    ...(record.metadata && typeof record.metadata === "object"
      ? { metadata: record.metadata as ThemeMetadata }
      : {}),
    createdAt:
      typeof record.createdAt === "string" && record.createdAt.trim()
        ? record.createdAt
        : now,
    updatedAt:
      typeof record.updatedAt === "string" && record.updatedAt.trim()
        ? record.updatedAt
        : now,
  };

  return {
    valid: true,
    theme,
    warnings,
  };
}

/**
 * Migrate versioned (v1) or legacy unversioned (v0) theme payloads into v1 Theme.
 */
export function migrateThemeData(raw: unknown): ThemeMigrationResult {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return {
      ok: false,
      errors: [
        {
          code: "INVALID_THEME_OBJECT",
          field: "root",
          message: "Theme payload must be an object.",
        },
      ],
    };
  }

  const record = raw as Record<string, unknown>;
  const version =
    typeof record.schemaVersion === "number"
      ? record.schemaVersion
      : typeof record.version === "number"
        ? record.version
        : 0;

  if (version === THEME_SCHEMA_VERSION) {
    const validated = validateTheme(record);
    if (!validated.valid) {
      return { ok: false, errors: validated.errors };
    }
    return {
      ok: true,
      theme: validated.theme,
      migratedFromVersion: THEME_SCHEMA_VERSION,
      warnings: validated.warnings,
    };
  }

  if (version === 0) {
    // Legacy v0 JSON payload: may use { light, dark, radius?, format?, name? }
    // or compact { lightColors, darkColors }.
    const lightSource = record.light ?? record.lightColors;
    const darkSource = record.dark ?? record.darkColors;
    const now = new Date().toISOString();

    const upgradedCandidate: Record<string, unknown> = {
      schemaVersion: THEME_SCHEMA_VERSION,
      id: typeof record.id === "string" ? record.id : undefined,
      name: typeof record.name === "string" ? record.name : "Migrated Theme",
      light: lightSource,
      dark: darkSource ?? lightSource,
      radius: record.radius ?? DEFAULT_RADIUS,
      format: record.format ?? "hsl",
      includeAlpha: Boolean(record.includeAlpha),
      metadata: {
        ...(record.metadata && typeof record.metadata === "object"
          ? (record.metadata as Record<string, unknown>)
          : {}),
        migratedFromVersion: 0,
      },
      createdAt: typeof record.createdAt === "string" ? record.createdAt : now,
      updatedAt: typeof record.updatedAt === "string" ? record.updatedAt : now,
    };

    const validated = validateTheme(upgradedCandidate);
    if (!validated.valid) {
      return { ok: false, errors: validated.errors };
    }
    return {
      ok: true,
      theme: validated.theme,
      migratedFromVersion: 0,
      warnings: validated.warnings,
    };
  }

  return {
    ok: false,
    errors: [
      {
        code: "UNSUPPORTED_SCHEMA_VERSION",
        field: "schemaVersion",
        message: `Cannot migrate unsupported schema version "${String(version)}".`,
      },
    ],
  };
}
