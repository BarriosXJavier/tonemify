#!/usr/bin/env bun

import { readFileSync } from "node:fs";
import {
  createDefaultTheme,
  Theme,
} from "../src/lib/theme-model";
import {
  formatThemeDiff,
  diffThemes,
} from "../src/lib/theme-diff";
import {
  importThemeInput,
  serializeThemeToCSS,
  serializeThemeToJSON,
  serializeThemeToTailwindV3,
  serializeThemeToTailwindV4,
  serializeThemeToStyleDictionary,
} from "../src/lib/theme-serialization";

type ExportFormat = "css" | "json" | "tailwind-v3" | "tailwind-v4" | "style-dictionary";

function usage(): never {
  console.error(`Usage:
  bun run scripts/tonemify.ts validate <file>
  bun run scripts/tonemify.ts import <file>
  bun run scripts/tonemify.ts export <file> --format <css|json|tailwind-v3|tailwind-v4|style-dictionary>
  bun run scripts/tonemify.ts diff <before-file> <after-file>`);
  process.exit(2);
}

function readInput(path: string): string {
  try {
    return readFileSync(path, "utf8");
  } catch (error) {
    throw new Error(`Cannot read ${path}: ${error instanceof Error ? error.message : String(error)}`);
  }
}

function parseTheme(path: string): Theme {
  const result = importThemeInput(readInput(path), "auto");
  if (!result.ok) {
    throw new Error(result.errors.map((error) => error.message).join("\n"));
  }
  return result.theme;
}

function exportTheme(theme: Theme, format: ExportFormat): string {
  switch (format) {
    case "json":
      return serializeThemeToJSON(theme);
    case "tailwind-v3":
      return serializeThemeToTailwindV3(theme);
    case "tailwind-v4":
      return serializeThemeToTailwindV4(theme);
    case "style-dictionary":
      return serializeThemeToStyleDictionary(theme);
    case "css":
    default:
      return serializeThemeToCSS(theme);
  }
}

const [command, firstPath, ...rest] = process.argv.slice(2);
if (!command || !firstPath) usage();

try {
  if (command === "validate") {
    const theme = parseTheme(firstPath);
    console.log(`Valid theme: ${theme.name} (${theme.format}, ${Object.keys(theme.light).length} light tokens)`);
  } else if (command === "import") {
    console.log(serializeThemeToJSON(parseTheme(firstPath)));
  } else if (command === "export") {
    const formatIndex = rest.indexOf("--format");
    const format = formatIndex >= 0 ? rest[formatIndex + 1] as ExportFormat : "css";
    if (!["css", "json", "tailwind-v3", "tailwind-v4", "style-dictionary"].includes(format)) {
      throw new Error(`Unsupported export format: ${format}`);
    }
    console.log(exportTheme(parseTheme(firstPath), format));
  } else if (command === "diff") {
    if (!rest[0]) usage();
    console.log(formatThemeDiff(diffThemes(parseTheme(firstPath), parseTheme(rest[0]))));
  } else {
    usage();
  }
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
}
