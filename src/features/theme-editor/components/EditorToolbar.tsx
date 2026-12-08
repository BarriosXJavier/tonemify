"use client";

import React, { Suspense, lazy, memo } from "react";
import Link from "next/link";
import {
  Clipboard,
  Copy,
  Download,
  Moon,
  RefreshCcw,
  Save,
  Sun,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import TailwindColorPicker from "@/components/tailwind-color-picker";
import { ThemeTokenValues } from "@/lib/theme-model";
import { RADIUS_PRESETS } from "@/lib/theme-tokens";
import { ColorFormat } from "@/lib/types";

const ThemePresetsPicker = lazy(() =>
  import("@/components/theme-presets-picker").then((mod) => ({
    default: mod.default,
  })),
);
const ShareThemeDialog = lazy(() =>
  import("@/components/share-theme-dialog").then((mod) => ({
    default: mod.default,
  })),
);

interface EditorToolbarProps {
  lightColors: ThemeTokenValues;
  darkColors: ThemeTokenValues;
  activeMode: "light" | "dark";
  colorFormat: ColorFormat;
  selectedRadius: string;
  includeAlpha: boolean;
  historyIndex: number;
  historyLength: number;
  isDirty: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onGenerateRandom: () => void;
  onApplyPreset: (
    light: ThemeTokenValues,
    dark: ThemeTokenValues,
    presetName: string,
  ) => void;
  onOpenPreview: () => void;
  onApplyTailwindColor: (hex: string) => void;
  onOpenImport: () => void;
  onOpenConvert: () => void;
  onOpenSave: () => void;
  onCopyTheme: () => void;
  onOpenExport: () => void;
  onOpenAccessibility: () => void;
  onOpenDiff: () => void;
  onSwitchMode: (mode: "light" | "dark") => void;
  onChangeFormat: (format: ColorFormat) => void;
  onChangeRadius: (radius: string) => void;
  onReset: () => void;
}

export const EditorToolbar = memo(function EditorToolbar({
  lightColors,
  darkColors,
  activeMode,
  colorFormat,
  selectedRadius,
  includeAlpha,
  historyIndex,
  historyLength,
  isDirty,
  onUndo,
  onRedo,
  onGenerateRandom,
  onApplyPreset,
  onOpenPreview,
  onApplyTailwindColor,
  onOpenImport,
  onOpenConvert,
  onOpenSave,
  onCopyTheme,
  onOpenExport,
  onOpenAccessibility,
  onOpenDiff,
  onSwitchMode,
  onChangeFormat,
  onChangeRadius,
  onReset,
}: EditorToolbarProps) {
  return (
    <>
      <div className="flex items-center justify-between gap-3 border-b border-border/70 pb-3 text-xs">
        <span className="font-medium text-foreground">
          {isDirty ? "Unsaved changes" : "All changes saved locally"}
        </span>
        <span
          className={isDirty ? "text-warning" : "text-success"}
          aria-live="polite"
        >
          {isDirty ? "● Editing" : "● Ready"}
        </span>
      </div>

      <div className="grid grid-cols-1 items-stretch gap-2 sm:gap-3 md:grid-cols-2 lg:grid-cols-4">
        <div className="flex min-h-[60px] flex-row items-center justify-center gap-1.5 border border-border/70 bg-card p-1.5 sm:gap-2 sm:p-2 lg:col-span-2">
          <Button
            variant="ghost"
            onClick={onUndo}
            disabled={historyIndex === 0}
            className="h-8 sm:h-9 px-1.5 sm:px-2 md:px-3 flex items-center justify-center gap-0.5 sm:gap-1 text-xs flex-shrink-0"
            title="Previous Theme"
          >
            ← <span className="hidden xs:inline">prev</span>
          </Button>
          <div className="hidden xs:block h-6 w-px bg-border" />
          <div className="flex flex-col items-center gap-0.5 sm:gap-1 flex-1 min-w-0">
            <Button
              variant="ghost"
              onClick={onGenerateRandom}
              className="flex items-center justify-center gap-1 sm:gap-2 h-8 sm:h-9 px-1.5 sm:px-2 md:px-3 bg-secondary hover:bg-secondary/80 whitespace-nowrap text-xs w-full"
              title="Generate Random Theme"
            >
              Randomize
            </Button>
            <span className="text-[10px] sm:text-xs text-muted-foreground font-medium">
              {historyIndex + 1}/{historyLength}
            </span>
          </div>
          <div className="hidden xs:block h-6 w-px bg-border" />
          <Button
            variant="ghost"
            onClick={onRedo}
            disabled={historyIndex >= historyLength - 1}
            className="h-8 sm:h-9 px-1.5 sm:px-2 md:px-3 flex items-center justify-center gap-0.5 sm:gap-1 text-xs flex-shrink-0"
            title="Next Theme"
          >
            <span className="hidden xs:inline">next</span> →
          </Button>
        </div>

        {/* Theme Presets */}
        <Suspense
          fallback={<div className="h-10 animate-pulse bg-muted rounded-md" />}
        >
          <ThemePresetsPicker
            activeMode={activeMode}
            onApplyPresetAction={onApplyPreset}
          />
        </Suspense>

        {/* Preview Button */}
        <Button
          variant="outline"
          onClick={onOpenPreview}
          className="flex min-h-[60px] items-center justify-center gap-2 text-sm hover:bg-accent sm:text-base"
          title="View Theme Preview"
        >
          Preview
        </Button>
      </div>

      {/* Tailwind Color Picker - Full Width */}
      <div className="border-y border-border/70 py-4">
        <div className="mb-2 text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">
          Start with a color
        </div>
        <TailwindColorPicker onApplyColor={onApplyTailwindColor} />
      </div>

      <div className="grid grid-cols-1 gap-2 xs:grid-cols-2 md:grid-cols-4">
        <Button
          variant="outline"
          onClick={onOpenImport}
          className="flex items-center justify-center gap-1.5 sm:gap-2 h-11 sm:h-12 text-xs sm:text-sm px-2 sm:px-4"
          title="Import Theme"
        >
          <Clipboard className="w-3.5 h-3.5 sm:w-4 sm:h-4 flex-shrink-0" />
          <span className="truncate">Import theme/color</span>
        </Button>

        <Button
          variant="outline"
          onClick={onOpenConvert}
          className="flex items-center justify-center gap-1.5 sm:gap-2 h-11 sm:h-12 text-xs sm:text-sm px-2 sm:px-4"
          title="Convert Color Format"
        >
          <span className="truncate">Convert Color</span>
        </Button>

        <Button
          variant="outline"
          onClick={onOpenSave}
          className="flex items-center justify-center gap-1.5 sm:gap-2 h-11 sm:h-12 text-xs sm:text-sm px-2 sm:px-4"
          title="Save Theme"
        >
          <Save className="w-3.5 h-3.5 sm:w-4 sm:h-4 flex-shrink-0" />
          <span className="truncate">Save theme</span>
        </Button>

        <Button
          variant="outline"
          onClick={onCopyTheme}
          className="flex items-center justify-center gap-1.5 sm:gap-2 h-11 sm:h-12 text-xs sm:text-sm px-2 sm:px-4"
          title="Copy Theme CSS"
        >
          <Copy className="w-3.5 h-3.5 sm:w-4 sm:h-4 flex-shrink-0" />
          <span className="truncate">Copy theme</span>
        </Button>
        <Button
          variant="outline"
          onClick={onOpenExport}
          className="flex items-center justify-center gap-1.5 sm:gap-2 h-11 sm:h-12 text-xs sm:text-sm px-2 sm:px-4"
          title="Export Theme"
        >
          <Download className="w-3.5 h-3.5 sm:w-4 sm:h-4 flex-shrink-0" />
          <span className="truncate">Export theme</span>
        </Button>
      </div>

      {/* Mode & Radius Controls */}
      <div className="grid grid-cols-1 items-stretch gap-2 sm:gap-3 md:grid-cols-3">
        {/* Light/Dark Mode Toggle */}
        <div className="flex min-h-[60px] gap-2 border border-border/70 bg-card p-2">
          <Button
            onClick={() => onSwitchMode("light")}
            className={`relative flex-1 flex items-center justify-center gap-1.5 sm:gap-2 h-9 sm:h-10 text-xs sm:text-sm ${
              activeMode === "light" ? "bg-primary text-white" : "text-primary"
            }`}
            variant="outline"
            title="Light Mode"
          >
            <Sun className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-foreground flex-shrink-0" />
            <span className="truncate">Light</span>
            {activeMode === "light" && (
              <span className="absolute -top-1 -right-1 h-2 w-2 rounded-full bg-green-500" />
            )}
          </Button>
          <Button
            onClick={() => onSwitchMode("dark")}
            className={`relative flex-1 flex items-center justify-center gap-1.5 sm:gap-2 h-9 sm:h-10 text-xs sm:text-sm ${
              activeMode === "dark" ? "bg-primary text-white" : "text-primary"
            }`}
            variant="outline"
            title="Dark Mode"
          >
            <Moon className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-foreground flex-shrink-0" />
            <span className="truncate">Dark</span>
            {activeMode === "dark" && (
              <span className="absolute -top-1 -right-1 h-2 w-2 rounded-full bg-green-500" />
            )}
          </Button>
        </div>

        {/* Color Format Toggle */}
        <div className="flex min-h-[60px] flex-col items-center justify-center gap-2 border border-border/70 bg-card p-2 sm:flex-row">
          <div className="flex gap-1">
            <Button
              variant={colorFormat === "hsl" ? "default" : "ghost"}
              onClick={() => onChangeFormat("hsl")}
              className="h-8 sm:h-9 px-2 sm:px-3 text-xs"
              title="HSL format (Hue Saturation Lightness)"
            >
              HSL
            </Button>
            <Button
              variant={colorFormat === "oklch" ? "default" : "ghost"}
              onClick={() => onChangeFormat("oklch")}
              className="h-8 sm:h-9 px-2 sm:px-3 text-xs"
              title="OKLCH format (Oklab) - Perceptually uniform"
            >
              OKLCH
            </Button>
          </div>
        </div>

        {/* Border Radius Selector */}
        <div className="flex min-h-[60px] flex-col items-center justify-center gap-2 border border-border/70 bg-card p-2 sm:flex-row">
          <div className="flex gap-1 flex-wrap justify-center">
            {RADIUS_PRESETS.map((radius) => (
              <Button
                key={radius}
                variant={selectedRadius === radius ? "default" : "ghost"}
                onClick={() => onChangeRadius(radius)}
                className="h-8 sm:h-9 px-1.5 sm:px-2 text-xs min-w-[40px]"
                title={`Border radius: ${radius}`}
              >
                {radius}
              </Button>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 sm:gap-3">
        <Button variant="outline" onClick={onOpenAccessibility}>
          Accessibility
        </Button>
        <Button variant="outline" onClick={onOpenDiff}>
          Compare
        </Button>
        <Button
          variant="outline"
          asChild
          className="flex items-center justify-center gap-1.5 sm:gap-2 h-11 sm:h-12 text-xs sm:text-sm"
          title="View Saved Themes"
        >
          <Link href="/saved">
            <span className="truncate">View Saved</span>
          </Link>
        </Button>

        <Suspense fallback={null}>
          <ShareThemeDialog
            lightColors={lightColors}
            darkColors={darkColors}
            radius={selectedRadius}
            colorFormat={colorFormat}
            includeAlpha={includeAlpha}
          />
        </Suspense>
      </div>

      <Button
        variant="destructive"
        onClick={onReset}
        className="flex h-10 w-full items-center justify-center gap-1.5 text-xs sm:gap-2 sm:text-sm"
        title="Reset to Default"
      >
        <RefreshCcw className="w-3.5 h-3.5 sm:w-4 sm:h-4 flex-shrink-0" />
        <span className="truncate">Reset</span>
      </Button>
    </>
  );
});
