"use client";

import React, { Suspense, lazy, useCallback } from "react";
import { ColorTokenEditorDialog } from "@/features/theme-editor/components/ColorTokenEditorDialog";
import { ColorTokenList } from "@/features/theme-editor/components/ColorTokenList";
import { ConvertColorDialog } from "@/features/theme-editor/components/ConvertColorDialog";
import { EditorToolbar } from "@/features/theme-editor/components/EditorToolbar";
import { ImportThemeDialog } from "@/features/theme-editor/components/ImportThemeDialog";
import { RecentHistoryStrip } from "@/features/theme-editor/components/RecentHistoryStrip";
import { SaveThemeDialog } from "@/features/theme-editor/components/SaveThemeDialog";
import { useThemeEditor } from "@/features/theme-editor/hooks/useThemeEditor";

const ThemePreview = lazy(() =>
  import("@/components/theme-preview").then((mod) => ({ default: mod.default })),
);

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
    openImportDialog,
    openSaveDialog,
    openConvertDialog,
    openPreview,
    closePreview,
    updateColor,
    commitColorEdit,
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

  return (
    <div className="font-mono">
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
