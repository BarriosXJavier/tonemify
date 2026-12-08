"use client";

import React, { memo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ColorInputFormat } from "@/lib/types";
import { ThemeImportResult } from "@/lib/theme-serialization";

interface ImportThemeDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onPreview: (input: string, formatHint: ColorInputFormat) => ThemeImportResult;
  onApply: (result: ThemeImportResult) => boolean;
}

export const ImportThemeDialog = memo(function ImportThemeDialog({
  open,
  onOpenChange,
  onPreview,
  onApply,
}: ImportThemeDialogProps) {
  const [pasteInput, setPasteInput] = useState("");
  const [pasteInputFormat, setPasteInputFormat] =
    useState<ColorInputFormat>("auto");
  const [preview, setPreview] = useState<ThemeImportResult | null>(null);
  const [fileName, setFileName] = useState("");
  const [sourceUrl, setSourceUrl] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const updateInput = (value: string) => {
    setPasteInput(value);
    setPreview(null);
  };

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setFileName(file.name);
    try {
      updateInput(await file.text());
    } catch {
      updateInput("");
      setFileName("");
      setPreview({
        ok: false,
        errors: [
          {
            code: "FILE_READ_FAILED",
            field: "file",
            message: `Could not read "${file.name}". Choose a CSS or JSON file and try again.`,
          },
        ],
        warnings: [],
      });
    }
  };

  const handleUrlImport = async () => {
    const url = sourceUrl.trim();
    if (!/^https?:\/\//i.test(url)) {
      setPreview({ ok: false, errors: [{ code: "INVALID_SOURCE_URL", field: "url", message: "Enter a public http(s) CSS or JSON URL." }], warnings: [] });
      return;
    }
    try {
      const response = await fetch(url);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      setFileName(url);
      updateInput(await response.text());
    } catch (error) {
      setPreview({ ok: false, errors: [{ code: "SOURCE_URL_FAILED", field: "url", message: `Could not load theme URL: ${error instanceof Error ? error.message : "request failed"}.` }], warnings: [] });
    }
  };

  const handleReview = () => {
    setPreview(onPreview(pasteInput, pasteInputFormat));
  };

  const handleApply = () => {
    if (!preview) return;
    const applied = onApply(preview);
    if (applied) {
      setPasteInput("");
      setPreview(null);
      onOpenChange(false);
    }
  };

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      setPreview(null);
      setFileName("");
      setSourceUrl("");
    }
    onOpenChange(nextOpen);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-h-[90vh] w-[calc(100%-1rem)] overflow-y-auto p-4 sm:max-w-xl sm:p-6">
        <DialogHeader>
          <DialogTitle>Import Theme/Color</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-2">
            <label className="text-sm font-medium">Content Type</label>
            <select
              value={pasteInputFormat}
              onChange={(e) => {
                setPasteInputFormat(e.target.value as ColorInputFormat);
                setPreview(null);
              }}
              className="w-full p-2 border rounded bg-background"
            >
              <option value="auto">Full CSS Theme (auto-detect colors)</option>
              <option value="hex">Single Color - HEX (e.g., #F54927)</option>
              <option value="rgb">Single Color - RGB (e.g., 245, 73, 39)</option>
              <option value="hsl">Single Color - HSL (e.g., 10, 91, 56)</option>
              <option value="oklch">
                Single Color - OKLCH (e.g., 0.65, 0.21, 33)
              </option>
            </select>
          </div>
          <div className="rounded-md border border-dashed border-border p-3">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-sm font-medium">Import an existing file</p>
                <p className="text-xs text-muted-foreground">
                  Choose a theme.css or theme.json file, then review it before applying.
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                onClick={() => fileInputRef.current?.click()}
              >
                Choose file
              </Button>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept=".css,.json,text/css,application/json"
              onChange={handleFileChange}
              className="sr-only"
              aria-label="Choose a CSS or JSON theme file"
            />
            {fileName && (
              <p className="mt-2 truncate text-xs text-muted-foreground" title={fileName}>
                Loaded: {fileName}
              </p>
            )}
          </div>
          <div className="space-y-2">
            <label htmlFor="theme-source-url" className="text-sm font-medium">Or import a public repository URL</label>
            <div className="flex gap-2">
              <input id="theme-source-url" value={sourceUrl} onChange={(event) => setSourceUrl(event.target.value)} placeholder="https://raw.githubusercontent.com/.../globals.css" className="min-w-0 flex-1 rounded-md border bg-background px-3 py-2 text-sm" />
              <Button type="button" variant="outline" onClick={handleUrlImport} disabled={!sourceUrl.trim()}>Load URL</Button>
            </div>
          </div>
          <textarea
            value={pasteInput}
            onChange={(e) => updateInput(e.target.value)}
            className="min-h-40 w-full resize-y rounded-md border bg-background p-3 font-mono text-sm text-foreground placeholder:text-muted-foreground sm:min-h-48"
            placeholder={
              pasteInputFormat === "auto"
                ? "Paste your full shadcn CSS theme here...\n\nExample:\n:root {\n  --primary: 10 91% 56%;\n  --secondary: 200 98% 39%;\n}"
                : pasteInputFormat === "hex"
                  ? "#F54927 or F54927"
                  : pasteInputFormat === "rgb"
                    ? "245, 73, 39"
                    : pasteInputFormat === "hsl"
                      ? "10, 91, 56"
                      : "0.65, 0.21, 33"
            }
          />
          {preview && (
            <div
              className={`rounded-md border p-3 text-sm ${
                preview.ok
                  ? "border-success/50 bg-success/10"
                  : "border-destructive/50 bg-destructive/10"
              }`}
              role="status"
              aria-live="polite"
            >
              {preview.ok ? (
                <>
                  <p className="font-medium">
                    Ready to import {preview.kind === "single-color" ? "generated theme" : "theme"}.
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Format: {preview.theme.format.toUpperCase()} · Radius: {preview.theme.radius}
                  </p>
                  {preview.conventions.length > 0 && (
                    <p className="mt-1 text-xs text-muted-foreground">
                      Detected: {preview.conventions.join(", ")}
                    </p>
                  )}
                  {preview.warnings.length > 0 && (
                    <ul className="mt-2 list-disc space-y-1 pl-5 text-xs">
                      {preview.warnings.map((warning, index) => (
                        <li key={`${warning.code}-${index}`}>{warning.message}</li>
                      ))}
                    </ul>
                  )}
                </>
              ) : (
                <>
                  <p className="font-medium">Import needs attention.</p>
                  <ul className="mt-2 list-disc space-y-1 pl-5 text-xs">
                    {preview.errors.map((error, index) => (
                      <li key={`${error.code}-${index}`}>{error.message}</li>
                    ))}
                  </ul>
                </>
              )}
            </div>
          )}
          <div className="text-xs text-muted-foreground space-y-1">
            <p className="font-medium">
              {pasteInputFormat === "auto"
                ? "Full Theme Mode: Paste complete CSS with :root { } and .dark { } (or JSON)"
                : "Single Color Mode: A full theme will be generated from this color"}
            </p>
          </div>
        </div>
        <div className="flex justify-end space-x-2 mt-4">
          <Button
            variant="outline"
            onClick={preview?.ok ? handleApply : handleReview}
            disabled={!pasteInput.trim()}
          >
            {preview?.ok ? "Apply reviewed theme" : "Review import"}
          </Button>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
});
