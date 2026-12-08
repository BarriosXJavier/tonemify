"use client";

import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from "react";
import { useTheme } from "next-themes";
import { toast } from "sonner";
import {
  defaults,
  defaultsDark,
  generateThemeColorsFromPrimary,
  hexToHSL,
} from "@/lib/color-utils";
import { buildEditorShortcuts } from "@/lib/keyboard-shortcuts";
import { useKeyboardShortcuts } from "@/hooks/useKeyboardShortcuts";
import { ThemeTokenValues, createDefaultTheme } from "@/lib/theme-model";
import {
  importThemeInput,
  serializeThemeToCSS,
  ThemeImportResult,
} from "@/lib/theme-serialization";
import { themeStorage } from "@/lib/theme-storage";
import { DEFAULT_RADIUS } from "@/lib/theme-tokens";
import { ColorConfig, ColorFormat, ColorInputFormat } from "@/lib/types";
import { getThemeFromURL } from "@/lib/url-sharing";
import {
  CSSVariableScheduler,
  createCSSVariableScheduler,
} from "@/features/theme-editor/lib/css-variables";
import {
  createInitialEditorState,
  isHistoryEntryEqual,
  themeReducer,
} from "@/features/theme-editor/state/theme-reducer";

export function useThemeEditor() {
  const [state, dispatch] = useReducer(themeReducer, undefined, () =>
    createInitialEditorState(),
  );
  const { setTheme } = useTheme();

  const [showPreview, setShowPreview] = useState(false);
  const [importDialogOpen, setImportDialogOpen] = useState(false);
  const [saveDialogOpen, setSaveDialogOpen] = useState(false);
  const [convertDialogOpen, setConvertDialogOpen] = useState(false);
  const [exportDialogOpen, setExportDialogOpen] = useState(false);
  const [accessibilityDialogOpen, setAccessibilityDialogOpen] = useState(false);
  const [diffDialogOpen, setDiffDialogOpen] = useState(false);

  const schedulerRef = useRef<CSSVariableScheduler | null>(null);

  // Hydrate initial theme from /saved pending handoff or share URL once on mount
  useEffect(() => {
    const pendingTheme = themeStorage.consumePendingTheme();
    if (pendingTheme) {
      dispatch({
        type: "HYDRATE_THEME",
        light: pendingTheme.light,
        dark: pendingTheme.dark,
        radius: pendingTheme.radius,
        format: pendingTheme.format,
        includeAlpha: pendingTheme.includeAlpha,
      });
      toast.success("Theme applied from saved collection!");
      return;
    }

    const urlTheme = getThemeFromURL();
    if (urlTheme) {
      dispatch({
        type: "HYDRATE_THEME",
        light: urlTheme.light,
        dark: urlTheme.dark,
        radius: urlTheme.theme?.radius ?? DEFAULT_RADIUS,
        format: urlTheme.theme?.format ?? "hsl",
        includeAlpha: urlTheme.theme?.includeAlpha ?? false,
      });
      toast.success("Theme loaded from URL!");
    }
  }, []);

  // Synchronize CSS variables to documentElement strictly in a dedicated effect
  useEffect(() => {
    if (!schedulerRef.current) {
      schedulerRef.current = createCSSVariableScheduler(() =>
        typeof document !== "undefined" ? document.documentElement.style : null,
      );
    }

    const scheduler = schedulerRef.current;
    const activeColors =
      state.activeMode === "light" ? state.light : state.dark;

    switch (state.syncIntent.scope) {
      case "token": {
        if (state.syncIntent.mode === state.activeMode) {
          const updated = activeColors[state.syncIntent.token];
          if (updated) {
            scheduler.scheduleToken(state.syncIntent.token, updated);
          }
        }
        break;
      }
      case "radius": {
        scheduler.syncRadius(state.radius);
        break;
      }
      case "all": {
        scheduler.syncAll(activeColors, state.radius);
        break;
      }
      case "none":
        break;
    }
  }, [state.syncIntent, state.light, state.dark, state.activeMode, state.radius]);

  useEffect(() => {
    return () => {
      schedulerRef.current?.cancel();
    };
  }, []);

  const updateColor = useCallback(
    (token: string, property: keyof ColorConfig, value: string | number) => {
      const numericValue =
        typeof value === "string" ? parseFloat(value) : value;
      if (!Number.isFinite(numericValue)) return;

      dispatch({
        type: "SET_COLOR",
        token,
        patch: { [property]: numericValue },
        commitHistory: false,
      });
    },
    [],
  );

  const commitColorEdit = useCallback(() => {
    dispatch({ type: "COMMIT_HISTORY" });
  }, []);

  const applyColorFix = useCallback((token: string, color: ColorConfig) => {
    dispatch({
      type: "SET_COLOR",
      token,
      patch: color,
      commitHistory: true,
    });
  }, []);

  const setActiveToken = useCallback((token: string | null) => {
    dispatch({ type: "SET_ACTIVE_TOKEN", token });
  }, []);

  const switchMode = useCallback(
    (mode: "light" | "dark") => {
      setTheme(mode);
      dispatch({ type: "SET_MODE", mode });
    },
    [setTheme],
  );

  const setColorFormat = useCallback((format: ColorFormat) => {
    dispatch({ type: "SET_FORMAT", format });
    if (format === "oklch") {
      toast.success("OKLCH: Perceptually uniform colors!");
    }
  }, []);

  const setRadius = useCallback((radius: string) => {
    dispatch({ type: "SET_RADIUS", radius });
  }, []);

  const setIncludeAlpha = useCallback((includeAlpha: boolean) => {
    dispatch({ type: "SET_INCLUDE_ALPHA", includeAlpha });
  }, []);

  const applyPreset = useCallback(
    (
      lightColors: ThemeTokenValues,
      darkColors: ThemeTokenValues,
      _presetName: string,
    ) => {
      dispatch({
        type: "APPLY_THEME",
        light: lightColors,
        dark: darkColors,
      });
    },
    [],
  );

  const applyHarmony = useCallback(
    (lightColors: ThemeTokenValues, darkColors: ThemeTokenValues) => {
      dispatch({
        type: "APPLY_THEME",
        light: lightColors,
        dark: darkColors,
      });
    },
    [],
  );

  const applyTailwindColor = useCallback((hex: string) => {
    const hsl = hexToHSL(hex);
    if (!hsl) return;

    const generatedLight = generateThemeColorsFromPrimary(
      hsl.hue,
      hsl.saturation,
      hsl.lightness,
      false,
    );
    const generatedDark = generateThemeColorsFromPrimary(
      hsl.hue,
      hsl.saturation,
      hsl.lightness,
      true,
    );

    dispatch({
      type: "APPLY_THEME",
      light: generatedLight,
      dark: generatedDark,
    });
  }, []);

  const generateRandomTheme = useCallback(() => {
    const randomHue = Math.floor(Math.random() * 360);
    const randomSaturation = Math.floor(Math.random() * 100);
    const randomLightness = Math.floor(Math.random() * 100);

    const newLight = generateThemeColorsFromPrimary(
      randomHue,
      randomSaturation,
      randomLightness,
      false,
    );
    const newDark = generateThemeColorsFromPrimary(
      randomHue,
      randomSaturation,
      randomLightness,
      true,
    );

    dispatch({
      type: "APPLY_THEME",
      light: newLight,
      dark: newDark,
    });
    toast.success("Random theme generated!");
  }, []);

  const previewImport = useCallback(
    (input: string, formatHint: ColorInputFormat): ThemeImportResult =>
      importThemeInput(input, formatHint, { defaultRadius: state.radius }),
    [state.radius],
  );

  // Keep the preview/apply split available to the import dialog so invalid or
  // warning-heavy input is reviewed before it mutates the current theme.
  const applyImportedTheme = useCallback((result: ThemeImportResult): boolean => {
    if (!result.ok) {
      toast.error(
        result.errors[0]?.message ??
          "Failed to parse theme. Please check the format.",
      );
      return false;
    }

    const { theme } = result;
    dispatch({
      type: "APPLY_THEME",
      light: theme.light,
      dark: theme.dark,
      radius: theme.radius,
      format: theme.format,
      includeAlpha: theme.includeAlpha,
    });

    if (result.kind === "single-color") {
      toast.success("Theme generated from color!");
    } else if (result.warnings.length > 0) {
      toast.success(
        `Theme updated (${result.warnings.length} notice${result.warnings.length === 1 ? "" : "s"}).`,
      );
    } else {
      toast.success("Theme updated successfully!");
    }

    return true;
  }, []);

  const saveTheme = useCallback(
    (name: string): boolean => {
      const cleanName = name.trim();
      if (!cleanName) {
        toast.error("Please enter a theme name");
        return false;
      }

      const theme = createDefaultTheme({
        name: cleanName,
        light: state.light,
        dark: state.dark,
        radius: state.radius,
        format: state.colorFormat,
        includeAlpha: state.includeAlpha,
      });

      let result = themeStorage.save(theme, { overwrite: false });
      if (!result.ok && result.code === "COLLISION") {
        const confirmed = window.confirm(
          `A theme named "${cleanName}" already exists. Overwrite it?`,
        );
        if (!confirmed) return false;
        result = themeStorage.save(theme, { overwrite: true });
      }

      if (!result.ok) {
        toast.error(result.error);
        return false;
      }

      toast.success("Theme saved successfully!");
      return true;
    },
    [state.light, state.dark, state.radius, state.colorFormat, state.includeAlpha],
  );

  const copyThemeCSS = useCallback(async () => {
    try {
      const css = serializeThemeToCSS({
        light: state.light,
        dark: state.dark,
        radius: state.radius,
        format: state.colorFormat,
        includeAlpha: state.includeAlpha,
      });
      await navigator.clipboard.writeText(css);
      toast.success("Theme CSS copied to clipboard!");
    } catch {
      toast.error("Failed to copy theme CSS to clipboard.");
    }
  }, [state.light, state.dark, state.radius, state.colorFormat, state.includeAlpha]);

  const resetToDefault = useCallback(() => {
    const alreadyDefault = isHistoryEntryEqual(
      { light: defaults, dark: defaultsDark, radius: DEFAULT_RADIUS },
      state.light,
      state.dark,
      state.radius,
    );

    if (alreadyDefault) {
      toast.info("Theme is already at default!");
      return;
    }

    dispatch({ type: "RESET" });
    toast.success("Theme reset to default!");
  }, [state.light, state.dark, state.radius]);

  const undo = useCallback(() => {
    if (state.historyIndex <= 0) return;
    const nextIndex = state.historyIndex - 1;
    dispatch({ type: "UNDO" });
    toast.success(`Navigated to theme ${nextIndex + 1} of ${state.history.length}`);
  }, [state.historyIndex, state.history.length]);

  const redo = useCallback(() => {
    if (state.historyIndex >= state.history.length - 1) return;
    const nextIndex = state.historyIndex + 1;
    dispatch({ type: "REDO" });
    toast.success(`Navigated to theme ${nextIndex + 1} of ${state.history.length}`);
  }, [state.historyIndex, state.history.length]);

  const jumpToHistory = useCallback((index: number) => {
    dispatch({ type: "JUMP_TO_HISTORY", index });
    toast.success(`Loaded theme ${index + 1}`);
  }, []);

  const clearHistory = useCallback(() => {
    dispatch({ type: "CLEAR_HISTORY" });
    toast.success("History cleared!");
  }, []);

  const openPreview = useCallback(() => {
    setShowPreview(true);
    setTimeout(() => {
      const previewElement = document.getElementById("theme-preview-section");
      if (previewElement) {
        previewElement.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    }, 100);
  }, []);

  const closePreview = useCallback(() => {
    setShowPreview(false);
  }, []);

  const openImportDialog = useCallback(() => setImportDialogOpen(true), []);
  const openSaveDialog = useCallback(() => setSaveDialogOpen(true), []);
  const openConvertDialog = useCallback(() => setConvertDialogOpen(true), []);
  const openExportDialog = useCallback(() => setExportDialogOpen(true), []);
  const openAccessibilityDialog = useCallback(
    () => setAccessibilityDialogOpen(true),
    [],
  );
  const openDiffDialog = useCallback(() => setDiffDialogOpen(true), []);

  const shortcuts = useMemo(
    () =>
      buildEditorShortcuts({
        copy: () => {
          void copyThemeCSS();
        },
        save: openSaveDialog,
        random: generateRandomTheme,
        light: () => switchMode("light"),
        dark: () => switchMode("dark"),
        undo,
        redo,
      }),
    [copyThemeCSS, openSaveDialog, generateRandomTheme, switchMode, undo, redo],
  );

  useKeyboardShortcuts(shortcuts);

  const currentColors =
    state.activeMode === "light" ? state.light : state.dark;

  const committedTheme = state.history[state.historyIndex];
  const isDirty = committedTheme
    ? !isHistoryEntryEqual(
        committedTheme,
        state.light,
        state.dark,
        state.radius,
      )
    : false;

  return {
    state,
    currentColors,
    isDirty,
    showPreview,
    importDialogOpen,
    setImportDialogOpen,
    saveDialogOpen,
    setSaveDialogOpen,
    convertDialogOpen,
    setConvertDialogOpen,
    exportDialogOpen,
    setExportDialogOpen,
    accessibilityDialogOpen,
    setAccessibilityDialogOpen,
    diffDialogOpen,
    setDiffDialogOpen,
    openImportDialog,
    openSaveDialog,
    openConvertDialog,
    openExportDialog,
    openAccessibilityDialog,
    openDiffDialog,
    openPreview,
    closePreview,
    updateColor,
    commitColorEdit,
    applyColorFix,
    setActiveToken,
    switchMode,
    setColorFormat,
    setRadius,
    setIncludeAlpha,
    applyPreset,
    applyHarmony,
    applyTailwindColor,
    generateRandomTheme,
    previewImport,
    applyImportedTheme,
    saveTheme,
    copyThemeCSS,
    resetToDefault,
    undo,
    redo,
    jumpToHistory,
    clearHistory,
  };
}
