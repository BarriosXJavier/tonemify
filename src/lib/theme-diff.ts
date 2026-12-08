import { Theme, ThemeTokenValues } from "./theme-model";

export interface ThemeDiffEntry {
  path: string;
  before: string | number | boolean | null;
  after: string | number | boolean | null;
}

function colorValue(value: ThemeTokenValues, token: string, field: "hue" | "saturation" | "lightness" | "alpha") {
  const color = value[token];
  if (!color) return null;
  return field === "alpha" ? color.alpha ?? 1 : color[field];
}

function diffTokenMaps(
  before: ThemeTokenValues,
  after: ThemeTokenValues,
  mode: "light" | "dark",
): ThemeDiffEntry[] {
  const tokens = new Set([...Object.keys(before), ...Object.keys(after)]);
  const fields = ["hue", "saturation", "lightness", "alpha"] as const;
  const changes: ThemeDiffEntry[] = [];

  for (const token of [...tokens].sort()) {
    for (const field of fields) {
      const previous = colorValue(before, token, field);
      const next = colorValue(after, token, field);
      if (previous !== next) {
        changes.push({
          path: `${mode}.${token}.${field}`,
          before: previous,
          after: next,
        });
      }
    }
  }

  return changes;
}

/** Return a stable, sorted list of all meaningful theme changes. */
export function diffThemes(before: Theme, after: Theme): ThemeDiffEntry[] {
  const changes = [
    ...diffTokenMaps(before.light, after.light, "light"),
    ...diffTokenMaps(before.dark, after.dark, "dark"),
  ];

  const scalarFields = [
    ["radius", before.radius, after.radius],
    ["format", before.format, after.format],
    ["includeAlpha", before.includeAlpha, after.includeAlpha],
  ] as const;

  for (const [path, previous, next] of scalarFields) {
    if (previous !== next) {
      changes.push({ path, before: previous, after: next });
    }
  }

  return changes.sort((a, b) => a.path.localeCompare(b.path));
}

export function formatThemeDiff(changes: ThemeDiffEntry[]): string {
  if (changes.length === 0) return "No theme changes.";

  return changes
    .map(({ path, before, after }) => `${path}: ${String(before)} → ${String(after)}`)
    .join("\n");
}
