"use client";

import React, { Suspense, lazy, useCallback } from "react";
import { ColorTokenEditorDialog } from "@/features/theme-editor/components/ColorTokenEditorDialog";
import { ExportThemeDialog } from "@/features/theme-editor/components/ExportThemeDialog";
import { ThemeDiffDialog } from "@/features/theme-editor/components/ThemeDiffDialog";
import { ColorTokenList } from "@/features/theme-editor/components/ColorTokenList";
import { ConvertColorDialog } from "@/features/theme-editor/components/ConvertColorDialog";
import { EditorToolbar } from "@/features/theme-editor/components/EditorToolbar";
import { ImportThemeDialog } from "@/features/theme-editor/components/ImportThemeDialog";
import { RecentHistoryStrip } from "@/features/theme-editor/components/RecentHistoryStrip";
import { SaveThemeDialog } from "@/features/theme-editor/components/SaveThemeDialog";
import { useThemeEditor } from "@/features/theme-editor/hooks/useThemeEditor";
import { createDefaultTheme } from "@/lib/theme-model";

const ThemePreview = lazy(() =>
  import("@/components/theme-preview").then((mod) => ({ default: mod.default })),
);
const AccessibilityChecker = lazy(() => import("@/components/accessibility-checker"));

export default function ThemeGenerator() {
  const {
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
  } = useThemeEditor();

  const handleCloseColorEditor = useCallback(() => {
    setActiveToken(null);
  }, [setActiveToken]);

  const activeTokenColor =
    state.activeToken !== null ? currentColors[state.activeToken] ?? null : null;

  const exportTheme = createDefaultTheme({
    name: "Tonemify Theme",
    light: state.light,
    dark: state.dark,
    radius: state.radius,
    format: state.colorFormat,
    includeAlpha: state.includeAlpha,
  });
  const initialTheme = createDefaultTheme({
    name: "Initial Theme",
    light: state.history[0]?.light ?? state.light,
    dark: state.history[0]?.dark ?? state.dark,
    radius: state.history[0]?.radius ?? state.radius,
    format: state.colorFormat,
    includeAlpha: state.includeAlpha,
  });

  return (
    <div className="font-sans">
      <div>
        {!showPreview && (
          <div className="lg:col-span-2 space-y-4">
            <div className="space-y-3 w-full px-2 sm:px-4 md:px-6 max-w-7xl mx-auto">
              <EditorToolbar
                lightColors={state.light}
                darkColors={state.dark}
                activeMode={state.activeMode}
                colorFormat={state.colorFormat}
                selectedRadius={state.radius}
                includeAlpha={state.includeAlpha}
                historyIndex={state.historyIndex}
                historyLength={state.history.length}
                isDirty={isDirty}
                onUndo={undo}
                onRedo={redo}
                onGenerateRandom={generateRandomTheme}
                onApplyPreset={applyPreset}
                onOpenPreview={openPreview}
                onApplyTailwindColor={applyTailwindColor}
                onOpenImport={openImportDialog}
                onOpenConvert={openConvertDialog}
                onOpenSave={openSaveDialog}
                onCopyTheme={copyThemeCSS}
                onOpenExport={openExportDialog}
                onOpenAccessibility={openAccessibilityDialog}
                onOpenDiff={openDiffDialog}
                onSwitchMode={switchMode}
                onChangeFormat={setColorFormat}
                onChangeRadius={setRadius}
                onReset={resetToDefault}
              />

              <RecentHistoryStrip
                history={state.history}
                historyIndex={state.historyIndex}
                activeMode={state.activeMode}
                onJumpToHistory={jumpToHistory}
                onClearHistory={clearHistory}
              />

              <ColorTokenList
                colors={currentColors}
                colorFormat={state.colorFormat}
                includeAlpha={state.includeAlpha}
                onSelectToken={setActiveToken}
              />
            </div>
          </div>
        )}

        {showPreview && (
          <div className="lg:col-span-3" id="theme-preview-section">
            <div className="sticky top-24">
              <Suspense
                fallback={
                  <div className="h-96 animate-pulse bg-muted rounded-lg" />
                }
              >
                <ThemePreview
                  showPreview={showPreview}
                  onContinueEditing={closePreview}
                  lightColors={state.light}
                  darkColors={state.dark}
                  activeMode={state.activeMode}
                  radius={state.radius}
                />
              </Suspense>
            </div>
          </div>
        )}
      </div>

      <ImportThemeDialog
        open={importDialogOpen}
        onOpenChange={setImportDialogOpen}
        onPreview={previewImport}
        onApply={applyImportedTheme}
      />

      <ConvertColorDialog
        open={convertDialogOpen}
        onOpenChange={setConvertDialogOpen}
      />

      <ExportThemeDialog
        open={exportDialogOpen}
        onOpenChange={setExportDialogOpen}
        theme={exportTheme}
      />

      <ThemeDiffDialog
        open={diffDialogOpen}
        onOpenChange={setDiffDialogOpen}
        before={initialTheme}
        after={exportTheme}
      />

      <Suspense fallback={null}>
        <AccessibilityChecker
          lightColors={state.light}
          darkColors={state.dark}
          activeMode={state.activeMode}
          onApplyColorFix={applyColorFix}
          open={accessibilityDialogOpen}
          onOpenChange={setAccessibilityDialogOpen}
        />
      </Suspense>

      <SaveThemeDialog
        open={saveDialogOpen}
        includeAlpha={state.includeAlpha}
        onOpenChange={setSaveDialogOpen}
        onIncludeAlphaChange={setIncludeAlpha}
        onSave={saveTheme}
      />

      <ColorTokenEditorDialog
        activeToken={state.activeToken}
        color={activeTokenColor}
        onClose={handleCloseColorEditor}
        onChangeColor={updateColor}
        onCommitColor={commitColorEdit}
      />
    </div>
  );
}
