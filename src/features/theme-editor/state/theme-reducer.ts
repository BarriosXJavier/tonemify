import { defaults, defaultsDark } from "@/lib/color-utils";
import {
  ThemeTokenValues,
  cloneThemeColors,
  normalizeColorConfig,
  normalizeRadius,
} from "@/lib/theme-model";
import { DEFAULT_RADIUS } from "@/lib/theme-tokens";
import { ColorConfig, ColorFormat } from "@/lib/types";

export const MAX_HISTORY_SIZE = 50;

export interface ThemeHistoryEntry {
  light: ThemeTokenValues;
  dark: ThemeTokenValues;
  radius: string;
}

export type ThemeSyncIntent =
  | { scope: "none" }
  | { scope: "all" }
  | { scope: "radius" }
  | { scope: "token"; mode: "light" | "dark"; token: string };

export interface ThemeEditorState {
  light: ThemeTokenValues;
  dark: ThemeTokenValues;
  activeMode: "light" | "dark";
  colorFormat: ColorFormat;
  radius: string;
  includeAlpha: boolean;
  activeToken: string | null;
  history: ThemeHistoryEntry[];
  historyIndex: number;
  maxHistorySize: number;
  syncIntent: ThemeSyncIntent;
}

export type ThemeEditorAction =
  | {
      type: "SET_COLOR";
      token: string;
      patch: Partial<ColorConfig>;
      mode?: "light" | "dark";
      commitHistory?: boolean;
    }
  | { type: "COMMIT_HISTORY" }
  | { type: "SET_ACTIVE_TOKEN"; token: string | null }
  | { type: "SET_MODE"; mode: "light" | "dark" }
  | { type: "SET_FORMAT"; format: ColorFormat }
  | { type: "SET_RADIUS"; radius: string }
  | { type: "SET_INCLUDE_ALPHA"; includeAlpha: boolean }
  | {
      type: "APPLY_THEME";
      light: ThemeTokenValues;
      dark: ThemeTokenValues;
      radius?: string;
      format?: ColorFormat;
      includeAlpha?: boolean;
      recordHistory?: boolean;
    }
  | {
      type: "HYDRATE_THEME";
      light: ThemeTokenValues;
      dark: ThemeTokenValues;
      radius?: string;
      format?: ColorFormat;
      includeAlpha?: boolean;
    }
  | { type: "UNDO" }
  | { type: "REDO" }
  | { type: "JUMP_TO_HISTORY"; index: number }
  | { type: "CLEAR_HISTORY" }
  | { type: "RESET" };

function areTokenMapsEqual(a: ThemeTokenValues, b: ThemeTokenValues): boolean {
  const keysA = Object.keys(a);
  const keysB = Object.keys(b);
  if (keysA.length !== keysB.length) return false;

  for (const key of keysA) {
    const ca = a[key];
    const cb = b[key];
    if (!ca || !cb) return false;
    if (
      ca.hue !== cb.hue ||
      ca.saturation !== cb.saturation ||
      ca.lightness !== cb.lightness ||
      (ca.alpha ?? 1) !== (cb.alpha ?? 1)
    ) {
      return false;
    }
  }
  return true;
}

export function isHistoryEntryEqual(
  entry: ThemeHistoryEntry,
  light: ThemeTokenValues,
  dark: ThemeTokenValues,
  radius: string,
): boolean {
  return (
    entry.radius === radius &&
    areTokenMapsEqual(entry.light, light) &&
    areTokenMapsEqual(entry.dark, dark)
  );
}

function appendHistorySnapshot(
  history: ThemeHistoryEntry[],
  historyIndex: number,
  maxHistorySize: number,
  light: ThemeTokenValues,
  dark: ThemeTokenValues,
  radius: string,
): { history: ThemeHistoryEntry[]; historyIndex: number } {
  const currentEntry = history[historyIndex];
  if (currentEntry && isHistoryEntryEqual(currentEntry, light, dark, radius)) {
    return { history, historyIndex };
  }

  const nextHistory = history.slice(0, historyIndex + 1);
  nextHistory.push({
    light: cloneThemeColors(light),
    dark: cloneThemeColors(dark),
    radius,
  });

  if (nextHistory.length > maxHistorySize) {
    nextHistory.shift();
  }

  return {
    history: nextHistory,
    historyIndex: nextHistory.length - 1,
  };
}

export function createInitialEditorState(
  overrides: Partial<
    Pick<
      ThemeEditorState,
      "light" | "dark" | "activeMode" | "colorFormat" | "radius" | "includeAlpha" | "maxHistorySize"
    >
  > = {},
): ThemeEditorState {
  const light = cloneThemeColors(overrides.light ?? defaults);
  const dark = cloneThemeColors(overrides.dark ?? defaultsDark);
  const radius = normalizeRadius(overrides.radius, DEFAULT_RADIUS);

  return {
    light,
    dark,
    activeMode: overrides.activeMode ?? "light",
    colorFormat: overrides.colorFormat ?? "hsl",
    radius,
    includeAlpha: overrides.includeAlpha ?? false,
    activeToken: null,
    history: [{ light, dark, radius }],
    historyIndex: 0,
    maxHistorySize: overrides.maxHistorySize ?? MAX_HISTORY_SIZE,
    syncIntent: { scope: "none" },
  };
}

export function themeReducer(
  state: ThemeEditorState,
  action: ThemeEditorAction,
): ThemeEditorState {
  switch (action.type) {
    case "SET_COLOR": {
      const targetMode = action.mode ?? state.activeMode;
      const sourceMap = targetMode === "light" ? state.light : state.dark;
      const existing = sourceMap[action.token];
      if (!existing) {
        return { ...state, syncIntent: { scope: "none" } };
      }

      const updatedToken = normalizeColorConfig({
        ...existing,
        ...action.patch,
      });

      const nextMap: ThemeTokenValues = {
        ...sourceMap,
        [action.token]: updatedToken,
      };

      const nextLight = targetMode === "light" ? nextMap : state.light;
      const nextDark = targetMode === "dark" ? nextMap : state.dark;

      const historyState = action.commitHistory
        ? appendHistorySnapshot(
            state.history,
            state.historyIndex,
            state.maxHistorySize,
            nextLight,
            nextDark,
            state.radius,
          )
        : { history: state.history, historyIndex: state.historyIndex };

      return {
        ...state,
        light: nextLight,
        dark: nextDark,
        history: historyState.history,
        historyIndex: historyState.historyIndex,
        syncIntent: {
          scope: "token",
          mode: targetMode,
          token: action.token,
        },
      };
    }

    case "COMMIT_HISTORY": {
      const historyState = appendHistorySnapshot(
        state.history,
        state.historyIndex,
        state.maxHistorySize,
        state.light,
        state.dark,
        state.radius,
      );

      if (
        historyState.history === state.history &&
        historyState.historyIndex === state.historyIndex
      ) {
        return { ...state, syncIntent: { scope: "none" } };
      }

      return {
        ...state,
        history: historyState.history,
        historyIndex: historyState.historyIndex,
        syncIntent: { scope: "none" },
      };
    }

    case "SET_ACTIVE_TOKEN": {
      const historyState = appendHistorySnapshot(
        state.history,
        state.historyIndex,
        state.maxHistorySize,
        state.light,
        state.dark,
        state.radius,
      );

      return {
        ...state,
        activeToken: action.token,
        history: historyState.history,
        historyIndex: historyState.historyIndex,
        syncIntent: { scope: "none" },
      };
    }

    case "SET_MODE": {
      if (action.mode === state.activeMode) {
        return { ...state, syncIntent: { scope: "none" } };
      }
      return {
        ...state,
        activeMode: action.mode,
        syncIntent: { scope: "all" },
      };
    }

    case "SET_FORMAT": {
      return {
        ...state,
        colorFormat: action.format,
        syncIntent: { scope: "none" },
      };
    }

    case "SET_RADIUS": {
      const nextRadius = normalizeRadius(action.radius, state.radius);
      if (nextRadius === state.radius) {
        return { ...state, syncIntent: { scope: "none" } };
      }

      return {
        ...state,
        radius: nextRadius,
        syncIntent: { scope: "radius" },
      };
    }

    case "SET_INCLUDE_ALPHA": {
      return {
        ...state,
        includeAlpha: action.includeAlpha,
        syncIntent: { scope: "none" },
      };
    }

    case "APPLY_THEME": {
      const nextLight = cloneThemeColors(action.light);
      const nextDark = cloneThemeColors(action.dark);
      const nextRadius =
        action.radius !== undefined
          ? normalizeRadius(action.radius, state.radius)
          : state.radius;
      const nextFormat = action.format ?? state.colorFormat;
      const nextIncludeAlpha = action.includeAlpha ?? state.includeAlpha;

      const historyState =
        action.recordHistory === false
          ? { history: state.history, historyIndex: state.historyIndex }
          : appendHistorySnapshot(
              state.history,
              state.historyIndex,
              state.maxHistorySize,
              nextLight,
              nextDark,
              nextRadius,
            );

      return {
        ...state,
        light: nextLight,
        dark: nextDark,
        radius: nextRadius,
        colorFormat: nextFormat,
        includeAlpha: nextIncludeAlpha,
        history: historyState.history,
        historyIndex: historyState.historyIndex,
        syncIntent: { scope: "all" },
      };
    }

    case "HYDRATE_THEME": {
      const nextLight = cloneThemeColors(action.light);
      const nextDark = cloneThemeColors(action.dark);
      const nextRadius =
        action.radius !== undefined
          ? normalizeRadius(action.radius, state.radius)
          : state.radius;

      return {
        ...state,
        light: nextLight,
        dark: nextDark,
        radius: nextRadius,
        colorFormat: action.format ?? state.colorFormat,
        includeAlpha: action.includeAlpha ?? state.includeAlpha,
        history: [{ light: nextLight, dark: nextDark, radius: nextRadius }],
        historyIndex: 0,
        syncIntent: { scope: "all" },
      };
    }

    case "UNDO": {
      if (state.historyIndex <= 0) {
        return { ...state, syncIntent: { scope: "none" } };
      }
      const targetIndex = state.historyIndex - 1;
      const entry = state.history[targetIndex];
      return {
        ...state,
        light: cloneThemeColors(entry.light),
        dark: cloneThemeColors(entry.dark),
        radius: entry.radius,
        historyIndex: targetIndex,
        syncIntent: { scope: "all" },
      };
    }

    case "REDO": {
      if (state.historyIndex >= state.history.length - 1) {
        return { ...state, syncIntent: { scope: "none" } };
      }
      const targetIndex = state.historyIndex + 1;
      const entry = state.history[targetIndex];
      return {
        ...state,
        light: cloneThemeColors(entry.light),
        dark: cloneThemeColors(entry.dark),
        radius: entry.radius,
        historyIndex: targetIndex,
        syncIntent: { scope: "all" },
      };
    }

    case "JUMP_TO_HISTORY": {
      if (
        action.index < 0 ||
        action.index >= state.history.length ||
        action.index === state.historyIndex
      ) {
        return { ...state, syncIntent: { scope: "none" } };
      }
      const entry = state.history[action.index];
      return {
        ...state,
        light: cloneThemeColors(entry.light),
        dark: cloneThemeColors(entry.dark),
        radius: entry.radius,
        historyIndex: action.index,
        syncIntent: { scope: "all" },
      };
    }

    case "CLEAR_HISTORY": {
      return {
        ...state,
        history: [
          {
            light: cloneThemeColors(state.light),
            dark: cloneThemeColors(state.dark),
            radius: state.radius,
          },
        ],
        historyIndex: 0,
        syncIntent: { scope: "none" },
      };
    }

    case "RESET": {
      const nextLight = cloneThemeColors(defaults);
      const nextDark = cloneThemeColors(defaultsDark);
      const nextRadius = DEFAULT_RADIUS;

      const historyState = appendHistorySnapshot(
        state.history,
        state.historyIndex,
        state.maxHistorySize,
        nextLight,
        nextDark,
        nextRadius,
      );

      return {
        ...state,
        light: nextLight,
        dark: nextDark,
        radius: nextRadius,
        history: historyState.history,
        historyIndex: historyState.historyIndex,
        syncIntent: { scope: "all" },
      };
    }

    default:
      return state;
  }
}
