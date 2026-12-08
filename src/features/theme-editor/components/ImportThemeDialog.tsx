"use client";

import React, { memo, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ColorInputFormat } from "@/lib/types";

interface ImportThemeDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onImport: (input: string, formatHint: ColorInputFormat) => boolean;
}

export const ImportThemeDialog = memo(function ImportThemeDialog({
  open,
  onOpenChange,
  onImport,
}: ImportThemeDialogProps) {
  const [pasteInput, setPasteInput] = useState("");
  const [pasteInputFormat, setPasteInputFormat] =
    useState<ColorInputFormat>("auto");

  const handleApply = () => {
    const applied = onImport(pasteInput, pasteInputFormat);
    if (applied) {
      setPasteInput("");
      onOpenChange(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-background/60 p-4 sm:p-6 md:p-8 max-w-full sm:max-w-md md:max-w-lg lg:max-w-xl mx-auto">
        <DialogHeader>
          <DialogTitle>Import Theme/Color</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-2">
            <label className="text-sm font-medium">Content Type</label>
            <select
              value={pasteInputFormat}
              onChange={(e) =>
                setPasteInputFormat(e.target.value as ColorInputFormat)
              }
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
          <textarea
            value={pasteInput}
            onChange={(e) => setPasteInput(e.target.value)}
            className="w-full h-40 sm:h-48 md:h-60 border rounded p-2 text-black dark:text-white"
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
          <div className="text-xs text-muted-foreground space-y-1">
            <p className="font-medium">
              {pasteInputFormat === "auto"
                ? "Full Theme Mode: Paste complete CSS with :root { } and .dark { } (or JSON)"
                : "Single Color Mode: A full theme will be generated from this color"}
            </p>
          </div>
        </div>
        <div className="flex justify-end space-x-2 mt-4">
          <Button variant="outline" onClick={handleApply}>
            Apply
          </Button>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
});
